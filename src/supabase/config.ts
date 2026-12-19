export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "anon-key-placeholder"; // public anon key only; never a service key (SEC-12)
/** TE-19: session cookies are sent only over HTTPS (localhost counts as secure in browsers) and stay SameSite=Lax. */
export const COOKIE_OPTIONS = { secure: true, sameSite: "lax" } as const;
export const TIMEOUT_MS = 15_000; // rule: TE-06

/** Every request gets a 15 s timeout (same helper as apps/web). */
export const timedFetch: typeof fetch = (input, init) => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  init?.signal?.addEventListener("abort", () => ctl.abort());
  return fetch(input, { ...init, signal: ctl.signal }).finally(() => clearTimeout(timer));
};
