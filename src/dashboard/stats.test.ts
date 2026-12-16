import { describe, expect, it } from "vitest";
import { feeCell, rupees } from "./stats";

describe("dashboard numbers", () => {
  it("FE-02: fee amounts are paise from settings", () => {
    expect(rupees(0)).toBe("₹0");
    expect(rupees(123000)).toBe("₹1,230");
    expect(rupees(150)).toBe("₹1.50");
  });
  it("FE-01: a missing preview row is null, not zero", () => {
    expect(feeCell([{ model: "marketplace_only", source: "all", bookings: 2, amount_paise: 3000 }], "every_online", "all")).toBeNull();
  });
});
import { cleanDays, share } from "./stats";
describe("report window", () => {
  it("only offered windows pass; anything else falls back", () => {
    expect(cleanDays("30")).toBe(30);
    expect(cleanDays("500")).toBe(14);
    expect(cleanDays(undefined)).toBe(14);
    expect(cleanDays(["7", "9"])).toBe(7);
  });
  it("share of zero is a dash", () => { expect(share(1, 0)).toBe("–"); expect(share(1, 4)).toBe("25 %"); });
});
