import { test } from "node:test";
import assert from "node:assert/strict";
import { hintFor, afterMiss } from "../hints.js";
import { buildQuestion } from "../questions.js";
import { validateAnswerResult } from "../validate.js";
import { makePack } from "./fixtures/pack.js";

const skill = makePack().skills[0]; // demo.add
const question = buildQuestion(skill, 2, 21, "q-1");

/** Wrap a hint in a wrong-answer result, so the answer result contract checks it too. */
function asResult(hint, miss, mistakeId) {
  return {
    correct: false, firstTry: false, mistakeId, hint, next: afterMiss(miss),
    progress: { skillId: skill.id, level: 2, status: "learning", recent: [false] },
  };
}

test("1st miss: the nudge for that mistake", () => {
  const hint = hintFor(skill, question, 1, "off-by-one");
  assert.deepEqual(hint, { level: 1, kind: "nudge", text: skill.mistakes["off-by-one"].nudge, steps: null });
  assert.deepEqual(validateAnswerResult(asResult(hint, 1, "off-by-one")), { ok: true, errors: [] });
});

test("2nd miss: the bigger hint for that mistake", () => {
  const hint = hintFor(skill, question, 2, "subtracted");
  assert.deepEqual(hint, { level: 2, kind: "hint", text: skill.mistakes.subtracted.hint, steps: null });
  assert.deepEqual(validateAnswerResult(asResult(hint, 2, "subtracted")), { ok: true, errors: [] });
});

test("unrecognised mistakes get the skill's general nudge and hint", () => {
  assert.equal(hintFor(skill, question, 1, null).text, skill.genericHints.nudge);
  assert.equal(hintFor(skill, question, 2, null).text, skill.genericHints.hint);
  assert.equal(hintFor(skill, question, 1, "not-a-real-mistake").text, skill.genericHints.nudge);
});

test("3rd miss: a step-by-step worked example from the skill", () => {
  const hint = hintFor(skill, question, 3, "off-by-one");
  assert.equal(hint.level, 3);
  assert.equal(hint.kind, "worked");
  assert.ok(hint.text.length > 0);
  assert.deepEqual(hint.steps, skill.workedExample(question));
  assert.deepEqual(validateAnswerResult(asResult(hint, 3, "off-by-one")), { ok: true, errors: [] });
});

test("afterMiss: try the same question after a nudge or hint, then a similar one after the worked example", () => {
  assert.equal(afterMiss(1), "same-question");
  assert.equal(afterMiss(2), "same-question");
  assert.equal(afterMiss(3), "retry-similar");
});

test("a miss number below 1 is a bug in the engine, so it stops with an error", () => {
  assert.throws(() => hintFor(skill, question, 0, null), RangeError);
  assert.throws(() => afterMiss(0), RangeError);
});
