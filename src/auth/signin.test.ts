import { describe, expect, it, vi } from "vitest";
import { codeDigits, safeNext } from "./signin";
import { checkCode } from "./totp";

describe("A-009 return to the page you were on (TE-19)", () => {
  it("keeps a same-site path with its query", () => expect(safeNext("/bookings?status=requested")).toBe("/bookings?status=requested"));
  it("refuses other sites, protocol-relative and backslash tricks", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/ /evil.example", "javascript:alert(1)", "", null, undefined]) expect(safeNext(bad)).toBe("/");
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
  const sb = (verify: unknown, lock: unknown = null) => ({
    auth: { mfa: { challenge: vi.fn().mockResolvedValue({ data: { id: "c" }, error: null }), verify: vi.fn().mockResolvedValue(verify) } },
    rpc: vi.fn().mockResolvedValue({ data: lock, error: null }),
  });
  const wrong = { error: { status: 422, code: "mfa_verification_failed" } };
  it("right code is ok and counts nothing", async () => {
    const c = sb({ error: null });
    expect(await checkCode(c as never, "f", "123456")).toEqual({ result: "ok", until: null });
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it("PR-30: a wrong code is counted by the database and stays wrong while tries are left", async () => {
    const c = sb(wrong, { locked: false, tries_left: 3, locked_until: null });
    expect(await checkCode(c as never, "f", "000000")).toEqual({ result: "wrong", until: null });
    expect(c.rpc).toHaveBeenCalledWith("admin_mfa_failed");
  });
  it("PR-30: the wrong code that uses up the tries locks the account until the time the database gives", async () =>
    expect(await checkCode(sb(wrong, { locked: true, tries_left: 0, locked_until: "2026-12-16T10:15:00Z" }) as never, "f", "000000"))
      .toEqual({ result: "locked", until: "2026-12-16T10:15:00Z" }));
  it("PR-30: Auth refusing more tries (429) also shows the locked-out page", async () =>
    expect((await checkCode(sb({ error: { status: 429, code: "over_request_rate_limit" } }) as never, "f", "000000")).result).toBe("locked"));
});
