// The contract tests: one shared exam that ANY engine must pass (CONTRACTS.md section 4 and D-020).
// The stand-in engine (engine/stub.js) and the real engine (engine/index.js) both sit it.
//
// runEngineContract(name, makeEngine) registers the tests. makeEngine(options) must return:
//   engine   an engine made with createEngine({ seed, store, now }) from `options`
//   skillId  a skill id to start rounds with
//   solve    solve(publicQuestion) → { right, wrong }: a correct and an incorrect response,
//            worked out from what a game can see (prompt and data), so no engine needs a back door.

import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePublicQuestion, validateAnswerResult, validateProgress } from "../../validate.js";

const EVENTS = ["question", "correct", "wrong", "hint", "retry", "levelUp", "levelDown", "mastered", "roundEnd"];
const PROFILE = "Tester";
const NOON_5_DEC_2026 = () => Date.UTC(2026, 11, 5, 12);

/**
 * @param {string} name  Shown in front of every test, e.g. "stub".
 * @param {(options: { seed: number, store?: object, now?: () => number }) => { engine: any, skillId: string, solve: (q: any) => { right: any, wrong: any } }} makeEngine
 */
export function runEngineContract(name, makeEngine) {
  /** Make an engine and start a round. */
  function startRound({ seed = 1, roundLength = 10, store, now = NOON_5_DEC_2026 } = {}) {
    const setup = makeEngine({ seed, store, now });
    setup.engine.start({ profile: PROFILE, skillId: setup.skillId, roundLength });
    return setup;
  }

  /** next(), checking any question it serves follows the public question contract. */
  function next(engine) {
    const q = engine.next();
    if (q !== null) assert.deepEqual(validatePublicQuestion(q), { ok: true, errors: [] }, "served question breaks the contract");
    return q;
  }

  /** answer(), checking the result follows the answer result contract. */
  function answer(engine, q, response) {
    const result = engine.answer(q.id, response);
    assert.deepEqual(validateAnswerResult(result), { ok: true, errors: [] }, "answer result breaks the contract");
    return result;
  }

  /** Play the rest of the round, answering everything right first time. Returns how many questions were served. */
  function finishRound(engine, solve) {
    let served = 0;
    for (let q = next(engine); q !== null; q = next(engine)) { served += 1; answer(engine, q, solve(q).right); }
    return served;
  }

  test(`${name}: next() before start() stops with an error`, () => {
    const { engine } = makeEngine({ seed: 1, now: NOON_5_DEC_2026 });
    assert.throws(() => engine.next());
  });

  test(`${name}: every question served follows the public question contract (no answers leak)`, () => {
    const { engine, solve } = startRound({ roundLength: 12 });
    assert.equal(finishRound(engine, solve), 12);
  });

  test(`${name}: next() returns null after roundLength questions`, () => {
    const { engine, solve } = startRound({ roundLength: 5 });
    assert.equal(finishRound(engine, solve), 5);
    assert.equal(engine.next(), null);
  });

  test(`${name}: a correct first answer is firstTry, with no hint`, () => {
    const { engine, solve } = startRound();
    const q = next(engine);
    const result = answer(engine, q, solve(q).right);
    assert.equal(result.correct, true);
    assert.equal(result.firstTry, true);
    assert.equal(result.hint, null);
    assert.equal(result.next, "next-question");
  });

  test(`${name}: three misses climb nudge → hint → worked, then a similar retry`, () => {
    const { engine, solve } = startRound();
    const q = next(engine);
    const results = [1, 2, 3].map(() => answer(engine, q, solve(q).wrong));
    assert.deepEqual(results.map((r) => r.hint.kind), ["nudge", "hint", "worked"]);
    assert.deepEqual(results.map((r) => r.next), ["same-question", "same-question", "retry-similar"]);
    assert.ok(results[2].hint.steps.length > 0, "the worked example has steps");
    const retry = next(engine);
    assert.equal(retry.skillId, q.skillId);
    assert.equal(retry.level, q.level);
  });

  test(`${name}: a correct answer after a hint is not firstTry`, () => {
    const { engine, solve } = startRound();
    const q = next(engine);
    answer(engine, q, solve(q).wrong);
    const result = answer(engine, q, solve(q).right);
    assert.equal(result.correct, true);
    assert.equal(result.firstTry, false);
  });

  test(`${name}: answering an unknown or finished question stops with an error`, () => {
    const { engine, solve } = startRound();
    assert.throws(() => engine.answer("no-such-question", "a"));
    const q1 = next(engine);
    answer(engine, q1, solve(q1).right);
    assert.throws(() => engine.answer(q1.id, solve(q1).right), "already answered correctly");
    const q2 = next(engine);
    for (let i = 0; i < 3; i++) answer(engine, q2, solve(q2).wrong);
    assert.throws(() => engine.answer(q2.id, solve(q2).right), "finished after the worked example");
  });

  test(`${name}: events fire in the right order`, () => {
    const { engine, solve, skillId } = makeEngine({ seed: 7, now: NOON_5_DEC_2026 });
    const log = [];
    for (const event of EVENTS) engine.on(event, () => log.push(event));
    engine.start({ profile: PROFILE, skillId, roundLength: 20 });

    let q = next(engine);
    answer(engine, q, solve(q).wrong);
    answer(engine, q, solve(q).right);
    assert.deepEqual(log.splice(0), ["question", "wrong", "hint", "correct"]);

    q = next(engine);
    for (let i = 0; i < 3; i++) answer(engine, q, solve(q).wrong);
    assert.deepEqual(log.splice(0), ["question", "wrong", "hint", "wrong", "hint", "wrong", "hint", "retry"]);

    finishRound(engine, solve);
    assert.ok(log.includes("levelUp"), "18 right answers in a row should earn a levelUp");
    log.forEach((event, i) => {
      if (event === "levelUp" || event === "mastered") assert.equal(log[i - 1], "correct", `${event} comes straight after correct`);
    });
    assert.equal(log.at(-1), "roundEnd");
    assert.equal(log.filter((event) => event === "roundEnd").length, 1);
  });

  test(`${name}: on() returns a working unsubscribe`, () => {
    const { engine, solve } = startRound();
    let heard = 0;
    const off = engine.on("question", () => { heard += 1; });
    const q = next(engine);
    answer(engine, q, solve(q).right);
    off();
    next(engine);
    assert.equal(heard, 1);
  });

  test(`${name}: summary() has the documented shape and matches roundEnd`, () => {
    const { engine, solve } = startRound({ roundLength: 6 });
    let fromEvent = null;
    engine.on("roundEnd", ({ summary }) => { fromEvent = summary; });
    let q = next(engine);
    answer(engine, q, solve(q).wrong);
    answer(engine, q, solve(q).right);
    q = next(engine);
    for (let i = 0; i < 3; i++) answer(engine, q, solve(q).wrong);
    const servedAfter = finishRound(engine, solve);

    const summary = engine.summary();
    assert.deepEqual(fromEvent, summary);
    assert.equal(summary.questions, 2 + servedAfter);
    assert.equal(summary.firstTryCorrect, servedAfter);
    for (const item of summary.greatAt) {
      assert.deepEqual(Object.keys(item).sort(), ["skillId", "text", "title"]);
      assert.ok(typeof item.text === "string" && item.text.length > 0, "a sentence to show (D-037)");
    }
    for (const item of summary.practiseNext) {
      assert.deepEqual(Object.keys(item).sort(), ["label", "mistakeId", "skillId", "text", "title"]);
      assert.ok(typeof item.text === "string" && item.text.length > 0, "a sentence to show (D-037)");
      assert.equal(item.mistakeId === null, item.label === null, "mistakeId and label are both set or both null");
    }
  });

  test(`${name}: progress is saved through the store, follows the contract, and uses the clock`, () => {
    const saves = [];
    const store = { load: () => null, save: (progress) => saves.push(structuredClone(progress)) };
    const { engine, solve, skillId } = startRound({ store });
    const q = next(engine);
    answer(engine, q, solve(q).right);
    assert.ok(saves.length > 0, "the engine saved progress");
    const saved = saves.at(-1);
    assert.deepEqual(validateProgress(saved), { ok: true, errors: [] });
    assert.equal(saved.profiles[PROFILE].skills[skillId].lastPlayed, "2026-12-05");
  });

  test(`${name}: progress loaded from the store carries on`, () => {
    let kept = null;
    const store = { load: () => kept, save: (progress) => { kept = structuredClone(progress); } };
    const first = startRound({ store, roundLength: 8 });
    finishRound(first.engine, first.solve);
    const second = makeEngine({ seed: 2, store, now: NOON_5_DEC_2026 });
    assert.equal(second.engine.exportProgress(), first.engine.exportProgress());
  });

  test(`${name}: exportProgress and importProgress round-trip; a bad code changes nothing`, () => {
    const a = startRound({ roundLength: 8 });
    finishRound(a.engine, a.solve);
    const code = a.engine.exportProgress();
    assert.equal(typeof code, "string");

    const b = makeEngine({ seed: 99, now: NOON_5_DEC_2026 });
    b.engine.importProgress(code);
    assert.equal(b.engine.exportProgress(), code);
    assert.throws(() => b.engine.importProgress("not a real code"));
    assert.equal(b.engine.exportProgress(), code, "a bad code leaves progress untouched");
  });

  test(`${name}: problems() starts empty, and on() only accepts the contract's event names (D-033, D-039)`, () => {
    const { engine } = makeEngine({ seed: 1, now: NOON_5_DEC_2026 });
    assert.deepEqual(engine.problems(), []);
    assert.throws(() => engine.on("levelup", () => {}), /isn't an engine event/);
  });

  test(`${name}: a crashing listener doesn't break the round, and is listed in problems() (D-033)`, (t) => {
    t.mock.method(console, "error", () => {}); // the engine prints the crash; keep the test output tidy
    const { engine, solve } = startRound({ roundLength: 3 });
    const heard = [];
    engine.on("question", () => { throw new Error("my listener broke"); });
    engine.on("question", () => heard.push("still heard"));
    assert.equal(finishRound(engine, solve), 3, "the whole round was played");
    assert.equal(heard.length, 3);
    const problems = engine.problems();
    assert.equal(problems.length, 3);
    assert.equal(problems[0].kind, "listener-error");
    assert.match(problems[0].message, /my listener broke/);
  });

  test(`${name}: start() refuses a nickname that breaks the rule (D-036)`, () => {
    const { engine, skillId } = makeEngine({ seed: 1, now: NOON_5_DEC_2026 });
    for (const bad of ["kid@school.ca", "", " Lead", "x".repeat(21)]) {
      assert.throws(() => engine.start({ profile: bad, skillId, roundLength: 5 }), /nickname/, JSON.stringify(bad));
    }
  });

  test(`${name}: damaged saved progress is backed up and reported, not wiped silently, and play carries on (D-034)`, () => {
    const backups = [];
    const store = { load: () => "{ half a save", save: () => {}, backup: (data) => backups.push(data) };
    const { engine, solve } = startRound({ store, roundLength: 2 });
    assert.deepEqual(backups, ["{ half a save"]);
    assert.deepEqual(engine.problems().map((p) => p.kind), ["damaged-progress"]);
    assert.equal(finishRound(engine, solve), 2);
  });

  test(`${name}: importing replaces the profiles in the code and keeps the others (D-035)`, () => {
    const a = startRound({ roundLength: 3 });
    finishRound(a.engine, a.solve);
    let saved = null;
    const store = { load: () => saved, save: (progress) => { saved = structuredClone(progress); } };
    const b = makeEngine({ seed: 5, store, now: NOON_5_DEC_2026 });
    b.engine.start({ profile: "Other", skillId: b.skillId, roundLength: 3 });
    finishRound(b.engine, b.solve);
    b.engine.importProgress(a.engine.exportProgress());
    assert.deepEqual(Object.keys(saved.profiles).sort(), ["Other", PROFILE].sort());
  });

  test(`${name}: the same seed gives the same questions`, () => {
    const play = () => {
      const { engine, solve } = startRound({ seed: 42, roundLength: 8 });
      const seen = [];
      for (let q = next(engine); q !== null; q = next(engine)) { seen.push(q); answer(engine, q, solve(q).right); }
      return seen;
    };
    assert.deepEqual(play(), play());
  });
}
