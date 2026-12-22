import { test, expect } from "@playwright/test";
import { projects } from "../public-projects.js";

const actions = {
  HVACCodeCheck: ["Permit and final inspection", "18/100"],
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
      await demo.getByRole(project.id === "HVACCodeCheck" ? "checkbox" : "button", { name: action, exact: true }).click();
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

const control = (page, name) => page.getByRole("button", { name, exact: true });
const press = (page, name) => control(page, name).click();
const output = page => page.locator("#demo output");

test("quote scoring matches the original nine weights and prints without clearing answers", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.printed = true; }; });
  await page.goto("/demos/hvac-code-check/");
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(9);
  expect((await boxes.first().boundingBox()).width).toBe(20);
  for (const [index, score] of [18, 32, 46, 58, 68, 78, 87, 94, 100].entries()) {
    await boxes.nth(index).check();
    await expect(output(page)).toContainText(score + "/100");
  }
  await press(page, "Print checklist");
  expect(await page.evaluate(() => window.printed)).toBe(true);
  await page.reload();
  await expect(output(page)).toContainText("100/100");
  await press(page, "Clear answers");
  await expect(output(page)).toContainText("0 of 9");
});

test("store filters, quantities and both removal paths work across reloads", async ({ page }) => {
  await page.goto("/demos/too-graphic-4u/");
  for (const [category, item] of Object.entries({ "Funny T-shirts": "Tee", "Baby tees": "Baby tee", Hoodies: "Hoodie", Crewnecks: "Crewneck" })) {
    await press(page, category);
    await expect(page.locator(".shop-item:visible")).toHaveCount(1);
    await press(page, "Add " + item);
  }
  await press(page, "Everything");
  await press(page, "Add Hoodie");
  await page.reload();
  await expect(output(page)).toContainText("Hoodie × 2");
  await press(page, "Remove last");
  await expect(output(page)).toContainText("Bag · 4");
  await press(page, "Empty bag");
  await expect(control(page, "Remove last")).toBeDisabled();
});

test("scene headings stay out of the cast and editing invalidates the downloadable breakdown", async ({ page }) => {
  await page.goto("/demos/role-call/");
  const script = page.locator("#demo textarea");
  await script.fill("INT HOUSE\nKIM (V.O.)\nHello.\nEXT. ROAD\nKIM\nGoodbye.");
  await press(page, "Find speakers");
  await expect(output(page)).toContainText("Cast · KIM\nSuggested shots");
  await expect(output(page)).toContainText("2B  Close-up · EXT. ROAD");
  const download = page.waitForEvent("download");
  await press(page, "Download shot list");
  expect((await download).suggestedFilename()).toBe("shot-list.txt");
  await script.fill("Hello.");
  await expect(control(page, "Download shot list")).toBeDisabled();
  await press(page, "Find speakers");
  await expect(output(page)).toContainText("separate uppercase line");
});

test("caption masks are per occurrence and export uses the selected censor mode", async ({ page }) => {
  await page.goto("/demos/bleepkit/");
  await page.getByLabel("Sample caption").fill("damn, well well");
  await press(page, "Flag sample profanity");
  await page.getByRole("button", { name: "well", exact: true }).last().click();
  await press(page, "Mute");
  await expect(output(page)).toContainText("[muted] well [muted]");
  const download = page.waitForEvent("download");
  await press(page, "Export captions");
  expect((await download).suggestedFilename()).toBe("captions.txt");
  await press(page, "Bleep");
  await expect(output(page)).toContainText("•••• well ••••");
  await press(page, "Reveal all");
  await expect(output(page)).toContainText("damn, well well");
});

test("typing pauses, resumes, rewinds and honors all speeds", async ({ page }) => {
  await page.goto("/demos/dictype/");
  for (const [speed, rate] of [["Medium",65],["Fast",110],["Slow",25]]) {
    await press(page, speed);
    await expect(output(page)).toContainText(rate + " WPM");
  }
  await page.getByLabel("Sample transcript").fill("Test");
  await press(page, "Play transcript");
  await press(page, "Pause");
  await expect(output(page)).not.toHaveText("Test");
  await press(page, "Resume");
  await expect(output(page)).toHaveText("Test");
  await press(page, "Stop and rewind");
  await expect(control(page, "Pause")).toBeDisabled();
});

test("journal keeps the note and sorts moments chronologically", async ({ page }) => {
  await page.goto("/demos/vlognudge/");
  for (const time of ["Evening", "Morning", "Afternoon"]) await press(page, time);
  await page.getByLabel("Today’s note").fill("Example day");
  await page.reload();
  await press(page, "View timeline");
  await expect(output(page)).toHaveText(/Morning.*Afternoon.*Evening.*Example day/s);
  await press(page, "Today");
  await press(page, "Morning");
  await expect(output(page)).toContainText("2 of 3");
});

test("gig calendar navigation keeps unsaved edits and dates focus the right gig", async ({ page }) => {
  await page.goto("/demos/my-gig-calendar/");
  const month = page.locator(".native-month .demo-row strong");
  const initial = await month.innerText();
  const title = page.getByLabel("Show name", { exact: true });
  await title.fill("Unsaved title");
  await press(page, "Next month");
  await expect(month).not.toHaveText(initial);
  await press(page, "Previous month");
  await expect(month).toHaveText(initial);
  await page.locator(".native-days button").first().click();
  await expect(control(page, "Edit Writing rehearsal")).toBeFocused();
  await expect(title).toHaveValue("Unsaved title");
});
