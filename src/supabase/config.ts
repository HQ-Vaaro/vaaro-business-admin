export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "anon-key-placeholder"; // public anon key only; never a service key (SEC-12)
/** Google's `hd` hint only; the Before-User-Created hook is the real control (Task 1). Never hard-coded. */
export const ADMIN_EMAIL_DOMAIN = process.env.NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN ?? "";
export const TIMEOUT_MS = 15_000; // rule: TE-06

/** Every request gets a 15 s timeout (same helper as apps/web). */
export const timedFetch: typeof fetch = (input, init) => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  init?.signal?.addEventListener("abort", () => ctl.abort());
  return fetch(input, { ...init, signal: ctl.signal }).finally(() => clearTimeout(timer));
};
