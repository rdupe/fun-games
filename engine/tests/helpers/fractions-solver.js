// Works out right and wrong responses to the fractions pack's questions, using only what a game sees
// (the public question's data and choice labels). The real engine's contract exam uses it.

import { compare, parseFraction, sameAmount, toText } from "../../lib/fractions.js";

/**
 * @param {import("../../types.js").PublicQuestion} q
 * @returns {{ right: unknown, wrong: unknown }}
 */
export function solveFractions(q) {
  const data = /** @type {any} */ (q.data);
  if (q.widget === "fraction-bar" && data.mode === "shade") {
    const n = (data.reference.n * data.parts) / data.reference.d;
    return { right: { n, d: data.parts }, wrong: { n: n === data.parts ? n - 1 : n + 1, d: data.parts } };
  }
  if (q.widget === "fraction-bar") {
    const order = compare(data.first, data.second);
    const right = order === 0 ? "same" : order > 0 ? "first" : "second";
    return { right, wrong: right === "first" ? "second" : "first" };
  }
  if (q.skillId === "fractions.equivalent" && q.widget === "number-entry") {
    const top = (data.from.n * data.to) / data.from.d;
    return { right: String(top), wrong: String(top + 1) };
  }
  let rightLabel;
  if (q.skillId === "fractions.equivalent") {
    rightLabel = q.choices.find((c) => sameAmount(/** @type {any} */ (parseFraction(c.label)), data.from))?.label;
  } else {
    const order = compare(data.first, data.second);
    rightLabel = order === 0 ? "They're the same" : toText(order > 0 ? data.first : data.second);
  }
  const right = q.choices.find((c) => c.label === rightLabel);
  const wrong = q.choices.find((c) => c.label !== rightLabel);
  if (!right || !wrong) throw new Error(`The solver can't answer: ${q.prompt}`);
  return { right: right.id, wrong: wrong.id };
}
