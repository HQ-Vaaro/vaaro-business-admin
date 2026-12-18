// A-018 queue: filters run on the loaded page (at most 50 rows, the database's limit); the order stays the database's (oldest first).
export type QueueTab = "all" | "overdue" | "resubmitted" | "mine";
export type Docs = "complete" | "new_proof" | "missing";
type Row = { name: string; owner_name: string | null; area: string; type: string; overdue: boolean; resubmission: boolean; has_front_photo: boolean; proof_types: string[]; locked_by_id: string | null };
export type QueueFilter = { tab: QueueTab; q?: string; area?: string; type?: string; docs?: Docs };

const TABS: QueueTab[] = ["all", "overdue", "resubmitted", "mine"];
const DOCS: Docs[] = ["complete", "new_proof", "missing"];

export const docsOf = (r: Pick<Row, "resubmission" | "has_front_photo" | "proof_types">): Docs =>
  !r.has_front_photo || r.proof_types.length === 0 ? "missing" : r.resubmission ? "new_proof" : "complete";

export const tabCounts = (rows: Row[], me: string) => ({
  all: rows.length, overdue: rows.filter((r) => r.overdue).length, resubmitted: rows.filter((r) => r.resubmission).length,
  mine: rows.filter((r) => r.locked_by_id === me).length, // rule: PR-28 the review lock I hold
});

const inTab = (r: Row, tab: QueueTab, me?: string) =>
  tab === "all" || (tab === "overdue" ? r.overdue : tab === "resubmitted" ? r.resubmission : r.locked_by_id === me);

export function filterQueue<T extends Row>(rows: T[], f: QueueFilter, me?: string): T[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((r) =>
    inTab(r, f.tab, me)
    && (!q || r.name.toLowerCase().includes(q) || (r.owner_name ?? "").toLowerCase().includes(q))
    && (!f.area || r.area === f.area) && (!f.type || r.type === f.type) && (!f.docs || docsOf(r) === f.docs));
}

/** A saved view is a filter; it lives in the URL so the sidebar links open it. Unknown values are dropped. */
export function viewParams(f: QueueFilter): Record<string, string> {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v === "string" && v.trim() !== "")) as Record<string, string>;
}
export function filterFromParams(p: URLSearchParams): QueueFilter {
  const tab = p.get("tab") as QueueTab;
  const docs = p.get("docs") as Docs;
  const f: QueueFilter = { tab: TABS.includes(tab) ? tab : "all" };
  for (const k of ["q", "area", "type"] as const) { const v = p.get(k)?.slice(0, 80); if (v) f[k] = v; }
  if (DOCS.includes(docs)) f.docs = docs;
  return f;
}
