import { describe, expect, it } from "vitest";
import type { TemplateRow } from "../admin-client";
import { blockedTotal, matrix } from "./logic";

const row = (key: string, language: string, meta_status: string, blocked_messages: number): TemplateRow =>
  ({ key, language, meta_status, blocked_messages, meta_reason: "", checked_at: "" });

describe("template matrix", () => {
  it("ADM-06: a key's blocked count is counted once, not once per language", () => {
    const rows = [row("otp", "gu", "rejected", 4), row("otp", "en", "approved", 0), row("otp", "hi", "draft", 4), row("a", "en", "paused", 2)];
    expect(blockedTotal(rows)).toBe(6);
  });
  it("nothing blocked gives 0", () => {
    expect(blockedTotal([row("otp", "gu", "approved", 0)])).toBe(0);
  });
  it("one row per key with a cell per language", () => {
    const m = matrix([row("a", "gu", "draft", 0), row("a", "en", "approved", 0), row("b", "gu", "draft", 1)]);
    expect(m.map((r) => r.key)).toEqual(["a", "b"]);
    expect(m[0]!.status.en!.meta_status).toBe("approved");
    expect(m[1]!.blocked).toBe(1);
  });
});
