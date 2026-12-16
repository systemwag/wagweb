import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

const setCookie = vi.fn();
vi.mock('next/headers', () => ({ cookies: async () => ({ set: setCookie, delete: vi.fn() }) }));
const notifyLoginAttack = vi.fn();
vi.mock('@/lib/notify', () => ({ notifyLoginAttack }));

function login(ip: string, password: string) {
  return new Request('http://test/api/admin/auth', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify({ password }),
  });
}

async function loadPost() {
  vi.resetModules(); // fresh counters, ADMIN_PASSWORD re-read
  return (await import('@/app/api/admin/auth/route')).POST;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('ADMIN_PASSWORD', 'right');
  vi.stubEnv('SESSION_SECRET', 'secret');
  setCookie.mockClear();
  notifyLoginAttack.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('POST /api/admin/auth', () => {
  it('refuses the sixth attempt from one address', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 5; i++) expect((await POST(login('1.1.1.1', 'wrong'))).status).toBe(401);
    expect((await POST(login('1.1.1.1', 'right'))).status).toBe(429);
    expect(setCookie).not.toHaveBeenCalled();
  });

  it('lets the owner in, slowly, while strangers guess from many addresses', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 30; i++) expect((await POST(login(`10.0.0.${i}`, 'wrong'))).status).toBe(401);
    expect(notifyLoginAttack).toHaveBeenCalledExactlyOnceWith(30);

    let status = 0;
    const pending = POST(login('9.9.9.9', 'right')).then((res) => { status = res.status; });
    await vi.advanceTimersByTimeAsync(900);
    expect(status).toBe(0);
    await vi.advanceTimersByTimeAsync(200);
    await pending;
    expect(status).toBe(200);
    expect(setCookie).toHaveBeenCalledTimes(1);
  });

  it('does not slow anyone down because of successful logins', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 40; i++) expect((await POST(login(`10.0.1.${i}`, 'right'))).status).toBe(200);
  });
});
