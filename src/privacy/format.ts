import type { DpdpRow } from "../admin-client";
import { privacy as t } from "../strings/privacy";

export const PAGE_SIZE = 25; // TE-06
export const STATUS_FILTERS = ["open", "done", "rejected"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];
/** `open` means open + in progress, which is the server default (null). */
export const filterToStatus = (f: StatusFilter) => (f === "open" ? null : f);
export const cleanFilter = (v: string | string[] | undefined): StatusFilter => (STATUS_FILTERS as readonly string[]).includes(v as string) ? (v as StatusFilter) : "open";
export const cleanId = (v: string | string[] | undefined): string | null =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null;

const RESOLVE_HOURS = 7 * 24; // rule: DPDP-09 (the server decides the state; this only words the time left)

/** SLA chip text. The state comes from the database (DPDP-09); only the count of days is worded here. */
export function slaLabel(r: Pick<DpdpRow, "due_state" | "age_hours">): string {
  if (r.due_state === "closed") return t.sla.closed;
  if (r.due_state === "overdue") return t.sla.overdue(Math.max(1, Math.floor((r.age_hours - RESOLVE_HOURS) / 24)));
  const left = Math.max(0, RESOLVE_HOURS - r.age_hours);
  return left < 24 ? t.sla.dueInHours(Math.max(1, left)) : t.sla.dueIn(Math.ceil(left / 24));
}

export type PrivacyAction = "start" | "requestApproval" | "approve" | "execute" | "export" | "done" | "reject";

/** Which buttons a role sees. The database refuses anything else regardless. */
export function actionsFor(r: Pick<DpdpRow, "kind" | "status" | "erasure_approved" | "erased">, role: string): PrivacyAction[] {
  if (r.status === "done" || r.status === "rejected") return [];
  const out: PrivacyAction[] = [];
  const live = !r.erased; // an already-erased person has nothing to approve, execute or export
  if (r.kind === "erasure" && live) {
    if (r.status === "open" && !r.erasure_approved) out.push("requestApproval");
    if (!r.erasure_approved && role === "super_admin") out.push("approve");
    if (r.erasure_approved) out.push("execute");
  } else {
    if (r.status === "open") out.push("start");
    if (r.kind === "access" && live) out.push("export");
    if (r.status === "in_progress" && r.kind !== "erasure") out.push("done");
  }
  out.push("reject");
  return out;
}
