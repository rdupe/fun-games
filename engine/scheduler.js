// Choosing what to ask next. This file holds the try-again queue (D-026, D-027); chooseNext comes in
// the next step. A question missed on its first try goes on its skill's try-again list and comes back
// after 3 more questions (any skill), as a similar question with new numbers (D-031).
// Nothing here changes the progress it is given: every function returns new progress.

/** @typedef {import("./types.js").SkillProgress} SkillProgress */
/** @typedef {{ seed: number, level: number, dueAfter: number }} TryAgainItem */

export const TRY_AGAIN_GAP = 3;
export const TRY_AGAIN_MAX = 10;

/**
 * Put a missed question on the skill's try-again list. When the list is full, the oldest item drops off.
 * @param {SkillProgress} state @param {{ seed: number, level: number }} missed
 * @returns {SkillProgress}
 */
export function addTryAgain(state, { seed, level }) {
  const tryAgain = [...state.tryAgain, { seed, level, dueAfter: TRY_AGAIN_GAP }].slice(-TRY_AGAIN_MAX);
  return { ...state, tryAgain };
}

/**
 * One question has been served: every try-again item, in every skill, is one question closer (never below 0).
 * @param {Record<string, SkillProgress>} skills
 * @returns {Record<string, SkillProgress>}
 */
export function countDown(skills) {
  return Object.fromEntries(
    Object.entries(skills).map(([id, state]) => [
      id,
      { ...state, tryAgain: state.tryAgain.map((item) => ({ ...item, dueAfter: Math.max(0, item.dueAfter - 1) })) },
    ]),
  );
}

/**
 * The try-again item to serve now, or null if none is due: skills in pack order, and the oldest item
 * first within a skill (each list is kept oldest first).
 * @param {Record<string, SkillProgress>} skills
 * @param {string[]} order  Skill ids in pack order.
 * @returns {{ skillId: string, index: number, item: TryAgainItem } | null}
 */
export function nextDue(skills, order) {
  for (const skillId of order) {
    const index = (skills[skillId]?.tryAgain ?? []).findIndex((item) => item.dueAfter <= 0);
    if (index >= 0) return { skillId, index, item: skills[skillId].tryAgain[index] };
  }
  return null;
}

/**
 * Take a served item off the list.
 * @param {SkillProgress} state @param {number} index
 * @returns {SkillProgress}
 */
export function takeTryAgain(state, index) {
  return { ...state, tryAgain: state.tryAgain.filter((_, i) => i !== index) };
}
