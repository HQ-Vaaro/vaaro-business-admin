// A-018 queue: filters run on the loaded page (at most 50 rows, the database's limit); the order stays the database's (oldest first).
export type QueueTab = "all" | "overdue" | "resubmitted";
export type Docs = "complete" | "new_proof" | "missing";
type Row = { name: string; owner_name: string | null; area: string; type: string; overdue: boolean; resubmission: boolean; has_front_photo: boolean; proof_types: string[] };
export type QueueFilter = { tab: QueueTab; q?: string; area?: string; type?: string; docs?: Docs };

export const docsOf = (r: Pick<Row, "resubmission" | "has_front_photo" | "proof_types">): Docs =>
  !r.has_front_photo || r.proof_types.length === 0 ? "missing" : r.resubmission ? "new_proof" : "complete";

export const tabCounts = (rows: Row[]) => ({ all: rows.length, overdue: rows.filter((r) => r.overdue).length, resubmitted: rows.filter((r) => r.resubmission).length });

export function filterQueue<T extends Row>(rows: T[], f: QueueFilter): T[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((r) =>
    (f.tab === "all" || (f.tab === "overdue" ? r.overdue : r.resubmission))
    && (!q || r.name.toLowerCase().includes(q) || (r.owner_name ?? "").toLowerCase().includes(q))
    && (!f.area || r.area === f.area) && (!f.type || r.type === f.type) && (!f.docs || docsOf(r) === f.docs));
}
