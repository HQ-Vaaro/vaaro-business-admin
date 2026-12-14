import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "../supabase/server";
import { adminMe, AdminError, type AdminMe } from "../admin-client";
import { gateDecision, hasAny } from "./gate";

/** Gate for every page under (admin): no session → /login, aal1 → /mfa, no admin role → /no-access. */
export const requireAdmin = cache(async (): Promise<AdminMe> => {
  const sb = await serverClient();
  const { data } = await sb.auth.getUser(); // validated against Auth, not just decoded
  const aal = data.user ? ((await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel ?? null) : null;
  let me: AdminMe | null = null;
  if (data.user && aal === "aal2") {
    try {
      me = await adminMe(sb);
    } catch (e) {
      if (!(e instanceof AdminError && e.code === "not_allowed")) throw e; // a real failure, not "no access"
    }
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
