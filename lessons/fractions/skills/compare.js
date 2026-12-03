// Comparing fractions (LESSON.md levels C1–C3). Method:
//   1. Same bottom number? Compare the tops.
//   2. Same top number? The one with the smaller pieces (the bigger bottom number) is smaller.
//   3. Otherwise, make the pieces the same size first (or compare each fraction to 1/2).
// Every question shows the two fractions plus "They're the same", so the engine can spot gap-thinking.
// C1 and C2 draw the two fractions as bars (D-044): the answer and the response are "first", "second" or "same".
// At C3 about 1 question in 6 really is a matching pair, and about 1 in 6 is a "one piece away from
// a whole" pair like 3/4 and 5/6. Worked examples never go past twelfths and never cross-multiply.

import { compare, gcd, scale, toText } from "../../../engine/lib/fractions.js";
import { onePiece, pieceName } from "./names.js";

/** @typedef {import("../../../engine/types.js").Skill} Skill */
/** @typedef {import("../../../engine/types.js").Question} Question */
/** @typedef {{ n: number, d: number }} Fraction */
/** @typedef {[Fraction, Fraction]} Pair */

const SAME = "same";
const HALF = { n: 1, d: 2 };
const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];

/** @param {number} a @param {number} b */
const lcm = (a, b) => (a * b) / gcd(a, b);
/** @param {string} text */
const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** @param {Fraction} f */
const oneAway = (f) => f.n === f.d - 1;

/** Every proper fraction from halves to twelfths. */
const FRACTIONS = DENOMINATORS.flatMap((d) => Array.from({ length: d - 1 }, (_, i) => ({ n: i + 1, d })));

/** Every pair of different fractions that passes the test. @param {(a: Fraction, b: Fraction) => boolean} test */
function pairs(test) {
  /** @type {Pair[]} */
  const found = [];
  FRACTIONS.forEach((a, i) => FRACTIONS.slice(i + 1).forEach((b) => test(a, b) && found.push([a, b])));
  return found;
}

/** C1: same bottom number. */
const SAME_BOTTOM = pairs((a, b) => a.d === b.d);
/** C2: same top number, unit fractions (most of the time) or more than one piece. */
const UNIT = pairs((a, b) => a.n === 1 && b.n === 1);
const SAME_TOP = pairs((a, b) => a.n === b.n && a.n > 1);
/** C3: different pieces that can be cut to the same size, twelfths or bigger. */
const DIFFERENT = pairs((a, b) => a.d !== b.d && a.n !== b.n && lcm(a.d, b.d) <= 12);
const MATCHING = DIFFERENT.filter(([a, b]) => compare(a, b) === 0);
const ONE_AWAY = DIFFERENT.filter(([a, b]) => oneAway(a) && oneAway(b));
const OTHER = DIFFERENT.filter((p) => !MATCHING.includes(p) && !ONE_AWAY.includes(p));

/** The two fractions in the order the question shows them. @param {Question} q */
function shown(q) {
  return /** @type {{ first: Fraction, second: Fraction }} */ (q.data);
}

/** [bigger, smaller]. For a matching pair, the order shown. @param {Fraction} a @param {Fraction} b */
function bySize(a, b) {
  return compare(a, b) < 0 ? [b, a] : [a, b];
}

/** The mistake in picking `picked` when `other` is the other fraction, or null. @param {Fraction} picked @param {Fraction} other */
function mistakeInPicking(picked, other) {
  if (compare(picked, other) > 0 || picked.d === other.d) return null;
  if (picked.n > other.n) return "compared-tops-only";
  if (picked.d > other.d) return "bigger-bottom-is-bigger";
  return null;
}

/** The fraction the player picked and the other one, or null if they didn't pick a fraction. @param {Question} q @param {unknown} response */
function picking(q, response) {
  const { first, second } = shown(q);
  if (q.widget === "fraction-bar") {
    if (response === "first") return { picked: first, other: second };
    if (response === "second") return { picked: second, other: first };
    return null;
  }
  const value = q.choices?.find((c) => c.id === response)?.value;
  if (!value || value === SAME) return null;
  const picked = /** @type {Fraction} */ (value);
  return { picked, other: compare(picked, first) === 0 && picked.d === first.d ? second : first };
}

/** The mistake in saying "They're the same" about these two fractions, or null. @param {Fraction} first @param {Fraction} second */
function sameMistakeFor(first, second) {
  return compare(first, second) !== 0 && oneAway(first) && oneAway(second) ? "gap-thinking" : null;
}

/** The pair cut into same-size pieces. @param {Fraction} a @param {Fraction} b */
function sameSize(a, b) {
  const size = lcm(a.d, b.d);
  return { size, a: scale(a, size / a.d), b: scale(b, size / b.d) };
}

