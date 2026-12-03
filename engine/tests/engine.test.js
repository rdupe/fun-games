// The real engine beyond the contract exam: reloads, moving progress, damaged data and crashing listeners.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createEngine } from "../index.js";
import fractions from "../../lessons/fractions/pack.js";
import { memoryStore } from "../adapters/memory.js";
import { localStore } from "../adapters/local-storage.js";
import { solveFractions } from "./helpers/fractions-solver.js";
import { EVENT_NAMES } from "../events.js";

const EQ = "fractions.equivalent";
const NOON = () => Date.UTC(2026, 11, 5, 12);
const make = (store, seed = 1) => createEngine({ packs: [fractions], store, seed, now: NOON });
const saved = (store, profile = "Striker") => store.load().profiles[profile].skills[EQ];

/** Answer one question: wrong first if asked, then right. */
function play(engine, { missFirst = false } = {}) {
  const q = engine.next();
  if (missFirst) engine.answer(q.id, solveFractions(q).wrong);
  engine.answer(q.id, solveFractions(q).right);
  return q;
}

/** A pretend browser storage box, like localStorage. */
function fakeStorage(items = {}) {
  const map = new Map(Object.entries(items));
  return { map, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}

test("a reload carries on: same level, and the try-again list intact", () => {
  const store = memoryStore();
  const first = make(store);
  first.start({ profile: "Striker", skillId: EQ, roundLength: 6 });
  for (let i = 0; i < 4; i++) play(first); // 4 right: up to level 2
  play(first, { missFirst: true }); // missed first time: goes on the try-again list
  play(first);
  const before = saved(store);
  assert.equal(before.level, 2);
  assert.deepEqual(before.tryAgain.map((i) => i.dueAfter), [2], "one more question served since the miss");

  // "Reload the page": a brand new engine on the same store.
  const again = make(store, 2);
  again.start({ profile: "Striker", skillId: EQ, roundLength: 5 });
  const q = play(again);
  assert.equal(q.level, 2, "carries on at level 2");
  assert.deepEqual(saved(store).tryAgain.map((i) => i.dueAfter), [1], "the try-again item is still counting down");
  play(again);
  play(again); // the try-again question is served here
  assert.deepEqual(saved(store).tryAgain, [], "it came back and was answered");
});

test("export → import moves progress between two separate stores", () => {
  const home = memoryStore();
  const atHome = make(home);
  atHome.start({ profile: "Striker", skillId: EQ, roundLength: 8 });
  for (let i = 0; i < 8; i++) play(atHome);
  const code = atHome.exportProgress();
  assert.match(code, /^ARC1-/);

  const school = memoryStore();
  const atSchool = make(school, 9);
  atSchool.importProgress(code);
  assert.deepEqual(school.load(), home.load(), "the other store now has the same progress");

  const later = make(school, 10); // and it survives a reload there
  later.start({ profile: "Striker", skillId: EQ, roundLength: 1 });
  assert.equal(play(later).level, saved(home).level);
});

test("damaged saved data in the browser store: backed up, reported, no crash, and play carries on", () => {
  for (const damaged of ["{ half a save", JSON.stringify({ schemaVersion: 9, profiles: {} })]) {
    const storage = fakeStorage({ "arcade.progress": damaged });
    const engine = make(localStore({ storage }));
    assert.deepEqual(engine.problems().map((p) => p.kind), ["damaged-progress"]);
    assert.match(engine.problems()[0].message, /backup copy was kept/);
    assert.equal(storage.map.get("arcade.progress.backup-1"), damaged, "the backup holds exactly what was there");

    engine.start({ profile: "Striker", skillId: EQ, roundLength: 2 });
    play(engine);
    assert.equal(JSON.parse(storage.map.get("arcade.progress")).schemaVersion, 1, "fresh progress is saved after the first answer");
    assert.equal(storage.map.get("arcade.progress.backup-1"), damaged, "the backup is still there");
  }
});

test("if the browser won't save, play carries on in memory and problems() says so", () => {
  const engine = make(localStore({ storage: null }));
  assert.deepEqual(engine.problems().map((p) => p.kind), ["storage-unavailable"]);
  engine.start({ profile: "Striker", skillId: EQ, roundLength: 2 });
  play(engine);
  play(engine);
  assert.equal(engine.next(), null);
});

test("a listener on every event that crashes every time doesn't break a full round", (t) => {
  t.mock.method(console, "error", () => {});
  const engine = make(memoryStore());
  const heard = new Set();
  for (const name of EVENT_NAMES) {
    engine.on(name, () => { throw new Error(`broken ${name} listener`); });
    engine.on(name, () => heard.add(name));
  }
  engine.start({ profile: "Striker", skillId: EQ, roundLength: 12 });
  const q = engine.next();
  for (let i = 0; i < 3; i++) engine.answer(q.id, solveFractions(q).wrong); // wrong, hint, retry
  for (let n = 1; n < 12; n++) play(engine); // right answers: levelUp
  assert.equal(engine.next(), null);
  for (const name of ["question", "correct", "wrong", "hint", "retry", "levelUp", "roundEnd"]) assert.ok(heard.has(name), `${name} still heard`);
  const kinds = new Set(engine.problems().map((p) => p.kind));
  assert.deepEqual([...kinds], ["listener-error"]);
  assert.ok(engine.problems().some((p) => /broken roundEnd listener/.test(p.message)));
});

test("createEngine refuses broken packs with a clear list, and start() refuses an unknown skill", () => {
  assert.throws(() => createEngine({ packs: [], seed: 1 }), /at least one skill pack/);
  const broken = { ...fractions, skills: [{ ...fractions.skills[0], prerequisites: ["fractions.mixed"] }] };
  assert.throws(() => createEngine({ packs: [broken], seed: 1 }), /pack fractions: skills\[0\]\.prerequisites\[0\] is "fractions\.mixed", which isn't a skill in this pack/);
  assert.throws(() => createEngine({ packs: [fractions, fractions], seed: 1 }), /is in more than one pack/);
  const engine = make(memoryStore());
  assert.throws(() => engine.start({ profile: "Striker", skillId: "fractions.mixed", roundLength: 5 }), /no skill "fractions\.mixed"/);
});

test("only public questions leave the engine: no answers, values or mistake names", () => {
  const engine = make(memoryStore());
  engine.start({ profile: "Striker", skillId: "fractions.compare", roundLength: 30 });
  for (let q = engine.next(); q; q = engine.next()) {
    assert.equal("answer" in q || "seed" in q, false);
    for (const c of q.choices ?? []) assert.deepEqual(Object.keys(c).sort(), ["id", "label"]);
    engine.answer(q.id, solveFractions(q).right);
  }
});
