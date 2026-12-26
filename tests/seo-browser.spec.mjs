import { test, expect } from "@playwright/test";
import { projects } from "../public-projects.js";
import { services, guide, projectSlugs, site } from "../seo-content.js";
import { articles, articleTopics } from "../seo-articles.js";
import { clientTestimonials } from "../content/client-testimonials.js";
import { localConsultation } from "../seo-local.js";
import { serviceHeadings } from "./service-page-fixtures.mjs";

import { expectConsultationLink } from "./consultation-link-helpers.mjs";

async function expectBookingLink(link) {
  await expect(link).toBeVisible();
  await expectConsultationLink(link);
  await expect(link).toHaveAttribute("data-consultation-link", "");
  await expect(link).toContainText("Book a consultation");
}

async function expectHeaderBooking(page) {
  const menu = page.getByRole("button", { name: "Open navigation", exact: true });
  const hasMenu = await menu.isVisible();
  if (hasMenu) await menu.click();
  const navigation = page.getByRole("navigation", { name: "Main navigation", exact: true });
  await expect(navigation).toBeVisible();
  await expectBookingLink(navigation.locator(".nav-contact"));
  if (hasMenu) {
    await page.keyboard.press("Escape");
    await expect(page.locator(".menu-toggle")).toHaveAttribute("aria-expanded", "false");
  }
}

test.use({ javaScriptEnabled: false });

async function linkTo(page, pathname) {
  const links = page.locator("a[href]");
  const index = await links.evaluateAll((elements, target) => elements.findIndex((element) =>
    new URL(element.getAttribute("href"), location.href).pathname === target), pathname);
  expect(index, `A real navigation link reaches ${pathname}`).toBeGreaterThanOrEqual(0);
  const link = links.nth(index);
  const ancestors = link.locator("xpath=ancestor::details");
  for (const details of await ancestors.all()) {
    if (await details.getAttribute("open") === null) await details.locator(":scope > summary").click();
  }
  return link;
}

async function expectPageFit(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    "The complete page fits the viewport").toBe(true);
  const controls = await page.locator(".page-nav a, .breadcrumbs, .page-actions a, .project-story-nav a, .page-section-nav a, .article-contents a, .project-build-cta a, .footer-link-group a").evaluateAll((elements) =>
    elements.filter((element) => element.getClientRects().length > 0).every((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.left >= -1 && box.right <= window.innerWidth + 1;
    }));
  expect(controls, "Navigation and inquiry controls stay readable inside the viewport").toBe(true);
  expect(await page.evaluate(() => {
    const navigation = document.querySelector(".page-nav");
    const main = document.querySelector(".page-main");
    return !navigation || !main || navigation.getBoundingClientRect().bottom <= main.getBoundingClientRect().top + 1;
  }), "The page navigation sits above the content rather than covering its title").toBe(true);
}

async function expectHeaderSection(page, path, current = "location") {
  const selected = page.locator(".page-nav a[aria-current]");
  if (!["/services/", "/work/"].includes(path)) {
    await expect(selected).toHaveCount(0);
    return;
  }
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveAttribute("aria-current", current);
  expect(new URL(await selected.getAttribute("href"), page.url()).pathname).toBe(path);
}

async function expectServiceSections(page, service) {
  await expect(page.getByRole("navigation", { name: "On this service page", exact: true })).toHaveCount(0);
  await expect(page.locator(".service-capabilities > li")).toHaveCount(3);
  const examples = page.locator('.page-intro a[href="#examples"]');
  await expect(examples).toHaveCount(1);
  await examples.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#examples$/);
  await expect(page.locator("#examples h2")).toHaveText("Project examples");
  await expect(page.locator(".service-example")).toHaveCount(2);
  for (const [id, entries] of [["service-fit", service.when], ["service-scope", service.scope]]) {
    const detail = page.locator(`#${id}`);
    await expect(detail).not.toHaveAttribute("open");
    await detail.locator(":scope > summary").focus();
    await page.keyboard.press("Enter");
    await expect(detail).toHaveAttribute("open", "");
    for (const entry of entries) {
      await expect(detail.getByRole("heading", { name: entry.title, exact: true })).toBeVisible();
      await expect(detail).toContainText(entry.text);
    }
    await detail.locator(":scope > summary").press("Enter");
  }
  await expect(page.locator("#service-questions > h2")).toHaveText(`Questions about ${service.title.toLowerCase()}`);
}

