import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "../supabase/server";
import { gateDecision, hasAny, type AdminMe } from "./gate";

type Rpc = { rpc(fn: "admin_me"): Promise<{ data: unknown; error: { code?: string; message: string } | null }> };

/** Gate for every page under (admin): no session → /login, aal1 → /mfa, no admin role → /no-access. */
export const requireAdmin = cache(async (): Promise<AdminMe> => {
  const sb = await serverClient();
  const { data } = await sb.auth.getUser(); // validated against Auth, not just decoded
  const aal = data.user ? ((await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel ?? null) : null;
  let me: AdminMe | null = null;
  if (data.user && aal === "aal2") {
    const r = await (sb as unknown as Rpc).rpc("admin_me"); // typed locally until Task 6 regenerates types
    if (r.error && r.error.code !== "42501") throw new Error(r.error.message); // a real failure, not "no access"
    me = r.error ? null : (r.data as AdminMe);
  }
  const d = gateDecision({ user: !!data.user, aal: aal as "aal1" | "aal2" | null, me });
  if ("to" in d) redirect(d.to);
  return d.ok;
});

/** Page-level check: a nav link is never the control, so each page asks too (the database refuses regardless). */
export async function requireCapability(anyOf: string[]): Promise<AdminMe> {
  const me = await requireAdmin();
  if (!hasAny(me.capabilities, anyOf)) redirect("/no-access");
  return me;
}
