import { test } from "node:test";
import assert from "node:assert/strict";
import { fourOfFive as model } from "../mastery.js";
import { validateProgress } from "../validate.js";

const SKILL = { id: "fractions.compare", levels: [{ level: 1, about: "" }, { level: 2, about: "" }, { level: 3, about: "" }] };
const right = { firstTry: true, mistakeIds: [] };
const wrong = { firstTry: false, mistakeIds: [] };

/** Play a list of results (true = right first try) from this progress; return the final progress and every event. */
function play(state, results) {
  const events = [];
  for (const r of results) {
    const out = model.record(state, r ? right : wrong, SKILL);
    state = out.state;
    events.push(...out.events);
  }
  return { state, events };
}
const at = (level, status = "learning") => ({ ...model.start(), level, status });

/** Freeze an object and everything inside it, so any change to it throws. */
function deepFreeze(value) {
  if (value && typeof value === "object") Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

test("a skill that has never been played starts at level 1, new, with nothing recorded", () => {
  const state = model.start();
  assert.deepEqual(state, { level: 1, status: "new", recent: [], tryAgain: [], mistakes: {}, lastPlayed: null });
  const progress = { schemaVersion: 1, profiles: { Striker: { skills: { [SKILL.id]: state } } } };
  assert.deepEqual(validateProgress(progress), { ok: true, errors: [] }, "it follows the progress contract");
  assert.equal(model.id, "four-of-five");
});

test("the first question turns new into learning", () => {
  assert.equal(play(model.start(), [false]).state.status, "learning");
  assert.equal(play(model.start(), [true]).state.status, "learning");
});

test("4 of the last 5 first tries right moves up a level, and the list starts fresh", () => {
  const { state, events } = play(model.start(), [true, true, true, true]);
  assert.deepEqual(events, [{ name: "levelUp", skillId: SKILL.id, from: 1, to: 2 }]);
  assert.equal(state.level, 2);
  assert.deepEqual(state.recent, []);
});

test("3 of the last 5 isn't enough; only the last 5 count", () => {
  // Right after a hint is firstTry: false, so it counts here as a miss (practice only).
  let { state, events } = play(model.start(), [true, true, false, true, false]);
  assert.deepEqual(events, [], "3 of 5");
  ({ state, events } = play(state, [true]));
  assert.deepEqual([state.recent, events], [[true, false, true, false, true], []], "the oldest drops off: still 3 of 5");
  ({ state, events } = play(state, [true, true]));
  assert.deepEqual(events, [{ name: "levelUp", skillId: SKILL.id, from: 1, to: 2 }], "now 4 of the last 5");
});

test("the list never holds more than 5 results", () => {
  const { state } = play(model.start(), [true, false, true, false, true, false, true, false]);
  assert.deepEqual(state.recent, [false, true, false, true, false]);
});

test("2 first-try misses in a row step down a level, and the list starts fresh", () => {
  const { state, events } = play(at(2), [false, false]);
  assert.deepEqual(events, [{ name: "levelDown", skillId: SKILL.id, from: 2, to: 1 }]);
  assert.equal(state.level, 1);
  assert.deepEqual(state.recent, []);
});

test("misses that aren't in a row don't step down", () => {
  const { state, events } = play(at(2), [false, true, false, true, false]);
  assert.deepEqual([state.level, events], [2, []]);
});

test("never below level 1", () => {
  const { state, events } = play(at(1), [false, false, false, false, false, false]);
  assert.deepEqual([state.level, events], [1, []]);
});

test("passing the top level means mastered (not a level up)", () => {
  const { state, events } = play(at(3), [true, true, true, true]);
  assert.deepEqual(events, [{ name: "mastered", skillId: SKILL.id }]);
  assert.deepEqual([state.level, state.status, state.recent], [3, "mastered", []]);
});

test("always right: up, up, mastered, after 12 questions", () => {
  const { state, events } = play(model.start(), Array(12).fill(true));
  assert.deepEqual(events.map((e) => e.name), ["levelUp", "levelUp", "mastered"]);
  assert.equal(state.status, "mastered");
});

test("review: one miss changes nothing; 2 in a row sets it back to learning at the top level, quietly (D-029)", () => {
  let { state, events } = play(at(3, "mastered"), [false, true, false, true]);
  assert.deepEqual([state.status, events], ["mastered", []], "misses not in a row");
  ({ state, events } = play(state, [false, false]));
  assert.deepEqual([state.level, state.status, state.recent, events], [3, "learning", [], []]);
  ({ state, events } = play(state, [true, true, true, true]));
  assert.deepEqual(events, [{ name: "mastered", skillId: SKILL.id }], "it can be mastered again");
});

test("every named mistake is counted, on any try (D-030)", () => {
  let { state } = model.record(model.start(), { firstTry: false, mistakeIds: ["gap-thinking", "compared-tops-only", "gap-thinking"] }, SKILL);
  ({ state } = model.record(state, { firstTry: false, mistakeIds: ["gap-thinking"] }, SKILL));
  assert.deepEqual(state.mistakes, { "gap-thinking": 3, "compared-tops-only": 1 });
});

test("record never changes the progress or outcome it was given", () => {
  const before = deepFreeze({ ...at(2), recent: [true, true, true], mistakes: { "gap-thinking": 1 }, tryAgain: [{ seed: 5, level: 2, dueAfter: 1 }] });
  const outcome = deepFreeze({ firstTry: true, mistakeIds: ["gap-thinking"] });
  const copy = structuredClone(before);
  const { state } = model.record(before, outcome, SKILL); // a change to a frozen object would throw here
  assert.deepEqual(before, copy);
  assert.notEqual(state, before);
  assert.deepEqual(state.tryAgain, before.tryAgain, "mastery leaves the try-again list alone");
  assert.notEqual(state.tryAgain, before.tryAgain, "but it's a copy, not the same list");
});
