import { describe, expect, it } from "vitest";
import { actionWords, formatIst, istDayStart, istWeekStart, pageHref, parseParams, targetHref, toAuditFilter } from "./query";

const ID = "11111111-2222-3333-4444-555555555555";

describe("IST formatting", () => {
  it("a row at 18:45 UTC shows 00:15 the next day", () => {
    expect(formatIst("2026-12-14T18:45:00Z")).toBe("15 Dec 2026, 00:15 IST");
  });
  it("a day starts at 18:30 UTC the evening before", () => {
    expect(istDayStart("2026-12-15")).toBe("2026-12-14T18:30:00.000Z");
    expect(istDayStart("2026-12-15", 1)).toBe("2026-12-15T18:30:00.000Z");
    expect(istDayStart("2026-02-31")).toBeNull();
    expect(istDayStart("nope")).toBeNull();
  });
  it("the IST week starts on Monday, even when UTC is still the day before", () => {
    expect(istWeekStart(Date.parse("2026-12-14T20:00:00Z"))).toBe("2026-12-14"); // Mon 14 UTC evening = Tue 15 IST
    expect(istWeekStart(Date.parse("2026-12-13T19:00:00Z"))).toBe("2026-12-14"); // Sun UTC = Mon 00:30 IST
    expect(istWeekStart(Date.parse("2026-12-13T18:00:00Z"))).toBe("2026-12-07"); // Sun 23:30 IST
  });
});

describe("filters to query", () => {
  it("maps every filter, with an inclusive IST end day, and asks for one extra row", () => {
    const { filters, cursors } = parseParams({ actor: ID, action: "phone_revealed", target: "profiles", from: "2026-12-10", to: "2026-12-12", c: "90,60" });
    expect(toAuditFilter(filters, cursors)).toEqual({
      actorId: ID, action: "phone_revealed", targetTable: "profiles",
      from: "2026-12-09T18:30:00.000Z", to: "2026-12-12T18:30:00.000Z", after: 60, limit: 26,
    });
  });
  it("empty filters send nulls; bad values are dropped with a warning", () => {
    const p = parseParams({ actor: "not-a-uuid", from: "2026-13-01", c: "x,-1,5" });
    expect(p.warnings).toEqual(["badActor", "badDate"]);
    expect(toAuditFilter(p.filters, p.cursors)).toMatchObject({ actorId: null, from: null, after: 5 });
  });
  it("page links keep filters and push or pop the cursor stack", () => {
    const f = { actor: "", action: "phone_revealed", target: "", from: "", to: "" };
    expect(pageHref(f, [])).toBe("/audit?action=phone_revealed");
    expect(pageHref(f, [90, 60])).toBe("/audit?action=phone_revealed&c=90%2C60");
  });
});

describe("action words and targets", () => {
  it("known actions read as plain words; unknown ones fall back to the raw name", () => {
    expect(actionWords("phone_revealed")).toBe("Revealed a customer's phone number");
    expect(actionWords("future_thing")).toBe("future_thing");
  });
  it("links only salons and customers with a real id", () => {
    expect(targetHref("salons", ID, "salon_approved")).toBe(`/salons/${ID}`);
    expect(targetHref("profiles", ID, "phone_revealed")).toBe(`/customers/${ID}`);
    expect(targetHref("profiles", ID, "admin_role_changed")).toBeNull();
    expect(targetHref("profiles", `${ID} admin>ops`, "x")).toBeNull();
    expect(targetHref("media_assets", ID, "media_deleted")).toBeNull();
    expect(targetHref("profiles", null, "customer_searched")).toBeNull();
  });
});
