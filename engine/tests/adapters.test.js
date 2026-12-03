import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../adapters/memory.js";
import { localStore, PROGRESS_KEY } from "../adapters/local-storage.js";
import { loadProgress, emptyProgress } from "../store.js";

const PROGRESS = { schemaVersion: 1, profiles: { Striker: { skills: {} } } };

/** A pretend browser storage box, like localStorage. */
function fakeStorage({ broken = false } = {}) {
  const items = new Map();
  return {
    items,
    getItem: (k) => (items.has(k) ? items.get(k) : null),
    setItem: (k, v) => { if (broken) throw new Error("QuotaExceededError"); items.set(k, String(v)); },
    removeItem: (k) => items.delete(k),
  };
}

// ---------- Memory ----------

test("memory store: starts empty, saves copies, and keeps backups", () => {
  const store = memoryStore();
  assert.equal(store.load(), null);
  const progress = structuredClone(PROGRESS);
  store.save(progress);
  progress.profiles.Other = { skills: {} };
  assert.deepEqual(store.load(), PROGRESS, "a saved copy, not the live object");
  store.backup("old damaged text");
  assert.deepEqual(store.backups, ["old damaged text"]);
  assert.deepEqual(memoryStore(PROGRESS).load(), PROGRESS, "can start with saved progress");
});

// ---------- Browser (localStorage) ----------

test("browser store: saves under arcade.progress and loads it back", () => {
  const storage = fakeStorage();
  const store = localStore({ storage });
  assert.equal(PROGRESS_KEY, "arcade.progress");
  assert.equal(store.load(), null);
  store.save(PROGRESS);
  assert.deepEqual(JSON.parse(storage.items.get("arcade.progress")), PROGRESS);
  assert.deepEqual(localStore({ storage }).load(), PROGRESS, "a new page load reads it back");
  assert.deepEqual(store.problems, []);
});

test("browser store: unreadable saved text is handed over as it is, so it can be backed up", () => {
  const storage = fakeStorage();
  storage.items.set("arcade.progress", "{ half a save");
  const { progress, problems } = loadProgress(localStore({ storage }));
  assert.deepEqual(progress, emptyProgress());
  assert.equal(problems[0].kind, "damaged-progress");
  assert.equal(storage.items.get("arcade.progress.backup-1"), "{ half a save", "backup kept");
  assert.equal(storage.items.get("arcade.progress"), "{ half a save", "the original isn't touched until the next save");
});

test("browser store: backups never overwrite each other", () => {
  const storage = fakeStorage();
  const store = localStore({ storage });
  store.backup("first");
  store.backup({ schemaVersion: 7 });
  assert.equal(storage.items.get("arcade.progress.backup-1"), "first");
  assert.equal(storage.items.get("arcade.progress.backup-2"), '{"schemaVersion":7}');
});

test("browser store: if the browser won't let it save, it falls back to memory and says so", () => {
  for (const storage of [fakeStorage({ broken: true }), null]) {
    const store = localStore({ storage });
    assert.equal(store.problems.length, 1);
    assert.equal(store.problems[0].kind, "storage-unavailable");
    assert.match(store.problems[0].message, /only kept until the page is closed/);
    store.save(PROGRESS);
    assert.deepEqual(store.load(), PROGRESS, "it still works, in memory");
  }
});
