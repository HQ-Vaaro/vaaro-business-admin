import type { AdminMe } from "../admin-client";
export type { AdminMe };

export type GateInput = { user: boolean; aal: "aal1" | "aal2" | null; me: AdminMe | null };
export type GateResult = { to: "/login" | "/mfa" | "/no-access" | "/change-password" } | { ok: AdminMe };

/**
 * One decision for every admin page. The database is the real control (is_admin: aal2 + email provider + role + active);
 * this only picks the right screen. rule: AUTH-09, AUTH-10
 */
export function gateDecision({ user, aal, me }: GateInput): GateResult {
  if (!user) return { to: "/login" };
  if (aal !== "aal2") return { to: "/mfa" };
  if (!me) return { to: "/no-access" };
  return me.must_change_password ? { to: "/change-password" } : { ok: me }; // rule: TE-19 temporary password is changed at first login
}

export const hasAny = (caps: string[], anyOf: string[]) => anyOf.some((c) => caps.includes(c));

/** Whole minutes (rounded up) the second factor stays fresh, or null when it is not fresh. */
export function minutesLeft(until: string | null, now: number): number | null {
  if (!until) return null;
  const ms = Date.parse(until) - now;
  return ms > 0 ? Math.ceil(ms / 60_000) : null;
}
