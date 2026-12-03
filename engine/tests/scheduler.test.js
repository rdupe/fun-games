import { test } from "node:test";
import assert from "node:assert/strict";
import { TRY_AGAIN_GAP, TRY_AGAIN_MAX, REVIEW_SHARE, addTryAgain, countDown, nextDue, takeTryAgain, chooseNext, afterServing } from "../scheduler.js";
import { createRng } from "../rng.js";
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

// ---------- Choosing the next question (D-028, D-031, D-032) ----------

/** A tiny made-up skill: "What is a + b?" with a and b from 1 to 3, so the same numbers come up often. */
function addingSkill(id, prerequisites = []) {
  return {
    id, prerequisites, levels: [{ level: 1, about: "" }, { level: 2, about: "" }, { level: 3, about: "" }],
    generate: (rng, level) => {
      const a = rng.int(1, 3);
      const b = rng.int(1, 3);
      return { skillId: id, level, widget: "number-entry", prompt: `What is ${a} + ${b}?`, data: {}, answer: a + b };
    },
  };
}
const ADD = addingSkill("demo.add");
const CARRY = addingSkill("demo.carry", ["demo.add"]);
const SKILLS = [ADD, CARRY];
const ORDER = SKILLS.map((s) => s.id);
const learning = (level = 1, tryAgain = []) => ({ ...fresh(), status: "learning", level, tryAgain });
const mastered = () => ({ ...fresh(), status: "mastered", level: 3 });

/** The numbers in a question, sorted: "What is 2 + 1?" and "What is 1 + 2?" both give "1,2". */
const numbersOf = (choice) => {
  const skill = SKILLS.find((s) => s.id === choice.skillId);
  return skill.generate(createRng(choice.seed), choice.level).prompt.match(/\d+/g).map(Number).sort().join(",");
};

test("a retry after a worked example comes first, even when a try-again item is due", () => {
  const progress = { "demo.add": learning(2, [{ seed: 7, level: 2, dueAfter: 0 }]) };
  const last = { skillId: "demo.add", level: 2, seed: 99 };
  const choice = chooseNext({ skills: SKILLS, progress, rng: createRng(1), retry: { skillId: "demo.add", level: 2 }, last });
  assert.deepEqual([choice.skillId, choice.level, choice.source], ["demo.add", 2, "retry"]);
  assert.notEqual(numbersOf(choice), numbersOf(last), "a similar question, not the same one");
});

test("a due try-again item comes next, at the skill's current level, with new numbers", () => {
  for (let seed = 0; seed < 200; seed++) {
    const progress = { "demo.add": learning(1, [{ seed, level: 3, dueAfter: 0 }]) };
    const choice = chooseNext({ skills: SKILLS, progress, rng: createRng(seed) });
    assert.deepEqual([choice.skillId, choice.level, choice.source, choice.missed], ["demo.add", 1, "try-again", { seed, level: 3 }]);
    assert.notEqual(numbersOf(choice), numbersOf({ skillId: "demo.add", seed, level: 3 }), `seed ${seed}: new numbers`);
  }
});

test("serving a question counts down, and a served try-again item leaves the list", () => {
  const progress = { "demo.add": learning(1, [{ seed: 7, level: 1, dueAfter: 0 }, { seed: 8, level: 1, dueAfter: 2 }]) };
  const choice = chooseNext({ skills: SKILLS, progress, rng: createRng(3) });
  assert.deepEqual(afterServing(progress, choice)["demo.add"].tryAgain, [{ seed: 8, level: 1, dueAfter: 1 }]);
  const ordinary = { skillId: "demo.add", level: 1, source: "current", seed: 5 };
  assert.deepEqual(afterServing(progress, ordinary)["demo.add"].tryAgain.map((i) => i.dueAfter), [0, 1]);
});

