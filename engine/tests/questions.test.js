import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuestion, toPublic, questionId } from "../questions.js";
import { createRng } from "../rng.js";
import { validateQuestion, validatePublicQuestion } from "../validate.js";
import { makePack } from "./fixtures/pack.js";

const skill = makePack().skills[0]; // demo.add: level 1 is multiple choice, level 2 is type-in

test("questionId numbers questions like q-000123", () => {
  assert.equal(questionId(123), "q-000123");
  assert.equal(questionId(1), "q-000001");
});

test("buildQuestion adds the id and seed to what the skill's generator makes", () => {
  const q = buildQuestion(skill, 1, 918273, "q-000007");
  assert.equal(q.id, "q-000007");
  assert.equal(q.seed, 918273);
  const { id, seed, ...rest } = q;
  assert.deepEqual(rest, skill.generate(createRng(918273), 1));
  assert.deepEqual(validateQuestion(q), { ok: true, errors: [] });
});

test("the same seed always builds the same question", () => {
  assert.deepEqual(buildQuestion(skill, 2, 55, "q-1"), buildQuestion(skill, 2, 55, "q-1"));
});

test("toPublic hides the answer, the seed, and each choice's value and mistake", () => {
  for (const level of [1, 2]) {
    for (let seed = 0; seed < 50; seed++) {
      const q = buildQuestion(skill, level, seed, `q-${seed}`);
      const pub = toPublic(q);
      assert.deepEqual(validatePublicQuestion(pub), { ok: true, errors: [] });
      assert.equal("answer" in pub, false);
      assert.equal("seed" in pub, false);
      if (q.choices) assert.deepEqual(pub.choices, q.choices.map(({ id, label }) => ({ id, label })));
      else assert.equal("choices" in pub, false, "type-in questions have no choices");
    }
  }
});

test("toPublic doesn't change the full question", () => {
  const q = buildQuestion(skill, 1, 3, "q-3");
  const copy = structuredClone(q);
  toPublic(q);
  assert.deepEqual(q, copy);
});
