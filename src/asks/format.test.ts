import { describe, expect, it } from "vitest";
import { askChip, busiest, listHref, nextStep, parseAsks, shortDay, subtitle } from "./format";

describe("A-128 Salon requests list params", () => {
  it("keeps only known statuses and a whole page number", () => {
    expect(parseAsks({ status: "opt_out_pending", q: "  trims ", page: "3" })).toEqual({ status: "opt_out_pending", q: "trims", page: 3 });
    expect(parseAsks({ status: "bogus", page: "-2" })).toEqual({ status: null, q: "", page: 1 });
    expect(parseAsks({ page: "1.5x" })).toEqual({ status: null, q: "", page: 1 });
  });
  it("builds links without empty values", () => {
    expect(listHref({ status: null, q: "", page: 1 })).toBe("/salon-requests");
    expect(listHref({ status: "new", q: "trims", page: 2 })).toBe("/salon-requests?status=new&q=trims&page=2");
  });
});

describe("PR-32 status chips have words, not colour alone", () => {
  it("names each status; Q73 opt-out reads as a task", () => {
    expect(askChip("new")).toEqual({ label: "New", tone: "warn", icon: "star" });
    expect(askChip("joined")).toEqual({ label: "Joined", tone: "ok", icon: "check" });
    expect(askChip("opt_out_pending").label).toBe("Opt-out to confirm");
    expect(askChip("not_interested")).toEqual({ label: "Not interested", tone: "", icon: "close" });
  });
});

describe("A-128 Next step", () => {
  it("is the latest field note, else a step for the status", () => {
    expect(nextStep({ status: "contacted", latest_note: { body: "Visited 17 Dec, owner thinking", created_at: "2026-12-17T10:00:00Z" } }, null)).toBe("Visited 17 Dec, owner thinking");
    expect(nextStep({ status: "new", latest_note: null }, null)).toBe("Visit the salon");
    expect(nextStep({ status: "opt_out_pending", latest_note: null }, null)).toBe("Confirm with the owner");
    expect(nextStep({ status: "joined", latest_note: null }, null)).toBe("In Salon approvals");
    expect(nextStep({ status: "joined", latest_note: null }, "live")).toBe("Live on Vaaro");
  });
});

describe("dates and the subtitle (IST)", () => {
  it("shows a short day", () => {
    expect(shortDay("2026-12-09T05:00:00Z")).toBe("9 Dec");
    expect(shortDay("2026-12-02T20:00:00Z")).toBe("3 Dec"); // 1:30 AM IST on 3 Dec
    expect(shortDay(null)).toBe("");
  });
  it("reads like the design", () => {
    expect(subtitle({ all: 6, asks: 43, first_asked: "2026-12-03T05:00:00Z" })).toBe("6 salons customers asked for · 43 asks since 3 Dec");
    expect(subtitle({ all: 1, asks: 1, first_asked: "2026-12-03T05:00:00Z" })).toBe("1 salon customers asked for · 1 ask since 3 Dec");
    expect(subtitle({ all: 0, asks: 0, first_asked: null })).toBe("No customer has asked for a salon yet.");
  });
  it("A-131: the busiest day in a sentence", () => {
    const days = [{ day: "2026-12-03", n: 1 }, { day: "2026-12-07", n: 2 }, { day: "2026-12-08", n: 2 }, { day: "2026-12-15", n: 1 }];
    expect(busiest(days, 8)).toBe("8 people over 13 days: the busiest day was 7 Dec with 2.");
    expect(busiest([], 0)).toBe("");
  });
});
