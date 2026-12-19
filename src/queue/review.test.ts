import { describe, expect, it } from "vitest";
import { hoursSummary, position, requiredLeft } from "./review";

const h = (weekday: number, opens = "09:30:00", closes = "21:00:00") => ({ weekday, opens, closes });

describe("A-024 what the owner wrote", () => {
  it("one line when the open days share their times; closed days named", () =>
    expect(hoursSummary([1, 2, 3, 4, 5, 6].map((d) => h(d)))).toBe("Mon to Sat, 9:30 AM to 9:00 PM · Sun closed"));
  it("different times are listed day by day", () =>
    expect(hoursSummary([h(1), h(2, "10:00:00", "20:00:00")])).toBe("Mon 9:30 AM to 9:00 PM · Tue 10:00 AM to 8:00 PM · Wed, Thu, Fri, Sat, Sun closed"));
  it("no hours given", () => expect(hoursSummary([])).toBe("Not given"));
});

describe("A-024 place in the queue (oldest first, from the database)", () => {
  const rows = [{ salon_id: "a" }, { salon_id: "b" }, { salon_id: "c" }];
  it("middle", () => expect(position(rows, "b")).toEqual({ i: 2, n: 3, prev: "a", next: "c" }));
  it("first and last have no neighbour on that side", () => {
    expect(position(rows, "a")).toMatchObject({ prev: null, next: "b" });
    expect(position(rows, "c")).toMatchObject({ prev: "b", next: null });
  });
  it("not on the loaded page", () => expect(position(rows, "z")).toBeNull());
});

describe("PR-06 Approve turns on only with all required checks", () => {
  it("counts required checks left; the optional one never blocks", () => {
    expect(requiredLeft([true, true, true, false], 4)).toBe(1);
    expect(requiredLeft([true, true, true, true, false], 4)).toBe(0);
  });
});
