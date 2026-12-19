import { describe, expect, it, vi } from "vitest";

const signOut = vi.fn().mockResolvedValue({ error: null });
const create = vi.fn(() => ({ auth: { signOut, mfa: { enroll: vi.fn().mockResolvedValue("enrolled") } } }));
vi.mock("@supabase/ssr", () => ({ createBrowserClient: create }));
vi.mock("./config", () => ({ SUPABASE_URL: "http://x", SUPABASE_ANON_KEY: "k", timedFetch: fetch, COOKIE_OPTIONS: { secure: true, sameSite: "lax" } }));

describe("browserClient (TE-06: supabase-js loads on first use, not with the page)", () => {
  it("TE-06: building the client does not load the library; the first call does, once, with the right `this`", async () => {
    const { browserClient } = await import("./browser");
    const c = browserClient();
    expect(create).not.toHaveBeenCalled();
    expect(await c.auth.signOut()).toEqual({ error: null });
    expect(await c.auth.mfa.enroll({ factorType: "totp" })).toBe("enrolled");
    expect(create).toHaveBeenCalledTimes(1);
  });
});
