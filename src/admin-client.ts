// Typed wrappers around every admin RPC and the proof-link Edge Function. Screens import only from here.
// The server decides who the caller is and what role they hold: no wrapper sends a source, role or actor field.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL, TIMEOUT_MS } from "./supabase/config";

/** Any client the app already builds (browser, server, test fake) works: only `rpc` and `auth` are used. */
export type AdminClient = Pick<SupabaseClient<Database>, "rpc" | "auth">;
type Fn = Database["public"]["Functions"];
type Ret<F extends keyof Fn> = Fn[F]["Returns"];

// ---------- errors ----------
export const ADMIN_ERROR_CODES = [
  "not_allowed", "needs_stepup", "already_reviewed", "conflict", "rate_limited", "proof_removed", "not_found", "bad_input",
  "super_admin_limit", "last_super_admin", "self_action", "already_exists", // TE-19 account management
  "review_locked", // PR-28 another reviewer holds the application
  "timeout", "network", "unknown",
] as const;
export type AdminErrorCode = (typeof ADMIN_ERROR_CODES)[number];

export class AdminError extends Error {
  constructor(public code: AdminErrorCode) {
    super(code);
    this.name = "AdminError";
  }
}

/** Postgres SQLSTATE + message as the migrations raise them (…53 to …56). */
export function toAdminError(e: unknown): AdminError {
  if (e instanceof AdminError) return e;
  const { code, message = "" } = (e ?? {}) as { code?: string; message?: string };
  if (code === "42501") {
    if (/^(needs_stepup|step-up required)$/.test(message)) return new AdminError("needs_stepup");
    return new AdminError(/yourself|your own/.test(message) ? "self_action" : "not_allowed");
  }
  if (code === "23514") return new AdminError("super_admin_limit"); // at most 2 super admins (TE-19)
  if (code === "23505") return new AdminError("already_exists");
  if (code === "P0001" && /last super admin/.test(message)) return new AdminError("last_super_admin");
  if (code === "P0001" && /another reviewer/.test(message)) return new AdminError("review_locked"); // rule: PR-28 (same SQLSTATE as "already reviewed")
  if (code === "P0001") return new AdminError(message === "salon is not waiting for review" ? "already_reviewed" : "conflict");
  if (code === "40001") return new AdminError("conflict"); // settings: changed by someone else (migration …60)
  if (code === "VR429") return new AdminError("rate_limited");
  if (code === "VR410") return new AdminError("proof_removed");
  if (code === "P0002") return new AdminError("not_found");
  if (code === "22023") return new AdminError("bad_input");
  const offline = e instanceof TypeError || /failed to fetch|network|fetch failed/i.test(message);
  return new AdminError(offline ? "network" : "unknown");
}

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

/** Await a supabase call with the 15 s timeout (TE-06): data back, or an AdminError. */
async function call<T>(p: PromiseLike<Result<T>>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new AdminError("timeout")), TIMEOUT_MS); });
  try {
    const { data, error } = await Promise.race([p, timeout]);
    if (error) throw error;
    return data;
  } catch (e) {
    throw toAdminError(e); // shortcut: the abandoned request is not aborted, only ignored; fine for one-shot calls
  } finally {
    clearTimeout(timer);
  }
}

/** The generated Args types have no null for optional SQL parameters (they default to null in SQL). */
const opt = <T>(v: T | null | undefined) => (v ?? null) as T;
const found = <T>(v: T | null): T => { if (v === null) throw new AdminError("not_found"); return v; };

// ---------- identity (migration …53) ----------
/** `admin_me()` result (jsonb). */
export type AdminMe = { id: string; name: string | null; role: string; must_change_password: boolean; capabilities: string[]; fresh_mfa_until: string | null; rewards_enabled?: boolean };

