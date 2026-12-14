// Local-only test harness: Playwright cannot type a real TOTP code from an authenticator app, so it seeds users on the LOCAL Supabase stack,
// enrols TOTP through the API and writes the resulting session cookies into the browser context.
import { createHmac, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { BrowserContext } from "@playwright/test";

/** Throws unless the URL host is exactly localhost or 127.0.0.1 (never a staging or production project). */
export function assertLocal(url: string): void {
  const host = new URL(url).hostname;
  if (host !== "localhost" && host !== "127.0.0.1") throw new Error(`E2E harness refuses a non-local Supabase URL (${host})`);
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** RFC 6238 TOTP, SHA-1, 6 digits, 30 s step. */
export function totp(secret: string, nowMs = Date.now()): string {
  let bits = "";
  for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += B32.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(nowMs / 30_000)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1]! & 0xf;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
}

type Env = { url: string; anon: string; service: string };
let cached: Env | undefined;
/** Local keys come from `supabase status` at run time (or E2E_* variables); the database stack is the one in the main repo (VAARO_BACKEND_DIR, default ../vaaro/tech/backend); nothing is committed. */
export function localEnv(): Env {
  if (cached) return cached;
  const e = process.env;
  if (e.E2E_SUPABASE_URL && e.E2E_SUPABASE_ANON_KEY && e.E2E_SUPABASE_SERVICE_KEY) {
    cached = { url: e.E2E_SUPABASE_URL, anon: e.E2E_SUPABASE_ANON_KEY, service: e.E2E_SUPABASE_SERVICE_KEY };
  } else {
    const out = execFileSync("pnpm", ["dlx", "supabase", "status", "-o", "env", "--workdir", process.env.VAARO_BACKEND_DIR ?? new URL("../../../vaaro/tech/backend", import.meta.url).pathname], { encoding: "utf8" });
    const v = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]+)"?`, "m"))?.[1] ?? "";
    cached = { url: v("API_URL"), anon: v("ANON_KEY"), service: v("SERVICE_ROLE_KEY") };
  }
  assertLocal(cached.url);
  return cached;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the harness client is untyped
type Admin = ReturnType<typeof createClient<any>>;
/** Deletes a test user. Test rows that reference the profile with no cascade are removed first; the database keeps its last super admin
 *  (rule: AUTH-09), so that one user is left behind on purpose and is tolerated: the limit is two and every spec needs at most one more. */
export async function purgeUser(admin: Admin, id: string): Promise<void> {
  // the database refuses to null an erasure approver, so the test request it approved goes with it
  await admin.from("dpdp_requests").delete().eq("erasure_approved_by", id);
  await admin.from("walk_ins").delete().eq("created_by", id);
  const { error } = await retry(() => admin.auth.admin.deleteUser(id));
  if (error && !(await isLastSuper(admin, id))) throw error;
}
async function isLastSuper(admin: Admin, id: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("id").eq("admin_role", "super_admin");
  return data?.length === 1 && data[0]!.id === id;
}

export type Seed = {
  role: "super_admin" | "ops" | "support" | "finance" | null;
  provider?: "email" | "phone"; // default email (TE-19)
  mustChange?: boolean; // temporary password not yet changed (profiles.must_change_password); default false
  aal: "aal1" | "aal2";
  enrolled?: boolean; // aal1 users may still have a verified factor (they are asked to verify); default true for aal2
};

/** The local Auth service now and then answers "timed out, please retry" (504) under load; retry a call a few times. */
async function retry<T extends { error: { name?: string; status?: number } | null }>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    const r = await f();
    if (!r.error || i >= 5 || !(r.error.name === "AuthRetryableFetchError" || r.error.status === 504)) return r;
    await new Promise((res) => setTimeout(res, 2000));
  }
}

/** Creates a user, signs in, optionally enrols + verifies TOTP, and puts the session in `context`. Returns the password, TOTP secret and a cleanup. */
export async function signInAs(context: BrowserContext, seed: Seed, baseURL = "http://localhost:3200") {
  const { url, anon, service } = localEnv();
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const email = `e2e-${randomUUID()}@example.test`;
  const password = randomUUID();
  const provider = seed.provider ?? "email";
  const created = await retry(() => admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { provider, providers: [provider] } }));
  if (created.error) throw created.error;
  const id = created.data.user.id;
  try {
    const prof = await admin.from("profiles").upsert({ id, full_name: `E2E ${seed.role ?? "nobody"}`, admin_role: seed.role, must_change_password: seed.mustChange ?? false });
    if (prof.error) throw prof.error;

    const jar = new Map<string, string>();
    const client = () =>
      createServerClient(url, anon, {
        auth: { persistSession: true, autoRefreshToken: false },
        cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (l) => l.forEach((c) => jar.set(c.name, c.value)) },
      });

    let secret = "";
    const first = client();
    const login = await retry(() => first.auth.signInWithPassword({ email, password }));
    if (login.error) throw login.error;
    if (seed.aal === "aal2" || seed.enrolled) {
      const enrol = await retry(() => first.auth.mfa.enroll({ factorType: "totp" }));
      if (enrol.error) throw enrol.error;
      secret = enrol.data.totp.secret;
      const ch = await retry(() => first.auth.mfa.challenge({ factorId: enrol.data.id }));
      if (ch.error) throw ch.error;
      const ver = await first.auth.mfa.verify({ factorId: enrol.data.id, challengeId: ch.data.id, code: totp(secret) });
      if (ver.error) throw ver.error;
      if (seed.aal === "aal1") {
        // a fresh password sign-in is aal1 again, but the verified factor stays
        jar.clear();
        const again = await client().auth.signInWithPassword({ email, password });
        if (again.error) throw again.error;
      }
    }
    await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: baseURL })));
    return { email, password, secret, userId: id, cleanup: () => purgeUser(admin, id) };
  } catch (e) {
    await purgeUser(admin, id).catch(() => {}); // a half-seeded user (for example a super admin) would block later specs
    throw e;
  }
}
