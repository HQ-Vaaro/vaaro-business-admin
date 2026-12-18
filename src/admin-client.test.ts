import { afterEach, describe, expect, it, vi } from "vitest";
import type { browserClient } from "./supabase/browser";
import {
  AdminError, adminMe, auditLog, auditVerify, customerDetail, proofLink, revealPhone, reviewQueue, reviewSalon,
  dpdpApproveErasure, dpdpExecuteErasure, dpdpExport, dpdpQueue, dpdpUpdate,
  salonDetail, searchCustomers, searchSalons, suspend, unsuspend, type AdminClient,
  rollbackSetting, setSetting, settingHistory, settingsList,
  bookingTimeline, findBookings, ratingsQueue, setRatingHidden,
  createAdminUser, deactivateAdmin, listAdmins, passwordChanged, reactivateAdmin, resetAdminPassword, revokeInvite, setAdminRole,
  dashboardStats, feePreview, reportTopServices,
  addCity, assignAreaCity, citiesList, setCityActive, setTemplateStatus, syncAreas, templatesList,
} from "./admin-client";

// The app's real browser client must be accepted as an AdminClient (compile-time check only).
export type _Fits = ReturnType<typeof browserClient> extends AdminClient ? true : never;

type Err = { message: string; code?: string };
function fake(r: { data?: unknown; error?: Err | null } = {}, token: string | null = "jwt-1") {
  const rpc = vi.fn().mockResolvedValue({ data: null, error: null, ...r });
  const getSession = vi.fn().mockResolvedValue({ data: { session: token ? { access_token: token } : null } });
  return { c: { rpc, auth: { getSession } } as unknown as AdminClient, rpc, getSession };
}
const code = async (p: Promise<unknown>) => ((await p.then(() => null, (e) => e)) as AdminError | null)?.code;
const UUID = "11111111-1111-4111-8111-111111111111";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("error mapping (every RPC wrapper goes through one place)", () => {
  const cases: [string, Err, string][] = [
    ["42501 not allowed", { code: "42501", message: "not allowed" }, "not_allowed"],
    ["42501 needs_stepup (search migration)", { code: "42501", message: "needs_stepup" }, "needs_stepup"],
    ["42501 step-up required (review migration)", { code: "42501", message: "step-up required" }, "needs_stepup"],
    ["P0001 already reviewed", { code: "P0001", message: "salon is not waiting for review" }, "already_reviewed"],
    ["P0001 other state conflict", { code: "P0001", message: "salon is not suspended" }, "conflict"],
    ["P0001 PR-28: another reviewer holds the lock (not 'already reviewed')", { code: "P0001", message: "another reviewer has this application open" }, "review_locked"],
    ["42501 own account", { code: "42501", message: "you cannot change your own role" }, "self_action"],
    ["42501 deactivate yourself", { code: "42501", message: "you cannot deactivate yourself" }, "self_action"],
    ["23514 TE-19: at most 2 super admins", { code: "23514", message: "at most 2 super admins" }, "super_admin_limit"],
    ["P0001 TE-19: last super admin", { code: "P0001", message: "the last super admin cannot be deactivated" }, "last_super_admin"],
    ["23505 already invited", { code: "23505", message: "duplicate key" }, "already_exists"],
    ["VR429", { code: "VR429", message: "too many links, try again later" }, "rate_limited"],
    ["VR410", { code: "VR410", message: "proof removed after 30 days" }, "proof_removed"],
    ["P0002", { code: "P0002", message: "salon not found" }, "not_found"],
    ["22023", { code: "22023", message: "reason required" }, "bad_input"],
    ["unlisted code", { code: "XX000", message: "boom" }, "unknown"],
    ["offline", { message: "TypeError: Failed to fetch" }, "network"],
  ];
  it.each(cases)("ADM: %s", async (_n, error, want) => {
    expect(await code(adminMe(fake({ error }).c))).toBe(want);
  });

  it("a thrown TypeError (offline fetch) is network", async () => {
    const { c, rpc } = fake();
    rpc.mockRejectedValue(new TypeError("fetch failed"));
    expect(await code(reviewQueue(c))).toBe("network");
  });

  it("every wrapper rejects with AdminError", async () => {
    const error = { code: "42501", message: "not allowed" };
    const calls = [
      (c: AdminClient) => adminMe(c), (c: AdminClient) => reviewQueue(c), (c: AdminClient) => salonDetail(c, UUID),
      (c: AdminClient) => reviewSalon(c, UUID, true, null), (c: AdminClient) => suspend(c, UUID, "x"),
      (c: AdminClient) => unsuspend(c, UUID, "x"), (c: AdminClient) => searchSalons(c, { q: "a" }),
      (c: AdminClient) => searchCustomers(c, { q: "a" }), (c: AdminClient) => customerDetail(c, UUID, "x"),
      (c: AdminClient) => revealPhone(c, UUID, "long enough reason"), (c: AdminClient) => auditLog(c), (c: AdminClient) => auditVerify(c),
    ];
    for (const f of calls) expect(await f(fake({ error }).c).catch((e) => e)).toBeInstanceOf(AdminError);
  });
});

