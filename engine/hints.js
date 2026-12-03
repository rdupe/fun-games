// The hint ladder (CLAUDE.md "Teaching rules", docs/CONTRACTS.md section 3):
//   1st miss → a nudge for that specific mistake
//   2nd miss → a bigger hint for that mistake
//   3rd miss → a step-by-step worked example, then a similar question
// Each miss uses its own mistake's words, so a new mistake on the 2nd try gets the hint for the new mistake.
// Mistakes the skill doesn't know get the skill's general nudge and hint.
// A nudge or hint can be a fill-in (D-025): a function that writes the text from the question and the
// player's answer. If a fill-in ever fails, the player gets the general hint instead of an error.

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").Question} Question */
/** @typedef {import("./types.js").Hint} Hint */

const WORKED_INTRO = "Let's work it out together, one step at a time:";

/** @param {number} miss */
function checkMiss(miss) {
  if (!Number.isInteger(miss) || miss < 1) throw new RangeError(`The miss number must be 1 or more, but got ${miss}`);
}

/**
 * Finished text from fixed text or a fill-in, or the fallback if that doesn't work out.
 * @param {unknown} wording @param {Question} question @param {unknown} response @param {string} fallback
 */
function write(wording, question, response, fallback) {
  let text = wording;
  if (typeof wording === "function") {
    try {
      text = wording(question, response);
    } catch {
      text = null;
    }
  }
  return typeof text === "string" && text.trim() !== "" ? text : fallback;
}

/**
 * The hint for this miss.
 * @param {Skill} skill
 * @param {Question} question
 * @param {number} miss  1 for the first wrong answer on this question, 2 for the second, 3 for the third.
 * @param {string | null} mistakeId  The mistake diagnose() found, or null.
 * @param {unknown} [response]  The player's answer, for fill-in hints.
 * @returns {Hint}
 */
export function hintFor(skill, question, miss, mistakeId, response) {
  checkMiss(miss);
  const mistake = mistakeId && Object.hasOwn(skill.mistakes, mistakeId) ? skill.mistakes[mistakeId] : null;
  if (miss === 1) return { level: 1, kind: "nudge", text: write(mistake?.nudge, question, response, skill.genericHints.nudge), steps: null };
  if (miss === 2) return { level: 2, kind: "hint", text: write(mistake?.hint, question, response, skill.genericHints.hint), steps: null };
  return { level: 3, kind: "worked", text: WORKED_INTRO, steps: skill.workedExample(question) };
}

/**
 * What happens after this miss: try the same question again, or move on to a similar one.
 * @param {number} miss
 * @returns {"same-question" | "retry-similar"}
 */
export function afterMiss(miss) {
  checkMiss(miss);
  return miss >= 3 ? "retry-similar" : "same-question";
}