/** @type {Skill} */
export const compareSkill = {
  id: "fractions.compare",
  title: "Comparing fractions",
  practises: "Deciding which of two fractions is bigger",
  curriculum: {
    code: "TODO", // B1.4 in LESSON.md, not yet confirmed on the official page (D-023)
    summary: "Decide which fraction is bigger, and put fractions in order, from halves to twelfths",
    url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics/grades/g5-math/strand-b/b1",
  },
  prerequisites: [],
  levels: [
    { level: 1, about: "same bottom number, with bars: compare the tops" },
    { level: 2, about: "same top number, mostly one piece each, with bars: more pieces, smaller pieces" },
    { level: 3, about: "different pieces: make them the same size first; sometimes they're the same" },
  ],
  widgets: ["fraction-bar", "multiple-choice"],

  generate(rng, level) {
    /** @type {Pair[]} */
    let pool = SAME_BOTTOM;
    if (level === 2) pool = rng.next() < 2 / 3 ? UNIT : SAME_TOP;
    if (level === 3) {
      const roll = rng.next();
      pool = roll < 1 / 6 ? MATCHING : roll < 2 / 6 ? ONE_AWAY : OTHER;
    }
    const [first, second] = rng.shuffle(rng.pick(pool));
    const [bigger] = bySize(first, second);
    const matching = compare(first, second) === 0;
    const prompt = `Which is bigger: ${toText(first)} or ${toText(second)}?`;
    if (level < 3) {
      const answer = matching ? SAME : bigger === first ? "first" : "second";
      return { skillId: "fractions.compare", level, widget: "fraction-bar", prompt, data: { mode: "compare", first, second }, answer };
    }
    return {
      skillId: "fractions.compare", level, widget: "multiple-choice",
      prompt,
      data: { first, second },
      answer: matching ? SAME : bigger,
      choices: [
        { id: "a", label: toText(first), value: first, mistakeId: mistakeInPicking(first, second) },
        { id: "b", label: toText(second), value: second, mistakeId: mistakeInPicking(second, first) },
        { id: "c", label: "They're the same", value: SAME, mistakeId: sameMistakeFor(first, second) },
      ],
    };
  },

  // The bars (C1, C2): "first", "second" or "same". Multiple choice (C3) uses the engine's checkChoice (D-024).
  check(question, response) {
    if (response === question.answer) return { correct: true, mistakeId: null };
    const { first, second } = shown(question);
    if (response === SAME) return { correct: false, mistakeId: sameMistakeFor(first, second) };
    const p = picking(question, response);
    return { correct: false, mistakeId: p ? mistakeInPicking(p.picked, p.other) : null };
  },

  mistakes: {
    "bigger-bottom-is-bigger": {
      label: "Thought a bigger denominator means a bigger fraction",
      nudge: (q, response) => {
        const p = picking(q, response);
        if (!p) return "";
        const { other, picked } = p;
        /** @param {number} n */
        const slices = (n) => `${n} ${n === 1 ? "slice" : "slices"} of a pizza`;
        if (other.n === picked.n) return `Would you rather have ${slices(other.n)} cut into ${other.d}, or into ${picked.d}?`;
        return `Would you rather have ${slices(other.n)} cut into ${other.d}, or ${slices(picked.n)} cut into ${picked.d}?`;
      },
      hint: (q, response) => {
        const p = picking(q, response);
        if (!p) return "";
        return `More pieces, smaller pieces. ${capital(pieceName(p.picked.d, 2))} are smaller than ${pieceName(p.other.d, 2)}, so ${toText(p.picked)} < ${toText(p.other)}.`;
      },
    },
    "compared-tops-only": {
      label: "Compared numerators when the pieces are different sizes",
      nudge: "Are the pieces the same size?",
      hint: (q, response) => {
        const p = picking(q, response);
        if (!p) return "";
        const { first, second } = shown(q);
        const cut = sameSize(first, second);
        const changes = [[first, cut.a], [second, cut.b]]
          .filter(([before, after]) => before.d !== after.d)
          .map(([before, after]) => `${toText(before)} = ${toText(after)}`);
        const halfway = compare(p.picked, HALF);
        const check = halfway !== 0 && halfway !== compare(p.other, HALF) ? `, or check: is ${toText(p.picked)} more or less than half?` : ".";
        return `Make the pieces the same size first (${changes.join(" and ")})${check}`;
      },
    },
    "gap-thinking": {
      label: "Thought fractions one piece away from a whole are equal",
      nudge: "Both are one piece away from a whole. Are those missing pieces the same size?",
      hint: (q) => {
        const { first, second } = shown(q);
        const [big, small] = bySize(first, second);
        return `${capital(onePiece(big.d))} is smaller than ${onePiece(small.d)}, so ${toText(big)} is closer to the whole. ${toText(big)} > ${toText(small)}.`;
      },
    },
  },

  genericHints: {
    nudge: "More pieces, smaller pieces.",
    hint: "Same size pieces before you compare.",
  },

  workedExample(question) {
    const { first, second } = shown(question);
    const [big, small] = bySize(first, second);
    const answer = `So ${toText(big)} > ${toText(small)}.`;
    if (first.d === second.d) {
      return [
        `The pieces are the same size (${pieceName(first.d, 2)}).`,
        `So compare the tops: ${big.n} is more than ${small.n}.`,
        answer,
      ];
    }
    if (first.n === second.n) {
      return [
        `Both fractions have ${first.n} ${first.n === 1 ? "piece" : "pieces"}, so look at the size of the pieces.`,
        `More pieces, smaller pieces: ${pieceName(big.d, 2)} are bigger than ${pieceName(small.d, 2)}.`,
        answer,
      ];
    }
    const cut = sameSize(first, second);
    const steps = [`The pieces aren't the same size (${pieceName(first.d, 2)} and ${pieceName(second.d, 2)}).`];
    for (const [before, after] of [[first, cut.a], [second, cut.b]]) {
      if (before.d !== after.d) steps.push(`Cut each ${pieceName(before.d, 1)} into ${after.d / before.d} → ${toText(before)} = ${toText(after)}.`);
    }
    const sizes = pieceName(cut.size, 2);
    if (compare(first, second) === 0) {
      steps.push(`Now compare ${sizes}: ${toText(cut.a)} and ${toText(cut.b)} are the same.`);
      steps.push(`So ${toText(first)} = ${toText(second)}. They're the same.`);
      return steps;
    }
    const [bigCut, smallCut] = compare(first, second) > 0 ? [cut.a, cut.b] : [cut.b, cut.a];
    steps.push(`Now compare ${sizes}: ${toText(bigCut)} is more than ${toText(smallCut)}.`, answer);
    return steps;
  },
};
