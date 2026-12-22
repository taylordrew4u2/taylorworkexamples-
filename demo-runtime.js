import { sampleDemos } from "./project-demo.js";
import { nativeDemos } from "./demo-native.js";
import { websiteDemos } from "./demo-websites.js";
import { appDemos } from "./demo-apps.js";
import { comedyDemos } from "./demo-comedy.js";
import { createDemoStore, demoStorageKey } from "./demo-shared.js";

const root = document.querySelector("#demo-root");
const data = document.querySelector("[data-demo-id]")?.dataset;
const mounts = { ...nativeDemos, ...websiteDemos, ...appDemos, ...comedyDemos, ...sampleDemos };
const storageNote = document.querySelector("#demo-storage-note");
let dispose;

if (root && data) {
  const context = {
    project: { id: data.demoId, title: data.demoTitle, slug: data.demoSlug, image: data.demoImage, icon: data.demoIcon },
    assetsBase: data.assetsBase,
    store: (seed) => createDemoStore(data.demoId, seed, {
      onUnavailable: () => { storageNote.textContent = "Changes work on this page. Your browser cannot keep them after a reload."; },
    }),
  };
  // Every form is a local demonstration, even if a module fails to attach a handler.
  root.addEventListener("submit", (event) => event.preventDefault(), true);
  document.querySelector("#demo-reset").addEventListener("click", () => {
    if (typeof dispose === "function") dispose();
    try { window.sessionStorage.removeItem(demoStorageKey(data.demoId)); } catch { /* In-memory demos remain usable. */ }
    window.location.reload();
  });
  try {
    if (!mounts[data.demoId]) throw new Error("Missing demo implementation");
    dispose = mounts[data.demoId](root, context);
    root.dataset.ready = "true";
    document.querySelector("#demo-reset").hidden = false;
  } catch (error) {
    root.dataset.ready = "false";
    root.innerHTML = '<div class="demo-card" role="alert"><h2>The demo could not load.</h2><p>Use Reset demo to reload the sample data, or return to the project to see its original screens.</p></div>';
    document.querySelector("#demo-reset").hidden = false;
    console.error("Portfolio demo failed to initialize", error);
  }
  window.addEventListener("pagehide", (event) => {
    // A cached page must keep its listeners/timers so browser Back remains usable.
    if (!event.persisted && typeof dispose === "function") dispose();
  });
}
