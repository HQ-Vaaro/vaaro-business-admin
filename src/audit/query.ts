// Pure helpers for the audit viewer: IST time, filter <-> query mapping, action words, links.
import type { AuditFilter } from "../admin-client";
import { audit } from "../strings/audit";

export const PAGE_SIZE = 25;
const IST_MS = 5.5 * 3600_000; // India has no daylight saving; fixed +05:30

const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});
/** "15 Dec 2026, 00:15 IST" for any instant. rule: Global Constraints (IST for every timestamp) */
export const formatIst = (iso: string | number | Date): string => `${fmt.format(new Date(iso)).replace(" at ", ", ")} IST`;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** The instant an IST calendar day starts (as ISO UTC), or null when the text is not a real date. */
export function istDayStart(day: string, plusDays = 0): string | null {
  const m = DAY.exec(day);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d + plusDays);
  const back = new Date(Date.UTC(y, mo - 1, d));
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null; // e.g. 2026-02-31
  return new Date(t - IST_MS).toISOString();
}

/** Monday of the IST week containing `now`, as YYYY-MM-DD. */
export function istWeekStart(now: number): string {
  const ist = new Date(now + IST_MS);
  const back = (ist.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - back)).toISOString().slice(0, 10);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export type Filters = { actor: string; action: string; target: string; from: string; to: string };
export type Parsed = { filters: Filters; cursors: number[]; warnings: ("badActor" | "badDate")[] };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

/** Reads the URL. Bad values are dropped with a warning, never sent to the database. */
export function parseParams(sp: Record<string, string | string[] | undefined>): Parsed {
  const warnings: Parsed["warnings"] = [];
  let actor = one(sp.actor);
  if (actor && !isUuid(actor)) { warnings.push("badActor"); actor = ""; }
  let from = one(sp.from), to = one(sp.to);
  if (from && !istDayStart(from)) { warnings.push("badDate"); from = ""; }
  if (to && !istDayStart(to)) { if (!warnings.includes("badDate")) warnings.push("badDate"); to = ""; }
  const cursors = one(sp.c).split(",").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  return { filters: { actor, action: one(sp.action), target: one(sp.target), from, to }, cursors, warnings };
}

/** Filters are combined with AND by the server. The "to" day is inclusive, so the query ends at the next IST midnight. */
export function toAuditFilter(f: Filters, cursors: number[]): AuditFilter {
  return {
    actorId: f.actor || null, action: f.action || null, targetTable: f.target || null,
    from: f.from ? istDayStart(f.from) : null, to: f.to ? istDayStart(f.to, 1) : null,
    after: cursors.at(-1) ?? null, limit: PAGE_SIZE + 1, // one extra row tells us whether a next page exists
  };
}

/** Query string for a page link; `c` is the stack of cursors, so Previous is just the stack minus its last entry. */
export function pageHref(f: Filters, cursors: number[]): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
  if (cursors.length) p.set("c", cursors.join(","));
  const s = p.toString();
  return s ? `/audit?${s}` : "/audit";
}

export const actionWords = (action: string) => audit.actions[action] ?? action;

/** Link to the page that shows the target, only for a real id of a salon or customer. */
export function targetHref(table: string | null, id: string | null, action: string): string | null {
  if (!table || !id || !isUuid(id)) return null;
  if (table === "salons") return `/salons/${id}`;
  if (table === "profiles" && action !== "admin_role_changed") return `/customers/${id}`; // that action targets an admin profile
  return null;
}
