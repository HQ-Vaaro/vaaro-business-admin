import { describe, expect, it } from "vitest";
import { againstPlan, dayMonth, duration, funnel, chartScale, flaggedSalons, lastFullWeek, templatesWaiting } from "./week";

describe("PR-24 last full IST week (Mon to Sun)", () => {
  it("Wed 16 Dec 2026 2:30 PM IST → Mon 7 to Sun 13 Dec 2026", () => {
    const w = lastFullWeek(Date.parse("2026-12-16T09:00:00Z"));
    expect([w.start, w.end, w.label]).toEqual(["2026-12-07", "2026-12-13", "Mon 7 to Sun 13 Dec 2026"]);
  });
  it("Monday 00:30 IST still counts the week that just ended", () => {
    expect(lastFullWeek(Date.parse("2026-12-13T19:00:00Z")).start).toBe("2026-12-07"); // Mon 14 Dec 00:30 IST
  });
  it("a week across months names both", () => expect(lastFullWeek(Date.parse("2026-12-09T09:00:00Z")).label).toBe("Mon 30 Nov to Sun 6 Dec 2026"));
});

describe("Also needs you", () => {
  it("PR-22 flagged ratings group by salon with their average, lowest first", () => {
    const r = (id: string, name: string, avg: number) => ({ salon_id: id, salon_name: name, avg_stars: avg });
    expect(flaggedSalons([r("a", "Sunrise", 2.4), r("a", "Sunrise", 2.4), r("b", "Zenith", 2.3)])).toEqual([{ id: "b", name: "Zenith", average: 2.3 }, { id: "a", name: "Sunrise", average: 2.4 }]);
  });
  it("templates waiting for Meta: distinct templates and the messages (one per language)", () => {
    const t = (key: string, language: string, meta_status: string) => ({ key, language, meta_status });
    expect(templatesWaiting([t("salon_suspended", "hi", "pending"), t("salon_reinstated", "gu", "pending"), t("salon_reinstated", "en", "pending"), t("x", "gu", "approved")]))
      .toEqual({ templates: 2, messages: 3, total: 4 });
  });
});

describe("chart: weekly active salons against the planned pace (PR-03)", () => {
  it("scale tops out at the next 10 above the largest value", () => expect(chartScale([2, 18, 27, 40])).toEqual({ max: 40, ticks: [0, 10, 20, 30, 40] }));
  it("never a zero scale", () => expect(chartScale([0]).max).toBe(10));
  it("against plan reads in words, never colour alone", () => {
    expect([againstPlan(2, 3), againstPlan(5, 5), againstPlan(9, 7), againstPlan(4, null)]).toEqual(["1 behind", "on plan", "2 ahead", "–"]);
  });
});

describe("A-011 labels and funnels", () => {
  it("week axis labels read day and month", () => expect([dayMonth("2026-11-02"), dayMonth("2026-12-07")]).toEqual(["2 Nov", "7 Dec"]));
  it("PR-24: approval median reads as drawn", () => {
    expect(duration(55)).toBe("55 min");
    expect(duration(220)).toBe("3 h 40 min");
    expect(duration(480)).toBe("8 h 00 min");
    expect(duration(1500)).toBe("1 d 1 h");
  });
  it("funnel shares are of the first step; an empty funnel is 0, not NaN", () => {
    expect(funnel([["Started", 34], ["Sent", 28], ["Live", 20]]).map((r) => r.pct)).toEqual([100, 82, 59]);
    expect(funnel([["Sent", 0], ["Done", 0]]).map((r) => r.pct)).toEqual([0, 0]);
  });
});
