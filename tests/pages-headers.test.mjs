import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createPagesHeaders, writePagesHeaders } from "../scripts/pages-headers.mjs";
import { createProjectBriefWorker } from "../cloudflare/project-brief/worker.js";

const version = "0123456789abcdef";
const origin = "https://customtechbuilt4u.com";

// Model Pages' documented matching behavior: all matching blocks apply, repeated
// headers join, and "! Header-Name" detaches an earlier value before replacement.
function headersFor(text, url, initialHeaders = {}) {
  const request = new URL(url, origin);
  const headers = new Map(Object.entries(initialHeaders));
  let matching = false;
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      const target = line.startsWith("https://") ? request.href : request.pathname;
      const pattern = line.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*");
      matching = new RegExp(`^${pattern}$`).test(target);
    } else if (matching) {
      const directive = line.trim();
      if (directive.startsWith("! ")) {
        headers.delete(directive.slice(2).toLowerCase());
      } else {
        const separator = directive.indexOf(":");
        const name = directive.slice(0, separator).toLowerCase();
        const value = directive.slice(separator + 1).trim();
        headers.set(name, headers.has(name) ? `${headers.get(name)}, ${value}` : value);
      }
    }
  }
  return headers;
}

test("Pages preserves the existing immutable caching intent for fingerprinted assets", async () => {
  const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
  const immutableRules = vercel.headers.filter((rule) => rule.headers.some((header) =>
    header.key.toLowerCase() === "cache-control" && header.value.includes("immutable")));
  assert.deepEqual(immutableRules.map((rule) => rule.source).sort(),
    ["/assets/optimized/(.*)", "/static/(.*)"], "long caching stays limited to generated asset directories");

  const text = createPagesHeaders({ version });
  for (const [source, url] of [
    ["/static/(.*)", `/static/${version}/consultation-request.js?v=51`],
    ["/assets/optimized/(.*)", "/assets/optimized/project-0123456789abcdef-1200.webp"],
  ]) {
    const expected = immutableRules.find((rule) => rule.source === source).headers
      .find((header) => header.key.toLowerCase() === "cache-control").value;
    const actual = headersFor(text, url).get("cache-control");
    assert.equal(actual, expected);
    assert.equal(actual.match(/max-age=/g).length, 1, "overlapping rules must not join conflicting cache lifetimes");
  }
});

test("HTML and crawl metadata revalidate without changing other unversioned asset caching", () => {
  const text = createPagesHeaders({ version });
  const platformCache = "public, max-age=14400, must-revalidate";
  for (const url of ["/", "/contact/", "/work/the-bitbinder/", "/demos/the-bitbinder/", "/404.html",
    "/nested/example.html", "/robots.txt", "/sitemap.xml"]) {
    assert.equal(headersFor(text, url, { "cache-control": platformCache }).get("cache-control"),
      "public, max-age=0, must-revalidate", url);
  }
  for (const url of ["/styles.css?v=51", "/app.js", "/assets/project.png", "/assets/4u-digital-logo-mono.png",
    "/assets/fonts/font.woff2", "/static/old-version/app.js"]) {
    assert.equal(headersFor(text, url).has("cache-control"), false, `${url}: no new cache override`);
    assert.equal(headersFor(text, url, { "cache-control": platformCache }).get("cache-control"),
      platformCache, `${url}: the platform cache policy is retained`);
  }
  assert.throws(() => createPagesHeaders({ version: "unversioned" }), /content-fingerprinted/);
});

test("static responses retain existing security headers without adding feature restrictions or duplicate HSTS", () => {
  const text = createPagesHeaders({ version });
  for (const url of ["/", "/contact/", "/demos/the-bitbinder/", `/static/${version}/app.js`]) {
    const headers = headersFor(text, url);
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.deepEqual([...headers.keys()].sort(), ["cache-control", "referrer-policy", "x-content-type-options"],
      "HSTS is managed at the zone; Pages must not add CSP, permission restrictions, or other policy headers");
  }
});

test("API responses stay no-store in Pages fallback rules and the separate contact Worker", async () => {
  const headers = headersFor(createPagesHeaders({ version }), "/api/project-brief");
  assert.equal(headers.get("cache-control"), "no-store");
  const response = await createProjectBriefWorker().fetch(new Request(`${origin}/api/project-brief`), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("allow"), "POST");
});

test("the Pages deployment file is written into the requested build output", async (t) => {
  const output = await mkdtemp(path.join(tmpdir(), "4u-pages-headers-"));
  t.after(() => rm(output, { recursive: true, force: true }));
  await writePagesHeaders({ output, version });
  const text = await readFile(path.join(output, "_headers"), "utf8");
  assert.equal(headersFor(text, `/static/${version}/app.js`).get("cache-control"),
    "public, max-age=31536000, immutable");
  assert.ok(text.split("\n").every((line) => line.length < 2000), "Pages header lines fit its supported limit");
  const patterns = text.split("\n").filter((line) => line && !/^\s|#/.test(line));
  assert.ok(patterns.length <= 100, "Pages supports up to 100 header rules");
  assert.ok(patterns.every((pattern) => (pattern.match(/\*/g) || []).length <= 1),
    "each Pages rule supports only one greedy splat");
});
