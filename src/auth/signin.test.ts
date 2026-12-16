import { describe, expect, it, vi } from "vitest";
import { codeDigits, safeNext } from "./signin";
import { checkCode } from "./totp";

describe("A-009 return to the page you were on (TE-19)", () => {
  it("keeps a same-site path with its query", () => expect(safeNext("/bookings?status=requested")).toBe("/bookings?status=requested"));
  it("refuses other sites, protocol-relative and backslash tricks", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, undefined]) expect(safeNext(bad)).toBe("/");
  });
  it("never sends back to a sign-in step", () => {
    for (const p of ["/login", "/login?expired=1", "/mfa"]) expect(safeNext(p)).toBe("/");
  });
});

describe("A-003 one code field (WCAG 3.3.8: paste and autofill work)", () => {
  it("accepts a pasted code with a space or dash", () => {
    expect(codeDigits("482 913")).toBe("482913");
    expect(codeDigits(" 482-913 ")).toBe("482913");
  });
  it("keeps only digits and at most 6", () => expect(codeDigits("48a2913777")).toBe("482913"));
});

describe("A-004 / A-008 code outcomes", () => {
  const sb = (verify: unknown) => ({ auth: { mfa: { challenge: vi.fn().mockResolvedValue({ data: { id: "c" }, error: null }), verify: vi.fn().mockResolvedValue(verify) } } });
  it("right code is ok", async () => expect(await checkCode(sb({ error: null }) as never, "f", "123456")).toBe("ok"));
  it("wrong code is wrong", async () => expect(await checkCode(sb({ error: { status: 422, code: "mfa_verification_failed" } }) as never, "f", "000000")).toBe("wrong"));
  it("TE-19: Auth refusing more tries (429) shows the locked-out page", async () =>
    expect(await checkCode(sb({ error: { status: 429, code: "over_request_rate_limit" } }) as never, "f", "000000")).toBe("locked"));
});