async function expectOriginalImage(image, frame) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
  await expect(image).toHaveAttribute("alt", frame.imageAlt);
  await expect(image).toHaveAttribute("width", String(frame.width));
  await expect(image).toHaveAttribute("height", String(frame.height));
  await expect(image).toHaveCSS("object-fit", "contain");
  await expect(image).toHaveCSS("filter", "none");
  await expect(image).toHaveCSS("mix-blend-mode", "normal");
  await expect(image).toHaveCSS("opacity", "1");
  const geometry = await image.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const figure = element.closest("figure").getBoundingClientRect();
    return {
      source: new URL(element.getAttribute("src"), location.href).pathname,
      width: element.naturalWidth, height: element.naturalHeight,
      current: element.currentSrc,
      candidates: element.srcset.split(",").filter(Boolean).map((candidate) =>
        new URL(candidate.trim().split(/\s+/)[0], document.baseURI).href),
      sizes: element.sizes,
      fits: box.width > 0 && box.height > 0 && box.left >= figure.left - 1 && box.right <= figure.right + 1 &&
        box.top >= figure.top - 1 && box.bottom <= figure.bottom + 1,
    };
  });
  expect(geometry.source).toBe(`/${frame.image.replace(/^\.\//, "")}`);
  expect(geometry.width).toBeGreaterThan(0);
  expect(geometry.height).toBeGreaterThan(0);
  const originalRatio = frame.width / frame.height;
  // Responsive natural dimensions are density-corrected integer CSS pixels.
  // Allow one pixel of rounding per axis; encoded proportions are checked in Node.
  expect(Math.abs(geometry.width - geometry.height * originalRatio),
    "Responsive intrinsic dimensions preserve proportions within per-axis pixel rounding")
    .toBeLessThanOrEqual(1 + originalRatio);
  if (geometry.candidates.length) {
    expect(geometry.sizes.trim()).not.toBe("");
    expect(geometry.candidates).toContain(geometry.current);
    expect(new URL(geometry.current).pathname).toMatch(/\/assets\/optimized\//);
  } else {
    expect(geometry.width).toBe(frame.width);
    expect(geometry.height).toBe(frame.height);
  }
  expect(geometry.fits, "The full original remains inside its figure").toBe(true);
}



