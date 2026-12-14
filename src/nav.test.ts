import { describe, expect, it } from "vitest";
import { visibleNav } from "./nav";

const labels = (caps: string[]) => visibleNav(caps).map((n) => n.label);
// capabilities as in migration 20261212000053 (role matrix, design F10)
const OPS = ["city_manage", "salon_review", "salon_search", "salon_suspend"];
const SUPPORT = ["booking_timeline", "customer_lookup", "phone_reveal", "privacy_requests", "rating_moderation"];

describe("nav (a link is never the control; the database still refuses)", () => {
  it("ops sees queue and salons but no Audit log or Customers", () => {
    expect(labels(OPS)).toEqual(["Approval queue", "Salons"]);
  });
  it("support sees Customers, Bookings and Ratings", () => {
    expect(labels(SUPPORT)).toEqual(["Customers", "Bookings", "Ratings"]);
  });
  it("finance sees none of Slice 1's pages", () => {
    expect(labels(["shadow_fee_analytics"])).toEqual([]);
  });
  it("super admin sees every page", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage"])).toEqual(["Approval queue", "Salons", "Customers", "Bookings", "Ratings", "Audit log"]);
  });
});
