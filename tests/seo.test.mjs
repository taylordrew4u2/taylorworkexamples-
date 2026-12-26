import { sampleDemos } from "../project-demo.js";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { readFile, readdir, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import sharp from "sharp";
import { projects } from "../public-projects.js";
import { projects as auditedProjects } from "../projects.js";
import { site, services, projectSlugs } from "../seo-content.js";
import { articles, articleTopics } from "../seo-articles.js";
import { clientTestimonials } from "../content/client-testimonials.js";
import { localConsultation } from "../seo-local.js";
import { bookingURL, consultationURL } from "../booking.js";
import { projectClientUses } from "../content/project-client-uses.js";
import { projectBuildCare } from "../content/project-build-care.js";
import { clientCare } from "../client-care.js";
import { launchOffer, launchOfferPaymentTerms, launchOfferContentChangeTerms } from "../seo-offer.js";
import { serviceHeadings } from "./service-page-fixtures.mjs";
import { pricing } from "../content/pricing.js";
import { nativeDemos } from "../demo-native.js";
import { websiteDemos } from "../demo-websites.js";
import { appDemos } from "../demo-apps.js";
import { comedyDemos } from "../demo-comedy.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
const origin = "https://customtechbuilt4u.com";
const githubPrefix = "/taylorworkexamples-";
const routes = ["/", "/services/", "/pricing/", ...services.map((service) => `/services/${service.slug}/`),
  "/work/", ...projects.map((project) => `/work/${projectSlugs[project.id]}/`),
  "/guides/website-or-app/", "/about/", "/contact/", "/project-kickoff/", "/project-brief/", "/privacy/", "/terms/", "/guarantee/", "/insights/",
  ...articles.map((article) => `/insights/${article.slug}/`), "/new-york-city/", "/offer/"];
const documents = new Map();

test("every selected project has an isolated interactive demo outside the search index", async () => {
  const implementations = { ...nativeDemos, ...websiteDemos, ...appDemos, ...comedyDemos, ...sampleDemos };
  assert.deepEqual(Object.keys(implementations).sort(), projects.map(project => project.id).sort());
  const sitemap = await readFile(path.join(output, "sitemap.xml"), "utf8");
  const searchIndex = await readFile(path.join(output, "search-manifest.json"), "utf8");
  for (const project of projects) {
    const route = `/demos/${projectSlugs[project.id]}/`;
    const html = await readFile(path.join(output, route, "index.html"), "utf8");
    assert.match(html, /name="robots" content="noindex, follow"/);
    assert.ok(html.includes("connect-src 'none'"));
    assert.ok(html.includes("form-action 'none'"));
    assert.match(html, /id="demo-reset"/);
    assert.ok(html.includes(`data-demo-id="${project.id}"`));
    assert.ok(!sitemap.includes(route));
    assert.ok(!searchIndex.includes(route));
    assert.ok(documents.get(`/work/${projectSlugs[project.id]}/`).includes(`demos/${projectSlugs[project.id]}/`));
  }
});

const decode = (value = "") => value.replace(/&#(x[\da-f]+|\d+);/gi, (_, code) =>
  String.fromCodePoint(code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : Number(code)),
).replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name) =>
  ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " })[name]);
const attributes = (tag) => {
  const result = Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)]
    .map(([, name, , value]) => [name.toLowerCase(), decode(value)]));
  if (/\sdata-consultation-link(?=\s|=|>)/i.test(tag)) result["data-consultation-link"] ??= "";
  return result;
};
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(([tag]) => attributes(tag));
const text = (html) => decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const normalize = (value) => value.replace(/\s+/g, " ").trim().toLowerCase();
const h1s = (html) => [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(([, contents]) =>
  text(contents.replace(/<([a-z][\w:-]*)\b[^>]*aria-hidden=["']true["'][^>]*>[\s\S]*?<\/\1>/gi, "")));
const metadata = (html, name) => tags(html, "meta").filter((tag) => tag.name === name || tag.property === name);
const canonical = (html) => tags(html, "link").filter((tag) => tag.rel === "canonical");
const title = (html) => decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "");
const schemaNodes = (html) => [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => attributes(attrs).type === "application/ld+json")
  .flatMap(([, , contents]) => {
    const schema = JSON.parse(contents);
    return schema["@graph"] || [schema];
  });
const hasType = (node, type) => [node["@type"]].flat().includes(type);
const pageFile = (route) => path.join(output, route === "/404.html" ? "404.html" : `${route.slice(1)}index.html`);
const sameSite = (href, route) => new URL(href, `${origin}${route}`).origin === origin;
const pathname = (href, route) => new URL(href, `${origin}${route}`).pathname;

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? filesUnder(path.join(directory, entry.name)) : [path.join(directory, entry.name)]))).flat();
}

async function localFile(url, route) {
  const parsed = new URL(url, `${origin}${route}`);
  const target = path.join(output, decodeURIComponent(parsed.pathname).replace(/^\//, ""));
  const info = await stat(target);
  return info.isDirectory() ? path.join(target, "index.html") : target;
}

before(async () => {
  // Test the exact production output, including the sanitized public data module.
  await promisify(execFile)(process.execPath, ["scripts/build.mjs"], { cwd: root, maxBuffer: 1024 * 1024 });
  for (const route of [...routes, "/404.html"]) {
    documents.set(route, await readFile(pageFile(route), "utf8"));
  }
});

test("public pages, planner and metadata omit service prices", async () => {
  for (const [route, html] of documents) {
    assert.doesNotMatch(html, /\$\s*\d|\bUSD\b|See starting prices/i, route);
  }
  assert.doesNotMatch(await readFile(path.join(output, "project-brief-schema.js"), "utf8"), /\$\s*\d/);
  const offer = documents.get("/offer/");
  assert.match(text(offer), /Website with booking or ordering/);
  assert.doesNotMatch(offer, /first (?:ten|10) eligible|November 30|2026-11-30/i);
  assert.ok(schemaNodes(offer).find(node => hasType(node, "Service")).offers);
});

test("the sitemap indexes exactly the public service, project, guide, and business pages", async () => {
  assert.equal(projects.length, 21);
  assert.equal(articles.length, 19);
  assert.equal(services.length, 6);
  assert.equal(routes.length, 61);
  assert.equal(site.origin, origin);
  assert.equal(new Set(routes).size, routes.length);
  const xml = await readFile(path.join(output, "sitemap.xml"), "utf8");
  assert.match(xml, /<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, value]) => decode(value));
  assert.deepEqual(locations.sort(), routes.map((route) => origin + route).sort());
  for (const location of locations) {
    const url = new URL(location);
    assert.equal(url.origin, origin);
    assert.equal(url.hash, "");
    assert.equal(url.search, "");
    assert.notEqual(url.pathname, "/404.html");
    await stat(await localFile(location, "/"));
  }
  const robots = await readFile(path.join(output, "robots.txt"), "utf8");
  assert.match(robots, /^User-agent:\s*\*$/m);
  assert.match(robots, /^Allow:\s*\/$/m);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/m);
  assert.match(robots, /^Sitemap:\s*https:\/\/customtechbuilt4u\.com\/sitemap\.xml$/m);
  const missing = documents.get("/404.html");
  assert.match(metadata(missing, "robots")[0]?.content || "", /\bnoindex\b/);
  assert.equal(canonical(missing)[0]?.href, `${origin}/404.html`);
});

test("pricing publishes the six scoped budgets, original commitments, and one content-level booking action", () => {
  const html = documents.get(pricing.path);
  const visible = text(html);
  assert.equal(title(html), pricing.title);
  assert.deepEqual(h1s(html), [pricing.heading]);
  assert.equal(metadata(html, "description")[0].content, pricing.description);
  assert.equal(canonical(html)[0].href, origin + pricing.path);
  assert.ok(visible.includes(pricing.websiteOffer.eligibility));
  assert.ok(visible.includes(pricing.budgetNote));
  assert.ok(visible.includes(pricing.runningCosts));
  const cards = [...html.matchAll(/<article\b[^>]*data-pricing-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, pricing.entries.length);
  for (const entry of pricing.entries) {
    const card = cards.find(([, id]) => id === entry.id);
    assert.ok(card, `${entry.title}: a server-rendered pricing card is present`);
    const content = text(card[2]);
    for (const value of [entry.title, entry.summary, ...entry.includes]) assert.ok(content.includes(value), `${entry.title}: ${value}`);
    assert.equal(content.includes("Website package"), entry.kind === "fixed-price");
  }
  for (const section of launchOffer.sections) assert.ok(visible.includes(section.text), `${section.heading}: unchanged full offer scope and terms`);
  for (const section of clientCare.sections) assert.ok(visible.includes(section.text), `${section.id}: unchanged shared commitment`);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)[1];
  assert.equal(tags(main, "a").filter((tag) => "data-consultation-link" in tag).length, 1);
  assert.equal(tags(main, "a").filter((tag) => tag.href?.startsWith("mailto:")).length, 0);
  assert.ok(tags(documents.get("/services/"), "a").some((tag) => tag.href && pathname(tag.href, "/services/") === pricing.path));
  for (const [route, page] of documents) {
    const footer = page.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)[1];
    assert.equal(tags(footer, "a").filter((tag) => tag.href && sameSite(tag.href, route) && pathname(tag.href, route) === pricing.path).length, 1, `${route}: one ordinary Pricing footer link`);
  }
});