test("the homepage leads to a complete dedicated portfolio and individual project pages without JavaScript", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("I build websites for businesses and individuals.");
  await expect(page.locator("#featured-projects, #archive-projects, #range-proof, .project-card, .archive-card")).toHaveCount(0);
  await expect(page.locator(".simple-project")).toHaveCount(3);
  await expect(page.locator("#business-guides, dialog, input[name='hero-project']")).toHaveCount(0);
  await expect(page.locator(".owner-credit")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  const portfolio = page.locator("#work").getByRole("link", { name: /^View all projects/ });
  await expect(portfolio).toHaveAttribute("href", "./work/");
  await portfolio.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/work\/$/);
  await expect(page.locator(".work-page-grid .seo-project-card")).toHaveCount(projects.length);
  await expectHeaderSection(page, "/work/", "page");
  const project = projects.find((entry) => entry.id === "Bill-Spilt");
  const story = await linkTo(page, `/work/${projectSlugs[project.id]}/`);
  await expect(story).toBeVisible();
  await story.click();
  await expect(page).toHaveURL(new RegExp(`/work/${projectSlugs[project.id]}/$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(project.title);
  const returnToPortfolio = await linkTo(page, "/work/");
  await returnToPortfolio.click();
  await expect(page.locator(".work-page-grid .seo-project-card")).toHaveCount(projects.length);
  await expectHeaderSection(page, "/work/", "page");
  await expectPageFit(page);
});

test("the simple homepage remains readable and its service links work without JavaScript at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/");
  await expect(page.locator(".simple-service")).toHaveCount(4);
  await expect(page.locator("#services details, #services img")).toHaveCount(0);
  for (const link of await page.locator(".simple-service").all()) {
    await expect(link).toHaveAccessibleName(/\S/);
    const box = await link.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(321);
  }
  const service = page.locator('.simple-service[href="./services/website-development/"]');
  await service.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/services\/website-development\/$/);
  await expectServiceSections(page, services.find((entry) => entry.slug === "website-development"));
  await expectPageFit(page);
});

test("a service page leads to project proof, direct booking, and a quiet attributed email without JavaScript", async ({ page }, testInfo) => {
  const service = services.find((entry) => entry.slug === "website-development");
  const project = projects.find((entry) => entry.id === service.projectIds[0]);
  await page.goto("/");
  const serviceLink = await linkTo(page, `/services/${service.slug}/`);
  await serviceLink.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(serviceHeadings[service.slug]);
  await expectHeaderSection(page, "/services/");
  await expectServiceSections(page, service);
  await expectPageFit(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expectPageFit(page);
  await page.setViewportSize(testInfo.project.use.viewport);
  const proof = await linkTo(page, `/work/${projectSlugs[project.id]}/`);
  // Native activation remains usable while the section-link scroll is finishing.
  await proof.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(project.title);
  await expectHeaderSection(page, "/work/");
  await expect(page.getByRole("link", { name: `${project.title} ${project.codeAvailable === false ? "project repository" : "source code"} on GitHub`, exact: false })).toHaveAttribute("href", project.repoUrl);
  await expect(page.locator("main a[href^='mailto:']")).toHaveCount(0);
  await expectBookingLink(page.locator("#your-business [data-consultation-link]"));
  const inquiry = page.locator("footer a[href^='mailto:']");
  await expect(inquiry).toBeVisible();
  const draft = new URL(await inquiry.getAttribute("href"));
  expect(draft.pathname).toBe("admin@customtechbuilt4u.com");
  expect(draft.protocol).toBe("mailto:");
  expect(draft.searchParams.get("body")).toContain(`Source page: ${site.origin}/work/${projectSlugs[project.id]}/`);
  await expectPageFit(page);
});

for (const slug of ["salon-booking-app-development", "restaurant-ordering-app-development"]) {
  test(`${slug} connects service-directory visitors to authentic evidence and attributed contact without JavaScript`, async ({ page }) => {
    const service = services.find((entry) => entry.slug === slug);
    const route = `/services/${slug}/`;
    await page.goto("/services/");
    const start = await linkTo(page, route);
    await expect(start).toBeVisible();
    await start.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${route}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(serviceHeadings[service.slug]);
    await expectHeaderSection(page, "/services/");
    await expectServiceSections(page, service);
    await expect(page.locator("main")).toContainText(service.intro);
    await expect(page.locator("main")).toContainText(service.proofIntro);
    await expect(page.locator("link[rel='canonical']")).toHaveAttribute("href", site.origin + route);
    await expect(page.locator(".faq-list .faq-item")).toHaveCount(service.faq.length);
    const question = page.locator(".faq-list .faq-item").first();
    await question.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(question).toHaveAttribute("open", "");
    await expect(question.locator("p")).toHaveText(service.faq[0].answer);

    for (const id of service.projectIds) {
      const proof = await linkTo(page, `/work/${projectSlugs[id]}/`);
      await expect(proof).toBeVisible();
    }
    await expect(page.locator("main a[href^='mailto:']")).toHaveCount(0);
    const inquiry = page.locator("footer a[href^='mailto:']");
    await expect(inquiry).toBeVisible();
    const draft = new URL(await inquiry.getAttribute("href"));
    expect(draft.pathname).toBe("admin@customtechbuilt4u.com");
    expect(draft.searchParams.get("body")).toContain(`Source page: ${site.origin}${route}`);

    await expectHeaderBooking(page);
    await expectPageFit(page);

    await page.locator(".service-other-options > summary").focus();
    await page.keyboard.press("Enter");
    const planning = await linkTo(page, `/insights/${service.guideSlug}/`);
    await planning.focus();
    await page.keyboard.press("Enter");
    const article = articles.find((entry) => entry.slug === service.guideSlug);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expectHeaderSection(page, "/insights/");
    const returnToService = page.getByRole("navigation", { name: "Related development services" })
      .getByRole("link", { name: service.title, exact: true });
    await expect(returnToService).toBeVisible();
    await returnToService.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(serviceHeadings[service.slug]);
    await expectPageFit(page);
  });
}

test("a project case shows authentic paired captures and both original image links without JavaScript", async ({ page }, testInfo) => {
  const project = projects.find((entry) => entry.id === "Showrunner-ICanRunAShow");
  await page.goto(`/work/${projectSlugs[project.id]}/`);
  const cover = page.locator(".project-page-gallery > figure");
  await expectOriginalImage(cover.locator("img"), project.gallery[0]);
  await expect(cover.locator("figcaption p")).toHaveText(project.gallery[0].caption);
  const native = project.gallery.find((frame) => frame.label === "Workspace & cues");
  const frame = page.locator(`#project-views .project-page-frame[data-view="${project.gallery.indexOf(native)}"]`);
  await expect(frame).toBeVisible();
  await expect(frame.locator("details")).toHaveCount(0);
  await expect(frame.locator("img")).toHaveCount(2);
  await expectOriginalImage(frame.locator("img").nth(0), native);
  await expectOriginalImage(frame.locator("img").nth(1), native.companion);
  const pairLayout = await frame.evaluate((element) => {
    const figure = element.getBoundingClientRect();
    const grid = element.closest(".project-views-grid").getBoundingClientRect();
    const [primary, companion] = [...element.querySelectorAll("img")].map((image) => image.getBoundingClientRect());
    return {
      spansGrid: figure.left >= grid.left - 1 && figure.right <= grid.right + 1 && figure.width >= grid.width - 2,
      primaryIsWider: primary.width > companion.width,
      stackedWithinViewport: companion.top >= primary.bottom - 1 && [primary, companion]
        .every((image) => image.left >= -1 && image.right <= window.innerWidth + 1),
    };
  });
  expect(pairLayout.spansGrid && (testInfo.project.name === "phone"
    ? pairLayout.stackedWithinViewport : pairLayout.primaryIsWider),
  "The wide workspace pair uses the full gallery width, with a larger desktop screen or stacked phone images").toBe(true);
  await expect(frame.locator("figcaption p")).toHaveText(native.caption);
  const original = frame.getByRole("link", { name: "Open full-size image", exact: false });
  expect(new URL(await original.getAttribute("href"), page.url()).pathname).toBe(`/${native.image.replace(/^\.\//, "")}`);
  await expect(original).toHaveAttribute("target", "_blank");
  await expect(original).toHaveAttribute("rel", /noopener/);
  const companion = frame.getByRole("link", { name: "Open companion image", exact: false });
  expect(new URL(await companion.getAttribute("href"), page.url()).pathname).toBe(`/${native.companion.image.replace(/^\.\//, "")}`);
  await expect(companion).toHaveAttribute("target", "_blank");
  await expect(companion).toHaveAttribute("rel", /noopener/);
  await companion.focus();
  await expect(companion).toBeFocused();
  await expectPageFit(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expectPageFit(page);
});

for (const project of projects) {
  test(`${project.title} explains the app and exposes every original view without JavaScript`, async ({ page }) => {
    await page.goto(`/work/${projectSlugs[project.id]}/`);
    await expect(page.locator("body")).toHaveClass(/\bproject-detail-page\b/);
    await expect(page.getByRole("heading", { level: 1, name: project.title, exact: true })).toHaveCount(1);
    await expect(page.locator(".project-story-hero h1 > span:last-child")).toHaveText(project.title);
    await expect(page.locator(".project-story-hero .page-lead")).toHaveText(project.purpose);
    await expectPageFit(page);

    const navigation = page.getByRole("navigation", { name: "On this project page", exact: true });
    await expect(navigation).toBeVisible();
    expect(await navigation.evaluate((element) => element.closest(".project-story-hero") === null && Boolean(
      document.querySelector("#project-cover").compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
    )), "Project shortcuts sit after the original cover and outside the opening").toBe(true);
    await expect(navigation.locator("a")).toHaveCount(2);
    for (const target of ["project-views", "development"]) {
      const link = navigation.locator(`a[href="#${target}"]`);
      await expect(link).toBeVisible();
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`#${target}$`));
      await expect(page.locator(`#${target}`)).toBeVisible();
    }

    await expect(page.locator(".project-story-hero .page-lead")).toHaveText(project.purpose);
    await expect(page.locator("#overview .project-summary")).toHaveCount(0);
    const workflows = page.locator("#overview .project-workflow-card");
    await expect(workflows).toHaveCount(project.workflows.length);
    for (const [index, workflow] of project.workflows.entries()) {
      const card = workflows.nth(index);
      await expect(card).toBeVisible();
      await expect(card.locator("h3")).toHaveText(workflow);
      const explanation = (await card.locator("p").innerText()).trim();
      expect(explanation, `${workflow} explains the task beyond its label`).not.toBe("");
      expect(explanation).not.toBe(workflow);
    }

    await expect(page.locator(".project-page-frame")).toHaveCount(project.gallery.length);
    const cover = page.locator(".project-story-hero .project-page-gallery > figure");
    await expect(cover).toHaveCount(1);
    await expect(cover).toHaveAttribute("data-view", "0");
    if (project.image.startsWith("./assets/readme-overviews/")) {
      await expect(cover.locator("figcaption strong")).toHaveText("Product overview");
      await expect(cover.locator("figcaption p")).toHaveText(/^Repository product artwork/);
      await expect(cover.locator("img")).toHaveAttribute("width", "2400");
      await expect(cover.locator("img")).toHaveAttribute("height", "1500");
      const layout = await cover.evaluate((element) => {
        const media = element.querySelector(":scope > div").getBoundingClientRect();
        const caption = element.querySelector("figcaption").getBoundingClientRect();
        return { noOverlay: caption.top >= media.bottom - 1, filter: getComputedStyle(element).filter };
      });
      expect(layout.noOverlay, "Repository artwork and its evidence caption remain separate without JavaScript").toBe(true);
      expect(layout.filter).toBe("none");
    }
    await expect(page.locator("#project-views .project-page-frame")).toHaveCount(project.gallery.length - 1);
    await expect(page.locator(".project-gallery-detail")).toHaveCount(0);
    for (const [index, original] of project.gallery.entries()) {
      const frame = page.locator(`.project-page-frame[data-view="${index}"]`);
      await expect(frame).toBeVisible();
      expect(await frame.evaluate((element) => element.closest("details") === null),
        `${original.label} is available without expanding a hidden image row`).toBe(true);
      await expect(frame.locator("figcaption strong")).toHaveText(original.label);
      await expect(frame.locator("figcaption p")).toHaveText(original.caption);
      const originals = [original, original.companion].filter(Boolean);
      await expect(frame.locator("img")).toHaveCount(originals.length);
      for (const [imageIndex, source] of originals.entries()) {
        await expectOriginalImage(frame.locator("img").nth(imageIndex), source);
        const fullSize = frame.getByRole("link", {
          name: imageIndex === 0 ? "Open full-size image" : "Open companion image", exact: false,
        });
        await expect(fullSize).toBeVisible();
        expect(new URL(await fullSize.getAttribute("href"), page.url()).pathname)
          .toBe(`/${source.image.replace(/^\.\//, "")}`);
        await expect(fullSize).toHaveAttribute("target", "_blank");
        await expect(fullSize).toHaveAttribute("rel", /noopener/);
      }
    }

    if (project.repoUrl) {
      const source = page.locator("#development").getByRole("link", {
        name: `${project.title} ${project.codeAvailable === false ? "project repository" : "source code"} on GitHub`, exact: false,
      });
      await expect(source).toHaveAttribute("href", project.repoUrl);
      await expect(source).toBeVisible();
    } else {
      await expect(page.locator("#development .project-source-link")).toHaveCount(0);
      await expect(page.locator('.project-story-hero a[href="https://lovestorycinema.com/"]')).toBeVisible();
    }
    await expect(page.locator("#development .project-technical")).not.toHaveAttribute("open");
    await page.locator("#development .project-technical > summary").click();
    if (project.notes) await expect(page.locator("#development")).toContainText(project.notes);
    await expect(page.locator(".project-build-cta")).toHaveCount(0);
    await expect(page.locator("main a[href^='mailto:']")).toHaveCount(0);
    await expect(page.locator("#development .project-stack .tag")).toHaveText(project.stack);
    await expectHeaderBooking(page);
    await expectBookingLink(page.locator("#your-business [data-consultation-link]"));
    await expectPageFit(page);
  });
}

