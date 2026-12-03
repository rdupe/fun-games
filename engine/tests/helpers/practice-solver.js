// Works out right and wrong responses to the stub's practice questions, using only what a game sees
// (the public question's prompt and data). The contract exam uses it, so no engine needs a back door.

/**
 * @param {import("../../types.js").PublicQuestion} q
 * @returns {{ right: string | number, wrong: string | number }}
 */
export function solvePractice(q) {
  const data = /** @type {Record<string, number | string>} */ (q.data);
  if (q.widget === "multiple-choice") {
    const label = `${data.shaded}/${data.parts}`;
    const right = q.choices.find((c) => c.label === label);
    const wrong = q.choices.find((c) => c.label !== label);
    return { right: right.id, wrong: wrong.id };
  }
  const answer = data.kind === "parts" ? Number(data.parts) : (Number(data.top) * Number(data.whole)) / Number(data.parts);
  return { right: answer, wrong: answer + 1 };
}
