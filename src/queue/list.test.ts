import { describe, expect, it } from "vitest";
import { docsOf, filterFromParams, filterQueue, tabCounts, viewParams } from "./list";

const row = (o: Partial<Parameters<typeof docsOf>[0] & { name: string; owner_name: string; area: string; type: string; overdue: boolean; locked_by_id: string | null }>) => ({
  name: "Krishna Beauty", owner_name: "Kinjal Mehta", area: "Race Course", type: "parlour", overdue: false, resubmission: false,
  has_front_photo: true, proof_types: ["gumasta"], locked_by_id: null as string | null, ...o,
});

describe("A-018 queue filters (the database decides Overdue, ONB-14)", () => {
  const rows = [row({ name: "Ravi Hair Art", owner_name: "Ravi Parmar", area: "Kalavad Road", type: "barber", overdue: true }),
    row({ name: "Om Sai Gents", resubmission: true, type: "barber", locked_by_id: "me" }), row({ locked_by_id: "rutvik" }), row({ name: "Glam Studio", has_front_photo: false })];
  it("tab counts", () => expect(tabCounts(rows, "me")).toEqual({ all: 4, overdue: 1, resubmitted: 1, mine: 1 }));
  it("PR-28: Mine is what I hold the review lock on", () => {
    expect(filterQueue(rows, { tab: "mine" }, "me").map((r) => r.name)).toEqual(["Om Sai Gents"]);
  });
  it("a saved view round-trips through the URL, keeping only known filters", () => {
    const f = { tab: "overdue" as const, area: "Kalavad Road", q: "" };
    expect(filterFromParams(new URLSearchParams(viewParams(f)))).toEqual({ tab: "overdue", area: "Kalavad Road" });
    expect(filterFromParams(new URLSearchParams("tab=bogus&docs=nope&evil=1"))).toEqual({ tab: "all" });
  });
  it("tabs, search by salon or owner (any case), area, type and documents combine", () => {
    expect(filterQueue(rows, { tab: "overdue" }).map((r) => r.name)).toEqual(["Ravi Hair Art"]);
    expect(filterQueue(rows, { tab: "all", q: "parmar" }).map((r) => r.name)).toEqual(["Ravi Hair Art"]);
    expect(filterQueue(rows, { tab: "all", type: "barber", area: "Race Course" }).map((r) => r.name)).toEqual(["Om Sai Gents"]);
    expect(filterQueue(rows, { tab: "all", docs: "missing" }).map((r) => r.name)).toEqual(["Glam Studio"]);
  });
  it("documents read as drawn: a resubmission is New proof; a missing photo or proof says so", () => {
    expect(docsOf(row({}))).toBe("complete");
    expect(docsOf(row({ resubmission: true }))).toBe("new_proof");
    expect(docsOf(row({ proof_types: [] }))).toBe("missing");
  });
});
