import { describe, expect, it } from "vitest";
import { areaOf, formatValue, groupRows, readOnlyReason, validateInput, type Row } from "./logic";

const row = (o: Partial<Row> = {}): Row => ({
  key: "late_grace_minutes", rule_id: "BK-03", label: "Late rule", kind: "int", min_value: 0, max_value: 60, unit: "minutes", allowed: null as never,
  editable_by: ["super_admin"], restart_note: null as never, launch_value: 10, value: 10, updated_at: "2026-12-14T00:00:00Z", can_edit: true,
  last_changed_by: null as never, last_changed_at: null as never, ...o,
});

describe("validateInput (client side; the database checks again, ADM-05)", () => {
  it("ADM-05: accepts a whole number in range", () => expect(validateInput(row(), "12")).toEqual({ value: 12 }));
  it.each(["", "abc", "1.5", "-1", "61", "1e2"])("ADM-05: blocks %j", (raw) => expect("error" in validateInput(row(), raw)).toBe(true));
  it("blocks an unchanged value", () => expect("error" in validateInput(row(), "10")).toBe(true));
  it("range text names the limits and unit", () => expect(validateInput(row(), "99")).toEqual({ error: "Enter a whole number between 0 and 60 minutes." }));
  it("text kind must be one of the allowed values", () => {
    const r = row({ kind: "text", allowed: ["a", "b"], value: "a", min_value: null as never, max_value: null as never });
    expect(validateInput(r, "b")).toEqual({ value: "b" });
    expect("error" in validateInput(r, "c")).toBe(true);
  });
  it("bool", () => {
    const r = row({ kind: "bool", value: false });
    expect(validateInput(r, "true")).toEqual({ value: true });
    expect("error" in validateInput(r, "maybe")).toBe(true);
  });
});

describe("display", () => {
  it("formats values with unit", () => {
    expect(formatValue(row(), 10)).toBe("10 minutes");
    expect(formatValue(row({ unit: null as never }), 5)).toBe("5");
    expect(formatValue(row({ kind: "bool" }), true)).toBe("Yes");
  });
  it("read-only reason names the roles that can edit", () => {
    expect(readOnlyReason(row({ editable_by: ["super_admin", "finance"] }))).toBe("Only Super Admin and Finance can change this.");
    expect(readOnlyReason(row())).toBe("Only Super Admin can change this.");
  });
  it("groups by area in a fixed order and puts unknown keys under Other", () => {
    expect(areaOf("otp_valid_minutes")).toBe("OTP and sign-in");
    expect(areaOf("salon_video_max_mb")).toBe("Media");
    expect(areaOf("fee_amount_paise")).toBe("Shadow fee (analysis only)");
    expect(areaOf("something_new")).toBe("Other");
    expect(areaOf("new_customer_days")).toBe("Booking"); // rule: BK-29 new customer tag (migration 121)
    expect(areaOf("max_proposals_per_booking")).toBe("Booking"); // rule: BK-30 salon proposes a new time (migration 123)
    const g = groupRows([row({ key: "otp_ip_limit" }), row({ key: "late_grace_minutes" })]);
    expect(g.map(([n]) => n)).toEqual(["Booking", "OTP and sign-in"]);
  });
});
