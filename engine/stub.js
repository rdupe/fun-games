// The stand-in engine. It has exactly the createEngine API from CONTRACTS.md, so games can be
// built now and switched to the real engine (engine/index.js) later by changing one import.
//
// Inside it's deliberately simple:
//   - it only serves the practice fraction questions in engine/practice-pack.js ("[practice]" hints)
//   - it moves up a level after 3 first-try correct answers in a row, and is mastered after level 3
//   - it ignores `packs` and the requested skillId: every round is practice fractions
// It passes the same contract tests as the real engine (engine/tests/contract/engine-contract.js).

import { createRng } from "./rng.js";
import { buildQuestion, questionId, toPublic } from "./questions.js";
import { validateProgress, validatePublicQuestion } from "./validate.js";
import { isNickname } from "./lib/check.js";
import { createEvents } from "./events.js";
import { loadProgress } from "./store.js";
import practicePack, { PRACTICE_SKILL_ID } from "./practice-pack.js";
import { greatAtText, practiseText } from "./round.js";

export { PRACTICE_SKILL_ID };

/** @typedef {import("./types.js").Question} Question */
/** @typedef {import("./types.js").Progress} Progress */
/** @typedef {import("./types.js").SkillProgress} SkillProgress */
/** @typedef {import("./types.js").Hint} Hint */

const skill = practicePack.skills[0];
const TOP_LEVEL = skill.levels.length;
const RIGHT_IN_A_ROW_TO_LEVEL_UP = 3;
const MAX_SEED = 4294967295;

/** A store that keeps progress in memory (the default). @returns {import("./types.js").Store} */
function memoryStore() {
  /** @type {Progress | null} */
  let saved = null;
  return { load: () => saved && structuredClone(saved), save: (progress) => { saved = structuredClone(progress); } };
}

