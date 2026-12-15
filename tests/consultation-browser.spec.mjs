import { test, expect } from "@playwright/test";
import { expectConsultationLink, followConsultationLink } from "./consultation-link-helpers.mjs";

for (const javaScriptEnabled of [true, false]) {
  test.describe(`simple consultation handoff with JavaScript ${javaScriptEnabled ? "enabled" : "disabled"}`, () => {
    test.use({ javaScriptEnabled });
    test("clients reach their consultation preference from the opening and end of the page", async ({ page }) => {
      await page.goto("/");
      for (const link of [page.locator(".simple-actions [data-consultation-link]"), page.locator("#consultation [data-consultation-link]")]) {
        await expectConsultationLink(link);
        await followConsultationLink(page, link);
      }
      await expect(page.locator("#consultation")).toContainText(/phone.*Zoom.*email.*text/i);
      await expect(page.locator("#project-faq")).toContainText(/phone.*Zoom.*email.*text/i);
      await expect(page.locator("#project-faq")).toContainText(/available by arrangement when a project needs an in-person discussion/);
      await expect(page.locator("#project-faq")).toContainText(/Manhattan, Brooklyn, and parts of Queens/);
      await expect(page.locator("main form, main iframe, main input[type='date'], main input[type='time']")).toHaveCount(0);
      await expect(page.locator("footer a[href^='mailto:']")).toHaveAttribute("href", /^mailto:admin@customtechbuilt4u\.com/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });
}