describe("15 s timeout (TE-06)", () => {
  it("an RPC that never answers fails with timeout", async () => {
    vi.useFakeTimers();
    const { c, rpc } = fake();
    rpc.mockReturnValue(new Promise(() => {}));
    const p = code(searchSalons(c, { q: "a" }));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await p).toBe("timeout");
  });

  it("proofLink aborts the request after 15 s", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))))));
    const p = code(proofLink(fake().c, UUID));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await p).toBe("timeout");
  });
});

describe("arguments: the server decides who and what role", () => {
  it("never sends a source, role or actor field (reviewSalon, suspend, reveal, detail, search)", async () => {
    const { c, rpc } = fake({ data: "+91 98765 43210" });
    await reviewSalon(c, UUID, false, "blurry");
    await suspend(c, UUID, "why");
    await unsuspend(c, UUID, "why");
    await customerDetail(c, UUID, "why").catch(() => {});
    await revealPhone(c, UUID, "caller asked, ticket 12");
    await searchCustomers(c, { q: "Asha" }).catch(() => {});
    await searchSalons(c, { q: "a" }).catch(() => {});
    await reviewQueue(c).catch(() => {});
    for (const [, args] of rpc.mock.calls) expect(Object.keys(args ?? {}).filter((k) => /source|role|actor|user/i.test(k))).toEqual([]);
  });

  it("ADM-14: approve and reject surface needs_stepup so the UI can ask for a code", async () => {
    const { c } = fake({ error: { code: "42501", message: "needs_stepup" } });
    expect(await code(reviewSalon(c, UUID, true, null))).toBe("needs_stepup");
    expect(await code(reviewSalon(c, UUID, false, "blurry"))).toBe("needs_stepup");
  });

  it("maps arguments to the exact SQL parameter names", async () => {
    const { c, rpc } = fake({ data: [] });
    await reviewSalon(c, UUID, false, "fix the photo");
    expect(rpc).toHaveBeenLastCalledWith("admin_review_salon", { salon: UUID, approve: false, reason: "fix the photo" });
    await reviewSalon(c, UUID, true, null);
    expect(rpc).toHaveBeenLastCalledWith("admin_review_salon", { salon: UUID, approve: true, reason: null });
    await reviewQueue(c);
    expect(rpc).toHaveBeenLastCalledWith("admin_review_queue", { p_status: "pending", p_after: null, p_limit: 25 });
    await searchSalons(c, { q: "ab", status: "approved", after: UUID });
    expect(rpc).toHaveBeenLastCalledWith("admin_search_salons", { p_q: "ab", p_status: "approved", p_after: UUID, p_limit: 25 });
    await searchCustomers(c, { q: "1234" });
    expect(rpc).toHaveBeenLastCalledWith("admin_search_customers", { p_q: "1234", p_after: null, p_limit: 25 });
    await suspend(c, UUID, "r");
    expect(rpc).toHaveBeenLastCalledWith("admin_suspend_salon", { p_salon: UUID, p_reason: "r" });
    await unsuspend(c, UUID, "r");
    expect(rpc).toHaveBeenLastCalledWith("admin_unsuspend_salon", { p_salon: UUID, p_reason: "r" });
    await auditLog(c, { action: "phone_revealed", limit: 10 });
    expect(rpc).toHaveBeenLastCalledWith("admin_audit_log", {
      p_actor: null, p_action: "phone_revealed", p_target_table: null, p_target_id: null, p_from: null, p_to: null, p_after: null, p_limit: 10,
    });
  });
});

