// Simulated players: pretend players with a fixed habit, so tests can play hundreds of questions
// in a split second. Unlike a real game, they see the full question (with the answer), because a test
// needs to choose exactly which answer to give.
//
// Each player is { name, answer(question, turn) } where turn is
//   { attempt: 1, 2 or 3, rng, skill, n: the question number in this run }.

import { sameValue } from "../../lib/check.js";
import { diagnose } from "../../diagnose.js";

/** @typedef {import("../../types.js").Question} Question */
/** @typedef {import("../../types.js").Skill} Skill */
/** @typedef {import("../../rng.js").Rng} Rng */
/** @typedef {{ attempt: number, rng: Rng, skill: Skill, n: number }} Turn */
/** @typedef {{ name: string, answer: (question: Question, turn: Turn) => unknown }} Player */

/** Every reply a fraction bar could send for this question. @param {Question} q @returns {unknown[]} */
function barReplies(q) {
  const data = /** @type {any} */ (q.data);
  if (data.mode === "compare") return ["first", "second", "same"];
  return Array.from({ length: data.parts + 1 }, (_, n) => ({ n, d: data.parts }));
}

/** The right answer, as a game would send it. @param {Question} q */
export function rightAnswer(q) {
  if (q.widget === "multiple-choice") return q.choices?.find((c) => sameValue(c.value, q.answer))?.id;
  if (q.widget === "fraction-bar") return structuredClone(q.answer);
  return String(q.answer);
}

/** Some wrong answer. @param {Question} q @param {Rng} rng */
export function wrongAnswer(q, rng) {
  if (q.widget === "multiple-choice") return rng.pick((q.choices ?? []).filter((c) => !sameValue(c.value, q.answer))).id;
  if (q.widget === "fraction-bar") return rng.pick(barReplies(q).filter((r) => !sameValue(r, q.answer) && /** @type {any} */ (r).n !== 0));
  return typeof q.answer === "number" ? String(q.answer + 1) : "?";
}

/**
 * An answer the engine would name as this mistake, or null if this question can't show it.
 * For typed answers it tries the whole numbers 0 to 200.
 * @param {Question} q @param {Skill} skill @param {string} mistakeId
 */
export function mistakeAnswer(q, skill, mistakeId) {
  if (q.widget === "multiple-choice") return q.choices?.find((c) => c.mistakeId === mistakeId)?.id ?? null;
  if (q.widget === "fraction-bar") return barReplies(q).find((r) => diagnose(skill, q, r).mistakeId === mistakeId) ?? null;
  for (let n = 0; n <= 200; n++) if (diagnose(skill, q, String(n)).mistakeId === mistakeId) return String(n);
  return null;
}

/** @returns {Player} */
export const alwaysRight = () => ({ name: "always right", answer: (q) => rightAnswer(q) });

/** @returns {Player} */
export const alwaysWrong = () => ({ name: "always wrong", answer: (q, { rng }) => wrongAnswer(q, rng) });

/**
 * Makes one mistake every time the question allows it, and is otherwise right.
 * @param {string} mistakeId
 * @returns {Player}
 */
export const mistakeMaker = (mistakeId) => ({
  name: `makes "${mistakeId}"`,
  answer: (q, { skill }) => mistakeAnswer(q, skill, mistakeId) ?? rightAnswer(q),
});

/**
 * Right with chance p on every try.
 * @param {number} p  From 0 to 1.
 * @returns {Player}
 */
export const coinFlip = (p) => ({
  name: `coin flip (${Math.round(p * 100)}% right)`,
  answer: (q, { rng }) => (rng.next() < p ? rightAnswer(q) : wrongAnswer(q, rng)),
});

/**
 * Gets better with practice: the chance of being right starts at `start` and grows by `step`
 * with every question, up to `best`.
 * @param {{ start?: number, step?: number, best?: number }} [options]
 * @returns {Player}
 */
export function learner({ start = 0.3, step = 0.02, best = 0.95 } = {}) {
  let questions = 0;
  return {
    name: "learner",
    answer: (q, { attempt, rng }) => {
      if (attempt === 1) questions++;
      const chance = Math.min(best, start + step * (questions - 1));
      return rng.next() < chance ? rightAnswer(q) : wrongAnswer(q, rng);
    },
  };
}
