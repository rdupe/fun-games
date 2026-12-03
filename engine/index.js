// The real engine: createEngine() joins the parts from sessions 4–6 behind exactly the API in
// CONTRACTS.md section 4. A game only ever talks to this, and only ever gets public questions.
//   scheduler.js chooses → questions.js builds → diagnose.js checks → hints.js helps
//   → mastery.js judges → round.js counts → events.js announces → store.js saves (after every answer)

import { createRng } from "./rng.js";
import { validatePack } from "./validate.js";
import { isNickname } from "./lib/check.js";
import { buildQuestion, questionId, toPublic } from "./questions.js";
import { diagnose } from "./diagnose.js";
import { hintFor, afterMiss } from "./hints.js";
import { fourOfFive as mastery } from "./mastery.js";
import { chooseNext, afterServing, addTryAgain } from "./scheduler.js";
import { createRound } from "./round.js";
import { createEvents } from "./events.js";
import { loadProgress, encodeProgress, importInto } from "./store.js";
import { memoryStore } from "./adapters/memory.js";

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./types.js").SkillPack} SkillPack */
/** @typedef {import("./types.js").Question} Question */
/** @typedef {import("./types.js").Problem} Problem */
/** @typedef {import("./types.js").SkillProgress} SkillProgress */
/** @typedef {import("./types.js").AnswerResult} AnswerResult */

/** Today's date as "YYYY-MM-DD" (the player's local date). @param {number} time */
function dateOf(time) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Every problem with the packs, or [] if they're fine. @param {unknown} packs */
function packProblems(packs) {
  if (!Array.isArray(packs) || packs.length === 0) return ["createEngine needs packs: a list with at least one skill pack."];
  const problems = packs.flatMap((pack, i) => validatePack(pack).errors.map((e) => `pack ${pack?.id ?? i + 1}: ${e}`));
  if (problems.length > 0) return problems;
  const skills = /** @type {SkillPack[]} */ (packs).flatMap((p) => p.skills);
  const ids = skills.map((s) => s.id);
  ids.forEach((id, i) => { if (ids.indexOf(id) !== i) problems.push(`the skill "${id}" is in more than one pack`); });
  for (const s of skills) {
    for (const p of s.prerequisites) if (!ids.includes(p)) problems.push(`"${s.id}" needs "${p}", which isn't in any of these packs`);
  }
  return problems;
}

