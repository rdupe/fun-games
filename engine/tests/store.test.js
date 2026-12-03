import { test } from "node:test";
import assert from "node:assert/strict";
import { CODE_PREFIX, CURRENT_VERSION, emptyProgress, migrate, loadProgress, encodeProgress, importInto } from "../store.js";
import { validateProgress } from "../validate.js";
import { isNickname } from "../lib/check.js";
import { fourOfFive } from "../mastery.js";

const skill = (level) => ({ ...fourOfFive.start(), status: "learning", level, recent: [true], tryAgain: [{ seed: 5, level, dueAfter: 2 }], lastPlayed: "2026-12-05" });
const progressOf = (profiles) => ({ schemaVersion: 1, profiles });
const SAVED = progressOf({ Striker: { skills: { "fractions.equivalent": skill(2) } }, "Zoé 2": { skills: { "fractions.compare": skill(3) } } });

/** A store made of plain functions, recording what the engine did with it. */
function fakeStore(saved, { withBackup = true, throws = false } = {}) {
  const log = { saves: 0, backups: [] };
  const store = {
    load: () => { if (throws) throw new Error("disk on fire"); return structuredClone(saved); },
    save: () => { log.saves += 1; },
  };
  if (withBackup) store.backup = (data) => log.backups.push(data);
  return { store, log };
}

// ---------- Nicknames (D-036) ----------

test("nicknames: 1–20 letters, numbers or spaces, no space at either end, no @", () => {
  for (const ok of ["Striker", "Zoé 2", "A", "Captain Comet 77", "x".repeat(20), "Ana María"]) assert.ok(isNickname(ok), ok);
  for (const bad of ["", " ", " Lead", "Lead ", "x".repeat(21), "me@mail.com", "@striker", "Striker!", "a.b", 42, null]) {
    assert.equal(isNickname(bad), false, JSON.stringify(bad));
  }
});

