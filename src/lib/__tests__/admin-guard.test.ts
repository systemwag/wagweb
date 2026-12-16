import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const ADMIN = path.join(process.cwd(), 'src/app/admin');
const API = path.join(process.cwd(), 'src/app/api/admin');

const cookie = vi.fn();
vi.mock('next/headers', () => ({ cookies: async () => ({ get: cookie }) }));

function files(dir: string, name: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.split('/').pop() === name);
}

describe('admin access', () => {
  it('every page checks the session before anything else', () => {
    const open = files(ADMIN, 'page.tsx')
      .filter((file) => file !== 'login/page.tsx')
      .filter((file) => {
        const text = readFileSync(path.join(ADMIN, file), 'utf8');
        return !/export default async function \w+\([^{]*(?:\{[^}]*\}[^{]*)*\{\s*await requireAdminPage\(\);/.test(text);
      });
    expect(open).toEqual([]);
  });

  it('every API handler checks the session before anything else', () => {
    const open = files(API, 'route.ts')
      .filter((file) => file !== 'auth/route.ts')
      .filter((file) => {
        const text = readFileSync(path.join(API, file), 'utf8');
        const handlers = text.match(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g) ?? [];
        const guards = text.match(/\{\s*const denied = await requireAdmin\(\);\s*if \(denied\) return denied;/g) ?? [];
        return handlers.length === 0 || handlers.length !== guards.length;
      });
    expect(open).toEqual([]);
  });

  it('sends a visitor without a valid session to the login page', async () => {
    const { requireAdminPage } = await import('@/lib/admin-auth');
    cookie.mockReturnValue({ value: '9999999999999.forged' });
    await expect(requireAdminPage()).rejects.toMatchObject({
      digest: expect.stringContaining('/admin/login'),
    });
  });
});
