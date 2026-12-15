/** Helpers for the Dashboard: every tile is optional because each role sees different data. */

/** Run a read; a refusal or outage becomes null so one tile never blanks the page. */
export async function safe<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch {
    return null;
  }
}

/** A list read with a page limit: "100+" when the page came back full, so the tile never claims an exact total it does not know. */
export function countLabel(n: number | null, limit: number): string {
  if (n === null) return "–";
  return n >= limit ? `${limit}+` : String(n);
}

/** The settings row for a rule (e.g. PR-03 pilot goal) as a number, or null when absent. rule: ADM-05 values come from settings. */
export function ruleNumber(rows: { rule_id: string; value: unknown }[] | null, ruleId: string): number | null {
  const v = rows?.find((r) => r.rule_id === ruleId)?.value;
  return typeof v === "number" ? v : null;
}