test("the comparison guide, business information, and contact remain usable without JavaScript", async ({ page }) => {
  await page.goto("/guides/website-or-app/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(guide.title);
  await expect(page.locator(".table-scroll table tbody tr")).toHaveCount(4);
  await expectPageFit(page);
  const about = await linkTo(page, "/about/");
  await about.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("You know your business. I’ll build the technology.");
  const examples = page.getByRole("navigation", { name: "Services and example projects" });
  await expect(examples.getByRole("link", { name: "Storefront demo" })).toHaveAttribute("href", "../work/too-graphic-4u/");
  await expect(examples.getByRole("link", { name: "Appointment demo" })).toHaveAttribute("href", "../work/tlc-massage-wellness/");
  await expect(page.locator("main")).not.toContainText(/Taylor Drew|stand-up biography/i);
  await expectPageFit(page);
  const contact = await linkTo(page, "/contact/");
  await contact.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact 4u Digital.");
  await expect(page.locator("#request noscript p")).toBeVisible();
  await expect(page.locator("#request noscript p")).toContainText(/phone.*Zoom.*email.*text/i);
  await expect(page.locator("#consultation-email-fallback")).toBeVisible();
  await page.locator(".contact-other-options").getByText("Have more to share?", { exact: true }).click();
  const contactPlanner = page.getByRole("link", { name: "optional project planner", exact: true });
  expect(new URL(await contactPlanner.getAttribute("href"), page.url()).pathname).toBe("/project-brief/");
  await expect(contactPlanner).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Project inquiry types", exact: true })).toHaveCount(0);
  for (const link of await page.locator("main a[href^='mailto:']").all()) {
    expect(new URL(await link.getAttribute("href")).pathname).toBe("admin@customtechbuilt4u.com");
  }
  await expectPageFit(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expectPageFit(page);
  await contactPlanner.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your project planner.");
  await expect(page.locator(".page-intro")).toContainText("No account needed.");
  await expectHeaderBooking(page);
  await expectPageFit(page);
});

test("homepage visitors can open the optional planner without booking or finding the later kickoff form", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".planner-shortcut")).toHaveCount(0);
  await expect(page.locator("footer").getByRole("link", { name: "Project planner", exact: true }))
    .toHaveAttribute("href", "./project-brief/");
  await expect(page.locator("footer a[href*='project-kickoff']")).toHaveCount(0);
  const planner = page.locator("#consultation a[href='./project-brief/']");
  await planner.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your project planner.");
  await expect(page.locator(".page-intro")).toContainText(/before or after a consultation/i);
  await expect(page.locator(".page-intro")).toContainText("Skip anything undecided.");
  await expect(page.locator(".page-intro")).toContainText("No account needed.");
  await expectHeaderBooking(page);
  await expectPageFit(page);
});

