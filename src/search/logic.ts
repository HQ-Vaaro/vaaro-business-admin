import { AdminError } from "../admin-client";
import { withStepUp } from "../auth/stepup";
import { search } from "../strings/search";

/** DA-03: a reveal reason is 10 to 500 characters (the server checks again). Returns an error message or null. */
export function revealReasonError(r: string): string | null {
  const n = r.trim().length;
  return n < 10 ? search.errors.reasonShort! : n > 500 ? search.errors.reasonLong! : null;
}
/** admin_customer_detail needs a reason of 1 to 500 characters. */
export function detailReasonError(r: string): string | null {
  const n = r.trim().length;
  return n === 0 ? search.errors.reasonEmpty! : n > 500 ? search.errors.reasonLong! : null;
}

/** Plain-language message for any thrown value; never shows server text. */
export function messageFor(e: unknown): string {
  const code = e instanceof AdminError ? e.code : "unknown";
  return search.errors[code] ?? search.errors.unknown!;
}

/** "14:02" in India time, whatever the browser's zone. */
export const istTime = (d: Date) => d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });

/** Adapts a wrapper that throws AdminError("needs_stepup") to withStepUp's `{ error }` convention and back. */
export async function stepUpped<T>(act: () => Promise<T>, ask: () => Promise<boolean>): Promise<T> {
  const r = await withStepUp(async () => {
    try { return { ok: await act() }; } catch (e) {
      if (e instanceof AdminError && e.code === "needs_stepup") return { error: "needs_stepup" as const };
      throw e;
    }
  }, ask);
  if ("ok" in r) return r.ok as T;
  throw new AdminError("needs_stepup");
}
