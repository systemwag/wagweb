import { rateLimit } from './rate-limit';

/**
 * Outbound Telegram messages: new contact-form leads and server alerts.
 *
 * Set TELEGRAM_BOT_TOKEN (from @BotFather) and TELEGRAM_CHAT_ID (group or
 * personal chat id) in the environment. With either unset every function here
 * is a silent no-op, so the form keeps working without it.
 */

/** Telegram rejects messages over 4096 characters. */
const MAX_MESSAGE = 4000;

/** Plain text, no parse_mode, so no escaping pitfalls. True only when Telegram accepted it. */
async function sendTelegram(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      cache: 'no-store',
      // Someone is waiting for the response behind most of these calls.
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error('[notify] telegram sendMessage failed:', res.status, await res.text());
    }
    return res.ok;
  } catch (e) {
    console.error('[notify] telegram unreachable:', e instanceof Error ? e.name : 'unknown error');
    return false;
  }
}

/**
 * Returns true only when Telegram accepted the whole lead. `stored` false means
 * the message is its only copy, and the reader is told so.
 */
export async function notifyNewLead(lead: {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
}, stored = true): Promise<boolean> {
  const text = [
    'Новая заявка с сайта westarlangroup.kz',
    stored ? null : '⚠️ В админку она не записалась: сбой базы. Сохраните это сообщение.',
    '',
    `👤 ${lead.name}`,
    `✉️ ${lead.email}`,
    lead.phone ? `📞 ${lead.phone}` : null,
    '',
    lead.message,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  // The form allows 5000 characters, so a long lead takes two messages.
  for (let i = 0; i < text.length; i += MAX_MESSAGE) {
    if (!(await sendTelegram(text.slice(i, i + MAX_MESSAGE)))) return false;
  }
  return true;
}

/** Sent instead of the individual leads once there are too many of them per hour. */
export async function notifyLeadFlood(count: number): Promise<boolean> {
  return sendTelegram(
    `За час с сайта пришло больше заявок, чем обычно: ${count}. ` +
      'Похоже на спам. Новые заявки сохраняются в админке (раздел «Заявки») с пометкой, ' +
      'сюда по одной пока не приходят.',
  );
}

const HOUR = 60 * 60 * 1000;
const ALERTS_PER_HOUR = 10;

/**
 * Alerts come only from the live site: a dev server or a local build uses the
 * same .env.local and must not write to the working chat. Outside Vercel set
 * ERROR_ALERTS=1 to turn them on.
 */
function alertsEnabled(): boolean {
  if (process.env.NEXT_PHASE === 'phase-production-build') return false;
  return process.env.VERCEL_ENV === 'production' || process.env.ERROR_ALERTS === '1';
}

/** Strip what may identify a person or open access: emails, phones, IPs, tokens, query strings. */
export function redact(text: string): string {
  return text
    .replace(/eyJ[\w-]+(?:\.[\w-]+)*/g, '[ключ]')
    .replace(/[^\s@"'()<>=]+@[^\s@"'()<>=]+/g, '[почта]')
    .replace(/\?[^\s"')]+/g, '')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[номер]');
}

/**
 * One alert per distinct text per hour, at most ALERTS_PER_HOUR in total, so a
 * database outage is a single message rather than one per visitor. The counters
 * live in memory: several server instances may each send their own copy.
 */
async function sendAlert(key: string, text: string): Promise<void> {
  if (!alertsEnabled()) return;
  if (!rateLimit(`alert:${key}`, 1, HOUR) || !rateLimit('alert:*', ALERTS_PER_HOUR, HOUR)) return;
  await sendTelegram(text);
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  // Supabase errors are plain objects: { code, message, details, hint }.
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const code = 'code' in error && error.code ? `${error.code}: ` : '';
    return `${code}${error.message}`;
  }
  return String(error);
}

/**
 * Report a server failure. `source` says where: a route, a table. Never throws:
 * it runs inside error handling.
 */
export async function notifyServerError(source: string, error: unknown): Promise<void> {
  try {
    const where = redact(source).slice(0, 200);
    const what = redact(describe(error)).slice(0, 500);
    await sendAlert(
      `${where}|${what.replace(/\d+/g, '#')}`,
      `Ошибка на сайте westarlangroup.kz\n\nГде: ${where}\nЧто: ${what}\n\n` +
        'Такая же ошибка в ближайший час не повторится в чате. Подробности — в журнале Vercel.',
    );
  } catch (e) {
    console.error('[notify] alert failed:', e);
  }
}

/** Report suspicious password guessing on /admin/login. */
export async function notifyLoginAttack(failures: number): Promise<void> {
  await sendAlert(
    'login-attack',
    `Админка сайта westarlangroup.kz: ${failures} неверных паролей за 15 минут. ` +
      'Похоже на подбор. Вход не закрыт, но стал медленнее.',
  );
}
