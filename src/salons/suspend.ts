// Kept apart from format.ts: the suspend dialog runs in the browser (TE-06).
/** A-038 → A-039: Suspend turns on with a reason, a note and a six-digit authenticator code (PR-20). */
export function suspendReady(o: { code: string | null; note: string; otp: string }): boolean {
  return !!o.code && o.note.trim().length > 0 && /^\d{6}$/.test(o.otp.replace(/\s/g, ""));
}
