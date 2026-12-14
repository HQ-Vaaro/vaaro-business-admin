import { describe, expect, it } from "vitest";
import { assertLocal, totp } from "../e2e/support/harness";

describe("harness guard", () => {
  it("accepts localhost and 127.0.0.1", () => {
    expect(() => assertLocal("http://127.0.0.1:54321")).not.toThrow();
    expect(() => assertLocal("http://localhost:54321")).not.toThrow();
  });
  it("rejects a staging or look-alike host", () => {
    expect(() => assertLocal("https://abcd.supabase.co")).toThrow(/local/i);
    expect(() => assertLocal("http://localhost.evil.com")).toThrow(/local/i);
    expect(() => assertLocal("not a url")).toThrow();
  });
});

describe("totp (RFC 6238, SHA-1)", () => {
  // RFC 6238 appendix B: secret "12345678901234567890", T=59 s → 94287082 (8 digits) → 287082 at 6 digits.
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // gitleaks:allow (public RFC 6238 test vector, not a secret)
  it("matches the RFC test vector", () => expect(totp(secret, 59_000)).toBe("287082"));
  it("matches a second RFC vector", () => expect(totp(secret, 1_111_111_109_000)).toBe("081804"));
});
