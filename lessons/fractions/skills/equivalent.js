// Equivalent fractions (LESSON.md levels E1–E3). Method: cut every piece into the same number of
// smaller pieces; the shaded amount doesn't change, so the top and bottom are both multiplied by that number.
// Mistakes, hints and the worked example follow LESSON.md; fill-ins (D-025) use the player's own numbers.
// E1 is shaded on the fraction bar (D-044): the answer and the response are { n, d }.

import { toText } from "../../../engine/lib/fractions.js";
import { pieceName } from "./names.js";

/** @typedef {import("../../../engine/types.js").Skill} Skill */
/** @typedef {import("../../../engine/types.js").Question} Question */
/** @typedef {{ n: number, d: number }} Fraction */

/** [starting bottom number, new bottom number] for each level. Level 3 uses all of them. */
const PAIRS = /** @type {Record<number, [number, number][]>} */ ({
  1: [[2, 4], [2, 8], [4, 8]], // halves, quarters and eighths
  2: [[3, 6], [3, 12], [6, 12], [5, 10]], // thirds, sixths, twelfths; fifths and tenths
});
PAIRS[3] = [...PAIRS[1], ...PAIRS[2]];

/** The fraction we start from, and the matching fraction with the new bottom number. @param {Question} q */
function parts(q) {
  const from = /** @type {Fraction} */ (q.data.from);
  const target = /** @type {Fraction} */ (typeof q.answer === "object" ? q.answer : { n: q.answer, d: q.data.to });
  return { from, target, k: target.d / from.d };
}

/** The fraction the player gave, or null if it can't be read. @param {Question} q @param {unknown} response */
function theirs(q, response) {
  if (q.widget === "multiple-choice") return q.choices?.find((c) => c.id === response)?.value ?? null;
  const top = topOf(q, response);
  return top === null ? null : { n: top, d: /** @type {number} */ (q.data.to) };
}

/**
 * The top number the player gave: the parts they shaded on the bar, or the number they typed. Null if unreadable.
 * @param {Question} q @param {unknown} response
 * @returns {number | null}
 */
function topOf(q, response) {
  if (q.widget === "fraction-bar") {
    const r = /** @type {any} */ (response);
    return r && Number.isInteger(r.n) && r.d === q.data.to && r.n >= 0 && r.n <= r.d ? r.n : null;
  }
  const typed = String(response ?? "").trim();
  return /^\d+$/.test(typed) ? Number(typed) : null;
}

/** @type {Skill} */
export const equivalent = {
  id: "fractions.equivalent",
  title: "Equivalent fractions",
  practises: "Making and spotting fractions that show the same amount",
  curriculum: {
    code: "TODO", // B1.3 in LESSON.md, not yet confirmed on the official page (D-023)
    summary: "Show the same amount as different fractions, from halves to twelfths, including fractions bigger than 1",
    url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics/grades/g5-math/strand-b/b1",
  },
  prerequisites: [],
  levels: [
    { level: 1, about: "halves, quarters and eighths: shade the bar to match" },
    { level: 2, about: "thirds, sixths, twelfths, fifths and tenths: type the missing top number" },
    { level: 3, about: "pick the fraction that shows the same amount" },
  ],
  widgets: ["fraction-bar", "number-entry", "multiple-choice"],

  generate(rng, level) {
    const [d, newD] = rng.pick(PAIRS[level]);
    const n = rng.int(1, d - 1);
    const k = newD / d;
    const from = { n, d };
    if (level === 1) {
      return {
        skillId: "fractions.equivalent", level, widget: "fraction-bar",
        prompt: `Shade the bar to show the same amount as ${n}/${d}.`,
        data: { mode: "shade", parts: newD, reference: from, from, to: newD }, answer: { n: n * k, d: newD },
      };
    }
    if (level === 2) {
      return {
        skillId: "fractions.equivalent", level, widget: "number-entry",
        prompt: `Fill in the missing top number: ${n}/${d} = ?/${newD}`,
        data: { from, to: newD }, answer: n * k,
      };
    }
    const right = { n: n * k, d: newD };
    const options = rng.shuffle([
      { value: right, mistakeId: null },
      { value: { n, d: newD }, mistakeId: "changed-bottom-only" },
      { value: { n: n * k, d }, mistakeId: "changed-top-only" },
      { value: { n: n + 1, d: d + 1 }, mistakeId: "added-same-number" },
    ]);
    return {
      skillId: "fractions.equivalent", level, widget: "multiple-choice",
      prompt: `Which fraction shows the same amount as ${n}/${d}?`,
      data: { from }, answer: right,
      choices: options.map((o, i) => ({ id: "abcd"[i], label: toText(o.value), ...o })),
    };
  },

  // Typed answers and shaded bars; multiple choice uses the engine's checkChoice (D-024).
  check(question, response) {
    const value = topOf(question, response);
    if (value === null) return { correct: false, mistakeId: null };
    const { from, to } = /** @type {{ from: Fraction, to: number }} */ (question.data);
    if (value === parts(question).target.n) return { correct: true, mistakeId: null };
    if (value === from.n) return { correct: false, mistakeId: "changed-bottom-only" };
    if (value === from.n + (to - from.d)) return { correct: false, mistakeId: "added-same-number" };
    return { correct: false, mistakeId: null };
  },

  mistakes: {
    "added-same-number": {
      label: "Added the same number to the top and bottom",
      nudge: (q, response) => {
        const mine = theirs(q, response);
        return mine ? `Equal fractions show the same amount. Does ${toText(mine)} cover the same part of the bar as ${toText(parts(q).from)}?` : "";
      },
      hint: "Cut every piece into the same number of smaller pieces. The top and bottom both get multiplied by that number.",
    },
    "changed-bottom-only": {
      label: "Changed only the denominator",
      nudge: "Smaller pieces means you need more of them to cover the same amount.",
      hint: (q) => {
        const { from, target, k } = parts(q);
        return `Each ${pieceName(from.d, 1)} splits into ${k} ${pieceName(target.d, k)}, so ${from.n} ${pieceName(from.d, from.n)} = ${target.n} ${pieceName(target.d, target.n)}: ${toText(from)} = ${toText(target)}.`;
      },
    },
    "changed-top-only": {
      label: "Changed only the numerator",
      nudge: (q, response) => {
        const mine = theirs(q, response);
        if (!mine) return "";
        const from = toText(parts(q).from);
        if (mine.n === mine.d) return `${toText(mine)} is the whole bar. Is that the same as ${from}?`;
        if (mine.n > mine.d) return `${toText(mine)} is more than the whole bar. Is that the same as ${from}?`;
        return `Is ${toText(mine)} the same amount as ${from}?`;
      },
      hint: "Whatever you do to the bottom, do to the top.",
    },
  },

  genericHints: {
    nudge: "Equal fractions show the same amount of the bar.",
    hint: "Cut every piece into the same number of smaller pieces. Do the same to the top and the bottom.",
  },

  workedExample(question) {
    const { from, target, k } = parts(question);
    return [
      `${toText(from)}: the bar is cut into ${from.d} equal pieces, and ${from.n} ${from.n === 1 ? "is" : "are"} shaded.`,
      `To get ${target.d} pieces, cut every piece into ${k}. Now the bar has ${from.d} × ${k} = ${target.d} pieces.`,
      `The shaded part doesn't change, but each shaded piece is now ${k} smaller pieces: ${from.n} × ${k} = ${target.n}.`,
      `So ${toText(from)} = ${toText(target)}.`,
    ];
  },
};
