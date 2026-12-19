/** Where to go after signing in again (A-009): a path on this site only, never another site or a sign-in step (open-redirect guard). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || [...next].some((c) => c <= " " || c === "\\")) return "/"; // browsers drop tab/CR/LF, so "/<tab>/evil" would become "//evil"
  const path = next.split(/[?#]/)[0]!;
  return path === "/login" || path === "/mfa" ? "/" : next;
}

/** The one code field accepts a pasted or autofilled code with spaces or dashes (WCAG 3.3.8); the server gets 6 digits. */
export const codeDigits = (raw: string) => raw.replace(/\D/g, "").slice(0, 6);
