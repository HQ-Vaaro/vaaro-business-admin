import { describe, expect, it } from "vitest";
import { visibleNav } from "./nav";

const labels = (caps: string[]) => visibleNav(caps).map((n) => n.label);
// capabilities as in migration 20261212000053 (role matrix, design F10)
const OPS = ["city_manage", "salon_review", "salon_search", "salon_suspend"];
const SUPPORT = ["booking_timeline", "customer_lookup", "phone_reveal", "privacy_requests", "rating_moderation"];

// Pages every admin role may read (Settings, Task 20; Templates, Cities, Flags, Task 21)
const READ = ["Templates", "Cities and areas", "Feature flags", "Rules and messages", "Services catalogue", "Reports"];
const byOrder = (names: string[]) => (caps: string[]) => labels(caps).filter((l) => names.includes(l));

describe("nav (a link is never the control; the database still refuses)", () => {
  it("ops sees queue and salons but no Audit log or Customers", () => {
    expect(labels(OPS)).toEqual(expect.arrayContaining(["Salon approvals", "Salons"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Audit log"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Customers"]));
  });
  it("support sees Customers and Privacy requests", () => {
    expect(labels(SUPPORT)).toEqual(expect.arrayContaining(["Customers", "Privacy requests", "Bookings", "Ratings"]));
  });
  it("finance sees only the read pages", () => {
    expect(byOrder(["Salon approvals", "Salons", "Customers", "Privacy requests", "Bookings", "Ratings", "Audit log"])(["shadow_fee_analytics"])).toEqual([]);
    expect(labels(["shadow_fee_analytics"])).toEqual(expect.arrayContaining(READ));
  });
  it("TE-19: Admins is in the nav for admin_manage (super admin) only", () => {
    expect(labels(["admin_manage"])).toContain("Admins");
    for (const caps of [OPS, SUPPORT, ["shadow_fee_analytics"]]) expect(labels(caps)).not.toContain("Admins");
  });
  it("super admin sees all", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage"])).toEqual(expect.arrayContaining(["Salon approvals", "Salons", "Customers", "Privacy requests", "Bookings", "Ratings", "Audit log", ...READ]));
  });
  it("design v2: nav is grouped in the design order and Dashboard is for every admin", () => {
    const groups = [...new Set(visibleNav([...OPS, ...SUPPORT, "audit_view", "admin_manage", "shadow_fee_analytics"]).map((n) => n.group))];
    expect(groups).toEqual(["Overview", "Review and trust", "Directory", "Setup", "Business", "Admin"]);
    expect(labels(["shadow_fee_analytics"])).toContain("Dashboard");
  });
  it("FE-01: Fees and revenue shows for finance only (shadow_fee_analytics), as an Off preview", () => {
    expect(labels(["shadow_fee_analytics"])).toContain("Fees and revenue");
    for (const caps of [OPS, SUPPORT]) expect(labels(caps)).not.toContain("Fees and revenue");
  });
});
