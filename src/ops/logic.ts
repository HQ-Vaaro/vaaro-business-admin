import type { TemplateRow } from "../admin-client";

/** The server repeats one blocked count on every non-approved language row of a key, so count each key once. */
export function blockedTotal(rows: Pick<TemplateRow, "key" | "blocked_messages">[]): number {
  const perKey = new Map<string, number>();
  for (const r of rows) perKey.set(r.key, Math.max(perKey.get(r.key) ?? 0, r.blocked_messages));
  return [...perKey.values()].reduce((a, b) => a + b, 0);
}

/** Matrix rows: one per key with a status per language and the key's blocked count. */
export function matrix(rows: TemplateRow[]) {
  const byKey = new Map<string, { key: string; blocked: number; status: Record<string, TemplateRow> }>();
  for (const r of rows) {
    const m = byKey.get(r.key) ?? { key: r.key, blocked: 0, status: {} };
    m.blocked = Math.max(m.blocked, r.blocked_messages);
    m.status[r.language] = r;
    byKey.set(r.key, m);
  }
  return [...byKey.values()];
}