describe("results", () => {
  it("adminMe returns the identity", async () => {
    const me = { id: "u", name: "A", role: "ops", capabilities: ["salon_review"], fresh_mfa_until: null };
    expect(await adminMe(fake({ data: me }).c)).toEqual(me);
  });
  it("list wrappers return [] for a null body", async () => {
    expect(await reviewQueue(fake().c)).toEqual([]);
    expect(await searchSalons(fake().c, { q: "a" })).toEqual([]);
    expect(await auditLog(fake().c)).toEqual([]);
  });
  it("auditVerify returns the single result row", async () => {
    expect(await auditVerify(fake({ data: [{ ok: false, broken_at: 7 }] }).c)).toEqual({ ok: false, broken_at: 7 });
    expect(await code(auditVerify(fake({ data: [] }).c))).toBe("unknown");
  });
  it("DA-03: revealPhone returns the number; NULL means the daily limit (rate_limited)", async () => {
    expect(await revealPhone(fake({ data: "+919876543210" }).c, UUID, "caller asked, ticket 12")).toBe("+919876543210");
    expect(await code(revealPhone(fake({ data: null }).c, UUID, "caller asked, ticket 12"))).toBe("rate_limited");
  });
  it("a missing detail body is not_found", async () => {
    expect(await code(salonDetail(fake().c, UUID))).toBe("not_found");
    expect(await code(customerDetail(fake().c, UUID, "why"))).toBe("not_found");
  });
});

describe("proofLink (Edge Function admin-proof-link)", () => {
  const ok = (status: number, body: unknown) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it("ONB-09: POSTs media_id and reason with the session token; returns url and expires_in", async () => {
    const f = ok(200, { url: "https://x/signed", expires_in: 300 });
    vi.stubGlobal("fetch", f);
    const { c, getSession } = fake();
    expect(await proofLink(c, UUID, "recheck")).toEqual({ url: "https://x/signed", expires_in: 300 });
    expect(getSession).toHaveBeenCalled();
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/functions\/v1\/admin-proof-link$/);
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer jwt-1");
    expect(JSON.parse(init.body as string)).toEqual({ media_id: UUID, reason: "recheck" });
  });

  it("sends no reason when none is given, and never a role or actor", async () => {
    const f = ok(200, { url: "u", expires_in: 300 });
    vi.stubGlobal("fetch", f);
    await proofLink(fake().c, UUID);
    expect(JSON.parse((f.mock.calls[0] as [string, RequestInit])[1].body as string)).toEqual({ media_id: UUID });
  });

  it("no session is not_allowed and nothing is fetched", async () => {
    const f = ok(200, {});
    vi.stubGlobal("fetch", f);
    expect(await code(proofLink(fake({}, null).c, UUID))).toBe("not_allowed");
    expect(f).not.toHaveBeenCalled();
  });

  const http: [number, unknown, string][] = [
    [401, { error: "sign in required" }, "not_allowed"],
    [403, { error: "not allowed" }, "not_allowed"],
    [403, { error: "step-up required" }, "needs_stepup"],
    [404, { error: "not found" }, "not_found"],
    [409, { error: "files can be opened only while the application is pending" }, "conflict"],
    [410, { error: "proof removed after 30 days" }, "proof_removed"],
    [429, { error: "too many links, try again later" }, "rate_limited"],
    [400, { error: "media_id required" }, "bad_input"],
    [502, { error: "could not create the link" }, "unknown"],
  ];
  it.each(http)("ADM-14: HTTP %i %j maps to %s", async (status, body, want) => {
    vi.stubGlobal("fetch", ok(status, body));
    expect(await code(proofLink(fake().c, UUID))).toBe(want);
  });

  it("a rejected fetch is network", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    expect(await code(proofLink(fake().c, UUID))).toBe("network");
  });
});

