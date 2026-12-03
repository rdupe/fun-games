import { test } from "node:test";
import assert from "node:assert/strict";
import { TRY_AGAIN_GAP, TRY_AGAIN_MAX, addTryAgain, countDown, nextDue, takeTryAgain } from "../scheduler.js";
import { fourOfFive } from "../mastery.js";

const fresh = () => fourOfFive.start();
const withItems = (...items) => ({ ...fresh(), status: "learning", tryAgain: items });

/** Freeze an object and everything inside it, so any change to it throws. */
function deepFreeze(value) {
  if (value && typeof value === "object") Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

// ---------- The try-again queue (D-026, D-027) ----------

test("the agreed numbers: back after 3 questions, at most 10 per skill", () => {
  assert.equal(TRY_AGAIN_GAP, 3);
  assert.equal(TRY_AGAIN_MAX, 10);
});

test("a missed question goes on the list, due after 3 more questions", () => {
  const before = deepFreeze(fresh());
  const after = addTryAgain(before, { seed: 42, level: 2 });
  assert.deepEqual(after.tryAgain, [{ seed: 42, level: 2, dueAfter: 3 }]);
  assert.deepEqual(before.tryAgain, [], "the old progress isn't changed");
});

test("a missed question is due exactly 3 questions later, not before", () => {
  let skills = { "fractions.compare": addTryAgain(fresh(), { seed: 42, level: 1 }) };
  const order = ["fractions.compare"];
  for (const served of [1, 2]) {
    skills = countDown(skills);
    assert.equal(nextDue(skills, order), null, `not due after ${served} question(s)`);
  }
  skills = countDown(skills);
  assert.deepEqual(nextDue(skills, order), { skillId: "fractions.compare", index: 0, item: { seed: 42, level: 1, dueAfter: 0 } });
});

test("the 11th item pushes out the oldest", () => {
  let state = fresh();
  for (let seed = 0; seed <= 10; seed++) state = addTryAgain(state, { seed, level: 1 });
  assert.equal(state.tryAgain.length, 10);
  assert.deepEqual(state.tryAgain.map((i) => i.seed), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("counting down touches every skill, stops at 0, and doesn't change the old progress", () => {
  const skills = deepFreeze({
    "fractions.equivalent": withItems({ seed: 1, level: 1, dueAfter: 2 }, { seed: 2, level: 1, dueAfter: 0 }),
    "fractions.compare": withItems({ seed: 3, level: 2, dueAfter: 1 }),
  });
  const after = countDown(skills);
  assert.deepEqual(after["fractions.equivalent"].tryAgain.map((i) => i.dueAfter), [1, 0]);
  assert.deepEqual(after["fractions.compare"].tryAgain.map((i) => i.dueAfter), [0]);
  assert.equal(skills["fractions.equivalent"].tryAgain[0].dueAfter, 2);
});

test("due items come in pack order, oldest first within a skill", () => {
  const skills = {
    "fractions.equivalent": withItems({ seed: 1, level: 1, dueAfter: 0 }, { seed: 2, level: 1, dueAfter: 0 }),
    "fractions.compare": withItems({ seed: 3, level: 2, dueAfter: 2 }),
  };
  const order = ["fractions.compare", "fractions.equivalent"];
  assert.equal(nextDue(skills, order).item.seed, 1, "first in its list");
  assert.equal(nextDue({ ...skills, "fractions.compare": withItems({ seed: 3, level: 2, dueAfter: 0 }) }, order).item.seed, 3, "the first skill in the pack goes first");
  assert.equal(nextDue({ x: withItems({ seed: 9, level: 1, dueAfter: 5 }) }, ["x"]), null, "nothing due");
  assert.equal(nextDue({}, ["fractions.compare"]), null, "a skill with no progress yet");
});

test("a served item leaves the list", () => {
  const before = deepFreeze(withItems({ seed: 1, level: 1, dueAfter: 0 }, { seed: 2, level: 1, dueAfter: 0 }));
  const after = takeTryAgain(before, 0);
  assert.deepEqual(after.tryAgain, [{ seed: 2, level: 1, dueAfter: 0 }]);
  assert.equal(before.tryAgain.length, 2);
});
