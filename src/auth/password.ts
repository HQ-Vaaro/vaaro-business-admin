import { shell } from "../strings/shell";

/** Same rule as the Auth server config (TE-19): 12+ characters, letters and digits. Returns an error text or null. The server stays the real check. */
export function checkNewPassword(a: string, b: string): string | null {
  if (a.length < 12) return shell.password.tooShort;
  if (!/[A-Za-z]/.test(a) || !/[0-9]/.test(a)) return shell.password.needsMix;
  return a === b ? null : shell.password.mismatch;
}
