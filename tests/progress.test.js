import test from "node:test";
import assert from "node:assert/strict";
import { PROGRESS_KEY, browserStorage, loadProgress, persistProgress } from "../src/progress.js";

const defaults = { mode: "prenup", state: "MA", locality: "", currentAssets: [], currentAssetValues: {}, futureAssets: [], futureAssetValues: {}, foreignAssetTypes: [] };
const options = { states: ["MA", "CA"], languages: ["en", "es", "ar", "zh"], stepCount: 7, lists: { currentAssets: ["Savings"], futureAssets: ["Home"], foreignAssetTypes: ["Land"] }, valueKeys: { currentAssetValues: ["Savings"], futureAssetValues: ["Home"] } };
function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

test("restores answers, selected assets, amounts, language and step", () => {
  const storage = memoryStorage();
  const progress = { answers: { ...defaults, mode: "postnup", state: "CA", locality: "Boston", currentAssets: ["Savings"], currentAssetValues: { Savings: "12500" } }, language: "ar", stepIndex: 5 };
  assert.equal(persistProgress(storage, progress, defaults), "saved");
  assert.deepEqual(loadProgress(storage, defaults, options), progress);
});

test("clearing removes the saved record rather than keeping an empty financial profile", () => {
  const storage = memoryStorage();
  persistProgress(storage, { answers: { ...defaults, locality: "Boston" }, language: "en", stepIndex: 2 }, defaults);
  assert.equal(persistProgress(storage, { answers: defaults, language: "es", stepIndex: 0 }, defaults), "empty");
  assert.equal(storage.getItem(PROGRESS_KEY), null);
  assert.deepEqual(loadProgress(storage, defaults, options).answers, defaults);
});

test("invalid JSON, unsupported versions and invalid record shapes fall back safely", () => {
  const storage = memoryStorage();
  for (const raw of ["broken JSON", "null", JSON.stringify({ version: 2, answers: defaults }), JSON.stringify({ version: 1, answers: [] })]) {
    storage.setItem(PROGRESS_KEY, raw);
    assert.deepEqual(loadProgress(storage, defaults, options), { answers: defaults, language: "en", stepIndex: 0 });
  }
});

test("filters stale and edited fields without allowing them to crash the planner", () => {
  const storage = memoryStorage();
  storage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, answers: { mode: "invalid", state: "XX", locality: {}, currentAssets: ["Unknown", null, "Savings", "Savings"], currentAssetValues: { Savings: {}, Unknown: "200" }, futureAssets: {}, extraField: "ignore" }, language: "unknown", stepIndex: 99 }));
  const restored = loadProgress(storage, defaults, options);
  assert.deepEqual(restored, { answers: { ...defaults, currentAssets: ["Savings"] }, language: "en", stepIndex: 0 });
});

test("blocked reads and writes do not throw or claim a successful save", () => {
  const storage = { getItem() { throw Error("blocked"); }, setItem() { throw Error("quota"); }, removeItem() { throw Error("blocked"); } };
  assert.deepEqual(loadProgress(storage, defaults, options).answers, defaults);
  assert.equal(persistProgress(storage, { answers: { ...defaults, locality: "Boston" }, stepIndex: 1, language: "en" }, defaults), "unavailable");
  assert.equal(persistProgress(storage, { answers: defaults, stepIndex: 0, language: "en" }, defaults), "clearError");
  assert.equal(persistProgress(null, { answers: defaults, stepIndex: 0, language: "en" }, defaults), "unavailable");
});

test("server-side initialization is safe without browser storage", () => {
  assert.equal(browserStorage(), null);
  assert.deepEqual(loadProgress(null, defaults, options).answers, defaults);
});
