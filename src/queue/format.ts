import { queue } from "../strings/queue";
import type { ReviewQueueRow } from "../admin-client";
import { duration } from "../dashboard/week";

export const PAGE_SIZE = 25; // TE-06: every list is 25 rows

/** As drawn on A-011 and A-018: "55 min", "8 h 00 min", "1 d 1 h" (working hours from the database). */
export const waitingLabel = (hours: number) => duration(hours * 60);
export const typeLabel = (t: string) => queue.types[t] ?? t;

/** IST for every timestamp shown (Phase 1c constraint). */
export function formatIst(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) + " IST";
}

/** Keyset cursor for the "Next" link: only when the page came back full. */
export const nextCursor = (rows: ReviewQueueRow[]): string | null => (rows.length >= PAGE_SIZE ? rows[rows.length - 1]!.submitted_at : null);

/** Salon statuses the decision bar offers: pending is decided, a live/paused/approved salon can be suspended. */
export function decisionMode(status: string): "review" | "suspend" | "unsuspend" | "none" {
  if (status === "pending") return "review";
  if (status === "suspended") return "unsuspend";
  if (["live", "paused", "approved"].includes(status)) return "suspend";
  return "none";
}

/** Only these cursor values reach the database; anything else is ignored rather than raised. */
export const cleanCursor = (v: string | string[] | undefined): string | null =>
  typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null;