test("the later existing-client kickoff resource still prepares an attributed email without JavaScript", async ({ page }) => {
  await page.goto("/project-kickoff/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Before work starts");
  await expect(page.locator("main")).toContainText("You don’t need this worked out before getting in touch.");
  for (const heading of ["1. Agree the first useful version.", "2. Know who makes the decisions.", "3. Plan the assets, access, and handover."])
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  const email = page.locator(".page-intro").getByRole("link", { name: "Prepare a kickoff email", exact: false });
  const draft = new URL(await email.getAttribute("href"));
  expect(draft.pathname).toBe("admin@customtechbuilt4u.com");
  expect(draft.searchParams.get("subject")).toBe("4u Digital project kickoff details");
  expect(draft.searchParams.get("body")).toContain("What is outside this version:");
  expect(draft.searchParams.get("body")).toContain("Who supplies and approves each item, and its permitted use:");
  expect(draft.searchParams.get("body")).toContain("without sending passwords");
  expect(draft.searchParams.get("body")).toContain(`Source page: ${site.origin}/project-kickoff/`);
  await expectPageFit(page);
  await expectHeaderBooking(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expectPageFit(page);
});

test("all nine client reviews remain available through native disclosure without JavaScript", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/");
  const section = page.locator("#testimonials");
  await expect(section.locator(".testimonial-card:visible")).toHaveCount(0);
  const disclosure = section;
  await disclosure.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(section.locator(".testimonial-card:visible")).toHaveCount(9);
  await expect(section.locator("blockquote p")).toHaveText(clientTestimonials.map((item) => item.quote));
  await expect(section.locator("figcaption strong")).toHaveText(clientTestimonials.map((item) => item.name));
  await expectPageFit(page);
});

