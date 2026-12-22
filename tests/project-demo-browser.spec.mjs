import { test, expect } from "@playwright/test";
import { projects } from "../public-projects.js";

const actions = {
  HVACCodeCheck: ["Permit", "1 of 4"],
  toographic4u: ["Add Hoodie", "Hoodie"],
  "Role-Call": ["Find speakers", "MIRA · JULES"],
  bleepkit: ["wild", "••••"],
  dictype: ["Play transcript", "A thought"],
  vlognudge: ["Morning", "1 of 3"],
};

test("six additional projects offer a local demo, original images and a working reset", async ({ page }) => {
  test.setTimeout(200_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/work/");
  const links = page.locator("[data-try-demo]");
  await expect(links).toHaveCount(projects.length);
  const paths = await links.evaluateAll(items => items.map(item => item.href));
  for (const project of projects.filter(p => actions[p.id])) {
    await test.step(project.title, async () => {
      const path = project.caseUrl.slice(1).replace("/work/", "/demos/");
      expect(paths.some(url => url.endsWith(path))).toBe(true);
      await page.goto(path);
      const demo = page.locator("#demo");
      await expect(demo).toBeVisible();
      const output = demo.locator("output");
      const initial = await output.innerText();
      const [action, expected] = actions[project.id];
      await demo.getByRole("button", { name: action, exact: true }).click();
      await expect(output).toContainText(expected);
      await page.locator("#demo-reset").click();
      await expect(page.locator("#demo-root")).toHaveAttribute("data-ready", "true");
      await expect(output).toHaveText(initial);
      const photo = demo.locator(".demo-image");
      const first = await photo.getAttribute("href");
      await demo.locator(".demo-next").click();
      await expect(photo).not.toHaveAttribute("href", first);
      await expect.poll(() => photo.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      await demo.locator(".demo-back").click();
      await expect(photo).toHaveAttribute("href", first);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
  expect(errors).toEqual([]);
});
