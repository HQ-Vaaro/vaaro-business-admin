import { describe, expect, it } from "vitest";
import { flagManifest } from "./manifest";

describe("flag manifest (TE-11)", () => {
  it("ADM-07: the pilot manifest lists no flags, and every entry has what the page shows", () => {
    expect(flagManifest.flags).toEqual([]);
    for (const f of flagManifest.flags) expect([f.key, f.description, f.owner, f.reviewRef, f.removeBy].every(Boolean)).toBe(true);
  });
});