test("local businesses can find their website guide and reach consultation without JavaScript", async ({ page }) => {
  await page.goto("/");
  const guides = await linkTo(page, "/insights/");
  await guides.focus();
  await page.keyboard.press("Enter");
  const topic = page.locator('a[href="#guides-business-websites"]').first();
  await topic.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/insights\/#guides-business-websites$/);
  await expect(page.locator("#guides-business-websites .insight-card")).toHaveCount(3);
  await expectPageFit(page);
  for (const article of articles.filter((entry) => entry.topic === "business-websites")) {
    const guide = page.locator("#guides-business-websites").getByRole("link", { name: article.title, exact: true });
    await guide.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.locator(".article-byline time")).toHaveAttribute("datetime", "2026-10-20");
    await expect(page.locator(".article-byline time")).toHaveText("October 20, 2026");
    await expect(page.locator("main")).toContainText(article.intro);
    const essentials = page.getByRole("complementary", { name: `${article.businessLabel} website essentials`, exact: true });
    await expect(essentials).toContainText(article.takeaway);
    await expect(essentials.locator("li")).toHaveText(article.essentials);
    const sectionToggle = page.locator(".industry-contents > summary");
    await sectionToggle.focus();
    await page.keyboard.press("Enter");
    const firstSection = page.getByRole("navigation", { name: "Guide sections", exact: true }).getByRole("link", { name: article.sections[0].heading, exact: true });
    await firstSection.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#guide-section-1$/);
    await expect(page.locator(".industry-guide-cta").getByRole("heading", { level: 2 })).toHaveText(`Let’s plan your ${{ salon: "salon", restaurant: "restaurant", shop: "shop" }[article.businessType]} website.`);
    await expectBookingLink(page.locator(".guide-article .page-callout [data-consultation-link]"));
    await expectPageFit(page);
    const originalViewport = page.viewportSize();
    for (const width of [768, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expectPageFit(page);
    }
    await page.setViewportSize(originalViewport);
    const hub = page.getByRole("link", { name: "All 4u Digital business guides", exact: true });
    await hub.focus();
    await page.keyboard.press("Enter");
  }
});

