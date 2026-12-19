// Salon requests (PR-32, A-128..A-132) helpers, server side. English only.
import type { AskStatus } from "../admin-client";

export const ASK_STATUSES: AskStatus[] = ["new", "contacted", "onboarding", "joined", "opt_out_pending", "not_interested"];
export type AskListState = { status: AskStatus | null; q: string; page: number };
type Sp = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export function parseAsks(sp: Sp): AskListState {
  const status = one(sp.status) as AskStatus;
  const page = one(sp.page);
  return {
    status: ASK_STATUSES.includes(status) ? status : null,
    q: one(sp.q).trim().slice(0, 80),
    page: /^\d{1,4}$/.test(page) && Number(page) > 0 ? Number(page) : 1,
  };
}

export function listHref(s: AskListState): string {
  const p = new URLSearchParams();
  if (s.status) p.set("status", s.status);
  if (s.q) p.set("q", s.q);
  if (s.page > 1) p.set("page", String(s.page));
  const q = p.toString();
  return q ? `/salon-requests?${q}` : "/salon-requests";
}

const CHIPS: Record<AskStatus, { label: string; tone: string; icon: "star" | "user" | "repeat" | "check" | "close" | "pause" }> = {
  new: { label: "New", tone: "warn", icon: "star" },
  contacted: { label: "Contacted", tone: "", icon: "user" },
  onboarding: { label: "Onboarding", tone: "warn", icon: "repeat" },
  joined: { label: "Joined", tone: "ok", icon: "check" },
  opt_out_pending: { label: "Opt-out to confirm", tone: "bad", icon: "pause" }, // rule: PR-32 Q73 the owner paused the link
  not_interested: { label: "Not interested", tone: "", icon: "close" },
};
export const askChip = (s: AskStatus) => CHIPS[s];

const STEP: Record<AskStatus, string> = {
  new: "Visit the salon", contacted: "Follow up with the owner", onboarding: "Helping with sign-up", joined: "In Salon approvals",
  opt_out_pending: "Confirm with the owner", not_interested: "Closed",
};
/** A-128 "Next step": the latest field note, else what the status asks for. */
export function nextStep(r: { status: AskStatus; latest_note: { body: string; created_at?: string } | null }, salonStatus: string | null): string {
  if (r.latest_note) return r.latest_note.body;
  if (r.status === "joined" && salonStatus === "live") return "Live on Vaaro";
  return STEP[r.status];
}

const dm = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
/** "9 Dec" in IST. */
export const shortDay = (iso: string | null | undefined) => (iso ? dm.format(new Date(iso)) : "");
const dayOnly = (d: string) => dm.format(new Date(`${d}T12:00:00+05:30`)); // per_day days are IST dates already

const n = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
export function subtitle(t: { all: number; asks: number; first_asked: string | null }): string {
  if (t.all === 0) return "No customer has asked for a salon yet.";
  return `${n(t.all, "salon")} customers asked for · ${n(t.asks, "ask")} since ${shortDay(t.first_asked)}`;
}

/** A-131: "8 people over 13 days: the busiest day was 7 Dec with 2." */
export function busiest(days: { day: string; n: number }[], people: number): string {
  if (days.length === 0) return "";
  const top = days.reduce((a, b) => (b.n > a.n ? b : a));
  const span = Math.round((Date.parse(days[days.length - 1]!.day) - Date.parse(days[0]!.day)) / 86_400_000) + 1;
  return `${people} ${people === 1 ? "person" : "people"} over ${n(span, "day")}: the busiest day was ${dayOnly(top.day)} with ${top.n}.`;
}
