import { sampleDemos } from "../project-demo.js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { projects } from "../public-projects.js";
import { projectSlugs, site } from "../seo-content.js";
import { escapeHTML } from "../demo-shared.js";

const escape = escapeHTML;

function sampleMarkup(project) {
  if (!sampleDemos[project.id]) return '<p class="demo-muted">Loading the sample workspace…</p>';
  return `<section id="demo" hidden aria-labelledby="sample-title">
    <div class="demo-console">
      <h2 id="sample-title"></h2>
      <div class="demo-controls"></div>
      <output aria-live="polite"></output>
    </div>
    <div class="demo-gallery">
      ${project.gallery.map(view => `<template data-label="${escape(view.label)}"><img width="${view.width}" height="${view.height}" src="../../${escape(view.image.slice(2))}" alt="${escape(view.imageAlt)}"></template>`).join("")}
      <a class="demo-image" target="_blank" rel="noopener noreferrer" aria-label="Open original image in a new tab"></a>
      <div class="demo-toolbar">
        <button type="button" class="demo-back" aria-label="Previous project image">←</button>
        <span class="demo-caption" aria-live="polite"></span>
        <button type="button" class="demo-next" aria-label="Next project image">→</button>
      </div>
      <p class="demo-note">Original project images, separate from the sample.</p>
    </div>
  </section>`;
}

export async function generateDemos(output) {
  const routes = [];
  for (const project of projects) {
    const slug = projectSlugs[project.id];
    const route = `/demos/${slug}/`;
    const isNative = ["ios", "desktop"].includes(project.category);
    const description = isNative
      ? "Try the main workflow in this browser preview. Native app and hardware features are shown separately on the project page."
      : "Explore with sample data. Bookings, orders, and messages stay in this demo.";
    const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'self'; frame-src 'none'">
<meta name="robots" content="noindex, follow"><meta name="referrer" content="same-origin"><meta name="theme-color" content="#ffffff">
<title>Try ${escape(project.title)} | 4u Digital Demo</title><meta name="description" content="Interactive sample demo of ${escape(project.title)}. No account required.">
<link rel="canonical" href="${site.origin}${route}"><link rel="icon" href="../../assets/favicon-mono.png">
<link rel="stylesheet" href="../../demo.css"><link rel="stylesheet" href="../../demo-native.css"><link rel="stylesheet" href="../../demo-websites.css"><link rel="stylesheet" href="../../demo-apps.css"><link rel="stylesheet" href="../../demo-comedy.css">
<script type="module" src="../../demo-runtime.js"></script></head>
<body data-demo-id="${escape(project.id)}" data-demo-title="${escape(project.title)}" data-demo-slug="${escape(slug)}" data-demo-image="${escape(project.image)}" data-demo-icon="${escape(project.icon || "")}" data-assets-base="../../assets/">
<a class="demo-skip" href="#demo-root">Skip to demo</a>
<header class="demo-shell-header"><nav class="demo-shell-nav" aria-label="Portfolio navigation"><a class="demo-shell-brand" href="../../"><img src="../../assets/4u-digital-logo-mono.png" alt="" width="34" height="34">4u Digital</a><div class="demo-shell-links"><a href="../../work/">All projects</a><a href="../../work/${escape(slug)}/">About this project</a></div></nav></header>
<main class="demo-shell-wrap"><div class="demo-shell-intro"><div><p class="demo-shell-label">${isNative ? "Interactive browser preview" : "Interactive demo"} · Sample data</p><h1>${escape(project.title)}</h1><p>${description}</p></div><button class="demo-shell-reset demo-button-secondary" type="button" id="demo-reset" hidden>Reset demo</button></div>
<noscript><p class="demo-no-js">Turn on JavaScript to use this interactive demo. You can still <a href="../../work/${escape(slug)}/">view all original project screens and details</a>.</p></noscript>
<div id="demo-root" tabindex="-1">${sampleMarkup(project)}</div></main>
<footer class="demo-shell-footer"><p id="demo-storage-note">Your changes stay in this tab. Reset demo restores the sample data.</p><a href="../../contact/#request">Want something like this? Get in touch.</a></footer></body></html>`;
    const directory = path.join(output, "demos", slug);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "index.html"), html);
    routes.push(route);
  }
  return routes;
}