test("website-only readers can browse short articles and reach booking without JavaScript", async ({ page }) => {
  const article = articles.find((entry) => entry.slug === "simple-business-website");
  await page.goto("/insights/");
  const preview = await linkTo(page, `/insights/${article.slug}/`);
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(article.title);
  await expect(page.locator(".article-byline time")).toHaveAttribute("datetime", "2026-10-19");
  await expect(page.locator(".article-byline time")).toHaveText("October 19, 2026");
  await expect(page.locator("main")).toContainText("You don’t need an app idea");
  const jump = page.locator(".article-jump");
  const jumpSummary = jump.locator("summary");
  await expect(jump).not.toHaveAttribute("open", "");
  await expect(jump.locator(".article-contents")).toBeHidden();
  await jumpSummary.focus();
  await page.keyboard.press("Enter");
  await expect(jump.locator(".article-contents")).toBeVisible();
  const firstSection = jump.getByRole("link", { name: article.sections[0].heading, exact: true });
  await firstSection.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#guide-section-1$/);
  await jumpSummary.focus();
  await page.keyboard.press("Space");
  await expect(jump.locator(".article-contents")).toBeHidden();
  await expect(page.locator("#guide-section-1").getByRole("heading", { level: 2 })).toHaveText(article.sections[0].heading);
  const faq = page.locator(".faq-item").first();
  await faq.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(faq.locator("p")).toBeVisible();
  await expectBookingLink(page.locator(".guide-article .page-callout [data-consultation-link]"));
  await expectPageFit(page);
  const allGuides = page.getByRole("link", { name: "All 4u Digital business guides", exact: true });
  await allGuides.focus();
  await page.keyboard.press("Enter");
  for (const topic of articleTopics) {
    const jump = page.getByRole("navigation", { name: "Browse guide topics" }).locator(`a[href="#guides-${topic.id}"]`);
    await jump.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(`#guides-${topic.id} > h2`)).toHaveText(topic.title);
    await expect(page.locator(`#guides-${topic.id} .insight-card`)).toHaveCount(articles.filter((entry) => entry.topic === topic.id).length);
  }
  const pricing = page.locator('#guides-pricing a.insight-card-link[href*="why-website-quotes-vary/"]');
  await pricing.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why can two quotes for a website be so different?");
  await expect(page.getByRole("navigation", { name: "Related development services" }).getByRole("link", { name: services.find((service) => service.slug === "website-development").title, exact: true })).toBeVisible();
  await expectPageFit(page);
});

