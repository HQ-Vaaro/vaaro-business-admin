import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_OPTIONS, SUPABASE_ANON_KEY, SUPABASE_URL, timedFetch } from "./src/supabase/config";

const PUBLIC = ["/login"];
const isAuthCookie = (name: string) => /^sb-.+-auth-token/.test(name);

// Refreshes the session cookie on each request and sends signed-out visitors to /login (an optimistic check;
// every page still asks the database through requireAdmin). A cookie that no longer works means the session ended.
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { fetch: timedFetch },
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getClaims();
  if (data?.claims || PUBLIC.includes(req.nextUrl.pathname)) return res;

  const stale = req.cookies.getAll().filter((c) => isAuthCookie(c.name));
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  // A session that ended shows A-009 (not an error) and remembers the page, so signing in again returns there. Checked again by safeNext on use.
  const back = req.method === "GET" && req.nextUrl.pathname !== "/" ? `&next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}` : "";
  url.search = stale.length ? `?expired=1${back}` : "";
  const redirect = NextResponse.redirect(url);
  redirect.headers.set("Cache-Control", "no-store"); // next.config headers do not reach proxy responses
  stale.forEach((c) => redirect.cookies.delete(c.name));
  return redirect;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
