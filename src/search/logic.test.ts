import { describe, expect, it } from "vitest";
import { AdminError } from "../admin-client";
import { detailReasonError, istTime, messageFor, revealReasonError, stepUpped } from "./logic";

describe("DA-03: reveal reason", () => {
  it("needs 10 to 500 characters after trimming", () => {
    expect(revealReasonError("too short")).not.toBeNull();
    expect(revealReasonError("   short   ")).not.toBeNull();
    expect(revealReasonError("caller verification")).toBeNull();
    expect(revealReasonError("x".repeat(501))).not.toBeNull();
  });
  it("the detail reason only needs something", () => {
    expect(detailReasonError("  ")).not.toBeNull();
    expect(detailReasonError("a")).toBeNull();
  });
});
describe("messages and time", () => {
  it("maps rate_limited to the daily limit message and hides unknown error text", () => {
    expect(messageFor(new AdminError("rate_limited"))).toMatch(/limit/);
    expect(messageFor(new Error("pg: secret detail"))).not.toMatch(/secret/);
  });
  it("shows India time: 08:32 UTC is 14:02", () => {
    expect(istTime(new Date("2026-12-14T08:32:00Z"))).toBe("14:02");
  });
});
describe("stepUpped", () => {
  it("asks once on needs_stepup then retries", async () => {
    let n = 0;
    const act = async () => { if (n++ === 0) throw new AdminError("needs_stepup"); return "ok"; };
    expect(await stepUpped(act, async () => true)).toBe("ok");
    expect(n).toBe(2);
  });
  it("throws needs_stepup when cancelled, and passes other errors through", async () => {
    await expect(stepUpped(async () => { throw new AdminError("needs_stepup"); }, async () => false)).rejects.toMatchObject({ code: "needs_stepup" });
    await expect(stepUpped(async () => { throw new AdminError("rate_limited"); }, async () => true)).rejects.toMatchObject({ code: "rate_limited" });
  });
});
