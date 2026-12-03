// One round of questions: how long it is, what happened, and the summary at the end (D-037).
//   - great at: 80% or more right first time this round, or went up a level / mastered this round
//   - practise next: any other skill played this round with a first-try miss, with its most common mistake
// Each item has a short, kind sentence a game can show as it is. No scores that feel like grades.

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").RoundSummary} RoundSummary */
/** @typedef {import("./types.js").MasteryEvent} MasteryEvent */

export const DEFAULT_ROUND_LENGTH = 10;
const GREAT_AT = 0.8;

/** @param {string} text */
const lowerFirst = (text) => text[0].toLowerCase() + text.slice(1);

/** The "great at" sentence. @param {Pick<Skill, "practises">} skill */
export const greatAtText = (skill) => `You're great at ${lowerFirst(skill.practises)}!`;

/** The "practise next" sentence, with the mistake's label if there is one. @param {Pick<Skill, "practises">} skill @param {string | null} label */
export const practiseText = (skill, label) =>
  `Keep practising ${lowerFirst(skill.practises)}.${label ? ` Watch out: sometimes you ${lowerFirst(label)}.` : ""}`;

/** @param {{ roundLength?: number }} [options] */
export function createRound({ roundLength = DEFAULT_ROUND_LENGTH } = {}) {
  let served = 0;
  let firstTryCorrect = 0;
  /** @type {Map<string, { answered: number, right: number, movedUp: boolean, mistakes: Map<string, number> }>} */
  const bySkill = new Map();

  /** @param {string} skillId */
  function tally(skillId) {
    if (!bySkill.has(skillId)) bySkill.set(skillId, { answered: 0, right: 0, movedUp: false, mistakes: new Map() });
    return /** @type {{ answered: number, right: number, movedUp: boolean, mistakes: Map<string, number> }} */ (bySkill.get(skillId));
  }

  return {
    roundLength,

    /** A question was served. @param {string} skillId */
    served(skillId) {
      served += 1;
      tally(skillId);
    },

    /** Has the round served all its questions? */
    isOver() {
      return served >= roundLength;
    },

    /**
     * A question is finished (right, or after its worked example).
     * @param {string} skillId
     * @param {{ firstTry: boolean, mistakeIds: string[], events: MasteryEvent[] }} outcome
     */
    finished(skillId, { firstTry, mistakeIds, events }) {
      const t = tally(skillId);
      t.answered += 1;
      if (firstTry) {
        t.right += 1;
        firstTryCorrect += 1;
      }
      for (const id of mistakeIds) t.mistakes.set(id, (t.mistakes.get(id) ?? 0) + 1);
      if (events.some((e) => e.name === "levelUp" || e.name === "mastered")) t.movedUp = true;
    },

    /**
     * The round summary, with skills in pack order.
     * @param {Skill[]} skills
     * @returns {RoundSummary}
     */
    summary(skills) {
      /** @type {RoundSummary} */
      const result = { greatAt: [], practiseNext: [], questions: served, firstTryCorrect };
      for (const skill of skills) {
        const t = bySkill.get(skill.id);
        if (!t || t.answered === 0) continue;
        if (t.movedUp || t.right / t.answered >= GREAT_AT) {
          result.greatAt.push({ skillId: skill.id, title: skill.title, text: greatAtText(skill) });
        } else if (t.right < t.answered) {
          // Most common mistake; Map keeps the order mistakes were first seen, so a tie goes to the earliest.
          let top = /** @type {[string, number] | null} */ (null);
          for (const entry of t.mistakes) if (!top || entry[1] > top[1]) top = entry;
          const mistakeId = top && Object.hasOwn(skill.mistakes, top[0]) ? top[0] : null;
          const label = mistakeId ? skill.mistakes[mistakeId].label : null;
          result.practiseNext.push({ skillId: skill.id, title: skill.title, mistakeId, label, text: practiseText(skill, label) });
        }
      }
      return result;
    },
  };
}
