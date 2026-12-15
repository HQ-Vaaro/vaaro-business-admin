import { describe, expect, it } from "vitest";
import { countLabel, ruleNumber, safe } from "./summary";

describe("dashboard helpers", () => {
  it("ADM-11: a refused read becomes null, not a crash", async () => {
    expect(await safe(async () => { throw new Error("not_allowed"); })).toBeNull();
    expect(await safe(async () => 3)).toBe(3);
  });
  it("TE-06: a full page is shown as a lower bound", () => {
    expect(countLabel(7, 100)).toBe("7");
    expect(countLabel(100, 100)).toBe("100+");
    expect(countLabel(null, 100)).toBe("–");
  });
  it("PR-03: the pilot goal is read from settings, never hard-coded", () => {
    expect(ruleNumber([{ rule_id: "PR-03", value: 40 }], "PR-03")).toBe(40);
    expect(ruleNumber([{ rule_id: "PR-03", value: "x" }], "PR-03")).toBeNull();
    expect(ruleNumber(null, "PR-03")).toBeNull();
  });
});
