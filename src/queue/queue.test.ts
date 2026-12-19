import { describe, expect, it, vi } from "vitest";
import { AdminError } from "../admin-client";
import { cleanCursor, decisionMode, nextCursor, typeLabel, waitingLabel } from "./format";
import { errorText, isStale, runWithStepUp } from "./run";
import { errors } from "../strings/queue";

describe("queue formatting", () => {
  it("ADM-01: waiting shows days and hours", () => {
    expect(waitingLabel(25)).toBe("1 d 1 h");
    expect(waitingLabel(8)).toBe("8 h 00 min");
    expect(waitingLabel(5 + 20 / 60)).toBe("5 h 20 min");
    expect(waitingLabel(55 / 60)).toBe("55 min");
  });
  it("PR-17: salon types read Men / Women / Unisex", () => {
    expect([typeLabel("barber"), typeLabel("parlour"), typeLabel("unisex")]).toEqual(["Men", "Women", "Unisex"]);
  });
  it("keyset: a Next cursor only when the page is full (25)", () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({ submitted_at: `2026-12-1${i % 10}T00:00:00Z` })) as never[];
    expect(nextCursor(rows)).toBe((rows[24] as unknown as { submitted_at: string }).submitted_at);
    expect(nextCursor(rows.slice(0, 24))).toBeNull();
  });
  it("a bad cursor is ignored", () => {
    expect(cleanCursor("x'; drop")).toBeNull();
    expect(cleanCursor("2026-12-14T05:00:00.123456+00:00")).not.toBeNull();
  });
  it("ADM-15: decision bar by status", () => {
    expect(["pending", "live", "suspended", "rejected"].map(decisionMode)).toEqual(["review", "suspend", "unsuspend", "none"]);
  });
});

describe("decisions: step-up and errors", () => {
  it("ADM-14: needs_stepup asks once, then retries once", async () => {
    const act = vi.fn().mockRejectedValueOnce(new AdminError("needs_stepup")).mockResolvedValueOnce("ok");
    const ask = vi.fn().mockResolvedValue(true);
    expect(await runWithStepUp(act, ask)).toBe("ok");
    expect(act).toHaveBeenCalledTimes(2);
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it("a cancelled step-up rethrows needs_stepup and does not retry", async () => {
    const act = vi.fn().mockRejectedValue(new AdminError("needs_stepup"));
    await expect(runWithStepUp(act, async () => false)).rejects.toMatchObject({ code: "needs_stepup" });
    expect(act).toHaveBeenCalledTimes(1);
  });
  it("other errors pass straight through", async () => {
    const ask = vi.fn();
    await expect(runWithStepUp(async () => { throw new AdminError("already_reviewed"); }, ask)).rejects.toMatchObject({ code: "already_reviewed" });
    expect(ask).not.toHaveBeenCalled();
  });
  it("ONB-10: already reviewed reads plainly and marks the page stale", () => {
    const e = new AdminError("already_reviewed");
    expect(errorText(e)).toBe("This application was already reviewed. The page has been reloaded.");
    expect(isStale(e)).toBe(true);
    expect(isStale(new AdminError("bad_input"))).toBe(false);
  });
  it("PR-28: losing the lock to another reviewer has its own words and reloads the page", () => {
    const e = new AdminError("review_locked");
    expect(errorText(e)).toMatch(/Another reviewer has this salon open/);
    expect(isStale(e)).toBe(true);
  });
  it("every error code has a plain message (no raw codes)", () => {
    for (const m of Object.values(errors)) expect(m).toMatch(/^[A-Z]/);
    expect(errorText(new Error("boom"))).toBe(errors.unknown);
  });
});
