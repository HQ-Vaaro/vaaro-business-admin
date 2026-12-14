/** What `admin_me()` returns (typed locally until the lead regenerates types in Task 6). */
export type AdminMe = { id: string; name: string | null; role: string; capabilities: string[]; fresh_mfa_until: string | null };

export type GateInput = { user: boolean; aal: "aal1" | "aal2" | null; me: AdminMe | null };
export type GateResult = { to: "/login" | "/mfa" | "/no-access" } | { ok: AdminMe };

/**
 * One decision for every admin page. The database is the real control (is_admin: aal2 + Google + role);
 * this only picks the right screen. rule: AUTH-09, AUTH-10
 */
export function gateDecision({ user, aal, me }: GateInput): GateResult {
  if (!user) return { to: "/login" };
  if (aal !== "aal2") return { to: "/mfa" };
  return me ? { ok: me } : { to: "/no-access" };
}

export const hasAny = (caps: string[], anyOf: string[]) => anyOf.some((c) => caps.includes(c));

/** Whole minutes (rounded up) the second factor stays fresh, or null when it is not fresh. */
export function minutesLeft(until: string | null, now: number): number | null {
  if (!until) return null;
  const ms = Date.parse(until) - now;
  return ms > 0 ? Math.ceil(ms / 60_000) : null;
}
