import { describe, expect, it } from "vitest";
import { docsOf, filterQueue, tabCounts } from "./list";

const row = (o: Partial<Parameters<typeof docsOf>[0] & { name: string; owner_name: string; area: string; type: string; overdue: boolean }>) => ({
  name: "Krishna Beauty", owner_name: "Kinjal Mehta", area: "Race Course", type: "parlour", overdue: false, resubmission: false,
  has_front_photo: true, proof_types: ["gumasta"], ...o,
});

describe("A-018 queue filters (the database decides Overdue, ONB-14)", () => {
  const rows = [row({ name: "Ravi Hair Art", owner_name: "Ravi Parmar", area: "Kalavad Road", type: "barber", overdue: true }),
    row({ name: "Om Sai Gents", resubmission: true, type: "barber" }), row({}), row({ name: "Glam Studio", has_front_photo: false })];
  it("tab counts", () => expect(tabCounts(rows)).toEqual({ all: 4, overdue: 1, resubmitted: 1 }));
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