test("all public footers identify the operator and link to the three readable policy pages", () => {
  const policies = [
    ["/privacy/", "Privacy policy"],
    ["/terms/", "Website terms"],
    ["/guarantee/", "Guarantee, refunds & support"],
  ];
  for (const [route, html] of documents) {
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)?.[1];
    assert.ok(footer, `${route}: a public footer exists`);
    assert.ok(text(footer).includes("TaylorDrew4u LLC"), `${route}: the legal operator is visible`);
    for (const [target, label] of policies) {
      const links = [...footer.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
        .map(([, attrs, contents]) => ({ ...attributes(attrs), label: text(contents) }))
        .filter((link) => link.href && sameSite(link.href, route) && pathname(link.href, route) === target);
      assert.equal(links.length, 1, `${route}: one footer link reaches ${target}`);
      assert.equal(links[0].label, label, `${route}: descriptive policy link`);
    }
  }
  for (const [route, label] of policies) {
    const html = documents.get(route);
    assert.deepEqual(h1s(html), [`${label}.`]);
    assert.match(html, /class=["'][^"']*\blegal-page\b/);
    const contents = html.match(/<nav\b(?=[^>]*aria-label=["']On this page["'])[^>]*>([\s\S]*?)<\/nav>/i)?.[1];
    assert.ok(contents, `${route}: native contents navigation`);
    const destinations = tags(contents, "a").map((link) => link.href);
    assert.ok(destinations.length > 1, `${route}: policy sections can be reached directly`);
    assert.equal(new Set(destinations).size, destinations.length, `${route}: unique contents destinations`);
    for (const destination of destinations) {
      assert.ok(destination.startsWith("#") && destination.length > 1, `${route}: native contents link`);
      const id = decodeURIComponent(destination.slice(1));
      assert.equal(tags(html, "section").filter((section) => section.id === id).length, 1,
        `${route}: ${destination} names exactly one section`);
    }
  }
});

test("the guarantee page preserves every existing commitment and the website offer's extra benefits", () => {
  const html = documents.get("/guarantee/");
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
  const visible = text(main);
  for (const section of clientCare.sections) {
    assert.equal(visible.split(section.text).length - 1, 1, `${section.id}: existing promise appears once, unchanged`);
    assert.ok(tags(main, "section").some((tag) => tag.id === section.id), `${section.id}: directly linkable commitment`);
  }
  assert.equal(launchOfferPaymentTerms, "Half is paid at the start and half at launch. If the first design review, before any code is written, is not right, the deposit comes back.");
  assert.equal(launchOfferContentChangeTerms, "This website offer also includes three months of content changes after launch, so hours, prices, and photos can settle in. That offer-specific benefit is in addition to the 30-day money-back guarantee and reasonable changes included with every project.");
  for (const promise of [launchOfferPaymentTerms, launchOfferContentChangeTerms]) {
    assert.equal(visible.split(promise).length - 1, 1, "The guarantee page preserves the existing website-offer promise once");
    assert.ok(launchOffer.sections.some((section) => section.text.includes(promise)), "The same promise remains in the website offer");
    assert.ok(text(documents.get("/offer/")).includes(promise), "The public offer still displays the original promise");
  }
});

test("the kickoff checklist is a later project step with a complete, attributed business email draft", () => {
  const route = "/project-kickoff/";
  const html = documents.get(route);
  const linksTo = (html, base, target) => tags(html, "a").some(tag =>
    tag.href && sameSite(tag.href, base) && pathname(tag.href, base) === target);
  assert.ok(!linksTo(documents.get("/"), "/", route), "new clients use the project planner; kickoff is a later existing-client step");
  assert.ok(linksTo(documents.get("/contact/"), "/contact/", route));
  assert.match(text(html), /Use this form once we’ve agreed to work together/);
  assert.match(text(html), /You don’t need this worked out before getting in touch/);
  assert.match(text(html), /This is an illustration/);
  const drafts = tags(html, "a").filter(tag => tag.href?.startsWith("mailto:"))
    .map(tag => new URL(tag.href)).filter(url => url.searchParams.get("subject") === "4u Digital project kickoff details");
  assert.ok(drafts.length > 0);
  for (const draft of drafts) {
    assert.equal(draft.pathname, site.email);
    const body = draft.searchParams.get("body");
    for (const field of ["Main contact and business email:", "Who approves scope", "Who gathers feedback",
      "What is included:", "What is outside this version:", "Examples of a successful result",
      "Who supplies and approves each item, and its permitted use:", "accounts involved and their owners:",
      "Account invitations and access to arrange separately:", "handover to agree:"]) assert.ok(body.includes(field), field);
    assert.match(body, /without sending passwords, payment details, or customer records/);
    assert.ok(body.endsWith(`Source page: ${origin}${route}`));
  }
});

test("every indexable page has unique metadata, one semantic heading, and consistent social metadata", async () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const route of routes) {
    const html = documents.get(route);
    const pageTitle = title(html);
    const description = metadata(html, "description");
    const headings = h1s(html);
    assert.ok(pageTitle.includes("4u Digital"), `${route}: page title identifies the business`);
    assert.ok(!titles.has(pageTitle), `${route}: unique title`);
    titles.add(pageTitle);
    assert.equal(description.length, 1);
    assert.ok(description[0].content.length > 30);
    assert.ok(!descriptions.has(description[0].content), `${route}: unique description`);
    descriptions.add(description[0].content);
    assert.equal(headings.length, 1, `${route}: one semantic h1`);
    assert.ok(headings[0].length > 3);
    assert.deepEqual(canonical(html).map((tag) => tag.href), [origin + route]);
    assert.doesNotMatch(metadata(html, "robots")[0]?.content || "", /\bnoindex\b/);
    assert.equal(metadata(html, "og:url")[0]?.content, origin + route);
    assert.equal(metadata(html, "og:title")[0]?.content, pageTitle);
    assert.equal(metadata(html, "og:description")[0]?.content, description[0].content);
    assert.equal(metadata(html, "twitter:title")[0]?.content, pageTitle);
    assert.equal(metadata(html, "twitter:description")[0]?.content, description[0].content);
    if (route === "/" && site.googleSiteVerification) {
      assert.equal(metadata(html, "google-site-verification")[0]?.content, site.googleSiteVerification);
    }
    const image = metadata(html, "og:image")[0]?.content;
    assert.ok(image?.startsWith(`${origin}/assets/`), `${route}: owned social image`);
    assert.ok((await readFile(await localFile(image, route))).length > 0);
    assert.ok(Number(metadata(html, "og:image:width")[0]?.content) > 0);
    assert.ok(Number(metadata(html, "og:image:height")[0]?.content) > 0);
    assert.ok(metadata(html, "og:image:alt")[0]?.content);
    assert.equal(metadata(html, "twitter:image")[0]?.content, image);
  }
});

test("structured data points to the canonical business and matches visible service, project, article, and FAQ copy", () => {
  const forbidden = new Set(["founder", "founders", "parentOrganization", "aggregateRating", "review", "ratingValue", "price", "priceCurrency", "address", "openingHours", "openingHoursSpecification"]);
  const inspect = (value, route) => {
    if (!value || typeof value !== "object") return;
    assert.ok(!hasType(value, "Person"), `${route}: independent business identity`);
    for (const [key, child] of Object.entries(value)) {
      assert.ok(!forbidden.has(key), `${route}: no unsupported ${key}`);
      if (typeof child === "object") inspect(child, route);
    }
  };
  for (const route of routes) {
    const html = documents.get(route);
    const visible = normalize(text(html));
    const nodes = schemaNodes(html);
    assert.ok(nodes.length >= 3);
    const org = nodes.find((node) => hasType(node, "Organization"));
    assert.equal(org.name, "4u Digital");
    assert.equal(org.email, "admin@customtechbuilt4u.com");
    assert.equal(org.url, `${origin}/`);
    assert.ok(org.sameAs.includes("https://github.com/taylordrew4u2"));
    const page = nodes.find((node) => node["@id"] === `${origin}${route}#page`);
    assert.equal(page.url, origin + route);
    assert.equal(page.name, title(html));
    assert.equal(page.description, metadata(html, "description")[0].content);
    assert.equal(page.publisher["@id"], org["@id"]);
    if (route !== "/") {
      const breadcrumb = nodes.find((node) => hasType(node, "BreadcrumbList"));
      assert.ok(breadcrumb, `${route}: breadcrumb schema`);
      assert.equal(page.breadcrumb["@id"], breadcrumb["@id"]);
      assert.equal(breadcrumb.itemListElement.at(-1).item, origin + route);
      assert.deepEqual(breadcrumb.itemListElement.map((item) => item.position),
        breadcrumb.itemListElement.map((_, index) => index + 1));
      for (const item of breadcrumb.itemListElement) {
        assert.ok(routes.includes(new URL(item.item).pathname));
        assert.ok(visible.includes(normalize(item.name)), `${route}: visible breadcrumb label ${item.name}`);
      }
    }
    const service = services.find((entry) => route === `/services/${entry.slug}/`);
    if (service) {
      const schema = nodes.find((node) => hasType(node, "Service"));
      assert.equal(schema.name, service.title);
      assert.equal(schema.description, service.intro);
      assert.equal(schema.provider["@id"], org["@id"]);
      assert.ok(visible.includes(normalize(schema.description)));
      assert.equal(page.mainEntity["@id"], schema["@id"]);
    }
    const article = articles.find((entry) => route === `/insights/${entry.slug}/`);
    if (article) {
      const schema = nodes.find((node) => hasType(node, "Article"));
      assert.ok(schema, `${route}: article schema`);
      assert.equal(schema.url, origin + route);
      assert.equal(schema.headline, h1s(html)[0]);
      assert.equal(schema.headline, article.title);
      assert.equal(title(html), article.metaTitle);
      assert.equal(schema.description, article.description);
      assert.equal(schema.author["@id"], org["@id"]);
      assert.equal(schema.publisher["@id"], org["@id"]);
      assert.equal(schema.mainEntityOfPage["@id"], page["@id"]);
      assert.equal(page.mainEntity["@id"], schema["@id"]);
      assert.equal(schema.datePublished, article.published || site.published);
      assert.equal(schema.dateModified, article.slug === "restaurant-ordering-app" ? "2026-12-26" : "2026-10-26", `${route}: article revision date`);
      assert.equal(metadata(html, "article:modified_time")[0].content, schema.dateModified);
      assert.ok(schema.dateModified >= schema.datePublished, `${route}: modification does not precede publication`);
      assert.deepEqual(tags(html, "time").map((tag) => tag.datetime), [schema.datePublished]);
      assert.ok(visible.includes("by 4u digital"), `${route}: visible company author`);
      const openingLead = html.match(/<p\b[^>]*class="page-lead"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      assert.equal(text(openingLead || ""), article.summary, `${route}: a short summary introduces the guide`);
      const originalIntro = html.match(/<p\b[^>]*class="article-opening"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      assert.equal(text(originalIntro || ""), article.intro, `${route}: the full original introduction remains in the article`);
    }
    const project = projects.find((entry) => route === `/work/${projectSlugs[entry.id]}/`);
    if (project) {
      const schema = nodes.find((node) => hasType(node, "CreativeWork"));
      assert.equal(schema.name, project.title);
      assert.equal(schema.description, project.purpose);
      assert.equal(schema.image, origin + project.image.slice(1));
      assert.ok(visible.includes(normalize(project.purpose)));
      assert.equal(page.mainEntity["@id"], schema["@id"]);
    }
    for (const faq of nodes.filter((node) => hasType(node, "FAQPage"))) {
      for (const question of faq.mainEntity) {
        assert.ok(visible.includes(normalize(question.name)));
        assert.ok(visible.includes(normalize(question.acceptedAnswer.text)));
      }
    }
    inspect(nodes, route);
  }
});

test("short reads remain in a complete guide hub rather than expanding the homepage", async () => {
  const home = documents.get("/");
  assert.doesNotMatch(home, /class="insight-card"/);
  assert.ok(tags(home, "a").some((tag) => tag.href && pathname(tag.href, "/") === "/insights/"), "guide hub remains in the footer");
  const hub = documents.get("/insights/");
  const indexed = [];
  for (const topic of articleTopics) {
    const section = hub.match(new RegExp(`<section id="guides-${topic.id}"[^>]*>([\\s\\S]*?)</section>`))?.[1];
    assert.ok(section, `${topic.label}: linked section exists`);
    assert.ok(text(section).includes(topic.title));
    assert.ok(tags(hub, "a").some((tag) => tag.href === `#guides-${topic.id}`));
    const cards = [...section.matchAll(/<article class="[^"]*\binsight-card\b[^"]*">([\s\S]*?)<\/article>/g)];
    const paths = cards.map(([, card]) => pathname(tags(card, "a")[0].href, "/insights/"));
    assert.deepEqual(paths, articles.filter((article) => article.topic === topic.id).map((article) => `/insights/${article.slug}/`));
    indexed.push(...paths);
  }
  assert.deepEqual(indexed.sort(), articles.map((article) => `/insights/${article.slug}/`).sort(), "each article appears exactly once");
  for (const article of articles.filter((article) => article.format === "note")) {
    const html = documents.get(`/insights/${article.slug}/`);
    const dateLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${article.published}T00:00:00Z`));
    assert.ok(text(html).includes(dateLabel), `${article.slug}: visible publication date matches the article`);
    assert.equal(metadata(html, "og:type")[0].content, "article");
    assert.equal(metadata(html, "article:published_time")[0].content, article.published);
    assert.doesNotMatch(html, /class="seo-project-card"/, "short articles use compact related-work links");
  }
  const manifest = JSON.parse(await readFile(path.join(output, "search-manifest.json"), "utf8"));
  const { contactPages } = await import(pathToFileURL(path.join(output, "contact-pages.js")));
  assert.deepEqual(manifest.pages.map((page) => page.path).sort(), [...routes].sort());
  assert.deepEqual([...contactPages].sort(), [...routes].sort(), "new articles retain inquiry source attribution");
});

test("business guides and consultation details are discoverable, truthful, and ready for booking", () => {
  const hubRoute = "/insights/";
  const localRoute = "/new-york-city/";
  const linksTo = (html, route, target) => tags(html, "a").some((tag) =>
    tag.href && sameSite(tag.href, route) && pathname(tag.href, route) === target);
  for (const route of ["/", "/contact/", hubRoute]) {
    const html = documents.get(route);
    if (route !== "/") assert.ok(linksTo(html, route, localRoute), `${route}: reachable consultation page`);
    assert.match(text(html), /phone, Zoom, email, or text|Phone call.*Zoom.*Email.*Text/i);
    assert.match(text(html), /New York City|Manhattan/);
    assert.match(text(html), /in.person/i);
    assert.match(text(html), /project|space|workflow/i);
  }
  assert.ok(linksTo(documents.get("/"), "/", hubRoute), "the homepage links to the guide hub");
  const hub = documents.get(hubRoute);
  assert.equal(tags(hub, "article").filter((tag) => tag.class?.split(/\s+/).includes("insight-card")).length, articles.length);
  for (const article of articles) {
    const route = `/insights/${article.slug}/`;
    const html = documents.get(route);
    assert.ok(linksTo(hub, hubRoute, route), `${article.title}: reachable from the hub`);
    assert.ok(text(hub).includes(article.summary));
    assert.ok(text(html).includes(article.intro), `${article.title}: crawlable explanatory content`);
    for (const section of article.sections) {
      assert.ok(text(html).includes(section.heading));
      for (const paragraph of section.paragraphs || [section.text]) assert.ok(text(html).includes(paragraph));
    }
    assert.ok(text(html).includes(article.closing));
    assert.ok(linksTo(html, route, hubRoute));
    assert.ok(linksTo(html, route, localRoute));
    for (const slug of article.serviceSlugs) {
      assert.ok(services.some((service) => service.slug === slug), `${article.title}: real development service`);
      assert.ok(linksTo(html, route, `/services/${slug}/`));
    }
    for (const id of article.projectIds) {
      assert.ok(projects.some((project) => project.id === id), `${article.title}: published project evidence`);
      assert.ok(linksTo(html, route, `/work/${projectSlugs[id]}/`));
    }
  }
  const local = documents.get(localRoute);
  assert.equal(h1s(local)[0], localConsultation.heading);
  assert.ok(text(local).includes(localConsultation.intro));
  const service = schemaNodes(local).find((node) => hasType(node, "Service"));
  assert.equal(service.name, localConsultation.title);
  assert.equal(service.description, localConsultation.intro);
  assert.deepEqual(service.areaServed, { "@type": "City", name: "New York City" });
  for (const route of routes.filter((route) => route !== localRoute)) {
    for (const schema of schemaNodes(documents.get(route)).filter((node) => hasType(node, "Service"))) {
      assert.equal(schema.areaServed, undefined, `${route}: no invented local service claim`);
    }
  }
  for (const slug of localConsultation.serviceSlugs) assert.ok(linksTo(local, localRoute, `/services/${slug}/`));
  const consultations = tags(local, "a").filter((tag) => Object.hasOwn(tag, "data-consultation-link"));
  assert.ok(consultations.length > 0, "the local page provides the actual booking destination");
  for (const action of consultations) {
    assert.equal(new URL(action.href, `${origin}${localRoute}`).href, `${origin}${consultationURL}`);
    assert.equal(action.target, undefined);
  }
  assert.match(text(local), /phone, Zoom, email, or text/i);
  assert.match(text(local), /See the space before deciding on the software\./);
  assert.match(text(local), /reception desk, booking handoff, order station/);
  assert.match(text(local), /in-person consultation can help us understand the work before choosing what to build/);
  for (const option of ["websites", "businesses and individuals", "online shops", "personal portfolios"]) {
    assert.ok(text(local).includes(option), `${option}: the consultation explains the available build range`);
  }
  assert.match(text(local), /Manhattan, Brooklyn, and parts of Queens/);
  const consultationMail = tags(local, "a").filter((tag) => tag.href?.startsWith("mailto:"))
    .map((tag) => new URL(tag.href)).filter((url) => /consultation/i.test(url.searchParams.get("subject") || ""));
  assert.equal(consultationMail.length, 0, "Booking is no longer routed into a consultation email draft");
});

test("project and service content is crawlable in production HTML before JavaScript runs", () => {
  const home = documents.get("/");
  const homeAnchors = tags(home, "a").filter((tag) => tag.href && sameSite(tag.href, "/"));
  const work = documents.get("/work/");
  const workAnchors = tags(work, "a").filter((tag) => tag.href && sameSite(tag.href, "/work/"));
  assert.doesNotMatch(home, /class="[^"]*\b(?:archive-card|project-card)\b/,
    "The homepage introduces the portfolio without an inline project catalog");
  assert.ok(homeAnchors.some((tag) => pathname(tag.href, "/") === "/work/"),
    "The complete portfolio is discoverable through a real homepage link");
  assert.equal([...work.matchAll(/class="[^"]*\bseo-project-card\b/g)].length, projects.length,
    "Every selected project has a crawlable card on the dedicated portfolio page");
  for (const project of projects) {
    const route = `/work/${projectSlugs[project.id]}/`;
    assert.ok(workAnchors.some((tag) => pathname(tag.href, "/work/") === route), `${project.title}: crawlable portfolio case link`);
    const html = documents.get(route);
    assert.equal(h1s(html)[0], project.title);
    assert.ok(text(html).includes(project.purpose));
    if (project.repoUrl) assert.ok(tags(html, "a").some((tag) => tag.href === project.repoUrl), `${project.title}: allowed GitHub source link`);
    else assert.doesNotMatch(html, /href="(?:null|undefined)"/);
    for (const workflow of project.workflows) assert.ok(text(html).includes(workflow));
  }
  for (const service of services) {
    const route = `/services/${service.slug}/`;
    const directoryAnchors = tags(documents.get("/services/"), "a");
    assert.ok(directoryAnchors.some((tag) => tag.href && pathname(tag.href, "/services/") === route), `${service.title}: crawlable service directory link`);
    if (!/salon|restaurant/.test(service.slug)) assert.ok(homeAnchors.some((tag) => pathname(tag.href, "/") === route), `${service.title}: homepage service link`);
    const html = documents.get(route);
    assert.equal(h1s(html)[0], serviceHeadings[service.slug]);
    for (const id of service.projectIds) {
      assert.ok(tags(html, "a").some((tag) => tag.href && sameSite(tag.href, route) &&
        pathname(tag.href, route) === `/work/${projectSlugs[id]}/`), `${service.title}: links to matching project proof`);
    }
  }
});

test("minimal service pages retain complete planning information and all client commitments in native details", () => {
  for (const service of services) {
    const route = `/services/${service.slug}/`;
    const html = documents.get(route);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
    for (const [id, entries] of [["service-fit", service.when], ["service-scope", service.scope]]) {
      const detail = main.match(new RegExp(`<details\\b([^>]*id="${id}"[^>]*)>([\\s\\S]*?)<\\/details>`, "i"));
      assert.ok(detail, `${service.title}: ${id} remains available in a native disclosure`);
      assert.doesNotMatch(detail[1], /\bopen\b/i, `${service.title}: longer planning text is optional at first`);
      for (const { title, text: explanation } of entries) {
        assert.ok(text(detail[2]).includes(title));
        assert.ok(text(detail[2]).includes(explanation), `${service.title}: the original explanation is retained`);
      }
    }
    for (const commitment of clientCare.sections) {
      assert.ok(text(main).includes(commitment.text), `${service.title}: the existing ${commitment.id} promise remains unchanged`);
    }
    assert.equal([...main.matchAll(/class="service-example"/g)].length, Math.min(2, service.projectIds.length),
      `${service.title}: at most two original examples introduce the work`);
    assert.ok(!tags(main, "a").some((tag) => tag.href?.startsWith("mailto:")),
      `${service.title}: email does not compete with the booking action`);
    assert.doesNotMatch(main, /<form\b|<iframe\b|type="(?:date|time|datetime-local)"/i,
      `${service.title}: the short consultation form stays on its dedicated contact page`);
  }
});

test("App Store evidence remains published on the dedicated portfolio and reachable from the homepage", () => {
  const home = documents.get("/");
  const work = documents.get("/work/");
  const store = work.match(/<article\b[^>]*id="app-store-proof"[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  assert.ok(store, "The portfolio includes the published-app evidence in its static HTML");
  const openingLink = tags(home, "a").find((tag) => tag.href === "./work/");
  assert.ok(openingLink, "The homepage links to the complete portfolio, including its published apps");
  assert.equal(new URL(openingLink.href, `${origin}/`).href, `${origin}/work/`);
  const apps = projects.filter((project) => project.demoLabel === "App Store");
  assert.equal(apps.length, 3);
  for (const app of apps) {
    assert.ok(tags(store, "a").some((tag) => tag.href === app.demoUrl), `${app.title}: genuine App Store listing`);
    assert.ok(tags(store, "a").some((tag) => tag.href && sameSite(tag.href, "/work/") &&
      pathname(tag.href, "/work/") === `/work/${projectSlugs[app.id]}/`), `${app.title}: complete project story`);
  }
});

test("salon and restaurant services explain the business workflow and connect to their guides and genuine project evidence", async () => {
  const xml = await readFile(path.join(output, "sitemap.xml"), "utf8");
  const sitemapDates = new Map([...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)]
    .map(([, location, date]) => [new URL(decode(location)).pathname, date]));
  const home = documents.get("/");
  const homeServices = home.match(/<section\b[^>]*id="services"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
  assert.ok(homeServices, "industry-specific starting points are part of the homepage services");
  const linksTo = (html, route, target) => tags(html, "a").some((tag) =>
    tag.href && sameSite(tag.href, route) && pathname(tag.href, route) === target);
  for (const slug of ["salon-booking-app-development", "restaurant-ordering-app-development"]) {
    const service = services.find((entry) => entry.slug === slug);
    const route = `/services/${slug}/`;
    const html = documents.get(route);
    const visible = text(html);
    assert.deepEqual(canonical(html).map((tag) => tag.href), [origin + route]);
    assert.equal(title(html), service.metaTitle);
    assert.equal(h1s(html)[0], serviceHeadings[service.slug]);
    assert.equal(metadata(html, "description")[0]?.content, service.description);
    assert.equal(sitemapDates.get(route), "2026-12-26");
    assert.ok(linksTo(homeServices, "/", "/services/web-app-development/"), "homepage gives a clear general workflow starting point");
    assert.ok(linksTo(documents.get("/services/"), "/services/", route), `${service.title}: service directory entry`);
    for (const content of [service.intro, service.proofIntro, ...service.when.flatMap(({ title, text }) => [title, text]),
      ...service.scope.flatMap(({ title, text }) => [title, text]), ...service.faq.flatMap(({ question, answer }) => [question, answer])]) {
      assert.ok(visible.includes(content), `${service.title}: complete explanatory copy is in the production HTML`);
    }
    const serviceSchema = schemaNodes(html).find((node) => hasType(node, "Service"));
    assert.equal(serviceSchema.url, origin + route);
    assert.equal(serviceSchema.name, service.title);
    const faqSchema = schemaNodes(html).find((node) => hasType(node, "FAQPage"));
    assert.deepEqual(faqSchema.mainEntity.map((entry) => entry.name), service.faq.map((entry) => entry.question));
    for (const id of service.projectIds) {
      assert.ok(projects.some((project) => project.id === id));
      assert.ok(linksTo(html, route, `/work/${projectSlugs[id]}/`), `${service.title}: published portfolio evidence`);
    }
    const guideRoute = `/insights/${service.guideSlug}/`;
    const serviceGuide = articles.find((entry) => entry.slug === service.guideSlug);
    assert.ok(serviceGuide, `${service.title}: the planning guide remains part of the published collection`);
    assert.ok(linksTo(html, route, guideRoute), `${service.title}: relevant planning guide`);
    assert.ok(linksTo(documents.get(guideRoute), guideRoute, route), `${service.title}: guide links back to the service`);
    assert.equal(sitemapDates.get(guideRoute), serviceGuide.contentModified || "2026-12-15");
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
    assert.ok(!tags(main, "a").some((tag) => tag.href?.startsWith("mailto:")),
      `${service.title}: the service uses direct booking without a competing email request`);
  }
  for (const article of articles.filter((entry) => !entry.modified && !entry.contentModified)) {
    assert.equal(sitemapDates.get(`/insights/${article.slug}/`), "2026-12-15",
      `${article.title}: the generated opening and navigation changed while the publication date remains unchanged`);
  }

  const revised = new Set([
    "/work/bitbinder/", "/services/", "/about/", "/services/custom-software-development/",
    "/", "/new-york-city/", "/services/website-development/", "/services/web-app-development/",
    "/services/salon-booking-app-development/", "/services/restaurant-ordering-app-development/",
    "/insights/restaurant-ordering-app/", "/guides/website-or-app/",
  ]);
  for (const route of routes) {
    const expectedModified = revised.has(route) ? "2026-12-26" : route.startsWith("/services/") || ["/", "/pricing/", "/offer/", "/project-brief/", "/work/", "/work/taylor-drew-comedy/", "/work/hvac-code-check/", "/work/too-graphic-4u/", "/work/role-call/", "/work/dictype/", "/work/bleepkit/", "/work/vlognudge/"].includes(route) ? "2026-12-22" : route.startsWith("/work/") ? "2026-12-20" : "2026-12-15";
    assert.equal(sitemapDates.get(route), expectedModified, `${route}: the modification date reflects its latest content change`);
  }
});

test("BitBinder distinguishes its working browser demo from the App Store listing", () => {
  const route = "/work/bitbinder/";
  const app = documents.get(route);
  assert.match(title(app), /The BitBinder.*Joke Writing.*Set Lists.*iPhone/);
  assert.match(metadata(app, "description")[0].content, /browser demo.*App Store/);
  assert.match(text(app), /download your set list/);
  const destinations = tags(app, "a").filter(({ href }) => href).map(({ href }) => new URL(href, origin + route).href);
  assert.ok(destinations.includes(origin + "/demos/bitbinder/"));
  assert.ok(destinations.includes("https://apps.apple.com/us/app/the-bitbinder/id6756085897"));
});

test("shop and service owners can reach relevant demos and planning guidance through static links", () => {
  const targets = {
    "/": ["/new-york-city/"],
    "/about/": ["/work/too-graphic-4u/", "/work/tlc-massage-wellness/", "/services/"],
    "/services/custom-software-development/": ["/insights/spreadsheet-to-business-software/"],
    "/new-york-city/": ["/work/too-graphic-4u/", "/work/tlc-massage-wellness/"],
    "/services/website-development/": ["/work/too-graphic-4u/", "/new-york-city/"],
    "/services/salon-booking-app-development/": ["/work/tlc-massage-wellness/"],
    "/services/web-app-development/": ["/work/briefbooth/", "/work/hvac-code-check/"],
    "/guides/website-or-app/": ["/services/website-development/", "/services/web-app-development/"],
  };
  for (const [route, destinations] of Object.entries(targets)) {
    const main = documents.get(route).match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)[1];
    const links = tags(main, "a").filter(({ href }) => href && sameSite(href, route));
    for (const target of destinations) {
      assert.ok(links.some(({ href }) => pathname(href, route) === target), `${route} links to ${target}`);
    }
  }
  const comparison = documents.get("/insights/restaurant-ordering-app/").match(/<table>([\s\S]*?)<\/table>/)[1];
  assert.deepEqual(tags(comparison, "th").map(({ scope }) => scope), ["col", "col", "col", "row", "row", "row"]);
  assert.match(text(comparison), /One location.*Several locations.*Menu.*Pickup.*Staff/i);
});

test("minimal portfolio cards explain each personal project and keep fuller business context on its case page", () => {
  const route = "/work/";
  const html = documents.get(route);
  const cards = [...html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)]
    .filter(([, attrs]) => attributes(attrs).class?.split(/\s+/).includes("seo-project-card"));
  assert.equal(cards.length, projects.length);
  for (const [, attrs, card] of cards) {
    const project = projects.find((entry) => entry.id === attributes(attrs)["data-project-id"]);
    assert.ok(project, "Each card belongs to a selected public project");
    const use = projectClientUses[project.id];
    assert.ok(use, `${project.title}: explanatory business context exists`);
    const heading = card.indexOf('class="work-project-header"');
    const cover = card.indexOf('class="seo-project-cover"');
    assert.ok(heading >= 0 && cover > heading, `${project.title}: the project name introduces its artwork`);
    const purpose = card.match(/<p\b[^>]*class="work-project-purpose"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    assert.equal(text(purpose || ""), project.purpose, `${project.title}: explains its actual purpose`);
    const capabilities = card.match(/<ul\b[^>]*class="work-project-capabilities"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
    assert.ok(capabilities, `${project.title}: capabilities are readable without JavaScript`);
    assert.deepEqual([...capabilities.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, value]) => text(value)), use.capabilities);
    assert.equal(use.capabilities.length, 3);
    const featureDisclosure = card.match(/<details\b([^>]*class="work-project-features"[^>]*)>([\s\S]*?)<\/details>/);
    assert.ok(featureDisclosure, `${project.title}: features are available without crowding the initial card`);
    assert.doesNotMatch(featureDisclosure[1], /\bopen\b/, `${project.title}: optional features begin closed`);
    assert.ok(featureDisclosure[2].includes(capabilities));
    assert.doesNotMatch(card, /class="work-project-business-use"/, `${project.title}: the index keeps one short purpose rather than a second illustrative story`);
    assert.ok(text(documents.get(`/work/${projectSlugs[project.id]}/`)).includes(use.businessUse),
      `${project.title}: its original illustrative business context remains on the full case page`);
    const anchors = tags(card, "a");
    assert.ok(anchors.length > 0, `${project.title}: a real case-page link remains`);
    assert.equal(anchors.filter((anchor) => pathname(anchor.href, route) === `/work/${projectSlugs[project.id]}/`).length, 3,
      `${project.title}: the name, cover, and story link open the complete project`);
    for (const anchor of anchors) {
      if (anchor.class?.split(/\s+/).includes("project-demo-link")) {
        assert.equal(pathname(anchor.href, route), `/demos/${projectSlugs[project.id]}/`);
        assert.equal(anchor.target, undefined);
      } else if (anchor.class?.split(/\s+/).includes("work-project-live-link")) {
        assert.equal(anchor.href, project.demoUrl, `${project.title}: the secondary link is its verified product destination`);
        assert.equal(anchor.target, "_blank");
        assert.match(anchor.rel, /\bnoopener\b/);
        assert.match(anchor.rel, /\bnoreferrer\b/);
      } else {
        assert.equal(pathname(anchor.href, route), `/work/${projectSlugs[project.id]}/`, `${project.title}: story actions open its complete case page`);
      }
    }
  }
  const collectionPosition = html.indexOf('id="project-collection"');
  const hiringPosition = html.indexOf('id="work-with-me"');
  const rangePosition = html.indexOf('id="range-proof"');
  assert.ok(collectionPosition >= 0 && rangePosition > collectionPosition && hiringPosition > rangePosition,
    "The projects come first, optional publication details follow, and one hiring panel closes the page");
  const evidence = html.match(/<details\b[^>]*id="range-proof"[^>]*>/)?.[0];
  assert.ok(evidence, "The complete release evidence uses a native disclosure");
  assert.doesNotMatch(evidence, /\bopen\b/, "The release evidence is optional in the default index view");
  assert.doesNotMatch(html, /\bwork-hiring-grid\b|\bwork-intro-promise\b/, "The index avoids duplicate collaboration cards and opening copy");
});

test("the minimal homepage preserves all nine supplied reviews in a native disclosure", () => {
  const html = documents.get("/");
  const disclosure = html.match(/<details\b([^>]*id="testimonials"[^>]*)>([\s\S]*?)<\/details>/);
  assert.ok(disclosure, "client feedback remains in a native disclosure");
  assert.doesNotMatch(disclosure[1], /\bopen\b/, "reviews start closed");
  const section = disclosure[2];
  assert.equal(clientTestimonials.length, 9);
  assert.equal([...section.matchAll(/<blockquote>/g)].length, 9);
  assert.equal([...section.matchAll(/<figcaption>/g)].length, 9);
  assert.equal([...section.matchAll(/class="testimonial-grid"/g)].length, 1);
  assert.equal([...section.matchAll(/class="testimonial-card"/g)].length, 9);
  assert.doesNotMatch(section, /feedback-controls|feedback-ready|data-feedback-/);
  assert.match(section, /<summary>Read all 9 client reviews<\/summary>/);
  for (const testimonial of clientTestimonials) {
    assert.ok(text(section).includes(testimonial.quote));
    for (const value of [testimonial.name, testimonial.role || testimonial.business, testimonial.location]) {
      assert.ok(text(section).includes(value), `${testimonial.name}: supplied attribution is present`);
    }
  }
  assert.doesNotMatch(section, /Gemini|Grok|AggregateRating|verified review|star rating/i);
  assert.ok(!schemaNodes(html).some((node) => hasType(node, "Review") || hasType(node, "AggregateRating")), "quotes do not invent review ratings");
});

test("the homepage has four main sections with reviews and commitments optional in contact", () => {
  const home = documents.get("/");
  const sectionTags = [...home.matchAll(/<\/?section\b[^>]*>/gi)];
  const workStart = sectionTags.findIndex(([tag]) => attributes(tag).id === "work");
  assert.ok(workStart >= 0, "the homepage has a work section");
  let depth = 0;
  let workEnd;
  for (const [tag, position] of sectionTags.slice(workStart).map((match) => [match[0], match.index])) {
    depth += /^<\/section/i.test(tag) ? -1 : 1;
    if (depth === 0) { workEnd = position + tag.length; break; }
  }
  assert.ok(workEnd, "the work section is complete");
  const work = home.slice(sectionTags[workStart].index, workEnd);
  assert.ok(tags(work, "a").some((tag) => tag.href && sameSite(tag.href, "/") && pathname(tag.href, "/") === "/work/"),
    "The compact work section points to the dedicated project portfolio");
  assert.doesNotMatch(home, /\bid="(?:featured-projects|project-archive|archive-projects|range-proof|app-store-proof)"/,
    "The catalog, image galleries, and detailed App Store evidence live on their dedicated pages");
  const sectionPosition = (id) => sectionTags.find(([tag]) => attributes(tag).id === id)?.index;
  const destinations = ["work", "services", "consultation"].map(sectionPosition);
  assert.ok(destinations.every((position) => Number.isInteger(position)), "all client journey sections are present");
  assert.ok(destinations.every((position, index) => index === 0 || destinations[index - 1] < position),
    "the examples and services lead into contact");
  assert.equal(tags(home, "section").length, 4, "the introduction, examples, services, and contact are the only main sections");
  assert.doesNotMatch(home, /<section\b[^>]*id="(?:process|testimonials|client-care|project-faq)"/);
  const contact = home.match(/<section\b[^>]*id="consultation"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  for (const id of ["project-faq", "client-care", "testimonials"]) {
    const detail = tags(contact, "details").find((tag) => tag.id === id);
    assert.ok(detail, `${id} stays available inside contact`);
    assert.ok(!Object.hasOwn(detail, "open"), `${id} begins collapsed`);
  }
  assert.doesNotMatch(home.slice(workEnd), /class="[^"]*\b(?:project-card|archive-card)\b/,
    "no app showcase returns after the consultation panel or questions");
});

test("minimal project stories preserve original workflows, optional technical context, and one business booking panel", () => {
  for (const project of projects) {
    const route = `/work/${projectSlugs[project.id]}/`;
    const html = documents.get(route);
    assert.ok(tags(html, "body")[0]?.class?.split(/\s+/).includes("project-detail-page"),
      `${project.title}: the dedicated project layout is present`);
    const clientScripts = tags(html, "script").filter((tag) => tag.src);
    assert.equal(clientScripts.length, 2, `${project.title}: static project content only needs the shared contact and navigation modules`);
    assert.deepEqual(clientScripts.map((script) => path.posix.basename(pathname(script.src, route))).sort(),
      ["analytics.js", "navigation.js"]);
    for (const script of clientScripts) {
      assert.match(pathname(script.src, route), /^\/static\/[a-f0-9]{16}\/(?:analytics|navigation)\.js$/);
      assert.equal(script.type, "module");
    }
    const visible = text(html);
    assert.ok(visible.includes(project.purpose), `${project.title}: one plain-language purpose introduces the project`);
    assert.doesNotMatch(html, /class="project-summary"/, `${project.title}: the opening purpose is not repeated as a summary`);
    for (const original of [project.purpose, project.challenge, project.build, project.notes,
      ...project.features, ...project.stack, ...(project.highlights || []).flatMap(({ title, text }) => [title, text])].filter(Boolean)) {
      assert.ok(visible.includes(original), `${project.title}: existing product and evidence context is preserved`);
    }
    const workflowCards = [...html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)]
      .filter(([, attrs]) => attributes(attrs).class?.split(/\s+/).includes("project-workflow-card"));
    assert.equal(workflowCards.length, project.workflows.length, `${project.title}: one explanatory card for each workflow`);
    for (const [index, workflow] of project.workflows.entries()) {
      const [, , contents] = workflowCards[index];
      assert.equal(text(contents.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] || ""), workflow,
        `${project.title}: the workflow remains accurate`);
      const explanation = text(contents.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
      assert.ok(explanation.length > 0 && explanation !== workflow,
        `${project.title}: ${workflow} has client-facing explanation beyond the label`);
    }
    const storyNavigation = html.match(/<nav\b[^>]*aria-label="On this project page"[^>]*>([\s\S]*?)<\/nav>/i)?.[1];
    assert.ok(storyNavigation, `${project.title}: the project has its own page navigation`);
    assert.deepEqual(tags(storyNavigation, "a").map((tag) => tag.href), ["#project-views", "#development"]);
    for (const target of ["overview", "your-business", "project-views", "development", "project-cover"]) {
      assert.ok(tags(html, target === "project-cover" ? "figure" : "section").some((tag) => tag.id === target),
        `${project.title}: ${target} is a real static destination`);
    }
    assert.ok(html.indexOf('id="project-cover"') < html.indexOf('id="overview"'),
      `${project.title}: original cover introduces the project before the workflow`);
    assert.ok(html.indexOf('id="project-cover"') < html.indexOf('aria-label="On this project page"') &&
      html.indexOf('aria-label="On this project page"') < html.indexOf('id="overview"'),
    `${project.title}: project navigation follows the original cover and precedes the workflow`);
    const capabilities = html.match(/<ul\b[^>]*class="project-quick-capabilities"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
    assert.ok(capabilities, `${project.title}: the opening explains its actual capabilities`);
    assert.deepEqual([...capabilities.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => text(item)),
      projectClientUses[project.id].capabilities);
    const releaseStatus = html.match(/<p\b[^>]*class="project-release-status"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    assert.equal(text(releaseStatus || ""), project.releaseStatus || (project.id === "FreeScript" ? "Signed Mac release · Not notarized" : project.demoLabel === "App Store" ? "On the App Store" :
      project.id === "usbmic" ? "Release candidate" : ""), `${project.title}: publication status matches its evidence`);
    if (project.id === "usbmic") {
      const releaseNote = html.match(/<p\b[^>]*class="project-release-note"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      assert.match(text(releaseNote || ""), /physical[- ]microphone.*pending/i);
    }
    if (project.id === "FreeScript") {
      const releaseNote = html.match(/<p\b[^>]*class="project-release-note"[^>]*>([\s\S]*?)<\/p>/)?.[1];
      assert.match(text(releaseNote || ""), /PDF import needs selectable text/);
      assert.match(text(releaseNote || ""), /Scanned PDFs require OCR/);
      assert.match(text(releaseNote || ""), /Physical Intel testing is pending/);
    }
    const business = html.match(/<section\b[^>]*id="your-business"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(business, `${project.title}: business context is available before scripts load`);
    assert.match(text(business), /A similar business need/);
    assert.ok(text(business).includes(projectClientUses[project.id].businessUse));
    const buildCare = business.match(/<details\b([^>]*)>([\s\S]*?)<\/details>/i);
    assert.ok(buildCare, `${project.title}: the optional build explanation uses a native disclosure`);
    assert.ok(attributes(buildCare[1]).class?.split(/\s+/).includes("project-build-care"));
    assert.doesNotMatch(buildCare[1], /\bopen\b/i, `${project.title}: detailed build promises start collapsed`);
    assert.ok(text(buildCare[2]).includes(projectBuildCare[project.id]), `${project.title}: original build decisions remain available`);
    assert.equal([...buildCare[2].matchAll(/<li\b/g)].length, 3, `${project.title}: all existing build promises remain available`);
    assert.ok(html.indexOf('id="overview"') < html.indexOf('id="project-views"') &&
      html.indexOf('id="project-views"') < html.indexOf('id="your-business"'),
    `${project.title}: the real workflow and gallery precede the illustrative business offer`);
    const businessLinks = tags(business, "a");
    assert.ok(businessLinks.some((tag) => tag.href && new URL(tag.href, `${origin}${route}`).href === `${origin}${consultationURL}`));
    assert.ok(businessLinks.some((tag) => tag.href && sameSite(tag.href, route) &&
      pathname(tag.href, route) === `/services/${projectClientUses[project.id].serviceSlug}/`),
    `${project.title}: links to the relevant development service`);
    assert.ok(businessLinks.some((tag) => tag.href && new URL(tag.href, `${origin}${route}`).href === `${origin}/guarantee/`),
      `${project.title}: clients can read the actual guarantee terms`);
    assert.match(text(business), /custom code is 100% yours/);
    assert.match(text(business), /Client work stays private unless you give permission/);
    assert.doesNotMatch(html, /class="[^"]*\bproject-build-cta\b/, `${project.title}: the same booking pitch is not repeated after the gallery`);
    const consultation = businessLinks.find((tag) => Object.hasOwn(tag, "data-consultation-link"));
    assert.equal(new URL(consultation?.href, `${origin}${route}`).href, `${origin}${consultationURL}`, `${project.title}: clients can request a consultation from the project evidence`);
    assert.equal(consultation.target, undefined);
    const technical = html.match(/<details\b([^>]*\bclass="[^"]*\bproject-technical\b[^"]*"[^>]*)>([\s\S]*?)<\/details>/i);
    assert.ok(technical, `${project.title}: technical context uses a native disclosure`);
    assert.doesNotMatch(technical[1], /\bopen\b/i, `${project.title}: technical details start collapsed`);
    for (const original of [project.challenge, project.build, project.notes, ...project.features, ...project.stack].filter(Boolean)) {
      assert.ok(text(technical[2]).includes(original), `${project.title}: optional technical details retain the original evidence`);
    }
    const source = tags(html, "a").find((tag) => tag.class?.split(/\s+/).includes("project-source-link"));
    assert.equal(source?.href || null, project.repoUrl, `${project.title}: genuine public source links remain directly accessible`);
    if (project.demoUrl) assert.ok(tags(html, "a").some((tag) => tag.href === project.demoUrl),
      `${project.title}: its real live or app destination is retained`);
  }
});

test("all local document references exist and remain inside the GitHub Pages subfolder", async () => {
  for (const [route, html] of documents) {
    const references = [...tags(html, "a"), ...tags(html, "img"), ...tags(html, "script"), ...tags(html, "link")];
    for (const tag of references) {
      const reference = tag.href || tag.src;
      if (!reference || /^(?:mailto:|tel:|data:)/.test(reference)) continue;
      const url = new URL(reference, `${origin}${route}`);
      if (url.origin !== origin) continue;
      await stat(await localFile(reference, route));
      if (!/^(?:https?:)?\/\//.test(reference)) {
        const github = new URL(reference, `https://example.invalid${githubPrefix}${route}`);
        assert.ok(github.pathname.startsWith(`${githubPrefix}/`), `${route}: ${reference} retains its hosting subfolder`);
      }
      if (url.hash && tag.href && tag.rel !== "canonical") {
        const targetHtml = documents.get(url.pathname);
        if (targetHtml) assert.match(targetHtml,
          new RegExp(`\\bid=["']${decodeURIComponent(url.hash.slice(1)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`),
          `${route}: ${reference} resolves to a real fragment`);
      }
    }
  }
});

test("every public page reaches the contact-method form without JavaScript", () => {
  assert.equal(bookingURL, "https://briefbooth.com/book/4u-digital");
  for (const route of routes) {
    const html = documents.get(route);
    const header = html.match(/<header\b[\s\S]*?<\/header>/i)?.[0];
    assert.ok(header, `${route}: a site header is present`);
    const action = tags(header, "a").find((tag) => tag.class?.split(/\s+/).includes("nav-contact"));
    assert.ok(action, `${route}: the primary booking link is present`);
    assert.ok(Object.hasOwn(action, "data-consultation-link"));
    assert.equal(new URL(action.href, `${origin}${route}`).href, `${origin}${consultationURL}`);
    assert.ok(text(header).includes("Book a consultation"));
    const bookingLinks = tags(html, "a").filter((tag) => Object.hasOwn(tag, "data-consultation-link"));
    assert.ok(bookingLinks.length >= 1, `${route}: booking is available in the shared header`);
    assert.doesNotMatch(html, /class="mobile-consultation"/, `${route}: booking does not use a floating dock`);
    for (const link of bookingLinks) {
      assert.equal(new URL(link.href, `${origin}${route}`).href, `${origin}${consultationURL}`, `${route}: contact links contain no private data`);
      assert.equal(link.target, undefined);
    }
    if (route !== "/contact/") assert.doesNotMatch(html, /id="consultation-request"/);
    else {
      assert.match(html, /id="consultation-request"/);
      assert.match(html, /name="preferredChannel" value="phone"/);
      assert.match(html, /name="preferredChannel" value="zoom"/);
      assert.match(html, /name="preferredChannel" value="email"/);
      assert.match(html, /name="preferredChannel" value="text"/);
    }
    for (const mail of tags(html, "a").filter((tag) => tag.href?.startsWith("mailto:"))) {
      const draft = new URL(mail.href);
      assert.equal(draft.pathname, "admin@customtechbuilt4u.com");
      if (route !== "/contact/") assert.doesNotMatch(draft.searchParams.get("subject") || "", /consultation/i,
        `${route}: the consultation email fallback is confined to the contact form`);
    }
    assert.ok(tags(html, "a").some((tag) => tag.href && sameSite(tag.href, route) && pathname(tag.href, route) === "/contact/"),
      `${route}: the contact page remains reachable`);
  }
});

test("case pages expose every original gallery image, caption, and full-size link in static HTML", async () => {
  for (const project of projects) {
    const route = `/work/${projectSlugs[project.id]}/`;
    const html = documents.get(route);
    const figures = [...html.matchAll(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/gi)]
      .filter(([, attrs]) => attributes(attrs).class?.split(/\s+/).includes("project-page-frame"));
    assert.equal(figures.length, project.gallery.length, `${project.title}: each original view appears once`);
    assert.deepEqual(figures.map(([, attrs]) => Number(attributes(attrs)["data-view"])).sort((a, b) => a - b),
      project.gallery.map((_, index) => index), `${project.title}: all original view indices are retained`);
    assert.doesNotMatch(html, /\bproject-gallery-detail\b/, `${project.title}: product views are not hidden in collapsed gallery rows`);
    for (const [index, frame] of project.gallery.entries()) {
      const [, attrs, contents] = figures.find(([, attrs]) => attributes(attrs)["data-view"] === String(index));
      assert.equal(attributes(attrs).id, index === 0 ? "project-cover" : `project-view-${index}`);
      const caption = contents.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1];
      assert.equal(text(caption.match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1] || ""), frame.label);
      assert.equal(text(caption.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || ""), frame.caption,
        `${project.title}: the original capture disclosure remains beside its image`);
      const originals = [frame, frame.companion].filter(Boolean);
      const images = tags(contents, "img");
      const fullSize = tags(caption, "a");
      assert.equal(images.length, originals.length, `${project.title}: all paired captures remain visible`);
      assert.equal(fullSize.length, originals.length, `${project.title}: every image has its own original-size link`);
      for (const image of originals) {
        const absolutePath = `/${image.image.replace(/^\.\//, "")}`;
        const matches = images.filter((entry) => entry.src && pathname(entry.src, route) === absolutePath);
        assert.equal(matches.length, 1, `${project.title}: ${image.image} appears once inside the original view`);
        const tag = matches[0];
        assert.equal(tag.alt, image.imageAlt);
        assert.equal(Number(tag.width), image.width);
        assert.equal(Number(tag.height), image.height);
        const link = fullSize.find((entry) => entry.href && sameSite(entry.href, route) && pathname(entry.href, route) === absolutePath);
        assert.ok(link, `${project.title}: ${image.image} can be inspected at its original size`);
        assert.equal(link.target, "_blank");
        assert.ok(link.rel.split(/\s+/).includes("noopener"));
        assert.deepEqual(await readFile(await localFile(tag.src, route)), await readFile(path.join(root, image.image)),
          `${image.image}: the deployed original is unchanged`);
      }
    }
  }
});

test("responsive project images are real, proportionate WebP files with intact full-size originals", async () => {
  const { imageVariants } = await import(pathToFileURL(path.join(output, "image-variants.js")).href);
  assert.ok(Object.keys(imageVariants).length > 0, "the production build produces responsive images");
  for (const project of projects) {
    assert.ok(imageVariants[project.image]?.length, `${project.title}: its main image has optimized display sizes`);
  }
  const encodedFiles = new Set();
  for (const [source, variants] of Object.entries(imageVariants)) {
    assert.match(source, /^\.\/assets\//);
    assert.ok(Array.isArray(variants) && variants.length > 0, `${source}: candidates are available`);
    const original = await readFile(path.join(root, source));
    assert.deepEqual(await readFile(path.join(output, source)), original, `${source}: the full-size master stays unchanged`);
    assert.ok(variants.some((variant) => variant.bytes < original.length),
      `${source}: responsive delivery offers a genuinely smaller display file`);
    const metadata = await sharp(original).metadata();
    let previousWidth = 0;
    for (const variant of variants) {
      assert.match(variant.src, /^\.\/assets\/optimized\/.+\.webp$/);
      assert.match(path.basename(variant.src), /[a-f0-9]{16}/, `${source}: optimized URLs contain a content fingerprint`);
      assert.ok(Number.isInteger(variant.width) && variant.width > previousWidth,
        `${source}: candidates have unique increasing pixel widths`);
      assert.ok(variant.width <= metadata.width, `${source}: display variants never upscale the original`);
      assert.ok(Number.isInteger(variant.height) && variant.height > 0);
      const originalRatio = metadata.width / metadata.height;
      assert.ok(Math.abs(variant.width / variant.height - originalRatio) / originalRatio <= 0.01,
        `${source}: resizing preserves the original proportions`);
      const bytes = await readFile(path.join(output, variant.src));
      assert.equal(bytes.length, variant.bytes, `${variant.src}: advertised byte count matches the encoded file`);
      const fingerprint = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
      assert.ok(path.basename(variant.src).endsWith(`-${fingerprint}-${variant.width}.webp`),
        `${variant.src}: changing encoded image bytes changes the cache URL`);
      const encoded = await sharp(bytes).metadata();
      assert.equal(encoded.format, "webp");
      assert.equal(encoded.width, variant.width);
      assert.equal(encoded.height, variant.height);
      encodedFiles.add(path.resolve(output, variant.src));
      previousWidth = variant.width;
    }
  }
  const deployedVariants = await filesUnder(path.join(output, "assets/optimized"));
  assert.deepEqual(new Set(deployedVariants.map((file) => path.resolve(file))), encodedFiles,
    "every packaged responsive file belongs to the current public image manifest");

  for (const [route, html] of documents) {
    for (const image of tags(html, "img")) {
      if (!image.src || !sameSite(image.src, route)) continue;
      const key = `.${pathname(image.src, route)}`;
      const variants = imageVariants[key];
      if (!variants) continue;
      assert.ok(image.sizes?.trim(), `${route}: ${key} declares its displayed size without JavaScript`);
      const candidates = (image.srcset || "").split(",").map((candidate) => {
        const match = candidate.trim().match(/^(\S+)\s+(\d+)w$/);
        assert.ok(match, `${route}: ${key} has valid width-based responsive candidates`);
        const [, url, width] = match;
        const github = new URL(url, `https://example.invalid${githubPrefix}${route}`);
        assert.ok(github.pathname.startsWith(`${githubPrefix}/assets/optimized/`),
          `${route}: responsive URLs retain the GitHub Pages subfolder`);
        return { src: `.${pathname(url, route)}`, width: Number(width) };
      });
      assert.deepEqual(candidates, variants.map(({ src, width }) => ({ src, width })),
        `${route}: ${key} offers the actual generated image candidates`);
    }
  }
});

test("immutable caching applies only to content-versioned assets and keeps one complete module graph", async () => {
  const configuration = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
  const cacheRules = (configuration.headers || []).flatMap((rule) => rule.headers
    .filter((header) => header.key.toLowerCase() === "cache-control")
    .map((header) => ({ source: rule.source, value: header.value })));
  assert.deepEqual(new Set(cacheRules.map(({ source }) => source)),
    new Set(["/static/(.*)", "/assets/optimized/(.*)"]),
    "only versioned modules, styles, and optimized image URLs receive a long browser cache");
  for (const rule of cacheRules) {
    assert.match(rule.value, /(?:^|,)\s*public\s*(?:,|$)/);
    assert.match(rule.value, /(?:^|,)\s*max-age=31536000\s*(?:,|$)/);
    assert.match(rule.value, /(?:^|,)\s*immutable\s*(?:,|$)/);
  }
  for (const route of [...routes, "/404.html"]) {
    assert.ok(!route.startsWith("/static/") && !route.startsWith("/assets/optimized/"),
      `${route}: HTML remains outside the immutable cache rules`);
  }

  const versions = await readdir(path.join(output, "static"));
  assert.equal(versions.length, 1, "the build emits one current asset graph");
  const [version] = versions;
  assert.match(version, /^[a-f0-9]{16}$/);
  const directory = path.join(output, "static", version);
  const names = (await readdir(directory)).sort();
  assert.ok(names.includes("app.js") && names.includes("analytics.js") && names.includes("styles.css") &&
    names.includes("image-variants.js"), "the graph includes entries, styles, and the generated image map");
  const digest = createHash("sha256");
  const moduleURLs = new Map();
  const rememberModule = (url) => {
    const name = path.posix.basename(url.pathname);
    if (moduleURLs.has(name)) assert.equal(url.href, moduleURLs.get(name),
      `${name}: page scripts and imports resolve to the same module instance`);
    moduleURLs.set(name, url.href);
  };
  for (const name of names) {
    const content = await readFile(path.join(directory, name));
    assert.deepEqual(content, await readFile(path.join(output, name)),
      `${name}: the versioned file matches the freshly generated compatibility copy`);
    digest.update(name).update("\0").update(content).update("\0");
    if (!name.endsWith(".js")) continue;
    const importer = `${origin}/static/${version}/${name}`;
    for (const [, reference] of content.toString("utf8").matchAll(/^\s*import\s+(?:[^;\n]*?\bfrom\s+)?["']([^"']+)["']/gm)) {
      assert.ok(reference.startsWith("./"), `${name}: module imports stay relative to their versioned graph`);
      const target = new URL(reference, importer);
      assert.equal(path.posix.dirname(target.pathname), `/static/${version}`,
        `${name}: imported modules cannot fall back to stale unversioned URLs`);
      assert.ok(names.includes(path.posix.basename(target.pathname)), `${name}: ${reference} is packaged`);
      rememberModule(target);
    }
  }
  assert.equal(digest.digest("hex").slice(0, 16), version,
    "every changed module or stylesheet changes the shared immutable asset URL");
  for (const [route, html] of documents) {
    for (const tag of [...tags(html, "script"), ...tags(html, "link")]) {
      const reference = tag.src || tag.href;
      if (!reference || !sameSite(reference, route)) continue;
      const url = new URL(reference, `${origin}${route}`);
      if (!/\.(?:js|css)$/.test(url.pathname)) continue;
      assert.equal(path.posix.dirname(url.pathname), `/static/${version}`,
        `${route}: browser entry points use the current content version`);
      if (url.pathname.endsWith(".js")) rememberModule(url);
    }
  }
});

test("published pages, data, routes, and assets contain only the 21 selected projects", async () => {
  const excludedIds = ["LoveStoryCinema"];
  const excludedProjects = auditedProjects.filter((project) => excludedIds.includes(project.id));
  assert.equal(excludedProjects.length, 1, "Unselected projects still exist in the internal audited inventory");
  const excluded = [...excludedIds,
    ...excludedProjects.map((project) => project.title), ...excludedProjects.map((project) => `/work/${projectSlugs[project.id]}/`)];
  const outputFiles = await filesUnder(output);
  const published = outputFiles.filter((file) => /\.(?:html|js|json|xml|txt)$/.test(file));
  for (const file of published) {
    const contents = await readFile(file, "utf8");
    for (const value of excluded) assert.ok(!contents.toLowerCase().includes(value.toLowerCase()),
      `${path.relative(output, file)} excludes ${value}`);
    // The owner approved the personal comedy website as a project example on December 20.
    // Its exact title can appear in cards, navigation and project metadata. Names inside
    // its isolated demo belong to that example, not the surrounding 4u Digital biography.
    const withoutProjectTitle = contents.replaceAll("Taylor Drew Comedy", "Personal comedy website");
    const withoutComedyContent = path.basename(file) === "demo-comedy.js"
      ? withoutProjectTitle.replace(/\bTaylor\s+Drew\b|\bTaylorDrew\b/gi, "Project subject")
      : withoutProjectTitle;
    // Genuine film credits and the legal operator disclosure keep their existing exceptions.
    const withoutFilmCredits = file.endsWith("demo-websites.js")
      ? withoutComedyContent.replace(/(Written and created by |\['(?:Starring|Written &amp; Created by|Costume Design)',')Taylor Drew/g, "$1Film credit")
      : withoutComedyContent;
    const withoutLegalEntity = withoutFilmCredits.replaceAll("TaylorDrew4u LLC", "");
    assert.doesNotMatch(withoutLegalEntity, /\bTaylor\s+Drew\b|\bTaylorDrew\b|by taylordrew4u|class=["'][^"']*owner-credit/i);
  }
  const assetsFor = (project) => [project.image, project.icon,
    ...(project.gallery || []).flatMap((frame) => [frame.image, frame.companion?.image])].filter(Boolean);
  const selectedAssets = new Set(projects.flatMap(assetsFor));
  for (const project of excludedProjects) {
    const route = `/work/${projectSlugs[project.id]}/`;
    assert.ok(!documents.has(route), `${project.title}: no public case page is generated`);
    await assert.rejects(stat(pageFile(route)), { code: "ENOENT" }, `${project.title}: no stale case route remains in the build`);
    for (const asset of new Set(assetsFor(project))) {
      if (selectedAssets.has(asset)) continue;
      await assert.rejects(stat(path.join(output, asset)), { code: "ENOENT" },
        `${project.title}: unselected project media is not deployed`);
    }
  }
  const publicModule = await readFile(path.join(output, "public-projects.js"), "utf8");
  for (const project of projects) {
    if (project.repoUrl) assert.ok(publicModule.includes(project.repoUrl), `${project.title}: GitHub source remains public`);
  }
  for (const [route, html] of documents) {
    for (const link of tags(html, "a").filter((tag) => tag.href?.startsWith("mailto:"))) {
      const draft = new URL(link.href);
      assert.equal(draft.pathname, "admin@customtechbuilt4u.com", `${route}: business inquiries use the requested address`);
      const source = route === "/404.html" ? "/" : route;
      assert.ok(draft.searchParams.get("body")?.includes(`Source page: ${origin}${source}`),
        `${route}: an email inquiry retains its canonical source without JavaScript`);
    }
  }
  assert.ok(!documents.has("/work/retro-desktop-website/"));
  assert.ok((await stat(path.join(output, "assets/taylosite-capture.webp"))).isFile(),
    "The approved personal comedy project retains its original development capture");
});
