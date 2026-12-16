import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { ContactSubmissionSchema, parseOr400 } from '@/lib/admin-schemas';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { notifyNewLead } from '@/lib/notify';

/**
 * POST /api/contact — public lead-form endpoint.
 * Replaces the previous direct browser→Supabase insert so that the anon key
 * needs no write access at all (see supabase/rls-policies.sql) and leads can
 * trigger a Telegram notification server-side.
 */
export async function POST(req: Request) {
  try {
    const hour = 60 * 60 * 1000;
    const tooMany = () => NextResponse.json(
      { ok: false, error: 'Слишком много заявок. Попробуйте позже или позвоните нам.' },
      { status: 429 },
    );
    if (!rateLimit(`contact:${clientIp(req)}`, 5, hour)) return tooMany();

    const parsed = parseOr400(ContactSubmissionSchema, await req.json());
    if ('error' in parsed) {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    // Honeypot filled → pretend success, store nothing.
    if (parsed.data.website) return NextResponse.json({ ok: true });

    // Global ceiling, counted only for submissions that passed the honeypot:
    // a forged X-Forwarded-For gets a fresh per-IP bucket each time.
    if (!rateLimit('contact:*', 30, hour)) return tooMany();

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
    try {
      const { error } = await createServiceClient().from('contacts').insert([lead]);
      if (error) console.error('[contact] insert failed:', error.code, error.message);
      else stored = true;
    } catch (e) {
      console.error('[contact] insert failed:', e);
    }

    let notified = false;
    try {
      notified = await notifyNewLead(lead);
    } catch (e) {
      console.error('[contact] notification failed:', e);
    }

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
