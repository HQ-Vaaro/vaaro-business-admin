import type { SupabaseClient } from "@supabase/supabase-js";
import { mfaFailed, type AdminClient } from "../admin-client";

export type CodeOutcome = { result: "ok" | "wrong" | "locked"; until: string | null };

/** Challenge + verify a 6-digit code on a verified TOTP factor. A wrong code is counted by the database, which locks the
 *  account after admin_mfa_max_tries (A-004, A-008). Auth's own rate limit (HTTP 429) also reads as locked. rule: PR-30 */
export async function checkCode(sb: AdminClient, factorId: string, code: string): Promise<CodeOutcome> {
  const ch = await sb.auth.mfa.challenge({ factorId });
  if (ch.error) {
    if (ch.error.status === 429) return { result: "locked", until: null };
    throw ch.error;
  }
  const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code });
  if (!v.error) return { result: "ok", until: null };
  if (v.error.status === 429) return { result: "locked", until: null };
  const lock = await mfaFailed(sb);
  return { result: lock.locked ? "locked" : "wrong", until: lock.locked_until };
}

/** True when the code was right (step-up dialog). */
export const verifyCode = async (sb: AdminClient, factorId: string, code: string) => (await checkCode(sb, factorId, code)).result === "ok";

/** The admin's verified TOTP factor id, or null when they still have to enrol. */
export async function verifiedFactor(sb: SupabaseClient): Promise<string | null> {
  const { data, error } = await sb.auth.mfa.listFactors();
  if (error) throw error;
  return data.totp[0]?.id ?? null; // `totp` lists verified factors only
}
