import { test, expect } from "@playwright/test";
import { projects } from "../public-projects.js";
import { projectSlugs } from "../seo-content.js";

for (const project of projects) {
  const route = `/demos/${projectSlugs[project.id]}/`;
  test(`${project.title} opens as an isolated, usable demo with a working return path`, async ({ page, baseURL }) => {
    const errors = [], missing = [], remote = [], writes = [];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.protocol.startsWith("http") && url.origin !== new URL(baseURL).origin
        ? route.abort() : route.continue();
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => { if (response.status() >= 400) missing.push(response.url()); });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith("http") && url.origin !== new URL(baseURL).origin) remote.push(request.url());
      if (!["GET", "HEAD"].includes(request.method())) writes.push(request.url());
    });
    await page.goto(`/work/${projectSlugs[project.id]}/`);
    await page.locator(".project-story-hero [data-try-demo]").click();
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
    await expect(page.locator(".demo-shell-label")).toContainText("Sample data");
    await expect(page.getByRole("button", { name: "Reset demo", exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
    expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).toContain("connect-src 'none'");
    expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).toContain("form-action 'none'");
    expect(await page.locator("#demo-root button, #demo-root a, #demo-root input, #demo-root select, #demo-root textarea").count()).toBeGreaterThan(0);
    await expect.poll(async () => page.locator("#demo-root img").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.getByRole("button", { name: "Reset demo", exact: true }).click();
    await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
    await page.getByRole("link", { name: "About this project", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${projectSlugs[project.id]}/$`));
    await page.goBack();
    await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
    await page.getByRole("button", { name: "Reset demo", exact: true }).click();
    await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
    expect(errors).toEqual([]);
    expect(missing).toEqual([]);
    expect(remote).toEqual([]);
    expect(writes).toEqual([]);
  });
}

test("demo pages retain a useful fallback without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/demos/tlc-massage-wellness/");
  await expect(page.locator("noscript p")).toBeVisible();
  await page.getByRole("link", { name: "view all original project screens and details" }).click();
  await expect(page).toHaveURL(/\/work\/tlc-massage-wellness\/$/);
  await expect(page.locator(".project-page-gallery img").first()).toBeVisible();
  await context.close();
});

test("each demo remains usable when session storage is blocked", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } }));
  for (const project of projects) {
    await page.goto(`/demos/${projectSlugs[project.id]}/`);
    await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
  }
});

test("a malformed saved demo can be reset without touching other browser data", async ({ page }) => {
  await page.goto("/demos/bitbinder/");
  await page.evaluate(() => {
    sessionStorage.setItem("unrelated-project", "keep me");
    sessionStorage.setItem("4u-demo-v1:The-Bit-Binder", "not json");
  });
  await page.reload();
  await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
  expect(await page.evaluate(() => sessionStorage.getItem("unrelated-project"))).toBe("keep me");
});
