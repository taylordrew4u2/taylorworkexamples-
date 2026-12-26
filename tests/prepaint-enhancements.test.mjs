import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script, createContext } from "node:vm";
import { createPrepaintTransform, transformHTML } from "../scripts/prepaint-enhancements.mjs";
import { renderConsultationRequest } from "../consultation-request-view.js";

const sources = {
  navigationSource: readFileSync(new URL("../navigation.js", import.meta.url), "utf8"),
  consultationSource: readFileSync(new URL("../consultation-request.js", import.meta.url), "utf8"),
  configSource: readFileSync(new URL("../project-brief-config.js", import.meta.url), "utf8"),
};
const header = '<header class="site-header wrap"><button class="menu-toggle" aria-controls="main-nav"></button><nav id="main-nav"></nav></header>';
const html = `<html><head><script type="module" src="navigation.js"></script><script type="module" src="consultation-request.js"></script></head><body>${header}<main>${renderConsultationRequest()}<div class="contact-other-options">Other options</div></main></body></html>`;
const scripts = (value) => [...value.matchAll(/<script data-prepaint="([^"]+)">([\s\S]*?)<\/script>/gu)]
  .map((match) => ({ name: match[1], body: match[2] }));

function documentStub() {
  const listeners = new Map();
  const element = (id = "") => {
    const classes = new Set();
    const attributes = new Map();
    const node = {
      id, value: "", hidden: false, dataset: {},
      classList: {
        add: (...names) => names.forEach((name) => classes.add(name)),
        remove: (...names) => names.forEach((name) => classes.delete(name)),
        contains: (name) => classes.has(name),
        toggle: (name) => classes.has(name) ? (classes.delete(name), false) : (classes.add(name), true),
      },
      setAttribute: (name, value) => attributes.set(name, value),
      getAttribute: (name) => attributes.get(name),
      addEventListener(name, listener) {
        const events = listeners.get(node) || new Map();
        events.set(name, [...(events.get(name) || []), listener]);
        listeners.set(node, events);
      },
      contains: () => false,
    };
    return node;
  };
  const button = element();
  button.setAttribute("aria-controls", "main-nav");
  const navigation = element("main-nav");
  const siteHeader = element();
  siteHeader.querySelector = (selector) => selector === ".menu-toggle" ? button : navigation;
  const names = ["name", "email", "phone", "availability", "message", "send", "status", "email-fallback",
    "gmail-fallback", "copy-email", "copy-status", "email-field", "email-help", "phone-field", "phone-label", "availability-field"];
  const nodes = new Map(names.map((name) => [`consultation-${name}`, element(`consultation-${name}`)]));
  nodes.get("consultation-name").value = "Sample Client";
  nodes.get("consultation-email").value = "sample@example.test";
  nodes.get("consultation-copy-email").hidden = true;
  const form = element("consultation-request");
  form.hidden = true;
  form.querySelector = () => ({ value: "email" });
  const doc = element();
  doc.querySelector = (selector) => selector === ".site-header" ? siteHeader : form;
  doc.getElementById = (id) => nodes.get(id) || null;
  doc.documentElement = element();
  doc.defaultView = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const context = createContext({ document: doc, window: { location: { hostname: "localhost" } }, URL });
  return { context, doc, form, nodes, button, navigation,
    events: (node, name) => listeners.get(node)?.get(name) || [] };
}

test("canonical initializers follow complete markup, retain modules, and transform once", () => {
  const transformed = transformHTML(html);
  assert.match(transformed, /<\/header><script data-prepaint="navigation">/u);
  assert.match(transformed, /<\/section><!-- consultation-request:end --><script data-prepaint="consultation">/u);
  assert.ok(transformed.indexOf('data-prepaint="navigation"') < transformed.indexOf("<main>"));
  assert.ok(transformed.indexOf('data-prepaint="consultation"') < transformed.indexOf('<div class="contact-other-options">'));
  assert.match(transformed, /<script type="module" src="navigation\.js"><\/script>/u);
  assert.match(transformed, /<script type="module" src="consultation-request\.js"><\/script>/u);
  assert.equal(scripts(transformed).length, 2);
  assert.equal(transformHTML(transformed), transformed);
});

