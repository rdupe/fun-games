// Session 4's "done when" (docs/ROADMAP.md): a test can generate a question, answer it wrong three ways,
// and get nudge → hint → worked example with the right mistake each time.
// It plays like a game would: it only sees the public question, and picks choices by their label.

import { test } from "node:test";
import assert from "node:assert/strict";
import pack from "../pack.js";
import { buildQuestion, questionId, toPublic } from "../../../engine/questions.js";
import { diagnose } from "../../../engine/diagnose.js";
import { hintFor, afterMiss } from "../../../engine/hints.js";

const skill = pack.skills.find((s) => s.id === "fractions.equivalent");
const SEEDS = 200;

/** Which lesson mistake a wrong fraction shows, worked out from the numbers alone (LESSON.md). */
function mistakeShownBy(label, from) {
  const [n, d] = label.split("/").map(Number);
  if (d === from.d) return "changed-top-only"; // same pieces, more of them
  if (n === from.n) return "changed-bottom-only"; // smaller pieces, same count
  if (n - from.n === d - from.d) return "added-same-number"; // the same number added to both
  return "not a lesson mistake";
}

/** The words the lesson gives this mistake on this miss, with the player's own numbers filled in. */
function lessonWords(mistakeId, miss, question, response) {
  const wording = skill.mistakes[mistakeId][miss === 1 ? "nudge" : "hint"];
  return typeof wording === "function" ? wording(question, response) : wording;
}

/** Every order of three things. */
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

test(`${SEEDS} questions, each answered wrong three different ways in every order: nudge → hint → worked example`, () => {
  for (let seed = 0; seed < SEEDS; seed++) {
    const question = buildQuestion(skill, 3, seed, questionId(seed));
    const seen = toPublic(question); // what a game gets: no answer, no mistake names
    const from = question.data.from;
    const wrong = seen.choices.filter((c) => mistakeShownBy(c.label, from) !== "not a lesson mistake");
    assert.equal(wrong.length, 3, `seed ${seed}: three wrong choices, one per lesson mistake`);

    for (const order of ORDERS) {
      const where = `seed ${seed} (${seen.prompt}), order ${order.join("")}`;
      order.forEach((pick, i) => {
        const miss = i + 1;
        const choice = wrong[pick];
        const expected = mistakeShownBy(choice.label, from);
        const result = diagnose(skill, question, choice.id);
        assert.deepEqual(result, { correct: false, mistakeId: expected }, `${where}: picked ${choice.label}`);

        const hint = hintFor(skill, question, miss, result.mistakeId, choice.id);
        if (miss === 1) assert.deepEqual([hint.kind, hint.text], ["nudge", lessonWords(expected, 1, question, choice.id)], where);
        if (miss === 2) assert.deepEqual([hint.kind, hint.text], ["hint", lessonWords(expected, 2, question, choice.id)], where);
        if (miss === 3) {
          assert.equal(hint.kind, "worked", where);
          assert.deepEqual(hint.steps, skill.workedExample(question), where);
        }
        assert.equal(afterMiss(miss), miss < 3 ? "same-question" : "retry-similar", where);
      });
    }
  }
});

test("one question, played out in words", () => {
  const question = buildQuestion(skill, 3, 7, questionId(1));
  const seen = toPublic(question);
  const ladder = seen.choices
    .filter((c) => mistakeShownBy(c.label, question.data.from) !== "not a lesson mistake")
    .map((c, i) => {
      const { mistakeId } = diagnose(skill, question, c.id);
      const hint = hintFor(skill, question, i + 1, mistakeId, c.id);
      return `${hint.kind} (${mistakeId})`;
    });
  assert.equal(ladder.length, 3);
  assert.match(ladder[0], /^nudge \(/);
  assert.match(ladder[1], /^hint \(/);
  assert.match(ladder[2], /^worked \(/);
  assert.equal(new Set(ladder.map((l) => l.split(" ")[1])).size, 3, `three different mistakes: ${ladder.join(", ")}`);
});
