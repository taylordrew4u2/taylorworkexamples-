import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore, demoStorageKey, escapeHTML, afterDays } from "../demo-shared.js";

function memoryStorage() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) };
}

test("demo storage is isolated, copied and resilient to invalid or unavailable storage", () => {
  const storage = memoryStorage(), seed = { items: [{ name: "Sample" }], mode: "list" };
  const first = createDemoStore("first", seed, { storage });
  const edit = first.load();
  edit.items[0].name = "Changed";
  assert.equal(first.load().items[0].name, "Sample");
  first.save(edit);
  assert.equal(createDemoStore("first", seed, { storage }).load().items[0].name, "Changed");
  assert.equal(createDemoStore("second", seed, { storage }).load().items[0].name, "Sample");
  storage.setItem(demoStorageKey("first"), '{"items":42}');
  assert.deepEqual(createDemoStore("first", seed, { storage }).load(), seed);
  let warning = 0;
  const unavailable = createDemoStore("private", seed, { storage: { getItem() { throw Error("blocked"); } }, onUnavailable: () => warning++ });
  unavailable.save(edit);
  assert.equal(unavailable.load().items[0].name, "Changed");
  assert.equal(warning, 1);
  const nullable = createDemoStore("nullable", { receipt: null }, { storage });
  nullable.save({ receipt: "sample-123" });
  assert.deepEqual(createDemoStore("nullable", { receipt: null }, { storage }).load(), { receipt: "sample-123" });
});

test("demo text stays inert and sample dates cross months accurately", () => {
  assert.equal(escapeHTML('<img src=x onerror="x">'), "&lt;img src=x onerror=&quot;x&quot;&gt;");
  assert.equal(afterDays(2, "2026-12-30"), "2027-01-01");
  assert.equal(afterDays(-1, "2028-03-01"), "2028-02-29");
});
