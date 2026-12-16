import { describe, expect, it } from "vitest";
import { againstPlan, chartScale, flaggedSalons, lastFullWeek, templatesWaiting, weekBookings } from "./week";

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

describe("BK-01 bookings by source in the week", () => {
  const day = (d: string, n: number) => ({ day: d, marketplace: n, own_channel: 1, walk_in: 2, phone: 0 });
  it("counts only days inside the week", () => {
    const t = weekBookings([day("2026-12-06", 50), day("2026-12-07", 3), day("2026-12-13", 4), day("2026-12-14", 50)], { start: "2026-12-07", end: "2026-12-13" });
    expect(t).toEqual({ total: 13, marketplace: 7, own_channel: 2, walk_in: 4, phone: 0 });
  });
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
