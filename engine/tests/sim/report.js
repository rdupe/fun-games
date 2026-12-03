// The table `npm run sim` prints: how each pretend player gets on with a skill pack.

import { runPlayer } from "./run.js";
import { alwaysRight, alwaysWrong, mistakeMaker, coinFlip, learner } from "./players.js";

/** @typedef {import("../../types.js").SkillPack} SkillPack */
/** @typedef {import("./players.js").Player} Player */
/** @typedef {import("./run.js").Played} Played */

/** The players in the report, in order. Each call makes a fresh player. @type {(() => Player)[]} */
export const PLAYERS = [
  alwaysRight,
  alwaysWrong,
  () => mistakeMaker("compared-tops-only"),
  () => coinFlip(0.5),
  () => coinFlip(0.8),
  () => learner(),
];

/** @param {string} text */
const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** The question number when this first happened to this skill, or "-". @param {Played[]} log @param {string} skillId @param {(e: any) => boolean} test */
function firstTime(log, skillId, test) {
  const q = log.find((p) => p.events.some((e) => e.skillId === skillId && test(e)));
  return q ? String(q.n) : "-";
}

/** @param {(string | number)[]} cells @param {number[]} widths */
function row(cells, widths) {
  return "  " + cells.map((c, i) => (i === 0 ? String(c).padEnd(widths[i]) : String(c).padStart(widths[i]))).join("  ");
}

/**
 * The whole report, as text.
 * @param {{ pack: SkillPack, questions: number, seed: number }} options
 */
export function simReport({ pack, questions, seed }) {
  const labels = Object.fromEntries(pack.skills.flatMap((s) => Object.entries(s.mistakes).map(([id, m]) => [id, m.label])));
  const widths = [22, 8, 8, 9, 12, 13];
  const lines = [
    `Arcade simulation: ${questions} questions per player, seed ${seed}. The same seed always plays the same games.`,
    "Level 2, Level 3 and Mastered show the question number when the player first got there.",
  ];

  for (const make of PLAYERS) {
    const player = make();
    const { log, progress } = runPlayer({ pack, player, questions, seed });
    lines.push("", capital(player.name), row(["Skill", "Level 2", "Level 3", "Mastered", "Ended at", "Stepped down"], widths));
    for (const skill of pack.skills) {
      const state = progress[skill.id];
      const ended = !state ? "not started" : state.status === "mastered" ? "mastered" : `level ${state.level}`;
      const downs = log.flatMap((p) => p.events).filter((e) => e.name === "levelDown" && e.skillId === skill.id).length;
      lines.push(row([
        skill.title,
        firstTime(log, skill.id, (e) => e.name === "levelUp" && e.to === 2),
        firstTime(log, skill.id, (e) => e.name === "levelUp" && e.to === 3),
        firstTime(log, skill.id, (e) => e.name === "mastered"),
        ended,
        `${downs} ${downs === 1 ? "time" : "times"}`,
      ], widths));
    }
    const count = (/** @type {string} */ source) => log.filter((p) => p.source === source).length;
    lines.push(`  Right first try: ${log.filter((p) => p.firstTry).length} of ${log.length} questions.`);
    lines.push(`  Try-again questions: ${count("try-again")}. Retries after a worked example: ${count("retry")}. Review: ${count("review")}.`);

    const seen = new Map();
    for (const p of log) for (const a of p.answers) if (a.mistakeId) seen.set(a.mistakeId, (seen.get(a.mistakeId) ?? 0) + 1);
    if (seen.size === 0) lines.push("  Mistakes seen: none");
    else {
      lines.push("  Mistakes seen:");
      for (const [id, n] of [...seen].sort((a, b) => b[1] - a[1])) lines.push(`    ${String(n).padStart(4)} × ${labels[id] ?? id}`);
    }
  }
  return lines.join("\n");
}
