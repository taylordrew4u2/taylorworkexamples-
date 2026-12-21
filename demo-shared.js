// Shared helpers for isolated portfolio previews. No remote services or real accounts.
export const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

export const money = (value, currency = "USD") => new Intl.NumberFormat("en-US", {
  style: "currency", currency,
}).format(Number.isFinite(Number(value)) ? Number(value) : 0);

let nextId = 0;
export const uid = (prefix = "") => {
  const unique = globalThis.crypto?.randomUUID?.() || `${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}-${(++nextId).toString(36)}`;
  return `${prefix ? `${prefix}-` : ""}${unique}`;
};

const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const today = () => dateString(new Date());
export function afterDays(offset, base = today()) {
  const date = new Date(`${base}T12:00:00`);
  date.setDate(date.getDate() + Number(offset));
  return dateString(date);
}

export function downloadFile(filename, content, mime = "text/plain") {
  const blob = content instanceof Blob ? content : new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const demoStorageKey = (id) => `4u-demo-v1:${id}`;
const clone = (value) => JSON.parse(JSON.stringify(value));

export function createDemoStore(id, seed, { storage, onUnavailable = () => {} } = {}) {
  const defaults = clone(typeof seed === "function" ? seed() : seed);
  let current = clone(defaults);
  let available = true;
  const key = demoStorageKey(id);
  try {
    storage ??= window.sessionStorage;
    const text = storage.getItem(key);
    if (text && text.length < 500_000) {
      const saved = JSON.parse(text);
      const compatible = saved && typeof saved === "object" && !Array.isArray(saved)
        && Object.entries(defaults).every(([name, value]) => Object.hasOwn(saved, name)
          && (value === null || (Array.isArray(value) ? Array.isArray(saved[name]) : typeof value === typeof saved[name])));
      if (compatible) current = saved;
      else storage.removeItem(key);
    }
  } catch {
    available = false;
    onUnavailable();
  }
  return {
    load: () => clone(current),
    save(value) {
      current = clone(value);
      if (!available) return;
      try {
        const serialized = JSON.stringify(current);
        if (serialized.length > 500_000) throw new Error("Demo storage limit");
        storage.setItem(key, serialized);
      } catch {
        available = false;
        onUnavailable();
      }
    },
  };
}
