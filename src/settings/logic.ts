import type { SettingRow } from "../admin-client";
import { areas, dialog as d, settings as t } from "../strings/settings";
import { shell } from "../strings/shell";

export type Row = SettingRow;
type Json = Row["value"];

/** Area shown on the page, by key (display grouping only; the rule ID is on every row). */
export function areaOf(key: string): (typeof areas)[number] {
  if (/^(otp_)/.test(key)) return "OTP and sign-in";
  if (/^salon_video_/.test(key)) return "Media";
  if (/^fee_/.test(key)) return "Shadow fee (analysis only)";
  if (/^(admin_|approval_)/.test(key)) return "Admin security";
  if (/^queue_/.test(key)) return "Queue";
  if (/^(late_|request_|reminder_|cancel_|no_show_|booking_|reverify_|new_customer_|max_proposals_)/.test(key)) return "Booking";
  return "Other";
}

export function groupRows(rows: Row[]): [string, Row[]][] {
  return areas.map((a) => [a, rows.filter((r) => areaOf(r.key) === a)] as [string, Row[]]).filter(([, r]) => r.length > 0);
}

export function formatValue(r: Pick<Row, "kind" | "unit">, v: Json): string {
  if (r.kind === "bool") return v === true ? t.yes : t.no;
  const s = String(v);
  return r.unit ? `${s} ${r.unit}` : s;
}

const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : (a[0] ?? ""));
export const readOnlyReason = (r: Pick<Row, "editable_by">) => t.readOnlyReason(list(r.editable_by.map((x) => shell.roles[x] ?? x)));

/** Same rules as the database (admin_set_setting): the server checks again. rule: ADM-05 */
export function validateInput(r: Row, raw: string): { value: number | boolean | string } | { error: string } {
  const s = raw.trim();
  let value: number | boolean | string;
  if (r.kind === "int" || r.kind === "numeric") {
    const ok = r.kind === "int" ? /^-?\d{1,15}$/.test(s) : s !== "" && Number.isFinite(Number(s)) && !/e/i.test(s);
    const n = Number(s);
    if (!ok || n < r.min_value || n > r.max_value) {
      return { error: (r.kind === "int" ? d.intRange : d.numRange)(r.min_value, r.max_value, r.unit) };
    }
    value = n;
  } else if (r.kind === "bool") {
    if (s !== "true" && s !== "false") return { error: d.chooseBool };
    value = s === "true";
  } else {
    if (!s) return { error: d.textRequired };
    if (r.allowed && !r.allowed.includes(s)) return { error: d.oneOf(r.allowed) };
    value = s;
  }
  return value === r.value ? { error: d.unchanged } : { value };
}
