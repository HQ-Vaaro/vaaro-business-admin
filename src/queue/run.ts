import { AdminError } from "../admin-client";
import { errors } from "../strings/dialogs";

/** Run an action; on `needs_stepup` ask for a TOTP code (ask → true when verified) and retry once. The wrappers throw, so this differs from withStepUp. */
export async function runWithStepUp<T>(act: () => Promise<T>, ask: () => Promise<boolean>): Promise<T> {
  try {
    return await act();
  } catch (e) {
    if (e instanceof AdminError && e.code === "needs_stepup" && (await ask())) return act();
    throw e;
  }
}

export const errorText = (e: unknown): string => errors[e instanceof AdminError ? e.code : "unknown"];
/** After these the page is stale: reload it. */
export const isStale = (e: unknown) => e instanceof AdminError && (e.code === "already_reviewed" || e.code === "conflict" || e.code === "review_locked");
