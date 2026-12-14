import { describe, expect, it } from "vitest";
import { cleanFilters, nextAfter, pageHref, rupees } from "./logic";

describe("booking list filters (DA-12, ADM-03)", () => {
  it("keeps valid values and blanks anything the server would not accept", () => {
    const f = cleanFilters({ q: "  ABCD1234 ", from: "2026-12-01", to: "nope", status: "done", salon: "x", after: "garbage" });
    expect(f).toEqual({ q: "abcd1234", from: "2026-12-01", to: "", status: "done", salon: "", after: "" });
  });
  it("a name or phone typed in the id box is dropped, not sent", () => {
    expect(cleanFilters({ q: "Priya" }).q).toBe("");
    expect(cleanFilters({ q: "+919876543210" }).q).toBe("");
  });
  it("walk_in is not a status or source choice here; unknown status is dropped", () => {
    expect(cleanFilters({ status: "walk_in" }).status).toBe("");
  });
  it("next cursor only on a full page, and the link keeps the filters", () => {
    const row = { slot_start: "2026-12-01T05:00:00+00:00" };
    expect(nextAfter(Array(24).fill(row))).toBeNull();
    expect(nextAfter(Array(25).fill(row))).toBe(row.slot_start);
    expect(pageHref(cleanFilters({ status: "done" }), "2026-12-01T05:00:00+00:00")).toBe("/bookings?status=done&after=2026-12-01T05%3A00%3A00%2B00%3A00");
  });
  it("price shows rupees", () => expect(rupees(15050)).toBe("₹150.5"));
});
