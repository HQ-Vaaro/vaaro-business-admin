import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "../../../src/supabase/server";

// Google sends the admin back here with a one-time code (PKCE). A refusal by the sign-up hook arrives as ?error=…
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const fail = () => NextResponse.redirect(new URL("/login?error=1", req.url));
  if (!code) return fail();
  const { error } = await (await serverClient()).auth.exchangeCodeForSession(code);
  return error ? fail() : NextResponse.redirect(new URL("/", req.url));
}
