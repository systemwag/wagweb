import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { ContactSubmissionSchema, parseOr400 } from '@/lib/admin-schemas';
import { rateLimit, countHit, clientIp } from '@/lib/rate-limit';
import { notifyNewLead, notifyLeadFlood, notifyServerError } from '@/lib/notify';

/** A hanging database takes 10 s, Telegram up to 5 s per message. */
export const maxDuration = 30;

const HOUR = 60 * 60 * 1000;
/** Above this many leads per hour from everyone, they stop going to Telegram one by one. */
const FLOOD_THRESHOLD = 30;
/** While the flood lasts, remind about it every so many leads. */
const FLOOD_REMINDER = 50;

/**
 * POST /api/contact — public lead-form endpoint.
 * Replaces the previous direct browser→Supabase insert so that the anon key
 * needs no write access at all (see supabase/rls-policies.sql) and leads can
 * trigger a Telegram notification server-side.
 */
export async function POST(req: Request) {
  try {
    const tooMany = () => NextResponse.json(
      { ok: false, error: 'Слишком много заявок. Попробуйте позже или позвоните нам.' },
      { status: 429 },
    );
    const ip = clientIp(req);
    // Any request, valid or not; loose enough to fix typos in the form.
    if (!rateLimit(`contact-raw:${ip}`, 30, HOUR)) return tooMany();

    const parsed = parseOr400(ContactSubmissionSchema, await req.json());
    if ('error' in parsed) {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    // Honeypot filled → pretend success, store nothing.
    if (parsed.data.comment_2) {
      console.warn('[contact] honeypot filled, submission dropped');
      return NextResponse.json({ ok: true });
    }

    if (!rateLimit(`contact:${ip}`, 5, HOUR)) return tooMany();

    // A lead is never refused because of other visitors: past the shared
    // threshold it is stored with a mark instead of being sent to Telegram.
    const total = countHit('contact:*', HOUR);
    const flood = total > FLOOD_THRESHOLD;

    const lead = {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      message: parsed.data.message,
    };

    // The Telegram message alone still delivers the lead, so it is sent even
    // when the insert fails (DB outage, missing table or service key). The
    // visitor sees an error only when neither channel got the lead.
    let stored = false;
    let refused: { code?: string; message?: string } | null = null;
    try {
      const row = flood
        ? { ...lead, message: `[Много заявок за час, проверить на спам]\n${lead.message}` }
        : lead;
      const { error } = await createServiceClient().from('contacts').insert([row]);
      if (error) refused = error;
      else stored = true;
    } catch (e) {
      refused = e instanceof Error ? e : { message: String(e) };
    }
    // Not the whole object: its `details` repeat the visitor's name and phone.
    if (!stored) console.error('[contact] insert failed:', refused?.code, refused?.message);

    let notified = false;
    try {
      if (flood && stored) {
        if ((total - FLOOD_THRESHOLD - 1) % FLOOD_REMINDER === 0) await notifyLeadFlood(total);
      } else {
        notified = await notifyNewLead(lead, stored);
      }
    } catch (e) {
      console.error('[contact] notification failed:', e);
    }
    // After the lead itself, in case the platform cuts a slow request off.
    if (!stored) await notifyServerError('заявка не записана в базу', refused);

    if (!stored && !notified) {
      return NextResponse.json(
        { ok: false, error: 'Не удалось отправить заявку. Позвоните нам напрямую.' },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[contact] unhandled:', e);
    return NextResponse.json(
      { ok: false, error: 'Не удалось отправить заявку. Позвоните нам напрямую.' },
      { status: 500 },
    );
  }
}