/** admin_dashboard_week (N-03): the whole A-011 dashboard for one IST week, PR-24 definitions. `plan*` stay null until PR-03 is a setting. */
export type DashboardWeek = {
  week: { start: string; end: string };
  review: { waiting: number; overdue: number; oldest_hours: number | null; next: { salon_id: string; name: string; area: string; waiting_hours: number; overdue: boolean; resubmission: boolean }[] };
  kpi: { weekly_active: number; live: number; plan_active: number | null; repeat_num: number; repeat_den: number; repeat_rate: number; approval_median_minutes: number | null;
    bookings_total: number; by_source: { marketplace: number; own_channel: number; walk_in: number; phone: number } };
  active_per_week: { week_start: string; active: number; plan: number | null }[];
  onboarding: { started: number; sent: number; approved: number; live: number };
  marketplace: { sent: number; accepted: number; done: number };
  needs_you: {
    flagged_salons: { id: string; name: string; average: number }[];
    suspended_today: { id: string; name: string; at: string; by: string | null; upcoming: number; messaged: number; waiting_meta: number }[];
    templates_waiting: number; messages_waiting: number; appeals_open: number;
    privacy_open: { id: string; kind: string; due: string }[];
  };
};
/** Super admin, ops and finance (others get not_allowed). `weekStart` null means the last full IST week. */
export async function dashboardWeek(c: AdminClient, weekStart?: string): Promise<DashboardWeek> {
  return (await call(c.rpc("admin_dashboard_week", { p_week_start: opt(weekStart) }))) as unknown as DashboardWeek;
}
/** PR-29: counts of what waits on the caller's role. */
export type Bell = { total: number; items: { kind: "salon_review" | "appeals" | "flagged_ratings" | "templates" | "salon_requests"; count: number }[] };
export async function bell(c: AdminClient): Promise<Bell> {
  return (await call(c.rpc("admin_bell"))) as unknown as Bell;
}

/** PR-30 admin code lock: `locked_until` is an ISO time while locked; `tries_left` comes back from mfaFailed only. */
export type MfaLock = { locked: boolean; locked_until: string | null; tries_left?: number };
/** Counts one wrong authenticator code (audited) and says whether the account is now locked. rule: PR-30 */
export async function mfaFailed(c: AdminClient): Promise<MfaLock> {
  return (await call(c.rpc("admin_mfa_failed"))) as unknown as MfaLock;
}
/** Whether the account is locked; works at aal1 so the code step can show A-008 at once. rule: PR-30 */
export async function mfaLockStatus(c: AdminClient): Promise<MfaLock> {
  return (await call(c.rpc("admin_mfa_lock_status"))) as unknown as MfaLock;
}

export async function adminMe(c: AdminClient): Promise<AdminMe> {
  return found((await call(c.rpc("admin_me"))) as AdminMe | null);
}

// ---------- salon review (migration …55, existing admin_review_salon) ----------
export type ReviewQueueRow = Ret<"admin_review_queue">[number];
export type ReviewStatus = "pending" | "approved" | "rejected";

