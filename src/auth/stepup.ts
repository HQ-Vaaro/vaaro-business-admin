const needsStepup = (r: unknown) => typeof r === "object" && r !== null && (r as { error?: unknown }).error === "needs_stepup";

/** Run an admin action; if the server says `needs_stepup`, ask for a TOTP code (ask → true when verified) and retry once. */
export async function withStepUp<T>(act: () => Promise<T>, ask: () => Promise<boolean>): Promise<T> {
  const first = await act();
  if (!needsStepup(first) || !(await ask())) return first;
  return act();
}
