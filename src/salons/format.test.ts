import { describe, expect, it } from "vitest";
import { hoursLine, listHref, parseList, statusChip, toCsv, whenIst } from "./format";
import { suspendReady } from "./suspend";

describe("A-033 salons list params", () => {
  it("keeps only known tabs, types and a real cursor", () => {
    expect(parseList({ tab: "flagged", q: "  yk ", type: "barber", area: "Kalawad Road", an: "YK", ai: "00000000-0000-0000-0000-000000000001" })).toEqual({
      tab: "flagged", q: "yk", type: "barber", area: "Kalawad Road", after: { name: "YK", id: "00000000-0000-0000-0000-000000000001" },
    });
    expect(parseList({ tab: "bogus", type: "spa", an: "YK", ai: "nope" })).toEqual({ tab: "all", q: "", type: null, area: null, after: null });
  });
  it("builds links that drop empty values and the cursor when the filter changes", () => {
    expect(listHref({ tab: "all", q: "", type: null, area: null, after: null })).toBe("/salons");
    expect(listHref({ tab: "live", q: "yk", type: "unisex", area: null, after: { name: "A", id: "x" } })).toBe("/salons?tab=live&q=yk&type=unisex&an=A&ai=x");
  });
});

describe("A-036 status chip", () => {
  it("names each status with a word, never colour alone", () => {
    expect(statusChip("live")).toEqual({ label: "Live", tone: "ok" });
    expect(statusChip("suspended")).toEqual({ label: "Suspended", tone: "bad" });
    expect(statusChip("pending")).toEqual({ label: "Waiting", tone: "warn" });
    expect(statusChip("rejected")).toEqual({ label: "Needs fix", tone: "warn" });
    expect(statusChip("odd")).toEqual({ label: "odd", tone: "" });
  });
});

describe("IST times as drawn on A-036 / A-040", () => {
  const now = Date.parse("2026-12-16T06:50:00Z"); // Wed 16 Dec 12:20 PM IST
  it("says Today, Yesterday, then the weekday and date", () => {
    expect(whenIst("2026-12-16T08:56:00Z", now)).toBe("Today 2:26 PM");
    expect(whenIst("2026-12-15T15:10:00Z", now)).toBe("Yesterday 8:40 PM");
    expect(whenIst("2026-12-15T15:10:00Z", now, false)).toBe("Yesterday");
    expect(whenIst("2026-12-08T06:35:00Z", now)).toBe("Tue 8 Dec 12:05 PM");
    expect(whenIst(null, now)).toBe("");
  });
});

describe("PR-21 / PR-20 suspend dialog", () => {
  it("turns Suspend on only with a reason, a note and a 6-digit code", () => {
    expect(suspendReady({ code: null, note: "x", otp: "123456" })).toBe(false);
    expect(suspendReady({ code: "abuse", note: "  ", otp: "123456" })).toBe(false);
    expect(suspendReady({ code: "abuse", note: "Case A-0412", otp: "12345" })).toBe(false);
    expect(suspendReady({ code: "abuse", note: "Case A-0412", otp: "384 129" })).toBe(true);
  });
});

describe("A-036 hours line", () => {
  it("groups days with the same hours and names closed days", () => {
    const wk = (d: number[], opens: string, closes: string) => d.map((weekday) => ({ weekday, opens, closes }));
    expect(hoursLine([...wk([1, 2, 3, 4, 5, 6], "10:00:00", "20:30:00")])).toBe("Mon to Sat 10:00 AM to 8:30 PM · Sun closed");
    expect(hoursLine([...wk([1, 2, 3, 4, 5], "09:00:00", "22:00:00"), ...wk([6, 0], "09:00:00", "23:00:00")])).toBe("Mon to Fri 9:00 AM to 10:00 PM · Sat and Sun 9:00 AM to 11:00 PM");
    expect(hoursLine([])).toBe("");
  });
});

describe("DA-19 (Q65) salon list CSV", () => {
  it("quotes every cell, doubles quotes and defuses spreadsheet formulas", () => {
    expect(toCsv(["name", "area"], [["Ravi \"Hair\" Art", "Kalawad Road"], ["=HYPERLINK(\"x\")", null], ["+91 bad", 4.5]])).toBe(
      "\"name\",\"area\"\r\n\"Ravi \"\"Hair\"\" Art\",\"Kalawad Road\"\r\n\"'=HYPERLINK(\"\"x\"\")\",\"\"\r\n\"'+91 bad\",\"4.5\"\r\n",
    );
  });
});
