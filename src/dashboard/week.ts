// Dashboard helpers for the approved Admin v2 design (A-011, A-012, A-014). Pure functions, tested in week.test.ts.

const IST_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export type Week = { start: string; end: string; label: string };

/** rule: PR-24 the IST week runs Monday to Sunday; the dashboard reports the last full one. */
export function lastFullWeek(nowMs: number): Week {
  const ist = nowMs + IST_MS;
  const today = Math.floor(ist / DAY_MS) * DAY_MS; // IST midnight, as a UTC-based date
  const dow = (new Date(today).getUTCDay() + 6) % 7; // Monday = 0
  const start = today - (dow + 7) * DAY_MS;
  const end = start + 6 * DAY_MS;
  const s = new Date(start), e = new Date(end);
  const sm = MONTHS[s.getUTCMonth()], em = MONTHS[e.getUTCMonth()];
  const label = sm === em
    ? `Mon ${s.getUTCDate()} to Sun ${e.getUTCDate()} ${em} ${e.getUTCFullYear()}`
    : `Mon ${s.getUTCDate()} ${sm} to Sun ${e.getUTCDate()} ${em} ${e.getUTCFullYear()}`;
  return { start: iso(start), end: iso(end), label };
}

type Day = { day: string; marketplace: number; own_channel: number; walk_in: number; phone: number };
/** BK-01: bookings in the week by the source fixed at creation. */
export function weekBookings(days: Day[], w: Pick<Week, "start" | "end">) {
  const t = { total: 0, marketplace: 0, own_channel: 0, walk_in: 0, phone: 0 };
  for (const d of days) {
    if (d.day < w.start || d.day > w.end) continue;
    t.marketplace += d.marketplace; t.own_channel += d.own_channel; t.walk_in += d.walk_in; t.phone += d.phone;
  }
  t.total = t.marketplace + t.own_channel + t.walk_in + t.phone;
  return t;
}

/** PR-22 flagged ratings come one row per rating; the dashboard lists each salon once with its average, lowest first. */
export function flaggedSalons(rows: { salon_id: string; salon_name: string; avg_stars: number }[]) {
  const m = new Map<string, { id: string; name: string; average: number }>();
  for (const r of rows) if (!m.has(r.salon_id)) m.set(r.salon_id, { id: r.salon_id, name: r.salon_name, average: r.avg_stars });
  return [...m.values()].sort((a, b) => a.average - b.average);
}

/** WhatsApp templates still waiting for Meta: one row per template and language (BR-06). */
export function templatesWaiting(rows: { key: string; language: string; meta_status: string }[]) {
  const waiting = rows.filter((r) => r.meta_status === "pending");
  return { templates: new Set(waiting.map((r) => r.key)).size, messages: waiting.length, total: rows.length };
}

/** Y scale for the weekly chart: up to the next 10, ticks every 10. */
export function chartScale(values: number[]) {
  const max = Math.max(10, Math.ceil(Math.max(0, ...values) / 10) * 10);
  return { max, ticks: Array.from({ length: max / 10 + 1 }, (_, i) => i * 10) };
}

/** Table column "Against plan" in words (WCAG 1.4.1). */
export function againstPlan(active: number, plan: number | null): string {
  if (plan == null) return "–";
  const d = active - plan;
  return d === 0 ? "on plan" : d < 0 ? `${-d} behind` : `${d} ahead`;
}
