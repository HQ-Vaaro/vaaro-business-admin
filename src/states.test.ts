import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorPage from "../app/(admin)/error";

// Design: every screen has a plain-words error state; no loading.tsx on purpose: it would stream the page before notFound() and turn unknown ids from 404 into 200 (bookings.spec) inside the shell (PR-19 English only).
describe("error state", () => {
  it("error says what happened in plain words, offers Try again, and never shows the technical message", () => {
    const html = renderToStaticMarkup(createElement(ErrorPage, { error: Object.assign(new Error("SECRET stack detail"), { digest: "abc" }), reset: () => {} }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("Something went wrong");
    expect(html).toContain("Try again");
    expect(html).not.toContain("SECRET");
  });
});
