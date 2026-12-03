// Mastery v1, the "four-of-five" model (D-007, D-029, D-030). Each finished question counts once,
// by its first answer:
//   - 4 of the last 5 first tries right → up a level (past the top level → mastered)
//   - 2 first-try misses in a row → down a level (never below level 1)
//   - a level change starts a fresh list of results
//   - mastered skills keep a list too: 2 review misses in a row → back to "learning" at the top level, quietly
// Every named mistake is counted, for the parent view. The rest of the engine only uses the
// MasteryModel interface in engine/types.js, so another model (BKT) can replace this one.

/** @typedef {import("./types.js").MasteryModel} MasteryModel */
/** @typedef {import("./types.js").MasteryEvent} MasteryEvent */
/** @typedef {import("./types.js").SkillProgress} SkillProgress */

const WINDOW = 5;
const TO_MOVE_UP = 4;
const MISSES_TO_STEP_DOWN = 2;

/** Did the last `count` results all miss? @param {boolean[]} recent @param {number} count */
function missedInARow(recent, count) {
  return recent.length >= count && recent.slice(-count).every((r) => r === false);
}

/** @type {MasteryModel} */
export const fourOfFive = {
  id: "four-of-five",

  start() {
    return { level: 1, status: "new", recent: [], tryAgain: [], mistakes: {}, lastPlayed: null };
  },

  record(state, outcome, skill) {
    const mistakes = { ...state.mistakes };
    for (const id of outcome.mistakeIds ?? []) mistakes[id] = (mistakes[id] ?? 0) + 1;
    /** @type {SkillProgress} */
    const next = {
      ...state,
      status: state.status === "new" ? "learning" : state.status,
      recent: [...state.recent, outcome.firstTry === true].slice(-WINDOW),
      tryAgain: state.tryAgain.map((item) => ({ ...item })),
      mistakes,
    };
    /** @type {MasteryEvent[]} */
    const events = [];
    const top = Math.max(...skill.levels.map((l) => l.level));

    if (next.status === "mastered") {
      if (missedInARow(next.recent, MISSES_TO_STEP_DOWN)) Object.assign(next, { status: "learning", level: top, recent: [] });
      return { state: next, events };
    }
    if (next.recent.filter(Boolean).length >= TO_MOVE_UP) {
      if (next.level >= top) {
        Object.assign(next, { status: "mastered", level: top, recent: [] });
        events.push({ name: "mastered", skillId: skill.id });
      } else {
        events.push({ name: "levelUp", skillId: skill.id, from: next.level, to: next.level + 1 });
        Object.assign(next, { level: next.level + 1, recent: [] });
      }
    } else if (missedInARow(next.recent, MISSES_TO_STEP_DOWN) && next.level > 1) {
      events.push({ name: "levelDown", skillId: skill.id, from: next.level, to: next.level - 1 });
      Object.assign(next, { level: next.level - 1, recent: [] });
    }
    return { state: next, events };
  },
};
