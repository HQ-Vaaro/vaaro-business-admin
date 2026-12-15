import { describe, expect, it } from "vitest";
import { bookingTotals, feeCell, percent, rupees } from "./stats";

const stats = { days: [{ day: "d1", marketplace: 2, own_channel: 1, walk_in: 5, phone: 1 }, { day: "d2", marketplace: 0, own_channel: 0, walk_in: 3, phone: 0 }], salons_live: 1, salons_goal: 40, applications_waiting: 0, oldest_application_hours: null, no_shows: 1, no_show_rate: 0.068, queue_joins: 0 };

describe("dashboard numbers", () => {
  it("BK-01: app bookings are marketplace plus own link", () => {
    expect(bookingTotals(stats)).toEqual({ total: 12, fromApp: 3, other: 9, max: 9 });
  });
  it("an empty window does not divide by zero", () => {
    expect(bookingTotals({ ...stats, days: [] }).max).toBe(1);
  });
  it("no-show rate arrives as a fraction", () => expect(percent(0.068)).toBe("6.8 %"));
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
