import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Approved Admin v2 design (TE-21): admin/HANDOFF.md §2 and system/lib.js `C`. The CSS variables are the only place these live.
const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const root = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
const v = (name: string) => root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();

const HANDOFF: Record<string, string> = {
  ink: "#111111", cream: "#F6F5F2", white: "#FFFFFF", grey: "#5C5C5C", ink2: "#3F3E3A", chip: "#F0EEE9", line: "#E2E0DA",
  edge: "#85837D", green: "#16794A", "green-p": "#126640", "green-t": "#E7F4EC", "green-ink": "#0F5C37", amber: "#8A5000",
  "amber-t": "#FFF4E0", red: "#A11D12", "red-p": "#8A170F", "red-t": "#FBEAE8", faint: "#8C8A84", "btn-line": "#CFCCC4", placeholder: "#6F6D67",
};

describe("TE-21 design tokens match the approved Admin v2 handoff", () => {
  for (const [k, hex] of Object.entries(HANDOFF)) it(`--${k} is ${hex}`, () => expect(v(k)?.toUpperCase()).toBe(hex));
  it("shape: radius 8 controls, 10 cards, 12 dialogs, 6 pills; sidebar 232, rail 88, top bar 52", () => {
    expect([v("r-ctl"), v("r-card"), v("r-dlg"), v("r-pill"), v("side-w"), v("rail-w"), v("bar-h")]).toEqual(["8px", "10px", "12px", "6px", "232px", "88px", "52px"]);
  });
  it("focus ring is 2px white then 2px ink", () => expect(v("ring")).toBe("0 0 0 2px #fff, 0 0 0 4px #111"));
  it("BR-04 / HANDOFF: only weights 400 and 600 appear in the CSS", () => {
    const weights = new Set([...css.matchAll(/font-weight:\s*(\d+)/g)].map((m) => m[1]));
    expect([...weights].filter((w) => w !== "400" && w !== "600")).toEqual([]);
  });
});
