import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

// The database and Telegram are mocked: nothing here leaves the process.
const insert = vi.fn();
vi.mock('@/lib/supabase-server', () => ({
  createServiceClient: () => ({ from: () => ({ insert }) }),
}));
const notifyNewLead = vi.fn();
const notifyLeadFlood = vi.fn();
const notifyServerError = vi.fn();
vi.mock('@/lib/notify', () => ({ notifyNewLead, notifyLeadFlood, notifyServerError }));

const LEAD = { name: 'Имя', email: 'a@b.kz', phone: '', message: 'Нужна смета' };

function request(ip: string, body: unknown = LEAD) {
  return new Request('http://test/api/contact', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

async function loadPost() {
  vi.resetModules(); // fresh in-memory counters
  return (await import('@/app/api/contact/route')).POST;
}

beforeEach(() => {
  insert.mockReset().mockResolvedValue({ error: null });
  notifyNewLead.mockReset().mockResolvedValue(true);
  notifyLeadFlood.mockReset().mockResolvedValue(true);
  notifyServerError.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/contact', () => {
  it('stores the lead and sends it to Telegram', async () => {
    const POST = await loadPost();
    expect((await POST(request('1.1.1.1'))).status).toBe(200);
    expect(insert.mock.calls[0][0][0]).toMatchObject({ email: 'a@b.kz', message: 'Нужна смета' });
    expect(notifyNewLead).toHaveBeenCalledTimes(1);
    expect(notifyNewLead.mock.calls[0][1]).toBe(true);
    expect(notifyServerError).not.toHaveBeenCalled();
  });

  it('says so in Telegram when the lead is not in the database', async () => {
    const POST = await loadPost();
    const error = { code: 'X', message: 'down', details: 'Failing row contains (Имя, a@b.kz)' };
    insert.mockResolvedValue({ error });
    expect((await POST(request('5.5.5.5'))).status).toBe(200);
    expect(notifyNewLead.mock.calls[0][1]).toBe(false);
    expect(notifyServerError).toHaveBeenCalledWith('заявка не записана в базу', error);
    // The lead goes out first: the request may be cut off before the alert.
    expect(notifyNewLead.mock.invocationCallOrder[0]).toBeLessThan(notifyServerError.mock.invocationCallOrder[0]);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('a@b.kz');
  });

  it('never refuses a lead because of other visitors', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 100; i++) expect((await POST(request(`10.0.0.${i}`))).status).toBe(200);
    expect(insert).toHaveBeenCalledTimes(100);
    expect(notifyNewLead).toHaveBeenCalledTimes(30);
    expect(notifyLeadFlood.mock.calls).toEqual([[31], [81]]);
    const marked = insert.mock.calls[30][0][0].message;
    expect(marked).toContain('проверить');
    expect(marked).toContain('Нужна смета');
  });

  it('sends the lead to Telegram during a flood if the database refused it', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 30; i++) await POST(request(`10.0.0.${i}`));
    insert.mockResolvedValue({ error: { code: 'X', message: 'down' } });
    expect((await POST(request('10.0.1.1'))).status).toBe(200);
    expect(notifyNewLead).toHaveBeenCalledTimes(31);
  });

  it('reports failure only when neither channel took the lead', async () => {
    const POST = await loadPost();
    insert.mockRejectedValue(new Error('down'));
    expect((await POST(request('1.1.1.1'))).status).toBe(200);
    notifyNewLead.mockResolvedValue(false);
    expect((await POST(request('1.1.1.1'))).status).toBe(500);
  });

  it('refuses the sixth lead from one address', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 5; i++) expect((await POST(request('2.2.2.2'))).status).toBe(200);
    expect((await POST(request('2.2.2.2'))).status).toBe(429);
  });

  it('does not count mistyped forms as leads', async () => {
    const POST = await loadPost();
    for (let i = 0; i < 10; i++) {
      expect((await POST(request('3.3.3.3', { ...LEAD, email: 'no' }))).status).toBe(400);
    }
    expect((await POST(request('3.3.3.3'))).status).toBe(200);
  });

  it('drops honeypot submissions silently', async () => {
    const POST = await loadPost();
    expect((await POST(request('4.4.4.4', { ...LEAD, comment_2: 'spam' }))).status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
    expect(notifyNewLead).not.toHaveBeenCalled();
  });
});
