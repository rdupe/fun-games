import { test } from "node:test";
import assert from "node:assert/strict";
import practicePack, { PRACTICE_SKILL_ID } from "../practice-pack.js";
import { createRng } from "../rng.js";
import { validatePack } from "../validate.js";
import { solvePractice } from "./helpers/practice-solver.js";

const skill = practicePack.skills[0];

/** The public version of a question: what a game (and the solver) would see. */
const toPublic = ({ answer, choices, ...rest }) => ({ ...rest, ...(choices && { choices: choices.map(({ id, label }) => ({ id, label })) }) });

test("the practice pack follows the skill pack contract", () => {
  assert.deepEqual(validatePack(practicePack), { ok: true, errors: [] });
  assert.equal(skill.id, PRACTICE_SKILL_ID);
});

test("every practice hint is marked [practice]", () => {
  const texts = [skill.genericHints.nudge, skill.genericHints.hint];
  for (const m of Object.values(skill.mistakes)) texts.push(m.nudge, m.hint);
  for (const text of texts) assert.ok(text.startsWith("[practice]"), text);
});

test("1,000 seeds per level: the solver's answer is right and its wrong answer is wrong", () => {
  for (const { level } of skill.levels) {
    for (let seed = 0; seed < 1000; seed++) {
      const question = skill.generate(createRng(seed), level);
      const { right, wrong } = solvePractice(toPublic(question));
      assert.equal(skill.check(question, right).correct, true, `level ${level}, seed ${seed}: ${question.prompt}`);
      assert.equal(skill.check(question, wrong).correct, false, `level ${level}, seed ${seed}: ${question.prompt}`);
      assert.ok(skill.workedExample(question).length > 0);
    }
  }
});