describe("privacy requests (DPDP wrappers)", () => {
  it("maps arguments to the exact SQL parameter names and sends no actor", async () => {
    const { c, rpc } = fake({ data: [] });
    await dpdpQueue(c, { status: "done" });
    expect(rpc).toHaveBeenLastCalledWith("admin_dpdp_queue", { p_status: "done", p_after: null, p_limit: 25 });
    await dpdpUpdate(c, UUID, "rejected", "cannot verify");
    expect(rpc).toHaveBeenLastCalledWith("admin_dpdp_update", { p_request: UUID, p_status: "rejected", p_note: "cannot verify" });
    await dpdpApproveErasure(c, UUID, "identity checked");
    expect(rpc).toHaveBeenLastCalledWith("admin_dpdp_approve_erasure", { p_request: UUID, p_reason: "identity checked" });
    await dpdpExecuteErasure(c, UUID);
    expect(rpc).toHaveBeenLastCalledWith("admin_dpdp_execute_erasure", { p_request: UUID });
    for (const [, args] of rpc.mock.calls) expect(Object.keys(args ?? {}).filter((k) => /source|role|actor|user/i.test(k))).toEqual([]);
  });

  it("DPDP-05: approve surfaces needs_stepup and not_allowed", async () => {
    expect(await code(dpdpApproveErasure(fake({ error: { code: "42501", message: "needs_stepup" } }).c, UUID, "r"))).toBe("needs_stepup");
    expect(await code(dpdpApproveErasure(fake({ error: { code: "42501", message: "not allowed" } }).c, UUID, "r"))).toBe("not_allowed");
  });

  it("DPDP-04: dpdpExport POSTs request_id and reason with the session token", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: "https://x/f", expires_in: 604800 }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect(await dpdpExport(fake().c, UUID, "helpline")).toEqual({ url: "https://x/f", expires_in: 604800 });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/functions\/v1\/admin-dpdp-export$/);
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer jwt-1");
    expect(JSON.parse(init.body as string)).toEqual({ request_id: UUID, reason: "helpline" });
  });

  it("DPDP-04: the Edge Function's refusals map to codes (429 second export, 403 step-up, 409, 502)", async () => {
    const run = async (status: number, error: string) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error }), { status })));
      return code(dpdpExport(fake().c, UUID, "r"));
    };
    expect(await run(429, "an export was already made")).toBe("rate_limited");
    expect(await run(403, "step-up required")).toBe("needs_stepup");
    expect(await run(403, "not allowed")).toBe("not_allowed");
    expect(await run(409, "this request cannot be exported")).toBe("conflict");
    expect(await run(502, "could not create the export")).toBe("unknown");
  });

  it("dpdpExport without a session is refused before any request", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await code(dpdpExport(fake({}, null).c, UUID, "r"))).toBe("not_allowed");
    expect(f).not.toHaveBeenCalled();
  });
});

