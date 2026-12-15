import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorPage from "../app/(admin)/error";
import Loading from "../app/(admin)/loading";

// Design: every screen has a plain-words loading and error state inside the shell (PR-19 English only).
describe("loading and error states", () => {
  it("loading announces itself politely", () => {
    const html = renderToStaticMarkup(createElement(Loading));
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading");
  });
  it("error says what happened in plain words, offers Try again, and never shows the technical message", () => {
    const html = renderToStaticMarkup(createElement(ErrorPage, { error: Object.assign(new Error("SECRET stack detail"), { digest: "abc" }), reset: () => {} }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("Something went wrong");
    expect(html).toContain("Try again");
    expect(html).not.toContain("SECRET");
  });
});
