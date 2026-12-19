// Salons (A-033..A-040) helpers, server side except toCsv (Export list). suspendReady lives in suspend.ts so the salon page bundle stays small (TE-06).
import type { SalonTab } from "../admin-client";

const TABS: SalonTab[] = ["all", "live", "flagged", "suspended", "waiting", "needs_fix"];
const TYPES = ["barber", "parlour", "unisex"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ListState = { tab: SalonTab; q: string; type: string | null; area: string | null; after: { name: string; id: string } | null };
type Sp = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Only known values reach the database; anything else falls back rather than raising. */
export function parseList(sp: Sp): ListState {
  const tab = one(sp.tab) as SalonTab;
  const type = one(sp.type);
  const area = one(sp.area).trim().slice(0, 80);
  const an = one(sp.an), ai = one(sp.ai);
  return {
    tab: TABS.includes(tab) ? tab : "all",
    q: one(sp.q).trim().slice(0, 80),
    type: TYPES.includes(type) ? type : null,
    area: area || null,
    after: an && UUID.test(ai) ? { name: an, id: ai } : null,
  };
}

export function listHref(s: ListState): string {
  const p = new URLSearchParams();
  if (s.tab !== "all") p.set("tab", s.tab);
  if (s.q) p.set("q", s.q);
  if (s.type) p.set("type", s.type);
  if (s.area) p.set("area", s.area);
  if (s.after) { p.set("an", s.after.name); p.set("ai", s.after.id); }
  const q = p.toString();
  return q ? `/salons?${q}` : "/salons";
}

const CHIPS: Record<string, { label: string; tone: string }> = {
  live: { label: "Live", tone: "ok" }, suspended: { label: "Suspended", tone: "bad" }, pending: { label: "Waiting", tone: "warn" },
  rejected: { label: "Needs fix", tone: "warn" }, approved: { label: "Approved", tone: "ok" }, paused: { label: "Paused", tone: "" },
};
export const statusChip = (status: string) => CHIPS[status] ?? { label: status, tone: "" };

const IST = 5.5 * 3_600_000;
const dayNo = (ms: number) => Math.floor((ms + IST) / 86_400_000);
const clock = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });
/** "Today 2:26 PM", "Yesterday 8:40 PM", "Tue 8 Dec 12:05 PM" (IST). */
export function whenIst(iso: string | null | undefined, now = Date.now(), withTime = true): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  const diff = dayNo(now) - dayNo(t);
  const day = diff === 0 ? "Today" : diff === 1 ? "Yesterday" : date.format(t).replace(",", "");
  return withTime ? `${day} ${clock.format(t)}` : day;
}


const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ampm = (t: string) => { const [h = 0, m = 0] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
/** "Mon to Sat 10:00 AM to 8:30 PM · Sun closed": Monday first, runs of days with the same hours grouped. */
export function hoursLine(hours: { weekday: number; opens: string; closes: string }[]): string {
  if (hours.length === 0) return "";
  const runs: { days: number[]; text: string }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const h = hours.find((x) => x.weekday === d);
    const text = h ? `${ampm(h.opens)} to ${ampm(h.closes)}` : "closed";
    const last = runs[runs.length - 1];
    if (last && last.text === text) last.days.push(d); else runs.push({ days: [d], text });
  }
  const name = (days: number[]) => days.length === 1 ? DAY[days[0]!] : days.length === 2 ? `${DAY[days[0]!]} and ${DAY[days[1]!]}` : `${DAY[days[0]!]} to ${DAY[days[days.length - 1]!]}`;
  return runs.map((r) => `${name(r.days)} ${r.text}`).join(" · ");
}

/** CSV for Excel: every cell quoted; a cell starting with = + - @ gets a leading ' so a spreadsheet never runs it (names are user-entered). */
export function toCsv(head: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