/** Oldest first; `after` is the last `submitted_at` of the previous page. */
export async function reviewQueue(c: AdminClient, o: { status?: ReviewStatus; after?: string | null; limit?: number } = {}): Promise<ReviewQueueRow[]> {
  return (await call(c.rpc("admin_review_queue", { p_status: o.status ?? "pending", p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}

/** `admin_salon_detail()` result (jsonb). Proofs are metadata only; the file comes from `proofLink`. */
export type SalonDetail = {
  salon: {
    id: string; name: string; slug: string; type: "barber" | "parlour" | "unisex"; status: string; area: string; address: string | null;
    home_based: boolean; chairs: number; whatsapp: string | null; submitted_at: string | null; reviewed_at: string | null;
    rejection_reason: string | null; suspended_from: string | null;
  };
  owner: { name: string | null }; // rule: DA-03 the full number only through revealOwnerPhone (DA-19)
  services: { name: string; duration_min: number; price_paise: number; active: boolean }[];
  hours: { weekday: number; opens: string; closes: string }[];
  staff: { name: string | null; role: string }[];
  rejection_history: { at: string; reason: string | null; by_role: string | null }[];
  proofs: { id: string; proof_type: string; status: string; uploaded_at: string; purged: boolean }[];
  photos: { id: string; kind: "cover" | "gallery"; bucket: string; path: string; thumb_path: string | null }[];
  owner_phone_masked?: string | null; // rule: DA-03 (N-10)
  // A-036 / A-040 (migrations 103 and 125)
  live_since?: string | null;
  approval?: { minutes: number; by_name: string | null } | null;
  bookings_28d?: { total: number; marketplace: number; own_channel: number; walk_in_phone: number };
  rating?: { average: number | null; count: number; flagged: boolean };
  today?: { booked: number; walk_in: number; total: number };
  last_active?: { at: string | null };
  profile?: { auto_accept: boolean; services_count: number; from_price_paise: number | null; app_joins_28d: number };
  media?: { photos: number; videos: number; logo: boolean; front: boolean };
  suspension?: { at: string; by_name: string | null; reason: string | null; reason_code: string | null; upcoming_kept: number; messaged: number; waiting_meta: number } | null;
  recent_bookings?: { id: string; slot_start: string; service: string | null; status: string }[];
  recent_ratings?: { stars: number; comment: string | null; at: string; name: string | null }[];
  activity?: { action: string; at: string; by_name: string | null; reason: string | null }[];
};

export async function salonDetail(c: AdminClient, salon: string): Promise<SalonDetail> {
  return found((await call(c.rpc("admin_salon_detail", { p_salon: salon }))) as SalonDetail | null);
}

/** PR-28 review lock: who holds the application now. Opening claims it when it is free or already mine (so call it for pending salons only). */
export type ReviewLock = { locked_by_id: string; locked_by_name: string | null; opened_at: string; mine: boolean; note: ReviewNote | null };
export async function reviewOpen(c: AdminClient, salon: string): Promise<ReviewLock> {
  return (await call(c.rpc("admin_review_open", { p_salon: salon }))) as unknown as ReviewLock;
}
/** Takes the application from another reviewer; the reason is required and audited (PR-28). */
export async function reviewTakeOver(c: AdminClient, salon: string, reason: string): Promise<void> {
  await call(c.rpc("admin_review_take_over", { p_salon: salon, p_reason: reason }));
}
/** The oldest waiting application nobody else has open, or null. */
export async function reviewNextFree(c: AdminClient): Promise<string | null> {
  return (await call(c.rpc("admin_review_next_free"))) ?? null;
}

/** Approve (reason null) or reject (reason required by the server). Already-decided salons fail with `already_reviewed`. */
/** Approve, or reject with reasons from the A-028 list (PR-06). `note` is staff-only (audit log), never sent to the owner. */
export async function reviewSalon(c: AdminClient, salon: string, approve: boolean, note: string | null, codes: string[] = []): Promise<void> {
  await call(c.rpc("admin_review_salon", { salon, approve, reason: opt(note), ...(codes.length ? { reason_codes: codes } : {}) }));
}
/** A-028 list with what the owner reads in each language (preview). */
export type RejectReason = Ret<"admin_reject_reasons">[number];
export async function rejectReasons(c: AdminClient): Promise<RejectReason[]> {
  return (await call(c.rpc("admin_reject_reasons"))) ?? [];
}
/** DA-19: the owner's own number; each call is written to the audit log (fresh code, PR-20). */
/** Also on a live salon (Q64); `message` is for "Message owner" (wa.me). Both are logged with their purpose. */
export async function revealOwnerPhone(c: AdminClient, salon: string, purpose: "show" | "message" = "show"): Promise<string> {
  return found(await call(c.rpc("admin_reveal_owner_phone", { p_salon: salon, p_purpose: purpose })));
}
/** DA-19 (Q65): the salon list for super_admin, never with phone numbers; reason and fresh code required, audited. */
export type SalonExportRow = Ret<"admin_salons_export">[number];
export async function salonsExport(c: AdminClient, reason: string): Promise<SalonExportRow[]> {
  return (await call(c.rpc("admin_salons_export", { p_reason: reason }))) ?? [];
}
/** Reviewers' note for one application (staff only); an empty text clears it. */
export type ReviewNote = { text: string; by_id: string | null; by_name: string | null; at: string };
export async function reviewNote(c: AdminClient, salon: string, note: string): Promise<ReviewNote | null> {
  return (await call(c.rpc("admin_review_note", { p_salon: salon, p_note: note }))) as unknown as ReviewNote | null;
}
/** Saved views of a list page, per admin (A-018). */
export type SavedView = { id: string; name: string; filters: Record<string, string> };
export async function savedViews(c: AdminClient, page: "queue"): Promise<SavedView[]> {
  return ((await call(c.rpc("admin_saved_views", { p_page: page }))) ?? []) as unknown as SavedView[];
}
export async function saveView(c: AdminClient, page: "queue", name: string, filters: Record<string, string>): Promise<string> {
  return found(await call(c.rpc("admin_saved_view_save", { p_page: page, p_name: name, p_filters: filters })));
}
export async function deleteView(c: AdminClient, id: string): Promise<void> {
  await call(c.rpc("admin_saved_view_delete", { p_id: id }));
}
/** PR-21: `note` is staff-only (audit log); `code` is one of SUSPEND_CODES (A-038). Needs a fresh code (PR-20). */
export async function suspend(c: AdminClient, salon: string, note: string, code?: SuspendCode): Promise<void> {
  await call(c.rpc("admin_suspend_salon", { p_salon: salon, p_reason: note, ...(code ? { p_code: code } : {}) }));
}
export const SUSPEND_CODES = ["abuse", "fake_bookings", "safety", "other"] as const; // rule: PR-21 closed list (migration 125)
export type SuspendCode = (typeof SUSPEND_CODES)[number];
/** Who will get the one WhatsApp message if this salon is suspended now (A-038): per language, and whether each wording is approved. */
export type SuspendPreview = { upcoming: number; customers: number; by_language: Record<string, number>; template_ready: Record<string, boolean> | null };
export async function suspendPreview(c: AdminClient, salon: string): Promise<SuspendPreview> {
  return found((await call(c.rpc("admin_suspend_preview", { p_salon: salon }))) as unknown as SuspendPreview | null);
}
/** A-033 Salons list: keyset by (name, id), 25 a page. */
export type SalonTab = "all" | "live" | "flagged" | "suspended" | "waiting" | "needs_fix";
export type SalonListRow = Ret<"admin_salons_list">[number];
export async function salonsList(c: AdminClient, o: { tab: SalonTab; q?: string; area?: string | null; type?: string | null; after?: { name: string; id: string } | null; limit?: number }): Promise<SalonListRow[]> {
  return (await call(c.rpc("admin_salons_list", {
    p_tab: o.tab, p_q: opt(o.q), p_area: opt(o.area), p_type: opt(o.type), p_after_name: opt(o.after?.name), p_after_id: opt(o.after?.id), p_limit: o.limit ?? 25,
  }))) ?? [];
}
export async function unsuspend(c: AdminClient, salon: string, reason: string): Promise<void> {
  await call(c.rpc("admin_unsuspend_salon", { p_salon: salon, p_reason: reason }));
}

/** Edge Function `admin-proof-link` (ONB-09, TE-17): a 5-minute signed link, logged by the database before it is signed. */
export type ProofLink = { url: string; expires_in: number };

export async function proofLink(c: AdminClient, mediaId: string, reason?: string): Promise<ProofLink> {
  const token = (await c.auth.getSession().catch(() => null))?.data.session?.access_token;
  if (!token) throw new AdminError("not_allowed");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/admin-proof-link`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
      body: JSON.stringify(reason ? { media_id: mediaId, reason } : { media_id: mediaId }),
      signal: ctl.signal,
    });
    const body = (await res.json().catch(() => ({}))) as Partial<ProofLink> & { error?: string };
    if (res.ok && body.url) return { url: body.url, expires_in: body.expires_in ?? 300 };
    throw new AdminError(proofStatusCode(res.status, body.error));
  } catch (e) {
    if (e instanceof AdminError) throw e;
    throw e instanceof DOMException && e.name === "AbortError" ? new AdminError("timeout") : toAdminError(e);
  } finally {
    clearTimeout(timer);
  }
}

/** The Edge Function's status codes (handler.ts): 401/403 refused, 403 + "step-up required", 404, 409, 410, 429, 400. */
function proofStatusCode(status: number, error?: string): AdminErrorCode {
  if (status === 401) return "not_allowed";
  if (status === 403) return error === "step-up required" ? "needs_stepup" : "not_allowed";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 410) return "proof_removed";
  if (status === 429) return "rate_limited";
  if (status === 400) return "bad_input";
  return "unknown";
}

// ---------- search, customers, reveal (migration …56) ----------
export type SalonSearchRow = Ret<"admin_search_salons">[number];
export type CustomerSearchRow = Ret<"admin_search_customers">[number];

/** Keyset by id: pass the last row's id as `after`. */
export async function searchSalons(c: AdminClient, o: { q: string; status?: string | null; after?: string | null; limit?: number }): Promise<SalonSearchRow[]> {
  return (await call(c.rpc("admin_search_salons", { p_q: o.q, p_status: opt(o.status), p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}
export async function searchCustomers(c: AdminClient, o: { q: string; after?: string | null; limit?: number }): Promise<CustomerSearchRow[]> {
  return (await call(c.rpc("admin_search_customers", { p_q: o.q, p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}

/** `admin_customer_detail()` result (jsonb). The phone is masked (DA-03). Needs a reason and a fresh second factor. */
export type CustomerDetail = {
  id: string; name: string | null; phone: string | null; language: string; created_at: string;
  consents: { purpose: string; granted: boolean; notice_version: string; created_at: string }[];
  bookings: { id: string; status: string; slot_start: string; salon_name: string }[];
  dpdp_requests: { id: string; kind: string; status: string; created_at: string }[];
};

export async function customerDetail(c: AdminClient, customer: string, reason: string): Promise<CustomerDetail> {
  return found((await call(c.rpc("admin_customer_detail", { p_customer: customer, p_reason: reason }))) as CustomerDetail | null);
}

/** The full number (DA-03). The server returns NULL over the daily limit (after logging `reveal_blocked`), which is `rate_limited`. */
export async function revealPhone(c: AdminClient, customer: string, reason: string): Promise<string> {
  const phone = await call(c.rpc("admin_reveal_phone", { p_target: customer, p_reason: reason }));
  if (phone === null) throw new AdminError("rate_limited");
  return phone;
}

// ---------- audit (migration …54, super_admin only) ----------
export type AuditRow = Ret<"admin_audit_log">[number];
/** `actorId` filters rows by who acted; it never says who the caller is. */
export type AuditFilter = {
  actorId?: string | null; action?: string | null; targetTable?: string | null; targetId?: string | null;
  from?: string | null; to?: string | null; after?: number | null; limit?: number;
};

/** Newest first; keyset on id: pass the last row's id as `after`. */
export async function auditLog(c: AdminClient, f: AuditFilter = {}): Promise<AuditRow[]> {
  return (await call(c.rpc("admin_audit_log", {
    p_actor: opt(f.actorId), p_action: opt(f.action), p_target_table: opt(f.targetTable), p_target_id: opt(f.targetId),
    p_from: opt(f.from), p_to: opt(f.to), p_after: opt(f.after), p_limit: f.limit ?? 25,
  }))) ?? [];
}

export async function auditVerify(c: AdminClient): Promise<{ ok: boolean; broken_at: number | null }> {
  const row = (await call(c.rpc("audit_log_verify")))?.[0];
  if (!row) throw new AdminError("unknown");
  return row;
}

// ---------- privacy requests, DPDP (migration …59, Edge Function admin-dpdp-export; support and super_admin) ----------
export type DpdpRow = Ret<"admin_dpdp_queue">[number];

/** Oldest first. `status` null = open and in progress; keyset by id: pass the last row's id as `after`. */
export async function dpdpQueue(c: AdminClient, o: { status?: string | null; after?: string | null; limit?: number } = {}): Promise<DpdpRow[]> {
  return (await call(c.rpc("admin_dpdp_queue", { p_status: opt(o.status), p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}
/** open → in_progress or rejected; in_progress → done or rejected. A note is required to reject. An erasure is closed only by executing it. */
export async function dpdpUpdate(c: AdminClient, request: string, status: "in_progress" | "done" | "rejected", note: string | null): Promise<void> {
  await call(c.rpc("admin_dpdp_update", { p_request: request, p_status: status, p_note: opt(note) }));
}
/** Super admin only, fresh second factor, reason required. */
export async function dpdpApproveErasure(c: AdminClient, request: string, reason: string): Promise<void> {
  await call(c.rpc("admin_dpdp_approve_erasure", { p_request: request, p_reason: reason }));
}
/** Needs an approved erasure and a fresh second factor; the login stops working in the same transaction. */
export async function dpdpExecuteErasure(c: AdminClient, request: string): Promise<void> {
  await call(c.rpc("admin_dpdp_execute_erasure", { p_request: request }));
}

/** Edge Function `admin-dpdp-export` (DPDP-04): a signed link valid 7 days. The link is returned once and never stored. */
export type DpdpExport = { url: string; expires_in: number };

export async function dpdpExport(c: AdminClient, requestId: string, reason: string): Promise<DpdpExport> {
  const token = (await c.auth.getSession().catch(() => null))?.data.session?.access_token;
  if (!token) throw new AdminError("not_allowed");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/admin-dpdp-export`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
      body: JSON.stringify({ request_id: requestId, reason }),
      signal: ctl.signal,
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as Partial<DpdpExport> & { error?: string };
    if (res.ok && body.url) return { url: body.url, expires_in: body.expires_in ?? 7 * 24 * 3600 };
    throw new AdminError(proofStatusCode(res.status, body.error)); // 401/403/404/409/429/400 mean the same as for the proof link
  } catch (e) {
    if (e instanceof AdminError) throw e;
    throw e instanceof DOMException && e.name === "AbortError" ? new AdminError("timeout") : toAdminError(e);
  } finally {
    clearTimeout(timer);
  }
}

// ---------- settings editor (migration …60) ----------
export type SettingRow = Ret<"admin_settings_list">[number];
export type SettingHistoryRow = Ret<"admin_setting_history">[number];
export type SettingValue = number | boolean | string;
/** A role that may not edit a key gets a normal result (so the refused attempt stays in the audit log), not an exception. */
export type SettingOutcome = { ok: true; version: number } | { ok: false; error: "not_allowed" };

function settingOutcome(d: unknown): SettingOutcome {
  const r = (d ?? {}) as { ok?: boolean; version?: number; error?: string };
  if (r.ok === true && typeof r.version === "number") return { ok: true, version: r.version };
  if (r.ok === false && r.error === "not_allowed") return { ok: false, error: "not_allowed" };
  throw new AdminError("unknown");
}

export async function settingsList(c: AdminClient): Promise<SettingRow[]> {
  return (await call(c.rpc("admin_settings_list"))) ?? [];
}
/** Newest first; keyset: pass the last row's id as `after`. */
export async function settingHistory(c: AdminClient, key: string, o: { after?: number | null; limit?: number } = {}): Promise<SettingHistoryRow[]> {
  return (await call(c.rpc("admin_setting_history", { p_key: key, p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}
/** `expectedUpdatedAt` is the row's `updated_at` as the page last saw it; a mismatch throws `conflict` (changed by someone else). */
export async function setSetting(c: AdminClient, key: string, value: SettingValue, reason: string, expectedUpdatedAt?: string | null): Promise<SettingOutcome> {
  return settingOutcome(await call(c.rpc("admin_set_setting", { p_key: key, p_value: value, p_reason: reason, p_expected_updated_at: opt(expectedUpdatedAt) })));
}
export async function rollbackSetting(c: AdminClient, historyId: number, reason: string): Promise<SettingOutcome> {
  return settingOutcome(await call(c.rpc("admin_rollback_setting", { p_history_id: historyId, p_reason: reason })));
}

// ---------- templates, cities, areas (migration …61, Task 21) ----------
export type TemplateRow = Ret<"admin_templates_list">[number];
export type CityRow = Ret<"admin_cities_list">[number];
export const TEMPLATE_STATUSES = ["draft", "submitted", "approved", "rejected", "paused"] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export async function templatesList(c: AdminClient): Promise<TemplateRow[]> {
  return (await call(c.rpc("admin_templates_list"))) ?? [];
}
/** super_admin only. When all three languages become approved the server releases held messages. */
export async function setTemplateStatus(c: AdminClient, key: string, language: string, status: TemplateStatus, reason: string): Promise<void> {
  await call(c.rpc("admin_set_template_status", { p_key: key, p_language: language, p_status: status, p_reason: reason }));
}
export async function citiesList(c: AdminClient): Promise<CityRow[]> {
  return (await call(c.rpc("admin_cities_list"))) ?? [];
}
export async function addCity(c: AdminClient, name: string, state: string, reason: string): Promise<string> {
  return found(await call(c.rpc("admin_add_city", { p_name: name, p_state: state, p_reason: reason })));
}
export async function setCityActive(c: AdminClient, city: string, active: boolean, reason: string): Promise<void> {
  await call(c.rpc("admin_set_city_active", { p_city: city, p_active: active, p_reason: reason }));
}
export async function assignAreaCity(c: AdminClient, area: string, city: string, reason: string): Promise<void> {
  await call(c.rpc("admin_assign_area_city", { p_area: area, p_city: city, p_reason: reason }));
}
/** Adds an area row for every live salon area not yet listed; returns how many were added. */
export async function syncAreas(c: AdminClient, reason: string): Promise<number> {
  return (await call(c.rpc("admin_sync_areas", { p_reason: reason }))) ?? 0;
}

// ---------- booking lookup and ratings moderation (migrations …57, …58) ----------
export type BookingRow = Ret<"admin_find_bookings">[number];
/** `admin_booking_timeline()` result (jsonb). `customer` is null for ops; the phone is masked (DA-03). Walk-in and phone bookings are never returned (DA-12). */
export type BookingTimeline = {
  booking: { id: string; salon_id: string; salon_name: string; service: string | null; price_paise: number; status: string; source: string; entry: string | null; slot_ist: string; customer: string | null; phone: string | null };
  events: { from_status: string | null; to_status: string; actor: "customer" | "salon_staff" | "admin" | "system"; channel: string | null; reason: string | null; suggested_ist: string | null; at_ist: string }[];
  messages: { template: string; status: string; at_ist: string }[];
};
export type BookingFilter = { q?: string | null; from?: string | null; to?: string | null; status?: string | null; salon?: string | null; after?: string | null; limit?: number };

/** Newest slot first; `after` = the last row's slot_start. `q` is a booking id or its first 8 characters (never a phone or name). */
// The filter form sends "" for an empty field; a date or uuid parameter needs null.
export async function findBookings(c: AdminClient, f: BookingFilter = {}): Promise<BookingRow[]> {
  return (await call(c.rpc("admin_find_bookings", {
    p_q: f.q ?? "", p_from: opt(f.from || null), p_to: opt(f.to || null), p_status: opt(f.status || null), p_salon: opt(f.salon || null), p_after: opt(f.after || null), p_limit: f.limit ?? 25,
  }))) ?? [];
}
/** Opening a timeline writes a `booking_opened` audit row (ADM-03). */
export async function bookingTimeline(c: AdminClient, booking: string): Promise<BookingTimeline> {
  return found((await call(c.rpc("admin_booking_timeline", { p_booking: booking }))) as BookingTimeline | null);
}

export type RatingsQueueRow = Ret<"admin_ratings_queue">[number];
/** 'flagged': salons to review (max 50, no paging). 'salon': one salon's newest ratings, hidden ones included; `after` = the last rated_at. */
export async function ratingsQueue(c: AdminClient, o: { filter: "flagged" | "salon"; salon?: string | null; after?: string | null; limit?: number }): Promise<RatingsQueueRow[]> {
  return (await call(c.rpc("admin_ratings_queue", { p_filter: o.filter, p_salon: opt(o.salon), p_after: opt(o.after), p_limit: o.limit ?? 25 }))) ?? [];
}
/** support / super_admin, fresh second factor, reason 1 to 500 characters. */
export async function setRatingHidden(c: AdminClient, rating: string, hidden: boolean, reason: string): Promise<void> {
  await call(c.rpc("admin_set_rating_hidden", { p_rating: rating, p_hidden: hidden, p_reason: reason }));
}

// ---------- admin accounts (TE-19, migrations …53, …67; Edge Functions admin-create-user, admin-reset-password) ----------
export type AdminAccountRow = Ret<"admin_list_admins">[number];
export const ADMIN_ROLES = ["super_admin", "ops", "support", "finance"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** The account RPCs raise a plain "not allowed" both for a wrong role and for a stale second factor. Only super admins reach
 *  these screens, so for them it means "ask for a fresh code": mapped to needs_stepup so the usual dialog appears and the call is retried once. */
async function superAdminCall<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    throw e instanceof AdminError && e.code === "not_allowed" ? new AdminError("needs_stepup") : e;
  }
}

/** Super admin only. Includes disabled accounts and pending invites (id null). */
export async function listAdmins(c: AdminClient): Promise<AdminAccountRow[]> {
  return (await superAdminCall(call(c.rpc("admin_list_admins")))) ?? [];
}
/** Any admin account, even at aal1: clears the "must change password" flag after Auth has changed the password. */
export async function passwordChanged(c: AdminClient): Promise<void> {
  await call(c.rpc("admin_password_changed"));
}
/** Super admin, fresh second factor, reason. You cannot change your own role; the last super admin stays. */
export async function setAdminRole(c: AdminClient, target: string, role: AdminRole, reason: string): Promise<void> {
  await superAdminCall(call(c.rpc("admin_set_role", { target, new_role: role, reason })));
}
export async function deactivateAdmin(c: AdminClient, target: string, reason: string): Promise<void> {
  await superAdminCall(call(c.rpc("admin_deactivate", { target, reason })));
}
export async function reactivateAdmin(c: AdminClient, target: string, reason: string): Promise<void> {
  await superAdminCall(call(c.rpc("admin_reactivate", { target, reason })));
}
export async function revokeInvite(c: AdminClient, email: string, reason: string): Promise<void> {
  await superAdminCall(call(c.rpc("admin_revoke_invite", { invite_email: email, reason })));
}

/** The one-time password comes back in the response only. Keep it in component state; never store, log or put it in a URL. */
export type CreatedAdmin = { email: string; role: string; temporary_password: string };
export type ResetResult = { temporary_password: string };

/** POST to an account Edge Function with the caller's own token. Refusals: 401/403 (+ "step-up required"), 404, 409, 429, 400, 502. */
async function accountFunction<T extends { temporary_password?: string }>(c: AdminClient, name: string, body: object): Promise<T> {
  const token = (await c.auth.getSession().catch(() => null))?.data.session?.access_token;
  if (!token) throw new AdminError("not_allowed");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctl.signal,
      cache: "no-store",
    });
    const out = (await res.json().catch(() => ({}))) as Partial<T> & { error?: string };
    if (res.ok && out.temporary_password) return out as T;
    if (res.status === 403 && out.error !== "step-up required") throw new AdminError("needs_stepup"); // plain "not allowed" = stale second factor (super admin screen)
    if (res.status === 409) throw new AdminError(/super admins/.test(out.error ?? "") ? "super_admin_limit" : "already_exists");
    throw new AdminError(proofStatusCode(res.status, out.error));
  } catch (e) {
    if (e instanceof AdminError) throw e;
    throw e instanceof DOMException && e.name === "AbortError" ? new AdminError("timeout") : toAdminError(e);
  } finally {
    clearTimeout(timer);
  }
}
export async function createAdminUser(c: AdminClient, o: { email: string; role: AdminRole; reason: string }): Promise<CreatedAdmin> {
  return accountFunction<CreatedAdmin>(c, "admin-create-user", o);
}
export async function resetAdminPassword(c: AdminClient, target: string, reason: string): Promise<ResetResult> {
  return accountFunction<ResetResult>(c, "admin-reset-password", { target, reason });
}

// ---------- dashboard, reports and fee preview (migration …62; all four roles, fee preview finance + super admin) ----------
export type DashboardStats = {
  days: { day: string; marketplace: number; own_channel: number; walk_in: number; phone: number }[];
  salons_live: number; salons_goal: number | null; applications_waiting: number; oldest_application_hours: number | null;
  no_shows: number; no_show_rate: number; queue_joins: number;
};
export type FunnelRow = Ret<"admin_report_funnel">[number];
export type AreaReportRow = Ret<"admin_report_by_area">[number];
export type ServiceReportRow = Ret<"admin_report_top_services">[number];
export type FeePreviewRow = Ret<"admin_fee_preview">[number];
type Window = { days?: number; city?: string | null };

export async function dashboardStats(c: AdminClient, w: Window = {}): Promise<DashboardStats> {
  return (await call(c.rpc("admin_dashboard_stats", { p_city: opt(w.city), p_days: w.days ?? 14 }))) as unknown as DashboardStats;
}
export async function reportFunnel(c: AdminClient, w: Window = {}): Promise<FunnelRow[]> {
  return (await call(c.rpc("admin_report_funnel", { p_city: opt(w.city), p_days: w.days ?? 14 }))) ?? [];
}
export async function reportByArea(c: AdminClient, w: Window = {}): Promise<AreaReportRow[]> {
  return (await call(c.rpc("admin_report_by_area", { p_city: opt(w.city), p_days: w.days ?? 14 }))) ?? [];
}
export async function reportTopServices(c: AdminClient, w: Window & { limit?: number } = {}): Promise<ServiceReportRow[]> {
  return (await call(c.rpc("admin_report_top_services", { p_city: opt(w.city), p_days: w.days ?? 14, p_limit: w.limit ?? 10 }))) ?? [];
}
export async function feePreview(c: AdminClient, w: Window = {}): Promise<FeePreviewRow[]> {
  return (await call(c.rpc("admin_fee_preview", { p_city: opt(w.city), p_days: w.days ?? 30 }))) ?? [];
}

// ---------- Salon requests (PR-32, A-128..A-132; migration 127, capability salon_requests) ----------
// Admin never sees who asked or any phone number: the functions do not return them.
export type AskStatus = "new" | "contacted" | "onboarding" | "joined" | "opt_out_pending" | "not_interested";
export type AskRow = {
  id: string; name: string; area: string; slug: string; status: AskStatus; count: number; first_asked: string | null; last_asked: string | null;
  possible_duplicates: number; latest_note: { body: string; created_at: string } | null;
};
export type AskTotals = Record<AskStatus | "all" | "asks", number> & { first_asked: string | null };
export type AskList = { totals: AskTotals; rows: AskRow[] };
export type AskDetail = {
  id: string; name: string; area: string; area_id: string; slug: string; status: AskStatus; maps_url: string | null; merged_into: string | null;
  owner_closed_at: string | null; joined_at: string | null; count: number; first_asked: string | null; last_asked: string | null;
  per_day: { day: string; n: number }[]; notes: { id: string; body: string; author: string | null; created_at: string }[];
  possible_duplicates: { id: string; name: string; status: AskStatus; count: number }[];
  salon: { id: string; name: string; slug: string; status: string } | null;
};
export async function salonAsks(c: AdminClient, o: { status?: AskStatus | null; search?: string; offset?: number; limit?: number } = {}): Promise<AskList> {
  return found((await call(c.rpc("admin_salon_asks", { p_status: opt(o.status), p_search: opt(o.search), p_offset: o.offset ?? 0, p_limit: o.limit ?? 25 }))) as unknown as AskList | null);
}
export async function salonAsk(c: AdminClient, id: string): Promise<AskDetail> {
  return found((await call(c.rpc("admin_salon_ask", { p_id: id }))) as unknown as AskDetail | null);
}
/** Joined needs the salon (unless already linked); opt_out_pending is set only by the owner's tap (Q73). Audited. */
export async function setAskStatus(c: AdminClient, id: string, status: Exclude<AskStatus, "opt_out_pending">, salon?: string | null): Promise<AskDetail> {
  return found((await call(c.rpc("admin_set_ask_status", { p_id: id, p_status: status, ...(salon ? { p_salon: salon } : {}) }))) as unknown as AskDetail | null);
}
/** A-132: same area only; people are counted once; audited. Returns the kept request. */
export async function mergeAsks(c: AdminClient, keep: string, merge: string): Promise<AskDetail> {
  return found((await call(c.rpc("admin_merge_asks", { p_keep: keep, p_merge: merge }))) as unknown as AskDetail | null);
}
/** Staff-only field note, 1 to 1000 characters. */
export async function addAskNote(c: AdminClient, id: string, body: string): Promise<AskDetail> {
  return found((await call(c.rpc("admin_add_ask_note", { p_id: id, p_body: body }))) as unknown as AskDetail | null);
}
