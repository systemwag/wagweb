import { createClient } from '@supabase/supabase-js';

/** A hanging database must fail like a broken one, not hold the page until the platform kills it. */
const REQUEST_TIMEOUT = 10_000;
/** A photo is megabytes sent to another continent, not a short query. */
const UPLOAD_TIMEOUT = 60_000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const timeout = AbortSignal.timeout(url.includes('/storage/v1/') ? UPLOAD_TIMEOUT : REQUEST_TIMEOUT);
  return fetch(input, {
    ...init,
    signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
};

/**
 * Server-side Supabase client.
 * Use ONLY in Server Components, Route Handlers, and Server Actions.
 * Never import this in Client Components ('use client').
 */
export function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      'Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local'
    );
  }

  return createClient(url, key, {
    auth: {
      // No cookie persistence needed for server-only reads
      persistSession: false,
      autoRefreshToken: false,
    },
    global: { fetch: fetchWithTimeout },
  });
}

/**
 * Privileged Supabase client (service role) for admin mutations — bypasses
 * RLS. No anon-key fallback: RLS leaves anon read-only on every table, so a
 * fallback could never write and would only turn a missing env var into an
 * opaque RLS error. NEVER import from client components.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      'Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local'
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });
}