test("unrelated headers and pages without an enhancement keep their static markup", () => {
  const ordinary = '<header class="page-intro">Introduction</header><main>Content</main>';
  assert.equal(transformHTML(ordinary), ordinary);
  const planner = '<header class="site-header"><nav id="main-nav">Direct links</nav></header>';
  assert.equal(transformHTML(planner), planner);
  assert.match(transformHTML(ordinary + header), /Introduction<\/header><main>Content<\/main><header[\s\S]*<\/header><script data-prepaint="navigation">/u);
  assert.throws(() => transformHTML('<header class="site-header">'), /incomplete site header/u);
  assert.throws(() => transformHTML('<form id="consultation-request"></form>'), /complete request-section marker/u);
});

test("separate inline and module instances initialize the same DOM only once", () => {
  const stub = documentStub();
  const initialGlobals = Object.keys(stub.context);
  const initializers = scripts(transformHTML(html));
  for (const { body } of initializers) new Script(body).runInContext(stub.context);
  assert.equal(stub.form.hidden, false);
  assert.equal(stub.form.dataset.consultationReady, "true");
  assert.equal(stub.nodes.get("consultation-copy-email").hidden, false);
  stub.nodes.get("consultation-name").value = "Edited client name";
  for (const { body } of initializers) new Script(body).runInContext(stub.context);
  assert.equal(stub.nodes.get("consultation-name").value, "Edited client name");
  assert.equal(stub.events(stub.button, "click").length, 1);
  assert.equal(stub.events(stub.form, "submit").length, 1);
  assert.equal(stub.events(stub.form, "input").length, 1);
  assert.equal(stub.events(stub.nodes.get("consultation-copy-email"), "click").length, 1);
  stub.events(stub.button, "click")[0]({});
  assert.equal(stub.button.getAttribute("aria-expanded"), "true");
  assert.equal(stub.navigation.classList.contains("is-open"), true);
  assert.deepEqual(Object.keys(stub.context), initialGlobals, "Initializers do not create browser globals");
});

test("failed contact initialization does not reveal a partial form or mark it ready", () => {
  const stub = documentStub();
  stub.nodes.delete("consultation-gmail-fallback");
  const initializer = scripts(transformHTML(html)).find(({ name }) => name === "consultation");
  assert.throws(() => new Script(initializer.body).runInContext(stub.context));
  assert.equal(stub.form.hidden, true);
  assert.equal(stub.form.dataset.consultationReady, undefined);
  assert.equal(stub.nodes.get("consultation-copy-email").hidden, true);
  assert.equal(stub.events(stub.form, "submit").length, 0);
});

test("changed module dependencies fail the build instead of creating incomplete classic scripts", () => {
  for (const extra of ['\nimport "./other.js";', '\nexport const other = true;', '\nvoid import /* later */ ("./other.js");']) {
    assert.throws(() => createPrepaintTransform({ ...sources, navigationSource: sources.navigationSource + extra }), /Unsupported module syntax/u);
  }
  assert.throws(() => createPrepaintTransform({ ...sources,
    consultationSource: sources.consultationSource.replace("{ briefEndpoint, canSendBriefOnline }", "settings") }), /Unexpected contact module declaration/u);
});

test("script-end text is escaped case-insensitively without changing its JavaScript value", () => {
  const transform = createPrepaintTransform({ ...sources,
    navigationSource: sources.navigationSource + '\ndocument.scriptText = "</ScRiPt><script>ignored</script>";' });
  const initializer = scripts(transform(header))[0];
  assert.ok(initializer.body.includes("<\\/ScRiPt>"));
  assert.doesNotMatch(initializer.body, /<\/script/iu);
  const stub = documentStub();
  new Script(initializer.body).runInContext(stub.context);
  assert.equal(stub.doc.scriptText, "</ScRiPt><script>ignored</script>");
});