test("a business guide connects the idea to a service and the supplied consultation booking page without JavaScript", async ({ page }) => {
  const article = articles.find((entry) => entry.slug === "salon-booking-website");
  const service = services.find((entry) => entry.slug === article.serviceSlugs[0]);
  await page.goto("/");
  await expect(page.locator("#business-guides")).toHaveCount(0);
  const guides = await linkTo(page, "/insights/");
  await guides.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Useful reads for your next business build.");
  await expectHeaderSection(page, "/insights/", "page");
  await expect(page.locator(".insight-grid .insight-card")).toHaveCount(articles.length);
  await expectPageFit(page);

  const guide = await linkTo(page, `/insights/${article.slug}/`);
  // Native activation avoids pointer-stability retries while the guide list scrolls.
  await guide.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(article.title);
  await expectHeaderSection(page, "/insights/");
  await expect(page.locator(".article-byline")).toContainText("By 4u Digital");
  await expect(page.locator(".article-byline time")).toHaveAttribute("datetime", article.published || site.published);
  await expect(page.locator("main")).toContainText(article.intro);
  const contents = page.getByRole("navigation", { name: "Guide sections", exact: true });
  await expect(contents).toBeVisible();
  await expect(contents.locator("a")).toHaveCount(article.sections.length);
  for (const [index, section] of article.sections.entries()) {
    const id = `guide-section-${index + 1}`;
    const link = contents.getByRole("link", { name: section.heading, exact: true });
    await expect(link).toHaveAttribute("href", `#${id}`);
    await expect(page.locator(`#${id}`)).toHaveCount(1);
    await expect(page.locator(`#${id}`).getByRole("heading", { level: 2 })).toHaveText(section.heading);
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
  }
  await expectPageFit(page);
  const development = page.getByRole("navigation", { name: "Related development services" })
    .getByRole("link", { name: service.title, exact: true });
  await expect(development).toBeVisible();
  // Keep this a native navigation test without waiting for pointer-position stability
  // after the preceding in-page links have started smooth scrolling.
  await development.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(serviceHeadings[service.slug]);
  await expectPageFit(page);

  const contactLink = await linkTo(page, "/contact/");
  await contactLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/contact\/#request$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact 4u Digital.");
  const local = await linkTo(page, "/new-york-city/");
  await local.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(localConsultation.heading);
  await expect(page.locator("main")).toContainText(localConsultation.intro);
  await expect(page.locator("main")).toContainText(/phone.*Zoom.*email.*text/i);
  await expect(page.getByRole("heading", { name: "See the space before deciding on the software.", exact: true })).toBeVisible();
  await expect(page.locator("main")).toContainText(/reception desk, booking handoff, order station/i);
  for (const option of ["websites", "businesses and individuals", "online shops", "personal portfolios"]) {
    await expect(page.locator(".page-intro")).toContainText(option);
  }
  const arrange = page.locator(".page-intro .page-actions [data-consultation-link]");
  await expect(arrange).toBeVisible();
  await expectBookingLink(arrange);
  const generalEmail = page.locator(".page-actions a[href^='mailto:']");
  await expect(generalEmail).toHaveCount(1);
  await expect(generalEmail).toContainText("admin@customtechbuilt4u.com");
  const emailDestination = new URL(await generalEmail.getAttribute("href"));
  expect(emailDestination.protocol).toBe("mailto:");
  expect(emailDestination.pathname).toBe("admin@customtechbuilt4u.com");
  expect(emailDestination.searchParams.get("subject") || "").not.toMatch(/consultation|Zoom|in.person/i);
  expect(emailDestination.searchParams.get("body") || "").not.toMatch(/Consultation format|Preferred (?:times|days)/i);
  await expect(generalEmail).not.toHaveAttribute("data-consultation-link", "");
  // The shared header and page content keep ordinary booking links.
  await expect(page.locator(".mobile-consultation")).toHaveCount(0);
  for (const booking of await page.locator("[data-consultation-link]:visible").all()) {
    await expectBookingLink(booking);
  }
  await expect(page.locator("#consultation-form, [data-consultation-format]")).toHaveCount(0);
  await expectPageFit(page);
});
