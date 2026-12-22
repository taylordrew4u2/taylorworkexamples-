import { test, expect } from "@playwright/test";
import { projects } from "../public-projects.js";

const actions = {
  HVACCodeCheck: ["Permit", "1 of 4"],
  toographic4u: ["Add Hoodie", "Hoodie"],
  "pixelatedrecordsnyc-old-layout": ["Inside", "record bins"],
  FreeScript: ["Character", "THE LAST TRAIN"],
  "BriefBooth.com": ["Preview request", "Awaiting review"],
  "Showrunner-ICanRunAShow": ["Start show", "Intro music"],
  "The-Bit-Binder": ["Lost keys", "1. Lost keys"],
  "the-trip-handler": ["Pizza", "Pizza  ● ● ● 3"],
  "Role-Call": ["Find speakers", "MIRA · JULES"],
  "Bill-Spilt": ["4 roommates", "25%"],
  MyGigCalendar: ["Preview listing", "Friday · 8 pm"],
  bleepkit: ["wild", "••••"],
  dictype: ["Play transcript", "A thought"],
  "micro-short-website": ["Crew", "Crew"],
  nycstandupopenmicmaster: ["Queens", "Queens · Tuesday"],
  "Open-Micer-Timer": ["Start timer", "00:09"],
  PinsAndNeedlesComedyWebsite: ["Preview in queue", "Awaiting review"],
  usbmic: ["Guest", "Host + Guest"],
  taylordrewwebsite: ["Saturday", "Saturday · 8 pm"],
  tlcmassagewellness: ["Preview request", "Awaiting review"],
  vlognudge: ["Morning", "1 of 3"],
};

test("all selected projects offer a local demo, original images and a working reset", async ({ page }) => {
  test.setTimeout(200_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/work/");
  const links = page.locator(".work-demo");
  await expect(links).toHaveCount(projects.length);
  const paths = await links.evaluateAll(items => items.map(item => item.getAttribute("href")));
  for (const project of projects) {
    await test.step(project.title, async () => {
      const path = project.caseUrl.slice(1) + "#demo";
      expect(paths.some(url => url.endsWith(path))).toBe(true);
      await page.goto(path);
      const demo = page.locator("#demo");
      await expect(demo).toBeVisible();
      const output = demo.locator("output");
      const initial = await output.innerText();
      const [action, expected] = actions[project.id];
      await demo.getByRole("button", { name: action, exact: true }).click();
      await expect(output).toContainText(expected);
      await demo.locator(".demo-reset").click();
      await expect(output).toHaveText(initial);
      const photo = demo.locator(".demo-image");
      const first = await photo.getAttribute("href");
      await demo.locator(".demo-next").click();
      await expect(photo).not.toHaveAttribute("href", first);
      await expect.poll(() => photo.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      await demo.locator(".demo-back").click();
      await expect(photo).toHaveAttribute("href", first);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await demo.locator(".demo-close").click();
      await expect(demo).toBeHidden();
      await page.locator(".demo-trigger").click();
      await expect(demo).toBeVisible();
    });
  }
  expect(errors).toEqual([]);
});
