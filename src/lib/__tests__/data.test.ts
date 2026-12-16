import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

// The cache is replaced by a pass-through that records what would be stored:
// only a resolved value reaches Next's cache, a rejection never does.
const stored: unknown[] = [];
const cacheOptions: { keys?: string[]; tags?: string[] }[] = [];
vi.mock('next/cache', () => ({
  unstable_cache:
    (fn: () => Promise<unknown>, keys?: string[], options?: { tags?: string[] }) => {
      cacheOptions.push({ keys, tags: options?.tags });
      return async () => {
        const value = await fn();
        stored.push(value);
        return value;
      };
    },
}));

let response: { data: unknown; error: unknown };
vi.mock('@/lib/supabase-server', () => ({
  createServerClient: () => {
    const query = {
      select: () => query,
      order: () => query,
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(response).then(resolve),
    };
    return { from: () => query };
  },
}));

const notifyServerError = vi.fn();
vi.mock('@/lib/notify', () => ({ notifyServerError }));

const ROWS = [
  { id: 901, slug: 'a', category: 'x' },
  { id: 902, slug: 'b', category: 'y' },
];
const OUTAGE = { data: null, error: { message: 'database is down' } };

async function loadData() {
  vi.resetModules();
  return import('@/lib/data');
}

beforeEach(() => {
  stored.length = 0;
  cacheOptions.length = 0;
  notifyServerError.mockClear();
  response = { data: ROWS, error: null };
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('with the database up', () => {
  it('returns its rows, filtered by category', async () => {
    const { getProjects } = await loadData();
    expect(await getProjects()).toEqual(ROWS);
    expect(await getProjects('y')).toEqual([ROWS[1]]);
  });

  it('returns null for a slug that does not exist', async () => {
    const { getProjectBySlug } = await loadData();
    expect(await getProjectBySlug('b')).toEqual(ROWS[1]);
    expect(await getProjectBySlug('missing')).toBeNull();
  });

  it('gives every table its own cache key and tag', async () => {
    await loadData();
    expect(new Set(cacheOptions.map((o) => o.keys?.join())).size).toBe(cacheOptions.length);
    expect(cacheOptions.map((o) => o.tags?.[0]).sort()).toEqual(
      ['design', 'maintenance', 'partners', 'projects', 'services', 'testimonials'],
    );
  });
});

describe('with the database down', () => {
  it('serves the seed but never caches it', async () => {
    response = OUTAGE;
    const { getProjects } = await loadData();
    const rows = await getProjects();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows).not.toEqual(ROWS);
    expect(stored).toEqual([]);
    expect(notifyServerError).toHaveBeenCalledWith('база: projects', OUTAGE.error);
  });

  it('prefers the last good rows to the seed', async () => {
    const { getProjects } = await loadData();
    await getProjects();
    response = OUTAGE;
    expect(await getProjects()).toEqual(ROWS);
  });

  it('throws for a slug the seed lacks instead of answering 404', async () => {
    response = OUTAGE;
    const { getProjectBySlug, getDesignProjectById } = await loadData();
    await expect(getProjectBySlug('only-in-database')).rejects.toBe(OUTAGE.error);
    await expect(getDesignProjectById(100500)).rejects.toBe(OUTAGE.error);
  });

  it('counts an empty registry as a failure, but not an empty list of letters', async () => {
    const { getProjects, getTestimonials } = await loadData();
    await getProjects();
    response = { data: [], error: null };
    expect(await getProjects()).toEqual(ROWS);
    expect(notifyServerError).toHaveBeenCalledWith('база: projects', expect.any(Error));
    expect(await getTestimonials()).toEqual([]);
  });

  it('never shows the seed on the live site or in its build, unless ALLOW_SEED=1', async () => {
    response = OUTAGE;
    vi.stubEnv('NODE_ENV', 'production');
    const { getProjects } = await loadData();
    await expect(getProjects()).rejects.toBe(OUTAGE.error);
    vi.stubEnv('ALLOW_SEED', '1');
    expect((await getProjects()).length).toBeGreaterThan(0);
  });
});

describe('without Supabase', () => {
  it('serves the seed, a build included', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NODE_ENV', 'production');
    const { getProjects, getProjectBySlug, getServices } = await loadData();
    const rows = await getProjects();
    expect(rows.length).toBeGreaterThan(0);
    expect(await getProjectBySlug(rows[0].slug)).toEqual(rows[0]);
    expect(await getProjectBySlug('missing')).toBeNull();
    expect((await getServices('design')).every((s) => s.direction === 'design')).toBe(true);
    expect(notifyServerError).not.toHaveBeenCalled();
  });
});
