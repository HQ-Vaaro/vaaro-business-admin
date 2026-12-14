import { describe, expect, it } from "vitest";
import { visibleNav } from "./nav";

const labels = (caps: string[]) => visibleNav(caps).map((n) => n.label);
// capabilities as in migration 20261212000053 (role matrix, design F10)
const OPS = ["city_manage", "salon_review", "salon_search", "salon_suspend"];
const SUPPORT = ["booking_timeline", "customer_lookup", "phone_reveal", "privacy_requests", "rating_moderation"];

// ADM-06, ADM-07, ADM-11: every role reads these pages (Task 21)
const READ = ["Templates", "Cities and areas", "Feature flags"];

describe("nav (a link is never the control; the database still refuses)", () => {
  it("ops sees queue and salons but no Audit log or Customers", () => {
    expect(labels(OPS)).toEqual(["Approval queue", "Salons", ...READ]);
  });
  it("support sees Customers only", () => {
    expect(labels(SUPPORT)).toEqual(["Customers", ...READ]);
  });
  it("finance sees none of Slice 1's pages, only the read-only ops pages", () => {
    expect(labels(["shadow_fee_analytics"])).toEqual(READ);
  });
  it("super admin sees all four", () => {
    expect(labels([...OPS, ...SUPPORT, "audit_view", "admin_manage"])).toEqual(["Approval queue", "Salons", "Customers", "Audit log", ...READ]);
  });
});

describe("nav (Task 21): every real role sees the read-only ops pages", () => {
  it("each role holds a capability that opens them", () => {
    for (const caps of [OPS, SUPPORT, ["shadow_fee_analytics"], ["admin_manage"]]) expect(labels(caps)).toEqual(expect.arrayContaining(READ));
  });
});
