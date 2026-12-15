import { describe, expect, it } from "vitest";
import { actionWords } from "./query";

// Design: Audit log reads in plain words ("Approved salon"), never a raw database name. Names below are the ones the database writes today.
describe("audit action labels (design: Audit, Dashboard activity)", () => {
  const written = ["booking_opened", "customer_opened", "customer_searched", "customer_list_exported", "phone_revealed", "reveal_blocked", "salon_review_opened", "salon_approved", "salon_rejected", "salon_suspended", "salon_unsuspended", "proof_link_issued", "admin_role_changed", "admin_deactivated", "admin_reactivated", "admin_password_changed", "area_city_assigned", "areas_synced", "city_active_set", "city_added", "rating_hidden", "rating_unhidden", "setting_changed", "setting_change_refused", "setting_rolled_back", "template_status_set", "dpdp_export_created", "dpdp_request_updated", "dpdp_erasure_approved", "dpdp_erasure_executed", "recovery_code_used", "recovery_code_failed"];
  it.each(written)("%s has plain words", (a) => { expect(actionWords(a)).not.toBe(a); expect(actionWords(a)).not.toMatch(/_/); });
  it("an unknown action still shows its raw name rather than hiding it", () => { expect(actionWords("brand_new_action")).toBe("brand_new_action"); });
});