// ---------- settings editor (Task 20) ----------
describe("settings wrappers", () => {
  it("ADM-05: setSetting sends the expected updated_at and returns the version", async () => {
    const f = fake({ data: { ok: true, version: 7 } });
    expect(await setSetting(f.c, "late_grace_minutes", 12, "pilot feedback", "2026-12-14T00:00:00Z")).toEqual({ ok: true, version: 7 });
    expect(f.rpc).toHaveBeenCalledWith("admin_set_setting", { p_key: "late_grace_minutes", p_value: 12, p_reason: "pilot feedback", p_expected_updated_at: "2026-12-14T00:00:00Z" });
  });
  it("ADM-09: a refused role is a typed outcome, not an exception", async () => {
    expect(await setSetting(fake({ data: { ok: false, error: "not_allowed" } }).c, "k", 1, "r")).toEqual({ ok: false, error: "not_allowed" });
  });
  it("an unexpected result shape is unknown", async () => {
    expect(await code(setSetting(fake({ data: { ok: false, error: "weird" } }).c, "k", 1, "r"))).toBe("unknown");
    expect(await code(setSetting(fake({ data: null }).c, "k", 1, "r"))).toBe("unknown");
  });
  it("ADM-05: 40001 (changed by someone else) is conflict; 42501 needs_stepup still maps", async () => {
    expect(await code(setSetting(fake({ error: { code: "40001", message: "changed by someone else, reload" } }).c, "k", 1, "r"))).toBe("conflict");
    expect(await code(setSetting(fake({ error: { code: "42501", message: "needs_stepup" } }).c, "k", 1, "r"))).toBe("needs_stepup");
  });
  it("rollbackSetting passes the history id; list and history pass keyset args", async () => {
    const f = fake({ data: { ok: true, version: 9 } });
    expect(await rollbackSetting(f.c, 5, "undo")).toEqual({ ok: true, version: 9 });
    expect(f.rpc).toHaveBeenCalledWith("admin_rollback_setting", { p_history_id: 5, p_reason: "undo" });
    const g = fake({ data: [] });
    await settingHistory(g.c, "k", { after: 12 });
    expect(g.rpc).toHaveBeenCalledWith("admin_setting_history", { p_key: "k", p_after: 12, p_limit: 25 });
    const h = fake({ data: null });
    expect(await settingsList(h.c)).toEqual([]);
  });
});

describe("templates, cities, areas wrappers (Task 21)", () => {
  it("ADM-06: setTemplateStatus sends key, language, status and reason, nothing about who", async () => {
    const { c, rpc } = fake();
    await setTemplateStatus(c, "otp", "gu", "approved", "Meta shows approved");
    expect(rpc).toHaveBeenCalledWith("admin_set_template_status", { p_key: "otp", p_language: "gu", p_status: "approved", p_reason: "Meta shows approved" });
  });
  it("lists come back as arrays, empty when the server returns null", async () => {
    expect(await templatesList(fake().c)).toEqual([]);
    expect(await citiesList(fake({ data: [{ kind: "city" }] }).c)).toEqual([{ kind: "city" }]);
  });
  it("ADM-11: city writes send reasons; syncAreas returns the count; addCity needs a result", async () => {
    const { c, rpc } = fake({ data: UUID });
    expect(await addCity(c, "Ahmedabad", "Gujarat", "second city")).toBe(UUID);
    await setCityActive(c, UUID, false, "paused");
    await assignAreaCity(c, UUID, UUID, "tidy");
    expect(rpc).toHaveBeenCalledWith("admin_add_city", { p_name: "Ahmedabad", p_state: "Gujarat", p_reason: "second city" });
    expect(rpc).toHaveBeenCalledWith("admin_set_city_active", { p_city: UUID, p_active: false, p_reason: "paused" });
    expect(rpc).toHaveBeenCalledWith("admin_assign_area_city", { p_area: UUID, p_city: UUID, p_reason: "tidy" });
    expect(await syncAreas(fake({ data: 3 }).c, "new areas")).toBe(3);
    expect(await code(addCity(fake({ data: null }).c, "x", "y", "z"))).toBe("not_found");
  });
  it("needs_stepup and not_allowed surface as AdminError on every write", async () => {
    const error = { code: "42501", message: "needs_stepup" };
    expect(await code(setCityActive(fake({ error }).c, UUID, true, "x"))).toBe("needs_stepup");
    expect(await code(syncAreas(fake({ error: { code: "42501", message: "not allowed" } }).c, "x"))).toBe("not_allowed");
  });
});

