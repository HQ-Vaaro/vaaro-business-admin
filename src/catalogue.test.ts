import { describe, expect, it } from "vitest";
import { COMMON_SERVICES } from "./catalogue";

describe("services catalogue (BR-06)", () => {
  it("BR-06: eight services, each named in English, Gujarati and Hindi", () => {
    expect(COMMON_SERVICES).toHaveLength(8);
    for (const s of COMMON_SERVICES) { expect(s.en && s.gu && s.hi).toBeTruthy(); expect(s.rupees).toBeGreaterThan(0); }
  });
});