/** Today's date as "YYYY-MM-DD" (the player's local date). @param {number} time */
function dateOf(time) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Progress → short text code, and back. Works the same in Node and the browser. */
const CODE_PREFIX = "FG1-";
function encode(/** @type {Progress} */ progress) {
  const bytes = new TextEncoder().encode(JSON.stringify(progress));
  return CODE_PREFIX + btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function decode(/** @type {string} */ code) {
  if (typeof code !== "string" || !code.startsWith(CODE_PREFIX)) throw new Error("bad prefix");
  const base64 = code.slice(CODE_PREFIX.length).replaceAll("-", "+").replaceAll("_", "/");
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** @param {import("./types.js").EngineOptions} options @returns {import("./types.js").EngineAPI} */
export function createEngine({ store = memoryStore(), seed, now = Date.now } = /** @type {any} */ ({})) {
  const rng = createRng(typeof seed === "number" ? seed : now());
  /** @type {import("./types.js").Problem[]} */
  const problems = [...(store.problems ?? [])];
  const loaded = loadProgress(store); // damaged data is backed up and reported (D-034)
  /** @type {Progress} */
  let progress = loaded.progress;
  problems.push(...loaded.problems);
  const events = createEvents((event, error) => {
    const message = `A "${event}" listener crashed: ${error instanceof Error ? error.message : String(error)}`;
    problems.push({ kind: "listener-error", message });
    console.error(message, error);
  });

  /** @type {null | { profile: string, roundLength: number, served: number, firstTryCorrect: number, ended: boolean, mistakes: Record<string, number>, misses: number, retryLevel: number | null }} */
  let round = null;
  /** @type {Map<string, { question: Question, misses: number, finished: boolean }>} */
  const asked = new Map();
  let counter = 0;

  const emit = events.emit;

  /** This profile's progress on the practice skill, created if it's new. @returns {SkillProgress} */
  function skillProgress() {
    const profile = (progress.profiles[round.profile] ??= { skills: {} });
    return (profile.skills[PRACTICE_SKILL_ID] ??= { level: 1, status: "new", recent: [], tryAgain: [], mistakes: {}, lastPlayed: null });
  }

  function summary() {
    const title = skill.title;
    const top = Object.entries(round?.mistakes ?? {}).sort((a, b) => b[1] - a[1])[0];
    const label = top ? skill.mistakes[top[0]].label : null;
    const practiseNext = top || round?.misses
      ? [{ skillId: PRACTICE_SKILL_ID, title, mistakeId: top ? top[0] : null, label, text: practiseText(skill, label) }]
      : [];
    const greatAt = round && round.served > 0 && round.firstTryCorrect / round.served >= 0.8
      ? [{ skillId: PRACTICE_SKILL_ID, title, text: greatAtText(skill) }]
      : [];
    return { greatAt, practiseNext, questions: round?.served ?? 0, firstTryCorrect: round?.firstTryCorrect ?? 0 };
  }

  /** @param {Question} question @param {number} misses @param {string | null} mistakeId @returns {Hint} */
  function hintFor(question, misses, mistakeId) {
    const known = mistakeId ? skill.mistakes[mistakeId] : null;
    if (misses === 1) return { level: 1, kind: "nudge", text: known?.nudge ?? skill.genericHints.nudge, steps: null };
    if (misses === 2) return { level: 2, kind: "hint", text: known?.hint ?? skill.genericHints.hint, steps: null };
    return { level: 3, kind: "worked", text: "[practice] Here's one way to work it out:", steps: skill.workedExample(question) };
  }

  return {
    start({ profile, roundLength }) {
      if (!isNickname(profile)) throw new Error(`"${profile}" can't be a nickname. Use 1 to 20 letters, numbers or spaces.`);
      round = { profile, roundLength, served: 0, firstTryCorrect: 0, ended: false, mistakes: {}, misses: 0, retryLevel: null };
    },

    next() {
      if (!round) throw new Error("Call engine.start() first.");
      if (round.served >= round.roundLength) {
        if (!round.ended) { round.ended = true; emit("roundEnd", { summary: summary() }); }
        return null;
      }
      const level = round.retryLevel ?? skillProgress().level;
      round.retryLevel = null;
      const questionSeed = rng.int(0, MAX_SEED);
      const question = buildQuestion(skill, level, questionSeed, questionId(++counter));
      const pub = toPublic(question);
      const check = validatePublicQuestion(pub);
      if (!check.ok) throw new Error(`The stub made a bad question: ${check.errors.join("; ")}`);
      asked.set(question.id, { question, misses: 0, finished: false });
      round.served += 1;
      emit("question", { question: pub });
      return pub;
    },

    answer(questionId, response) {
      if (!round) throw new Error("Call engine.start() first.");
      const entry = asked.get(questionId);
      if (!entry) throw new Error(`There is no question with the id "${questionId}".`);
      if (entry.finished) throw new Error(`Question "${questionId}" is finished. Call engine.next() for the next one.`);
      const { question } = entry;
      const sp = skillProgress();
      const { correct, mistakeId } = skill.check(question, response);
      const firstAttempt = entry.misses === 0;
      if (sp.status === "new") sp.status = "learning";
      if (firstAttempt) sp.recent = [...sp.recent, correct].slice(-5);
      sp.lastPlayed = dateOf(now());

      /** @type {Hint | null} */
      let hint = null;
      let next = /** @type {"same-question" | "retry-similar" | "next-question"} */ ("next-question");
      const later = [];
      if (correct) {
        entry.finished = true;
        if (firstAttempt) round.firstTryCorrect += 1;
        emit("correct", { questionId, firstTry: firstAttempt });
        const streak = sp.recent.slice(-RIGHT_IN_A_ROW_TO_LEVEL_UP);
        if (firstAttempt && sp.status !== "mastered" && streak.length === RIGHT_IN_A_ROW_TO_LEVEL_UP && streak.every(Boolean)) {
          if (sp.level < TOP_LEVEL) {
            const from = sp.level;
            sp.level += 1;
            sp.recent = [];
            later.push(["levelUp", { skillId: PRACTICE_SKILL_ID, from, to: sp.level }]);
          } else {
            sp.status = "mastered";
            later.push(["mastered", { skillId: PRACTICE_SKILL_ID }]);
          }
        }
      } else {
        entry.misses += 1;
        round.misses += 1;
        if (mistakeId) {
          sp.mistakes[mistakeId] = (sp.mistakes[mistakeId] ?? 0) + 1;
          round.mistakes[mistakeId] = (round.mistakes[mistakeId] ?? 0) + 1;
        }
        hint = hintFor(question, entry.misses, mistakeId);
        next = entry.misses >= 3 ? "retry-similar" : "same-question";
        emit("wrong", { questionId, mistakeId });
        emit("hint", { questionId, hint });
        if (entry.misses >= 3) {
          entry.finished = true;
          round.retryLevel = question.level;
          sp.tryAgain = [...sp.tryAgain, { seed: question.seed, level: question.level, dueAfter: 3 }];
          later.push(["retry", { skillId: PRACTICE_SKILL_ID, level: question.level }]);
        }
      }
      store.save(progress);
      for (const [event, payload] of later) emit(event, payload);
      return {
        correct,
        firstTry: correct && firstAttempt,
        mistakeId: correct ? null : mistakeId,
        hint,
        next,
        progress: { skillId: PRACTICE_SKILL_ID, level: sp.level, status: sp.status, recent: [...sp.recent] },
      };
    },

    on: (event, handler) => events.on(event, handler),

    summary,

    exportProgress() {
      return encode(progress);
    },

    importProgress(code) {
      let data;
      try { data = decode(code); } catch { data = null; }
      if (!data || !validateProgress(data).ok) throw new Error("That code doesn't look right. Check it and try again.");
      // Each profile in the code replaces that profile only; the others stay (D-035).
      progress = { ...progress, profiles: { ...progress.profiles, ...data.profiles } };
      store.save(progress);
    },

    problems() {
      return structuredClone(problems);
    },
  };
}
