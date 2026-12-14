import { describe, expect, it, vi } from "vitest";
import { withStepUp } from "./stepup";

describe("withStepUp", () => {
  it("passes a normal result straight through without asking", async () => {
    const ask = vi.fn();
    expect(await withStepUp(async () => ({ ok: 1 }), ask)).toEqual({ ok: 1 });
    expect(ask).not.toHaveBeenCalled();
  });
  it("on needs_stepup asks once, then retries once", async () => {
    const act = vi.fn().mockResolvedValueOnce({ error: "needs_stepup" }).mockResolvedValueOnce({ ok: 2 });
    expect(await withStepUp(act, async () => true)).toEqual({ ok: 2 });
    expect(act).toHaveBeenCalledTimes(2);
  });
  it("does not retry when the admin cancels the dialog", async () => {
    const act = vi.fn().mockResolvedValue({ error: "needs_stepup" });
    expect(await withStepUp(act, async () => false)).toEqual({ error: "needs_stepup" });
    expect(act).toHaveBeenCalledTimes(1);
  });
  it("retries only once even if the server still says needs_stepup", async () => {
    const act = vi.fn().mockResolvedValue({ error: "needs_stepup" });
    await withStepUp(act, async () => true);
    expect(act).toHaveBeenCalledTimes(2);
  });
});
