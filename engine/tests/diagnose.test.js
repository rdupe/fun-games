import { test } from "node:test";
import assert from "node:assert/strict";
import { diagnose, checkChoice } from "../diagnose.js";
import { buildQuestion } from "../questions.js";
import { makePack } from "./fixtures/pack.js";

const skill = makePack().skills[0]; // demo.add: level 1 is multiple choice, level 2 is type-in
const choiceQuestion = buildQuestion(skill, 1, 11, "q-1");
const typeInQuestion = buildQuestion(skill, 2, 11, "q-2");
const choice = (test) => choiceQuestion.choices.find(test);

test("checkChoice: the choice whose value equals the answer is right", () => {
  const right = choice((c) => c.value === choiceQuestion.answer);
  assert.deepEqual(checkChoice(choiceQuestion, right.id), { correct: true, mistakeId: null });
});

test("checkChoice: a wrong choice brings its own mistake", () => {
  const offByOne = choice((c) => c.mistakeId === "off-by-one");
  assert.deepEqual(checkChoice(choiceQuestion, offByOne.id), { correct: false, mistakeId: "off-by-one" });
});

test("checkChoice compares values by their contents (key order doesn't matter)", () => {
  const q = { answer: { n: 2, d: 4 }, choices: [{ id: "a", label: "2/4", value: { d: 4, n: 2 }, mistakeId: null }, { id: "b", label: "1/4", value: { n: 1, d: 4 }, mistakeId: "x" }] };
  assert.deepEqual(checkChoice(q, "a"), { correct: true, mistakeId: null });
});

test("checkChoice: an unknown choice id is just wrong, with no mistake named", () => {
  for (const response of ["z", undefined, null, 3]) {
    assert.deepEqual(checkChoice(choiceQuestion, response), { correct: false, mistakeId: null });
  }
});

test("diagnose uses checkChoice for multiple choice", () => {
  const subtracted = choice((c) => c.mistakeId === "subtracted");
  assert.deepEqual(diagnose(skill, choiceQuestion, subtracted.id), { correct: false, mistakeId: "subtracted" });
});

test("diagnose uses the skill's check() for typed answers", () => {
  const { a, b } = typeInQuestion.data;
  const answer = typeInQuestion.answer;
  assert.deepEqual(diagnose(skill, typeInQuestion, String(answer)), { correct: true, mistakeId: null });
  assert.deepEqual(diagnose(skill, typeInQuestion, String(answer + 1)), { correct: false, mistakeId: "off-by-one" });
  assert.deepEqual(diagnose(skill, typeInQuestion, String(Math.abs(a - b))), { correct: false, mistakeId: "subtracted" });
  assert.deepEqual(diagnose(skill, typeInQuestion, "999"), { correct: false, mistakeId: null });
});

test("diagnose only names mistakes the skill really has, and never on a right answer", () => {
  const sloppy = { ...skill, check: (q, r) => (r === "right" ? { correct: true, mistakeId: "off-by-one" } : { correct: false, mistakeId: "made-up" }) };
  assert.deepEqual(diagnose(sloppy, typeInQuestion, "right"), { correct: true, mistakeId: null });
  assert.deepEqual(diagnose(sloppy, typeInQuestion, "wrong"), { correct: false, mistakeId: null });
});