test("a skill is only offered once its prerequisites are mastered", () => {
  const rng = createRng(4);
  for (let i = 0; i < 1000; i++) {
    const choice = chooseNext({ skills: SKILLS, progress: { "demo.add": learning(2) }, rng });
    assert.deepEqual([choice.skillId, choice.source], ["demo.add", "current"]);
  }
  const locked = { "demo.add": learning(2), "demo.carry": learning(1, [{ seed: 1, level: 1, dueAfter: 0 }]) };
  assert.equal(chooseNext({ skills: SKILLS, progress: locked, rng: createRng(5) }).skillId, "demo.add", "not even its try-again items");
  assert.equal(chooseNext({ skills: SKILLS, progress: {}, rng: createRng(6) }).skillId, "demo.add", "nothing played yet: the first skill");
});

test("once a skill is mastered: about 90% the next skill, about 10% review", () => {
  const rng = createRng(7);
  const counts = { current: 0, review: 0 };
  for (let i = 0; i < 1000; i++) {
    const choice = chooseNext({ skills: SKILLS, progress: { "demo.add": mastered() }, rng });
    counts[choice.source]++;
    assert.equal(choice.skillId, choice.source === "review" ? "demo.add" : "demo.carry");
    if (choice.source === "review") assert.equal(choice.level, 3, "review is at the mastered level");
  }
  assert.equal(REVIEW_SHARE, 0.1);
  assert.ok(counts.review > 60 && counts.review < 140, `review: ${counts.review} of 1000`);
});

test("everything mastered: always review; nothing open: null", () => {
  const all = { "demo.add": mastered(), "demo.carry": mastered() };
  const rng = createRng(8);
  for (let i = 0; i < 100; i++) assert.equal(chooseNext({ skills: SKILLS, progress: all, rng }).source, "review");
  assert.equal(chooseNext({ skills: [CARRY], progress: {}, rng }), null, "its prerequisite isn't mastered");
});

test("never the exact same question twice in a row", () => {
  const rng = createRng(9);
  let last = null;
  for (let i = 0; i < 1000; i++) {
    const choice = chooseNext({ skills: SKILLS, progress: { "demo.add": learning(1) }, rng, last });
    if (last) assert.notEqual(numbersOf(choice), numbersOf(last), `question ${i}`);
    last = choice;
  }
});

test("the same seed gives the same choices", () => {
  const run = (seed) => {
    const rng = createRng(seed);
    let progress = { "demo.add": mastered(), "demo.carry": learning(2, [{ seed: 4, level: 2, dueAfter: 1 }]) };
    const picks = [];
    for (let i = 0; i < 50; i++) {
      const choice = chooseNext({ skills: SKILLS, progress, rng, last: picks.at(-1) ?? null });
      picks.push(choice);
      progress = afterServing(progress, choice);
    }
    return picks;
  };
  assert.deepEqual(run(10), run(10));
  assert.notDeepEqual(run(10), run(11));
});

// ---------- A round's focus skill (D-038) ----------

test("focus: the named skill is the current skill, even when it isn't first in the pack", () => {
  const TIMES = addingSkill("demo.times");
  const rng = createRng(12);
  for (let i = 0; i < 200; i++) {
    const choice = chooseNext({ skills: [...SKILLS, TIMES], progress: {}, rng, focus: "demo.times" });
    assert.deepEqual([choice.skillId, choice.source], ["demo.times", "current"]);
  }
});

test("focus: a locked skill practises its first prerequisite that isn't mastered", () => {
  const choice = chooseNext({ skills: SKILLS, progress: {}, rng: createRng(13), focus: "demo.carry" });
  assert.deepEqual([choice.skillId, choice.source], ["demo.add", "current"]);
});

test("focus: a mastered skill is reviewed", () => {
  const rng = createRng(14);
  for (let i = 0; i < 50; i++) {
    const choice = chooseNext({ skills: SKILLS, progress: { "demo.add": mastered() }, rng, focus: "demo.add" });
    assert.deepEqual([choice.skillId, choice.level, choice.source], ["demo.add", 3, "review"]);
  }
});

test("focus: due try-again questions still come first", () => {
  const progress = { "demo.add": mastered(), "demo.carry": learning(1, [{ seed: 3, level: 1, dueAfter: 0 }]) };
  const choice = chooseNext({ skills: SKILLS, progress, rng: createRng(15), focus: "demo.add" });
  assert.deepEqual([choice.skillId, choice.source], ["demo.carry", "try-again"]);
});
