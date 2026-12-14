import type { SupabaseClient } from "@supabase/supabase-js";

/** Challenge + verify a 6-digit code on a verified TOTP factor. Returns true when the code was right. */
export async function verifyCode(sb: SupabaseClient, factorId: string, code: string): Promise<boolean> {
  const ch = await sb.auth.mfa.challenge({ factorId });
  if (ch.error) throw ch.error;
  const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code });
  return !v.error;
}

/** The admin's verified TOTP factor id, or null when they still have to enrol. */
export async function verifiedFactor(sb: SupabaseClient): Promise<string | null> {
  const { data, error } = await sb.auth.mfa.listFactors();
  if (error) throw error;
  return data.totp[0]?.id ?? null; // `totp` lists verified factors only
}
