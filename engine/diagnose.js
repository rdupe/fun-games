// Right or wrong, and which mistake. See docs/CONTRACTS.md sections 1 and 3.
//   - Multiple choice: checkChoice. The tapped choice is right if its value equals the answer;
//     a wrong choice brings its own mistake tag.
//   - Typed answers: the skill's own check(question, response).
// Either way, only mistakes the skill really lists are named, and a right answer never names one.

import { sameValue } from "./lib/check.js";

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").Question} Question */
/** @typedef {{ correct: boolean, mistakeId: string | null }} Diagnosis */

/**
 * Check a multiple-choice answer.
 * @param {Pick<Question, "answer" | "choices">} question
 * @param {unknown} response  The id of the choice the player picked.
 * @returns {Diagnosis}
 */
export function checkChoice(question, response) {
  const choice = (question.choices ?? []).find((c) => c.id === response);
  if (!choice) return { correct: false, mistakeId: null };
  const correct = sameValue(choice.value, question.answer);
  return { correct, mistakeId: correct ? null : choice.mistakeId };
}

/**
 * Decide if an answer is right, and which mistake it shows.
 * @param {Skill} skill
 * @param {Question} question
 * @param {unknown} response  A choice id (multiple choice) or what was typed.
 * @returns {Diagnosis}
 */
export function diagnose(skill, question, response) {
  const result = question.widget === "multiple-choice" ? checkChoice(question, response) : skill.check(question, response);
  const correct = result?.correct === true;
  const known = typeof result?.mistakeId === "string" && Object.hasOwn(skill.mistakes, result.mistakeId);
  return { correct, mistakeId: !correct && known ? result.mistakeId : null };
}