/** @param {import("./types.js").EngineOptions} options @returns {import("./types.js").EngineAPI} */
export function createEngine({ packs, store = memoryStore(), seed, now = Date.now } = /** @type {any} */ ({})) {
  const problemsWithPacks = packProblems(packs);
  if (problemsWithPacks.length > 0) throw new Error(`These skill packs have problems:\n- ${problemsWithPacks.join("\n- ")}`);
  const skills = packs.flatMap((p) => p.skills);
  const rng = createRng(typeof seed === "number" ? seed : now());

  /** @type {Problem[]} */
  const problems = [...(store.problems ?? [])];
  const loaded = loadProgress(store);
  let progress = loaded.progress;
  problems.push(...loaded.problems);
  let saveFailed = false;

  const events = createEvents((event, error) => {
    const message = `A "${event}" listener crashed: ${error instanceof Error ? error.message : String(error)}`;
    problems.push({ kind: "listener-error", message });
    console.error(message, error);
  });

  /** @type {null | { profile: string, focus: string, tally: ReturnType<typeof createRound>, ended: boolean, retry: { skillId: string, level: number } | null, last: { skillId: string, level: number, seed: number } | null }} */
  let round = null;
  /** @type {Map<string, { question: Question, skill: Skill, misses: number, mistakeIds: string[], finished: boolean }>} */
  const asked = new Map();
  let counter = 0;

  /** This round's player's skills, created if new. */
  function playerSkills() {
    const profile = (progress.profiles[/** @type {NonNullable<typeof round>} */ (round).profile] ??= { skills: {} });
    return profile.skills;
  }

  function save() {
    try {
      store.save(progress);
    } catch (error) {
      if (!saveFailed) {
        const message = `Progress couldn't be saved (${error instanceof Error ? error.message : String(error)}). It's kept until the page is closed.`;
        problems.push({ kind: "storage-unavailable", message });
      }
      saveFailed = true;
    }
  }

  function summary() {
    return round ? round.tally.summary(skills) : { greatAt: [], practiseNext: [], questions: 0, firstTryCorrect: 0 };
  }

  return {
    start({ profile, skillId, roundLength = 10 }) {
      if (!isNickname(profile)) throw new Error(`"${profile}" can't be a nickname. Use 1 to 20 letters, numbers or spaces.`);
      if (!skills.some((s) => s.id === skillId)) throw new Error(`There's no skill "${skillId}" in the packs given to createEngine.`);
      if (!Number.isInteger(roundLength) || roundLength < 1) throw new Error(`roundLength must be a whole number of questions, 1 or more, but got ${roundLength}.`);
      round = { profile, focus: skillId, tally: createRound({ roundLength }), ended: false, retry: null, last: null };
    },

    next() {
      if (!round) throw new Error("Call engine.start() first.");
      if (round.tally.isOver()) {
        if (!round.ended) {
          round.ended = true;
          events.emit("roundEnd", { summary: summary() });
        }
        return null;
      }
      const mine = playerSkills();
      const choice = chooseNext({ skills, progress: mine, rng, retry: round.retry, last: round.last, focus: round.focus });
      if (!choice) throw new Error("The engine couldn't find a question to ask. This is a bug in the engine.");
      Object.assign(mine, afterServing(mine, choice));
      const skill = /** @type {Skill} */ (skills.find((s) => s.id === choice.skillId));
      const question = buildQuestion(skill, choice.level, choice.seed, questionId(++counter));
      asked.set(question.id, { question, skill, misses: 0, mistakeIds: [], finished: false });
      round.retry = null;
      round.last = { skillId: skill.id, level: choice.level, seed: choice.seed };
      round.tally.served(skill.id);
      const pub = toPublic(question);
      events.emit("question", { question: pub });
      return pub;
    },

    answer(id, response) {
      if (!round) throw new Error("Call engine.start() first.");
      const entry = asked.get(id);
      if (!entry) throw new Error(`There is no question with the id "${id}".`);
      if (entry.finished) throw new Error(`Question "${id}" is finished. Call engine.next() for the next one.`);
      const { question, skill } = entry;
      const firstAttempt = entry.misses === 0;
      const { correct, mistakeId } = diagnose(skill, question, response);
      /** @type {[string, object][]} */
      const announce = [];

      let hint = null;
      /** @type {AnswerResult["next"]} */
      let next = "next-question";
      if (correct) {
        announce.push(["correct", { questionId: id, firstTry: firstAttempt }]);
      } else {
        entry.misses += 1;
        if (mistakeId) entry.mistakeIds.push(mistakeId);
        hint = hintFor(skill, question, entry.misses, mistakeId, response);
        next = afterMiss(entry.misses) === "retry-similar" ? "retry-similar" : "same-question";
        announce.push(["wrong", { questionId: id, mistakeId }], ["hint", { questionId: id, hint }]);
      }

      const mine = playerSkills();
      /** @type {SkillProgress} */
      let state = { ...(mine[skill.id] ?? mastery.start()), lastPlayed: dateOf(now()) };
      if (correct || next === "retry-similar") {
        entry.finished = true;
        const firstTry = correct && firstAttempt;
        const recorded = mastery.record(state, { firstTry, mistakeIds: entry.mistakeIds }, skill);
        state = firstTry ? recorded.state : addTryAgain(recorded.state, { seed: question.seed, level: question.level });
        round.tally.finished(skill.id, { firstTry, mistakeIds: entry.mistakeIds, events: recorded.events });
        for (const e of recorded.events) {
          const { name, ...payload } = e;
          announce.push([name, payload]);
        }
        if (!correct) {
          round.retry = { skillId: skill.id, level: state.level };
          announce.push(["retry", { ...round.retry }]);
        }
      }
      mine[skill.id] = state;
      save();
      for (const [event, payload] of announce) events.emit(event, payload);

      return {
        correct,
        firstTry: correct && firstAttempt,
        mistakeId: correct ? null : mistakeId,
        hint,
        next,
        progress: { skillId: skill.id, level: state.level, status: state.status, recent: [...state.recent] },
      };
    },

    on: (event, handler) => events.on(event, handler),

    summary,

    exportProgress() {
      return encodeProgress(progress);
    },

    importProgress(code) {
      progress = importInto(progress, code);
      save();
    },

    problems() {
      return structuredClone(problems);
    },
  };
}
