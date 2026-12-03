// Building questions from a skill pack, and making the "no peeking" public copy games get.
// See docs/CONTRACTS.md section 2.

import { createRng } from "./rng.js";

/** The biggest seed a question can have (seeds are whole numbers from 0 to this). */
export const MAX_SEED = 4294967295;

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").Question} Question */
/** @typedef {import("./types.js").PublicQuestion} PublicQuestion */

/**
 * A question id like "q-000123".
 * @param {number} n  The question's number in this engine.
 */
export function questionId(n) {
  return `q-${String(n).padStart(6, "0")}`;
}

/**
 * Ask the skill's generator for a question with this seed, then add its id and seed.
 * The same seed always gives the same question, so any question can be rebuilt later.
 * @param {Skill} skill
 * @param {number} level
 * @param {number} seed  A whole number from 0 to 4,294,967,295.
 * @param {string} id
 * @returns {Question}
 */
export function buildQuestion(skill, level, seed, id) {
  return { id, seed, ...skill.generate(createRng(seed), level) };
}

/**
 * The public copy of a question: no answer, no seed, and choices with only an id and a label.
 * This is the only form a question ever leaves the engine in.
 * @param {Question} question
 * @returns {PublicQuestion}
 */
export function toPublic({ id, skillId, level, widget, prompt, data, choices }) {
  const pub = { id, skillId, level, widget, prompt, data: structuredClone(data) };
  if (choices) pub.choices = choices.map((choice) => ({ id: choice.id, label: choice.label }));
  return pub;
}