describe("booking lookup and ratings wrappers (migrations 57, 58)", () => {
  it("ADM-03: findBookings sends nulls for blank filters and never a phone or role", async () => {
    const { c, rpc } = fake({ data: [{ id: UUID }] });
    expect(await findBookings(c, { q: "1111", status: "done" })).toHaveLength(1);
    expect(rpc).toHaveBeenCalledWith("admin_find_bookings", { p_q: "1111", p_from: null, p_to: null, p_status: "done", p_salon: null, p_after: null, p_limit: 25 });
  });
  it("findBookings returns [] for null data", async () => {
    expect(await findBookings(fake().c)).toEqual([]);
  });
  it("ADM-03: bookingTimeline returns the jsonb and maps a missing booking to not_found", async () => {
    const t = { booking: { id: UUID }, events: [], messages: [] };
    const { c, rpc } = fake({ data: t });
    expect(await bookingTimeline(c, UUID)).toBe(t);
    expect(rpc).toHaveBeenCalledWith("admin_booking_timeline", { p_booking: UUID });
    expect(await code(bookingTimeline(fake({ error: { code: "P0002", message: "booking not found" } }).c, UUID))).toBe("not_found");
    expect(await code(bookingTimeline(fake().c, UUID))).toBe("not_found");
  });
  it("ratingsQueue passes the filter, salon and cursor", async () => {
    const { c, rpc } = fake({ data: [] });
    await ratingsQueue(c, { filter: "salon", salon: UUID, after: "2026-12-01T00:00:00Z" });
    expect(rpc).toHaveBeenCalledWith("admin_ratings_queue", { p_filter: "salon", p_salon: UUID, p_after: "2026-12-01T00:00:00Z", p_limit: 25 });
  });
  it("RAT-08: setRatingHidden sends the reason; needs_stepup and already-in-state are mapped", async () => {
    const { c, rpc } = fake();
    await setRatingHidden(c, UUID, true, "abusive");
    expect(rpc).toHaveBeenCalledWith("admin_set_rating_hidden", { p_rating: UUID, p_hidden: true, p_reason: "abusive" });
    expect(await code(setRatingHidden(fake({ error: { code: "42501", message: "needs_stepup" } }).c, UUID, true, "x"))).toBe("needs_stepup");
    expect(await code(setRatingHidden(fake({ error: { code: "P0001", message: "rating is already in that state" } }).c, UUID, true, "x"))).toBe("conflict");
  });
});