test("the progress checker rejects a bad nickname, naming it", () => {
  const result = validateProgress(progressOf({ "kid@school.ca": { skills: {} } }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /kid@school\.ca.*1 to 20 letters, numbers or spaces/);
});

// ---------- Migrating (D-034) ----------

test("migrate: version 1 is current and comes back as a copy", () => {
  assert.equal(CURRENT_VERSION, 1);
  const result = migrate(SAVED);
  assert.deepEqual(result, { ok: true, data: SAVED });
  assert.notEqual(result.data, SAVED);
});

test("migrate: future versions each add one step, applied in order", () => {
  const steps = { 1: (d) => ({ ...d, schemaVersion: 2, one: true }), 2: (d) => ({ ...d, schemaVersion: 3, two: d.one }) };
  assert.deepEqual(migrate(progressOf({}), { current: 3, steps }), { ok: true, data: { schemaVersion: 3, profiles: {}, one: true, two: true } });
});

test("migrate: an unknown or missing version is refused, with a reason", () => {
  for (const data of [{ schemaVersion: 2, profiles: {} }, { profiles: {} }, { schemaVersion: "1", profiles: {} }, "text", null]) {
    const result = migrate(data);
    assert.equal(result.ok, false, JSON.stringify(data));
    assert.match(result.reason, /version|isn't progress data/);
  }
});

// ---------- Loading (D-034) ----------

test("loading: nothing saved means fresh progress and no problems", () => {
  const { store, log } = fakeStore(null);
  assert.deepEqual(loadProgress(store), { progress: emptyProgress(), problems: [] });
  assert.deepEqual(validateProgress(emptyProgress()), { ok: true, errors: [] });
  assert.deepEqual(log, { saves: 0, backups: [] });
});

test("loading: good saved progress carries on", () => {
  const { store } = fakeStore(SAVED);
  assert.deepEqual(loadProgress(store), { progress: SAVED, problems: [] });
});

test("loading: damaged or unknown progress is backed up, never wiped silently, and reported", () => {
  const damaged = [
    ["unreadable text", "{ this isn't JSON"],
    ["breaks the contract", progressOf({ Striker: { skills: { "fractions.equivalent": { level: "two" } } } })],
    ["a newer version", { schemaVersion: 7, profiles: {} }],
  ];
  for (const [what, data] of damaged) {
    const { store, log } = fakeStore(data);
    const { progress, problems } = loadProgress(store);
    assert.deepEqual(progress, emptyProgress(), what);
    assert.deepEqual(log.backups, [data], `${what}: a backup copy was kept`);
    assert.equal(log.saves, 0, `${what}: nothing saved over it yet`);
    assert.equal(problems.length, 1, what);
    assert.equal(problems[0].kind, "damaged-progress");
    assert.match(problems[0].message, /started fresh.*backup copy was kept/, what);
  }
});

test("loading: a store with no backup, or one that crashes, is still reported", () => {
  const noBackup = loadProgress(fakeStore("broken", { withBackup: false }).store);
  assert.match(noBackup.problems[0].message, /no backup copy could be kept/);
  const crashing = loadProgress(fakeStore(null, { throws: true }).store);
  assert.deepEqual(crashing.progress, emptyProgress());
  assert.match(crashing.problems[0].message, /disk on fire/);
});

// ---------- The progress code (D-035, D-040) ----------

test("the code: ARC1-, URL-safe text, a dash and a 4-character checksum", () => {
  const code = encodeProgress(SAVED);
  assert.equal(CODE_PREFIX, "ARC1-");
  assert.match(code, /^ARC1-[A-Za-z0-9_-]+-[0-9A-Z]{4}$/);
  assert.equal(encodeProgress(SAVED), code, "the same progress always gives the same code");
});

test("importing replaces each profile in the code and leaves the others alone", () => {
  const here = progressOf({ Striker: { skills: {} }, Comet: { skills: { "fractions.compare": skill(1) } } });
  const before = structuredClone(here);
  const after = importInto(here, encodeProgress(SAVED));
  assert.deepEqual(after.profiles.Striker, SAVED.profiles.Striker, "replaced");
  assert.deepEqual(after.profiles["Zoé 2"], SAVED.profiles["Zoé 2"], "added");
  assert.deepEqual(after.profiles.Comet, here.profiles.Comet, "untouched");
  assert.deepEqual(here, before, "the old progress isn't changed");
});

test("a pasted code with spaces or line breaks still works", () => {
  const code = encodeProgress(SAVED);
  const pasted = `  ${code.slice(0, 20)}\n${code.slice(20)}  `;
  assert.deepEqual(importInto(emptyProgress(), pasted), SAVED);
});

test("typos, cut-off codes and wrong codes are caught with a kid-friendly message, and nothing changes", () => {
  const code = encodeProgress(SAVED);
  const flip = (text, i) => text.slice(0, i) + (text[i] === "A" ? "B" : "A") + text.slice(i + 1);
  const bad = [
    flip(code, 12), // one letter typed wrong
    flip(code, code.length - 1), // checksum typed wrong
    code.slice(0, -6), // cut off
    code.replace("ARC1-", "ARC2-"),
    "FG1-eyJzY2hlbWFWZXJzaW9uIjoxfQ", // a stand-in engine code
    "not a real code",
    "",
  ];
  const here = progressOf({ Striker: { skills: {} } });
  for (const b of bad) {
    assert.throws(() => importInto(here, b), /That code doesn't look right\. Check it and try again\./, JSON.stringify(b));
  }
  assert.deepEqual(here, progressOf({ Striker: { skills: {} } }));
});

test("a code with a good checksum but damaged progress inside is refused too", () => {
  const broken = encodeProgress(/** @type {any} */ ({ schemaVersion: 1, profiles: { "me@mail.com": { skills: {} } } }));
  assert.throws(() => importInto(emptyProgress(), broken), /That code doesn't look right/);
  const future = encodeProgress(/** @type {any} */ ({ schemaVersion: 9, profiles: {} }));
  assert.throws(() => importInto(emptyProgress(), future), /That code doesn't look right/);
});
