import { describe, expect, it } from "vitest";
import { gateDecision, hasAny, minutesLeft } from "./gate";

const me = { id: "u1", name: "Asha", role: "ops", must_change_password: false, capabilities: ["salon_review"], fresh_mfa_until: null };

describe("gateDecision", () => {
  it("AUTH-09: no session goes to login", () => {
    expect(gateDecision({ user: false, aal: null, me: null })).toEqual({ to: "/login" });
  });
  it("AUTH-09: a password user held at aal1 goes to the TOTP step, never to the shell", () => {
    expect(gateDecision({ user: true, aal: "aal1", me: null })).toEqual({ to: "/mfa" });
  });
  it("AUTH-10: aal2 but admin_me refused (phone user, no role) gets the no-access page", () => {
    expect(gateDecision({ user: true, aal: "aal2", me: null })).toEqual({ to: "/no-access" });
  });
  it("TE-19: a flagged temporary password sends every admin page to /change-password", () => {
    expect(gateDecision({ user: true, aal: "aal2", me: { ...me, must_change_password: true } })).toEqual({ to: "/change-password" });
  });
  it("AUTH-09: aal2 with a role opens the shell", () => {
    expect(gateDecision({ user: true, aal: "aal2", me })).toEqual({ ok: me });
  });
});

describe("hasAny", () => {
  it("true when one capability matches, false for none or empty", () => {
    expect(hasAny(["a", "b"], ["b"])).toBe(true);
    expect(hasAny(["a"], ["x", "y"])).toBe(false);
    expect(hasAny([], ["x"])).toBe(false);
  });
});

describe("minutesLeft (top bar: second factor valid for N minutes)", () => {
  const now = Date.parse("2026-12-14T10:00:00Z");
  it("rounds up whole minutes", () => expect(minutesLeft("2026-12-14T10:14:10Z", now)).toBe(15));
  it("is null when there is no fresh step or it has passed", () => {
    expect(minutesLeft(null, now)).toBeNull();
    expect(minutesLeft("2026-12-14T09:59:00Z", now)).toBeNull();
  });
});
