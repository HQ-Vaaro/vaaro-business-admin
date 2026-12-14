import { describe, expect, it } from "vitest";
import { checkNewPassword } from "./password";

describe("checkNewPassword", () => {
  it("TE-19: accepts 12+ characters with letters and digits when both entries match", () => {
    expect(checkNewPassword("abcdefgh1234", "abcdefgh1234")).toBeNull();
  });
  it("TE-19: refuses 11 characters, letters only, digits only", () => {
    expect(checkNewPassword("abcdefgh123", "abcdefgh123")).toMatch(/12 characters/);
    expect(checkNewPassword("abcdefghijklmn", "abcdefghijklmn")).toMatch(/letters and digits/);
    expect(checkNewPassword("123456789012", "123456789012")).toMatch(/letters and digits/);
  });
  it("TE-19: refuses two different entries", () => {
    expect(checkNewPassword("abcdefgh1234", "abcdefgh1235")).toMatch(/not the same/);
  });
});
