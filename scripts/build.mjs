import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { email, projects, featuredProjects, filterProjects } from "../public-projects.js";
import { generateSEO } from "./seo.mjs";
import { generateDemos } from "./demos.mjs";
import { contactPages } from "../contact-pages.js";
import { optimizeImages } from "./optimize-images.mjs";
import { responsiveHTML, fingerprintAssets } from "./cache-assets.mjs";
import { writePagesHeaders } from "./pages-headers.mjs";
import { transformHTML } from "./prepaint-enhancements.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
const browserFiles = [
  "demo.css",
  "demo-runtime.js",
  "project-demo.js",
  "demo-shared.js",
  "demo-native.js",
  "demo-native.css",
  "demo-websites.js",
  "demo-websites.css",
  "demo-apps.js",
  "demo-apps.css",
  "demo-comedy.js",
  "demo-comedy.css",
  "styles.css",
  "seo.css",
  "app.js",
  "navigation.js",
  "projects-page.js",
  "booking.js",
  "consultation-request.js",
  "consultation-request-schema.js",
  "consultation-request.css",
  "kickoff-form.js",
  "project-brief.js",
  "project-brief-schema.js",
  "project-brief-palettes.js",
  "project-brief-config.js",
  "project-brief.css",
  "analytics.js",
  "contact-context.js",
];
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ["index.html", ".nojekyll", ...browserFiles]) {
  await cp(path.join(root, name), path.join(output, name), { recursive: true });
}

// Publish only the 4u Digital catalog. The audited source inventory stays in the repo.
await writeFile(path.join(output, "public-projects.js"),
  `export const email = ${JSON.stringify(email)};\nexport const projects = ${JSON.stringify(projects)};\nexport const featuredProjects = ${JSON.stringify(featuredProjects.map((project) => project.id))}.map((id) => projects.find((project) => project.id === id));\nexport ${filterProjects.toString()}\n`,
);
const pages = await generateSEO(output);
const demoRoutes = await generateDemos(output);
await writeFile(path.join(output, "contact-pages.js"), `export const contactPages = ${JSON.stringify(contactPages)};\n`);

// Package only the current portfolio's images and branding assets.
const assets = new Set(projects.flatMap((project) => [
  project.image,
  project.icon,
  ...(project.promotion?.videos || []).flatMap(video => [video.src, video.poster, video.captions]),
  ...(project.promotion?.downloads || []).map(file => file.src),
  ...project.gallery.flatMap((frame) => [frame.image, frame.companion?.image]),
]).filter(Boolean));
const fontManifest = JSON.parse(await readFile(path.join(root, "assets/fonts/manifest.json"), "utf8"));
for (const filename of [...fontManifest.files.map((font) => font.file), ...fontManifest.licenses]) {
  assets.add(`./assets/fonts/${filename}`);
}
const html = await readFile(path.join(root, "index.html"), "utf8");
for (const match of html.matchAll(/(?:src|href)="(\.\/assets\/[^"?]+)(?:\?[^\"]*)?"/g)) {
  assets.add(match[1]);
}
await mkdir(path.join(output, "assets"));
for (const asset of assets) {
  const destination = path.join(output, asset);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(path.join(root, asset), destination);
}
await cp(path.join(root, "assets/demos"), path.join(output, "assets/demos"), { recursive: true });
const imageVariants = await optimizeImages({ root, output, assets });
await writeFile(path.join(output, "image-variants.js"), `export const imageVariants = ${JSON.stringify(imageVariants)};\n`);
const routes = [...pages.map((page) => page.path), ...demoRoutes, "/404.html"];
for (const route of routes) {
  const file = path.join(output, route.replace(/^\//, ""), route.endsWith("/") ? "index.html" : "");
  await writeFile(file, responsiveHTML(transformHTML(await readFile(file, "utf8")), route, imageVariants));
}
const version = await fingerprintAssets({ output, routes, names: [
  ...browserFiles, "contact-pages.js", "public-projects.js", "image-variants.js",
] });
await writePagesHeaders({ output, version });
console.log(`4u Digital built in dist/: ${pages.length} indexable pages, ${projects.length} public projects, ${demoRoutes.length} interactive demos, ${Object.keys(imageVariants).length} responsive images. Static version: ${version}.`);
