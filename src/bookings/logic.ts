import { bookings } from "../strings/bookings";
import type { BookingRow } from "../admin-client";

export const PAGE_SIZE = 25; // TE-06
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string | undefined | null): s is string => !!s && UUID.test(s);

export type Filters = { q: string; from: string; to: string; status: string; salon: string; after: string };

/** Query-string values come from the address bar: keep only what the server would accept, blank the rest. */
export function cleanFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const q = one("q").toLowerCase();
  const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
  const after = one("after");
  return {
    q: /^[0-9a-f-]{8,36}$/.test(q) ? q : "",
    from: date(one("from")), to: date(one("to")),
    status: one("status") in bookings.statuses ? one("status") : "",
    salon: isUuid(one("salon")) ? one("salon") : "",
    after: Number.isNaN(Date.parse(after)) ? "" : after,
  };
}

/** Cursor for the Next link: only when the page came back full. */
export const nextAfter = (rows: Pick<BookingRow, "slot_start">[]): string | null => (rows.length >= PAGE_SIZE ? rows[rows.length - 1]!.slot_start : null);

/** Link that keeps the active filters and moves the cursor. */
export function pageHref(f: Filters, after: string): string {
  const p = new URLSearchParams();
  for (const k of ["q", "from", "to", "status", "salon"] as const) if (f[k]) p.set(k, f[k]);
  p.set("after", after);
  return `/bookings?${p}`;
}

export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
