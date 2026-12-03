// A small loop that lets a pretend player play N questions, using the engine's parts directly:
// scheduler.js chooses, questions.js builds, diagnose.js checks, hints.js helps and mastery.js judges.
// The full engine (createEngine and its events) arrives in session 6; this is only for tests and `npm run sim`.

import { createRng } from "../../rng.js";
import { buildQuestion, questionId } from "../../questions.js";
import { diagnose } from "../../diagnose.js";
import { hintFor, afterMiss } from "../../hints.js";
import { fourOfFive } from "../../mastery.js";
import { chooseNext, afterServing, addTryAgain } from "../../scheduler.js";

/** @typedef {import("../../types.js").SkillPack} SkillPack */
/** @typedef {import("../../types.js").SkillProgress} SkillProgress */
/** @typedef {import("../../types.js").Question} Question */
/** @typedef {import("../../types.js").Hint} Hint */
/** @typedef {import("../../types.js").MasteryEvent} MasteryEvent */
/** @typedef {import("./players.js").Player} Player */

/**
 * @typedef {object} Played  One question in the run's log.
 * @property {number} n  1 for the first question.
 * @property {string} skillId
 * @property {number} level
 * @property {"retry" | "try-again" | "current" | "review"} source
 * @property {number} seed
 * @property {{ seed: number, level: number }} [missed]  For try-again questions.
 * @property {string} prompt
 * @property {Question} question
 * @property {string[]} mastered  Skills mastered when this question was chosen.
 * @property {{ response: unknown, correct: boolean, mistakeId: string | null, hint: Hint | null }[]} answers
 * @property {boolean} firstTry
 * @property {MasteryEvent[]} events
 */

/** The numbers in a question, sorted, so "3/8 or 5/8" and "5/8 or 3/8" count as the same. @param {{ prompt: string }} q */
export function numbersOf(q) {
  return (q.prompt.match(/\d+/g) ?? []).map(Number).sort((a, b) => a - b).join(",");
}

/**
 * Play `questions` questions.
 * @param {{ pack: SkillPack, player: Player, questions: number, seed: number, progress?: Record<string, SkillProgress> }} options
 * @returns {{ log: Played[], progress: Record<string, SkillProgress> }}
 */
export function runPlayer({ pack, player, questions, seed, progress = {} }) {
  const rng = createRng(seed);
  const playerRng = createRng(seed + 1000);
  const mastery = fourOfFive;
  /** @type {Played[]} */
  const log = [];
  /** @type {{ skillId: string, level: number } | null} */
  let retry = null;

  for (let n = 1; n <= questions; n++) {
    const last = log.at(-1) ?? null;
    const choice = chooseNext({ skills: pack.skills, progress, rng, retry, last });
    if (!choice) break;
    const mastered = pack.skills.filter((s) => progress[s.id]?.status === "mastered").map((s) => s.id);
    progress = afterServing(progress, choice);
    const skill = /** @type {import("../../types.js").Skill} */ (pack.skills.find((s) => s.id === choice.skillId));
    const question = buildQuestion(skill, choice.level, choice.seed, questionId(n));

    /** @type {Played["answers"]} */
    const answers = [];
    let misses = 0;
    for (let attempt = 1; ; attempt++) {
      const response = player.answer(question, { attempt, rng: playerRng, skill, n });
      const { correct, mistakeId } = diagnose(skill, question, response);
      const hint = correct ? null : hintFor(skill, question, ++misses, mistakeId, response);
      answers.push({ response, correct, mistakeId, hint });
      if (correct || afterMiss(misses) === "retry-similar") break;
    }

    const firstTry = answers[0].correct;
    const mistakeIds = answers.flatMap((a) => (a.mistakeId ? [a.mistakeId] : []));
    const recorded = mastery.record(progress[skill.id] ?? mastery.start(), { firstTry, mistakeIds }, skill);
    const state = firstTry ? recorded.state : addTryAgain(recorded.state, { seed: question.seed, level: question.level });
    progress = { ...progress, [skill.id]: state };
    retry = answers.at(-1)?.correct ? null : { skillId: skill.id, level: state.level };

    log.push({ n, ...choice, prompt: question.prompt, question, mastered, answers, firstTry, events: recorded.events });
  }
  return { log, progress };
}
