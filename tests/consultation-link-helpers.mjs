import { expect } from "@playwright/test";

export async function expectConsultationLink(link, check = expect) {
  await check(link).toHaveAttribute("data-consultation-link", "");
  const destination = new URL(await link.getAttribute("href"), link.page().url());
  check(destination.origin, "Consultation stays on the current site").toBe(new URL(link.page().url()).origin);
  check(destination.pathname).toBe("/contact/");
  check(destination.hash).toBe("#request");
  check(destination.search, "The contact link carries no personal data").toBe("");
  await check(link).not.toHaveAttribute("target");
  await check(link).toHaveAccessibleName(/consultation/i);
}

export async function followConsultationLink(page, link, { returnToSource = true } = {}) {
  await expectConsultationLink(link);
  const source = page.url();
  const pageCount = page.context().pages().length;
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/contact\/#request$/);
  await expect(page.locator("#request")).toBeVisible();
  expect(page.context().pages()).toHaveLength(pageCount);
  if (returnToSource) {
    await page.goBack();
    await expect(page).toHaveURL(source);
  }
}
