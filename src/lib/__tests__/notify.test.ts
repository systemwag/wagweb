import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Instrumentation } from 'next';

// Never reaches Telegram: fetch is replaced in every test.
const fetchMock = vi.fn();

function sentTexts(): string[] {
  return fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).text);
}

async function load() {
  vi.resetModules(); // fresh in-memory counters
  return import('@/lib/notify');
}

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => new Response('{}'));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TELEGRAM_BOT_TOKEN', 'test-token');
  vi.stubEnv('TELEGRAM_CHAT_ID', 'test-chat');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('ERROR_ALERTS', '');
  vi.stubEnv('NEXT_PHASE', '');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('notifyServerError', () => {
  it('sends one message per distinct error per hour', async () => {
    vi.useFakeTimers();
    const { notifyServerError } = await load();
    await notifyServerError('GET /projects', new Error('timeout after 1001 ms'));
    await notifyServerError('GET /projects', new Error('timeout after 1002 ms'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await notifyServerError('GET /design', new Error('timeout after 1001 ms'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(61 * 60 * 1000);
    await notifyServerError('GET /projects', new Error('timeout after 1001 ms'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('caps the total per hour', async () => {
    const { notifyServerError } = await load();
    for (const c of 'abcdefghijklmnopqrst') await notifyServerError('GET /', new Error(`boom ${c}`));
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it('removes personal data and keys', async () => {
    const { notifyServerError } = await load();
    await notifyServerError(
      'GET /x?email=ivan@mail.ru',
      new Error('Key (email)=(ivan@mail.ru) +7 (701) 123-45-67 eyJhbGci.eyJzdWI.sig https://a.b/c?token=1'),
    );
    const [text] = sentTexts();
    for (const secret of ['ivan', '701', '45-67', 'eyJ', 'token']) expect(text).not.toContain(secret);
  });

  it('stays silent outside the live site, during a build and without the variables', async () => {
    const { notifyServerError } = await load();
    vi.stubEnv('VERCEL_ENV', 'preview');
    await notifyServerError('a', 'x');
    vi.stubEnv('VERCEL_ENV', '');
    await notifyServerError('b', 'x');
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    await notifyServerError('c', 'x');
    vi.stubEnv('NEXT_PHASE', '');
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    await notifyServerError('d', 'x');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never throws, even when Telegram is unreachable', async () => {
    fetchMock.mockRejectedValue(new Error('network'));
    const { notifyServerError } = await load();
    await expect(notifyServerError('GET /', undefined)).resolves.toBeUndefined();
  });
});

describe('onRequestError', () => {
  it('reports the route pattern, not the requested address', async () => {
    vi.resetModules();
    const { onRequestError } = await import('@/instrumentation');
    const context = { routePath: '/projects/[id]', routeType: 'render' };
    await onRequestError(
      new Error('boom'),
      { path: '/projects/secret-address?phone=1', method: 'GET', headers: { cookie: 'secret-cookie' } },
      context as Parameters<Instrumentation.onRequestError>[2],
    );
    const [text] = sentTexts();
    expect(text).toContain('GET /projects/[id]');
    expect(text).toContain('boom');
    expect(text).not.toContain('secret');
  });
});

describe('notifyNewLead', () => {
  const lead = { name: 'Имя', email: 'a@b.kz', phone: null, message: 'Текст' };

  it('splits a lead longer than one Telegram message', async () => {
    const { notifyNewLead } = await load();
    expect(await notifyNewLead({ ...lead, message: 'ъ'.repeat(5000) })).toBe(true);
    const texts = sentTexts();
    expect(texts).toHaveLength(2);
    expect(texts.every((t) => t.length <= 4096)).toBe(true);
    expect(texts.join('').match(/ъ/g)).toHaveLength(5000);
  });

  it('returns false when Telegram refuses or cannot be reached', async () => {
    const { notifyNewLead } = await load();
    fetchMock.mockImplementationOnce(async () => new Response('', { status: 429 }));
    expect(await notifyNewLead(lead)).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error('network'));
    expect(await notifyNewLead(lead)).toBe(false);
  });
});
