import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// TE-19 hosting check: session cookies are Secure and SameSite=Lax wherever a Supabase client is made.
const made: { cookieOptions?: Record<string, unknown> }[] = [];
vi.mock("@supabase/ssr", () => {
  const client = (_u: string, _k: string, o: { cookieOptions?: Record<string, unknown> }) => {
    made.push(o);
    return { auth: { getClaims: async () => ({ data: null }), getSession: async () => ({ data: null }) } };
  };
  return { createServerClient: client, createBrowserClient: client };
});
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

beforeEach(() => { made.length = 0; });

describe("TE-19: Supabase session cookies", () => {
  it("are Secure and SameSite=Lax in the proxy, server and browser clients", async () => {
    const { proxy } = await import("../../proxy");
    const { serverClient } = await import("./server");
    const { browserClient } = await import("./browser");
    await proxy(new NextRequest("http://localhost/salons"));
    await serverClient();
    await browserClient().auth.getSession(); // the browser client loads on first call
    expect(made).toHaveLength(3);
    for (const o of made) expect(o.cookieOptions).toMatchObject({ secure: true, sameSite: "lax" });
  });

  it("the proxy's sign-in redirect is not cached (no-store, like every page)", async () => {
    const { proxy } = await import("../../proxy");
    const res = await proxy(new NextRequest("http://localhost/salons", { headers: { cookie: "sb-x-auth-token=old" } }));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?expired=1");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