// ---------- admin accounts (TE-19) ----------
describe("TE-19 account wrappers", () => {
  it("adminMe carries must_change_password through unchanged", async () => {
    const me = { id: UUID, name: null, role: "ops", must_change_password: true, capabilities: [], fresh_mfa_until: null };
    expect(await adminMe(fake({ data: me }).c)).toEqual(me);
  });

  it("TE-19: the RPC wrappers send the exact argument names", async () => {
    const f = fake({ data: [] });
    await listAdmins(f.c);
    await passwordChanged(f.c);
    await setAdminRole(f.c, UUID, "support", "moved teams");
    await deactivateAdmin(f.c, UUID, "left the company");
    await reactivateAdmin(f.c, UUID, "back");
    await revokeInvite(f.c, "a@b.co", "typo");
    expect(f.rpc.mock.calls).toEqual([
      ["admin_list_admins"], ["admin_password_changed"],
      ["admin_set_role", { target: UUID, new_role: "support", reason: "moved teams" }],
      ["admin_deactivate", { target: UUID, reason: "left the company" }],
      ["admin_reactivate", { target: UUID, reason: "back" }],
      ["admin_revoke_invite", { invite_email: "a@b.co", reason: "typo" }],
    ]);
  });

  it("TE-19: a plain 'not allowed' from an account call becomes a step-up request (stale second factor)", async () => {
    const error = { code: "42501", message: "not allowed" };
    expect(await code(listAdmins(fake({ error }).c))).toBe("needs_stepup");
    expect(await code(deactivateAdmin(fake({ error }).c, UUID, "r"))).toBe("needs_stepup");
    expect(await code(setAdminRole(fake({ error: { code: "42501", message: "you cannot change your own role" } }).c, UUID, "ops", "r"))).toBe("self_action");
  });

  it("TE-19: createAdminUser POSTs email, role and reason with the session token and returns the one-time password", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ email: "n@x.co", role: "ops", temporary_password: "TEST-ONLY-pw", must_change_password: true }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect(await createAdminUser(fake().c, { email: "n@x.co", role: "ops", reason: "new ops hire" })).toMatchObject({ email: "n@x.co", temporary_password: "TEST-ONLY-pw" });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/functions\/v1\/admin-create-user$/);
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer jwt-1");
    expect(init.cache).toBe("no-store");
    expect(JSON.parse(init.body as string)).toEqual({ email: "n@x.co", role: "ops", reason: "new ops hire" });
  });

  it("TE-19: admin-create-user refusals map to plain codes", async () => {
    const run = async (status: number, error: string) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error }), { status })));
      return code(createAdminUser(fake().c, { email: "n@x.co", role: "ops", reason: "r" }));
    };
    expect(await run(409, "at most 2 super admins")).toBe("super_admin_limit");
    expect(await run(409, "that email already has an invite or account")).toBe("already_exists");
    expect(await run(403, "step-up required")).toBe("needs_stepup");
    expect(await run(403, "not allowed")).toBe("needs_stepup"); // super admin screen: stale second factor
    expect(await run(429, "too many account actions, try again later")).toBe("rate_limited");
    expect(await run(400, "valid email required")).toBe("bad_input");
    expect(await run(502, "could not create the account")).toBe("unknown");
  });

  it("TE-19: resetAdminPassword POSTs target and reason; 404 is not_found; no session means no request", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ temporary_password: "TEST-ONLY-pw2", must_change_password: true }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect(await resetAdminPassword(fake().c, UUID, "forgot")).toEqual({ temporary_password: "TEST-ONLY-pw2", must_change_password: true });
    expect(JSON.parse((f.mock.calls[0] as [string, RequestInit])[1].body as string)).toEqual({ target: UUID, reason: "forgot" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "not found" }), { status: 404 })));
    expect(await code(resetAdminPassword(fake().c, UUID, "r"))).toBe("not_found");
    const g = vi.fn();
    vi.stubGlobal("fetch", g);
    expect(await code(resetAdminPassword(fake({}, null).c, UUID, "r"))).toBe("not_allowed");
    expect(g).not.toHaveBeenCalled();
  });
});

describe("reporting wrappers (migration …62)", () => {
  it("ADM-11: window and city go as p_days / p_city; the fee preview refusal maps to not_allowed", async () => {
    const a = fake({ data: { salons_live: 1 } });
    await dashboardStats(a.c, { days: 7 });
    expect(a.rpc).toHaveBeenCalledWith("admin_dashboard_stats", { p_city: null, p_days: 7 });
    const b = fake({ error: { code: "42501", message: "not allowed" } });
    expect(await code(feePreview(b.c))).toBe("not_allowed");
    const t = fake({ data: [] });
    await reportTopServices(t.c, { days: 30, limit: 5 });
    expect(t.rpc).toHaveBeenCalledWith("admin_report_top_services", { p_city: null, p_days: 30, p_limit: 5 });
  });
});
