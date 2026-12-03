// Choosing what to ask next (D-028):
//   1. the similar retry after a worked example
//   2. a due try-again item: a question missed on its first try, back after 3 more questions (D-026),
//      as a similar question with new numbers at the skill's current level (D-031)
//   3. otherwise about 90% the current skill (the first one not mastered whose prerequisites are),
//      10% review of a mastered skill
// The scheduler picks the seed too (D-032), so it never serves the same numbers twice in a row.
// All randomness comes from the rng it is given, and nothing here changes the progress it is given.

import { createRng } from "./rng.js";
import { MAX_SEED } from "./questions.js";

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").SkillProgress} SkillProgress */
/** @typedef {import("./rng.js").Rng} Rng */
/** @typedef {{ seed: number, level: number, dueAfter: number }} TryAgainItem */
/** @typedef {{ skillId: string, level: number, seed: number }} Served  A question by its recipe. */
/**
 * @typedef {object} Choice  What to ask next.
 * @property {string} skillId
 * @property {number} level
 * @property {"retry" | "try-again" | "current" | "review"} source
 * @property {number} seed
 * @property {{ seed: number, level: number }} [missed]  For "try-again": the question it brings back.
 */

export const TRY_AGAIN_GAP = 3;
export const TRY_AGAIN_MAX = 10;
export const REVIEW_SHARE = 0.1;
const NEW_NUMBER_TRIES = 50;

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

/** The numbers in a question's prompt, sorted, so "1 + 2" and "2 + 1" count as the same numbers. @param {Skill} skill @param {Served} q */
function numbersIn(skill, { level, seed }) {
  const { prompt } = skill.generate(createRng(seed), level);
  return (prompt.match(/\d+/g) ?? []).map(Number).sort((a, b) => a - b).join(",");
}

/**
 * A seed whose question has different numbers from each question in `avoid` (same skill only).
 * Gives up after a few tries, so a skill with very few questions can never get stuck.
 * @param {Rng} rng @param {Skill} skill @param {number} level @param {(Served | null)[]} avoid
 */
function freshSeed(rng, skill, level, avoid) {
  const taken = new Set(avoid.filter((q) => q?.skillId === skill.id).map((q) => numbersIn(skill, /** @type {Served} */ (q))));
  let seed = rng.int(0, MAX_SEED);
  for (let i = 1; i < NEW_NUMBER_TRIES && taken.has(numbersIn(skill, { skillId: skill.id, level, seed })); i++) seed = rng.int(0, MAX_SEED);
  return seed;
}

/**
 * The skill to practise for `skill`: itself if its prerequisites are mastered, otherwise (following the
 * chain) the first prerequisite that isn't. Unknown prerequisites are skipped; a loop can't trap it.
 * @param {Skill} skill @param {Skill[]} skills @param {(id: string) => boolean} isMastered
 * @param {Set<string>} [seen]
 * @returns {Skill}
 */
function unlocked(skill, skills, isMastered, seen = new Set()) {
  seen.add(skill.id);
  for (const id of skill.prerequisites) {
    const prerequisite = skills.find((s) => s.id === id);
    if (prerequisite && !isMastered(id) && !seen.has(id)) return unlocked(prerequisite, skills, isMastered, seen);
  }
  return skill;
}

/**
 * Choose the next question.
 * @param {object} input
 * @param {Skill[]} input.skills  The pack's skills, in pack order.
 * @param {Record<string, SkillProgress>} input.progress  This player's progress, by skill id.
 * @param {Rng} input.rng
 * @param {{ skillId: string, level: number } | null} [input.retry]  Set after a worked example.
 * @param {Served | null} [input.last]  The question just served, so its numbers aren't repeated.
 * @param {string | null} [input.focus]  The round's skill (D-038): it becomes the current skill. If it's locked,
 *   its first prerequisite that isn't mastered is practised instead; if it's mastered, it's reviewed.
 * @returns {Choice | null}  Null if no skill can be offered.
 */
export function chooseNext({ skills, progress, rng, retry = null, last = null, focus = null }) {
  const isMastered = (/** @type {string} */ id) => progress[id]?.status === "mastered";
  const levelOf = (/** @type {Skill} */ skill) => progress[skill.id]?.level ?? 1;
  const open = skills.filter((s) => s.prerequisites.every(isMastered));
  /** @param {Skill} skill @param {number} level @param {Choice["source"]} source @param {Served | null} also */
  const choose = (skill, level, source, also) => ({ skillId: skill.id, level, source, seed: freshSeed(rng, skill, level, [last, also]) });

  const retrySkill = retry && skills.find((s) => s.id === retry.skillId);
  if (retry && retrySkill) return choose(retrySkill, retry.level, "retry", null);

  const due = nextDue(progress, open.map((s) => s.id));
  if (due) {
    const skill = /** @type {Skill} */ (open.find((s) => s.id === due.skillId));
    const missed = { seed: due.item.seed, level: due.item.level };
    return { ...choose(skill, levelOf(skill), "try-again", { skillId: skill.id, ...missed }), missed };
  }

  const focused = focus ? skills.find((s) => s.id === focus) : undefined;
  const current = focused ? unlocked(focused, skills, isMastered) : open.find((s) => !isMastered(s.id));
  if (current && isMastered(current.id)) return choose(current, levelOf(current), "review", null);
  const reviewable = skills.filter((s) => isMastered(s.id));
  if (!current && reviewable.length === 0) return null;
  const review = !current || (reviewable.length > 0 && rng.next() < REVIEW_SHARE);
  const skill = review ? rng.pick(reviewable) : /** @type {Skill} */ (current);
  return choose(skill, levelOf(skill), review ? "review" : "current", null);
}

/**
 * Progress after a question is served: a served try-again item leaves its list, and every item counts down.
 * @param {Record<string, SkillProgress>} progress @param {Choice} choice
 * @returns {Record<string, SkillProgress>}
 */
export function afterServing(progress, choice) {
  let next = progress;
  const state = progress[choice.skillId];
  if (choice.source === "try-again" && choice.missed && state) {
    const index = state.tryAgain.findIndex((i) => i.seed === choice.missed?.seed && i.level === choice.missed?.level);
    if (index >= 0) next = { ...progress, [choice.skillId]: takeTryAgain(state, index) };
  }
  return countDown(next);
}
