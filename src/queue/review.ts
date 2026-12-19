// Pure helpers for the review screen (A-024, A-026). Tested in review.test.ts.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // the week reads Monday first (PR-24)

const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** "Mon to Sat, 9:30 AM to 9:00 PM · Sun closed" when the open days are consecutive and share their times; otherwise day by day. */
export function hoursSummary(hours: { weekday: number; opens: string; closes: string }[]): string {
  if (!hours.length) return "Not given";
  const open = ORDER.filter((d) => hours.some((x) => x.weekday === d));
  const closed = ORDER.filter((d) => !open.includes(d)).map((d) => DAYS[d]);
  const span = (x: { opens: string; closes: string }) => `${clock(x.opens)} to ${clock(x.closes)}`;
  const at = (d: number) => hours.find((x) => x.weekday === d)!;
  const same = open.every((d) => span(at(d)) === span(at(open[0]!)));
  const run = open.every((d, i) => i === 0 || ORDER.indexOf(d) === ORDER.indexOf(open[i - 1]!) + 1);
  const days = same && run && open.length > 1 ? `${DAYS[open[0]!]} to ${DAYS[open[open.length - 1]!]}, ${span(at(open[0]!))}`
    : open.map((d) => `${DAYS[d]} ${span(at(d))}`).join(" · ");
  return closed.length ? `${days} · ${closed.join(", ")} closed` : days;
}

/** Where a salon sits in the loaded queue page, with its neighbours for Previous and Next salon. */
export function position(rows: { salon_id: string }[], id: string) {
  const k = rows.findIndex((r) => r.salon_id === id);
  if (k < 0) return null;
  return { i: k + 1, n: rows.length, prev: rows[k - 1]?.salon_id ?? null, next: rows[k + 1]?.salon_id ?? null };
}

/** rule: PR-06 the first `required` checks must all be ticked before Approve turns on. */
export const requiredLeft = (ticked: boolean[], required: number) => ticked.slice(0, required).filter((t) => !t).length + Math.max(0, required - ticked.length);
