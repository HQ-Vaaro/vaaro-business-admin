import type { SupabaseClient } from "@supabase/supabase-js";

export type CodeOutcome = "ok" | "wrong" | "locked";

/** Challenge + verify a 6-digit code on a verified TOTP factor. "locked" when Auth refuses more tries (HTTP 429, TE-19 lock-out, A-008).
 *  shortcut: Auth's rate limit stands in for an account lock until BACKEND-NEEDS N-02 (admin_mfa_lock_status) exists. */
export async function checkCode(sb: SupabaseClient, factorId: string, code: string): Promise<CodeOutcome> {
  const ch = await sb.auth.mfa.challenge({ factorId });
  if (ch.error) {
    if (ch.error.status === 429) return "locked";
    throw ch.error;
  }
  const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code });
  if (!v.error) return "ok";
  return v.error.status === 429 ? "locked" : "wrong";
}

/** True when the code was right (step-up dialog). */
export const verifyCode = async (sb: SupabaseClient, factorId: string, code: string) => (await checkCode(sb, factorId, code)) === "ok";

/** The admin's verified TOTP factor id, or null when they still have to enrol. */
export async function verifiedFactor(sb: SupabaseClient): Promise<string | null> {
  const { data, error } = await sb.auth.mfa.listFactors();
  if (error) throw error;
  return data.totp[0]?.id ?? null; // `totp` lists verified factors only
}
