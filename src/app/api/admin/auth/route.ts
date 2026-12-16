import { createHash, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { errorMessage } from '@/lib/admin-auth';
import { COOKIE_NAME, SESSION_MAX_AGE, createSessionToken } from '@/lib/admin-session';
import { rateLimit, countHit, hitCount, clientIp } from '@/lib/rate-limit';
import { notifyLoginAttack } from '@/lib/notify';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const WINDOW = 15 * 60 * 1000;
const ATTEMPTS_PER_IP = 5;
/** Wrong passwords from all addresses together, after which every login slows down. */
const SLOWDOWN_AFTER = 30;
const MAX_DELAY = 8000;

/**
 * Pause before checking a password while someone is guessing from many
 * addresses: 1 s past the threshold, doubling every 10 failures, up to 8 s. The
 * owner with the right password still gets in, which a shared refusal would
 * prevent.
 */
function guessingDelay(failures: number): number {
  if (failures < SLOWDOWN_AFTER) return 0;
  return Math.min(1000 * 2 ** Math.floor((failures - SLOWDOWN_AFTER) / 10), MAX_DELAY);
}

/** Timing-safe password check: compare SHA-256 digests so lengths always match. */
function passwordMatches(candidate: string, actual: string): boolean {
  const a = createHash('sha256').update(candidate, 'utf8').digest();
  const b = createHash('sha256').update(actual, 'utf8').digest();
  return timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    if (!ADMIN_PASSWORD) {
      // Fail closed: never allow login with an unset/default password.
      return NextResponse.json(
        { ok: false, error: 'Сервер не настроен: ADMIN_PASSWORD не задан' },
        { status: 500 },
      );
    }

    if (!rateLimit(`auth:${clientIp(req)}`, ATTEMPTS_PER_IP, WINDOW)) {
      return NextResponse.json(
        { ok: false, error: 'Слишком много попыток. Попробуйте через 15 минут.' },
        { status: 429 },
      );
    }

    const { password } = await req.json().catch(() => ({}));

    const delay = guessingDelay(hitCount('auth-failed:*'));
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));

    if (typeof password !== 'string' || !passwordMatches(password, ADMIN_PASSWORD)) {
      const failures = countHit('auth-failed:*', WINDOW);
      if (failures === SLOWDOWN_AFTER) await notifyLoginAttack(failures);
      return NextResponse.json({ ok: false, error: 'Неверный пароль' }, { status: 401 });
    }

    const token = await createSessionToken();
    if (!token) {
      return NextResponse.json(
        { ok: false, error: 'Сервер не настроен: на хостинге не задан SESSION_SECRET' },
        { status: 500 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE,
      path: '/',
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: errorMessage(e) }, { status: 500 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
