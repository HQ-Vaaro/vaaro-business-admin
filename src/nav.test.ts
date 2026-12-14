import { describe, expect, it } from "vitest";
import { visibleNav } from "./nav";

const labels = (caps: string[]) => visibleNav(caps).map((n) => n.label);
// capabilities as in migration 20261212000053 (role matrix, design F10)
const OPS = ["city_manage", "salon_review", "salon_search", "salon_suspend"];
const SUPPORT = ["booking_timeline", "customer_lookup", "phone_reveal", "privacy_requests", "rating_moderation"];

// Pages every admin role may read (Settings, Task 20; Templates, Cities, Flags, Task 21)
const READ = ["Templates", "Cities and areas", "Feature flags", "Settings"];
const byOrder = (names: string[]) => (caps: string[]) => labels(caps).filter((l) => names.includes(l));

describe("nav (a link is never the control; the database still refuses)", () => {
  it("ops sees queue and salons but no Audit log or Customers", () => {
    expect(labels(OPS)).toEqual(expect.arrayContaining(["Approval queue", "Salons"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Audit log"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Customers"]));
  });
  it("support sees Customers and Privacy requests", () => {
    expect(labels(SUPPORT)).toEqual(expect.arrayContaining(["Customers", "Privacy requests", "Bookings", "Ratings"]));
  });
  it("finance sees only the read pages", () => {
    expect(byOrder(["Approval queue", "Salons", "Customers", "Privacy requests", "Bookings", "Ratings", "Audit log"])(["shadow_fee_analytics"])).toEqual([]);
    expect(labels(["shadow_fee_analytics"])).toEqual(expect.arrayContaining(READ));
  });
  it("TE-19: Admins is in the nav for admin_manage (super admin) only", () => {
    expect(labels(["admin_manage"])).toContain("Admins");
    for (const caps of [OPS, SUPPORT, ["shadow_fee_analytics"]]) expect(labels(caps)).not.toContain("Admins");
  });
  it("super admin sees all", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage"])).toEqual(expect.arrayContaining(["Approval queue", "Salons", "Customers", "Privacy requests", "Bookings", "Ratings", "Audit log", ...READ]));
  });
});
