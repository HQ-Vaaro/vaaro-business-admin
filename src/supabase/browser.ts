import type { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../db/database.types";

type Real = ReturnType<typeof createBrowserClient<Database>>;
let real: Promise<Real> | undefined;
const load = () =>
  (real ??= Promise.all([import("@supabase/ssr"), import("./config")]).then(([{ createBrowserClient }, { SUPABASE_URL, SUPABASE_ANON_KEY, timedFetch, COOKIE_OPTIONS }]) =>
    createBrowserClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: timedFetch }, cookieOptions: COOKIE_OPTIONS })));

// A property path that resolves only when it is called. supabase-js is ~70 KB gzip and nothing needs it
// before a click or a submit, so it loads then, as its own chunk, instead of in every page's first load (TE-06).
// shortcut: every call is async (all current call sites await); a sync use such as `client.auth.x` without a call returns this proxy.
const lazy = (path: string[]): unknown =>
  new Proxy(function () {}, {
    get: (_t, key) => (key === "then" ? undefined : lazy([...path, String(key)])),
    apply: async (_t, _this, args) => {
      let owner: unknown = await load();
      for (const k of path.slice(0, -1)) owner = (owner as Record<string, unknown>)[k];
      const fn = (owner as Record<string, unknown>)[path[path.length - 1]!] as (...a: unknown[]) => unknown;
      return fn.apply(owner, args);
    },
  });

export const browserClient = (): Real => lazy([]) as Real;
