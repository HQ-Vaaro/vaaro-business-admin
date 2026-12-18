import { describe, expect, it } from "vitest";
import { visibleNav } from "./nav";

const labels = (caps: string[]) => visibleNav(caps).map((n) => n.label);
// capabilities as in migration 20261212000053 (role matrix, design F10)
const OPS = ["city_manage", "salon_review", "salon_search", "salon_suspend"];
const SUPPORT = ["booking_timeline", "customer_lookup", "phone_reveal", "privacy_requests", "rating_moderation"];

// Pages every admin role may read (Settings, Task 20; Templates, Cities, Flags, Task 21)
const READ = ["Templates", "Cities and areas", "Feature flags", "Settings", "Catalogue", "Reports"];
const byOrder = (names: string[]) => (caps: string[]) => labels(caps).filter((l) => names.includes(l));

describe("nav (a link is never the control; the database still refuses)", () => {
  it("ops sees queue and salons but no Audit log or Customers", () => {
    expect(labels(OPS)).toEqual(expect.arrayContaining(["Salon approvals", "Salons"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Audit log"]));
    expect(labels(OPS)).not.toEqual(expect.arrayContaining(["Customers"]));
  });
  it("support sees Customers and Privacy", () => {
    expect(labels(SUPPORT)).toEqual(expect.arrayContaining(["Customers", "Privacy", "Bookings", "Ratings"]));
  });
  it("finance sees only the read pages", () => {
    expect(byOrder(["Salon approvals", "Salons", "Customers", "Privacy", "Bookings", "Ratings", "Audit log"])(["shadow_fee_analytics"])).toEqual([]);
    expect(labels(["shadow_fee_analytics"])).toEqual(expect.arrayContaining(READ));
  });
  it("TE-19: Team is in the nav for admin_manage (super admin) only", () => {
    expect(labels(["admin_manage"])).toContain("Team");
    for (const caps of [OPS, SUPPORT, ["shadow_fee_analytics"]]) expect(labels(caps)).not.toContain("Team");
  });
  it("super admin sees all", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage"])).toEqual(expect.arrayContaining(["Salon approvals", "Salons", "Customers", "Privacy", "Bookings", "Ratings", "Audit log", ...READ]));
  });
  it("design v2: nav is grouped in the design order and Dashboard is for every admin", () => {
    const groups = [...new Set(visibleNav([...OPS, ...SUPPORT, "audit_view", "admin_manage", "shadow_fee_analytics"]).map((n) => n.group))];
    expect(groups).toEqual(["Overview", "Review and trust", "Marketplace", "Platform"]); // TE-21 approved design sidebar
    expect(labels(["shadow_fee_analytics"])).toContain("Dashboard");
  });
  it("FE-01: Shadow ledger shows for finance only (shadow_fee_analytics), as an Off preview", () => {
    expect(labels(["shadow_fee_analytics"])).toContain("Shadow ledger");
    for (const caps of [OPS, SUPPORT]) expect(labels(caps)).not.toContain("Shadow ledger");
  });
  it("TE-21: design order inside each group (Platform keeps the routes the design has no slot for, after Settings)", () => {
    const all = labels([...OPS, ...SUPPORT, "audit_view", "admin_manage", "shadow_fee_analytics"]);
    expect(all).toEqual(["Dashboard", "Reports", "Salon approvals", "Ratings", "Salons", "Customers", "Bookings", "Shadow ledger", "Catalogue",
      "Team", "Audit log", "Privacy", "Settings", "Cities and areas", "Templates", "Feature flags", "Open questions"]);
  });
  it("FE-10: no Rewards item while the rewards layer is post-pilot (no page exists)", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage", "shadow_fee_analytics"])).not.toContain("Rewards");
  });
});
