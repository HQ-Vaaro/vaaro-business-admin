import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** A11Y-03: zero serious or critical axe violations on the page as shown. */
export async function expectNoSeriousA11y(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.help} @ ${v.nodes.map((n) => `${n.target.join(" ")} (${(n.any[0]?.message ?? "").slice(0, 160)})`).join("; ")}`)).toEqual([]);
}
