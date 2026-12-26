import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const requestEnd = "<!-- consultation-request:end -->";
const readSource = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

function replaceOnce(source, declaration, replacement, label) {
  if (source.split(declaration).length !== 2) {
    throw new Error(`Unexpected ${label} module declaration. Update the prepaint transform explicitly.`);
  }
  return source.replace(declaration, replacement);
}

function inlineScript(name, source) {
  // These small entries have an explicit dependency allowlist. Fail closed if
  // future imports or exports would make the classic initializer incomplete.
  if (/\b(?:import|export)\b/u.test(source)) {
    throw new Error(`Unsupported module syntax in the ${name} prepaint initializer.`);
  }
  const body = `(() => {\n"use strict";\n${source}\n})();`.replace(/<\/script/giu, (end) => end.replace("/", "\\/"));
  new Script(body, { filename: `${name}-prepaint.js` });
  return `<script data-prepaint="${name}">${body}</script>`;
}

function headerEnd(html) {
  for (const opening of html.matchAll(/<header\b[^>]*>/giu)) {
    const classes = opening[0].match(/\bclass\s*=\s*(["'])(.*?)\1/iu)?.[2].split(/\s+/u) || [];
    if (!classes.includes("site-header")) continue;
    const tags = /<\/?header\b[^>]*>/giu;
    tags.lastIndex = opening.index + opening[0].length;
    let depth = 1;
    let tag;
    while ((tag = tags.exec(html))) {
      depth += /^<\//u.test(tag[0]) ? -1 : 1;
      if (depth === 0) {
        const end = tags.lastIndex;
        const markup = html.slice(opening.index, end);
        return /\bmenu-toggle\b/u.test(markup) && /\bid=["']main-nav["']/u.test(markup) ? end : null;
      }
    }
    throw new Error("Cannot insert prepaint navigation after an incomplete site header.");
  }
  return null;
}

export function createPrepaintTransform({ navigationSource, consultationSource, configSource }) {
  const navigation = replaceOnce(navigationSource,
    "export function initNavigation(", "function initNavigation(", "navigation");
  let config = replaceOnce(configSource,
    "export const briefEndpoint =", "const briefEndpoint =", "contact endpoint");
  config = replaceOnce(config,
    "export const canSendBriefOnline =", "const canSendBriefOnline =", "contact host configuration");
  const consultation = replaceOnce(consultationSource,
    'import { briefEndpoint, canSendBriefOnline } from "./project-brief-config.js";', "", "contact");
  const navigationScript = inlineScript("navigation", navigation);
  const consultationScript = inlineScript("consultation", `${config}\n${consultation}`);

  return function transformHTML(html) {
    if (typeof html !== "string") throw new TypeError("Prepaint enhancement requires HTML text.");
    if (!html.includes('data-prepaint="navigation"')) {
      const end = headerEnd(html);
      if (end !== null) html = html.slice(0, end) + navigationScript + html.slice(end);
    }
    if (/<form\b[^>]*\bid=["']consultation-request["']/iu.test(html)
      && !html.includes('data-prepaint="consultation"')) {
      const end = html.indexOf(requestEnd);
      if (end < 0 || html.indexOf(requestEnd, end + requestEnd.length) >= 0) {
        throw new Error("Contact prepaint initialization requires one complete request-section marker.");
      }
      const after = end + requestEnd.length;
      html = html.slice(0, after) + consultationScript + html.slice(after);
    }
    return html;
  };
}

export const transformHTML = createPrepaintTransform({
  navigationSource: readSource("navigation.js"),
  consultationSource: readSource("consultation-request.js"),
  configSource: readSource("project-brief-config.js"),
});
