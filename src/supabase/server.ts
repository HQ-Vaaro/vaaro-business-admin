import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "../db/database.types";
import { COOKIE_OPTIONS, SUPABASE_ANON_KEY, SUPABASE_URL, timedFetch } from "./config";

/** Server components and route handlers: acts as the signed-in admin through the cookie session. */
export async function serverClient() {
  const jar = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { fetch: timedFetch },
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* called from a Server Component: cookies are read-only there; proxy.ts refreshes the session */
        }
      },
    },
  });
}
