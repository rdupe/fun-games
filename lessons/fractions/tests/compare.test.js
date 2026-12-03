import { test } from "node:test";
import assert from "node:assert/strict";
import pack from "../pack.js";
import { createRng } from "../../../engine/rng.js";
import { validatePack } from "../../../engine/validate.js";
import { diagnose } from "../../../engine/diagnose.js";
import { hintFor } from "../../../engine/hints.js";
import { compare, toText } from "../../../engine/lib/fractions.js";

const skill = pack.skills.find((s) => s.id === "fractions.compare");
const SEEDS = 1000;
const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12];

/** Every nudge and hint the player could see for this answer must be real, finished text. */
function assertHintsReadable(question, response, mistakeId, where) {
  for (const miss of [1, 2]) {
    const { text } = hintFor(skill, question, miss, mistakeId, response);
    assert.ok(text.length > 0 && !/undefined|NaN|null|\[object/.test(text), `${where}, miss ${miss}: "${text}"`);
  }
}

/** The mistake a wrong pick should show, worked out a different way from the skill. */
function expectedMistake(q, choice) {
  const { first, second } = q.data;
  if (choice.value === "same") return first.n === first.d - 1 && second.n === second.d - 1 && compare(first, second) !== 0 ? "gap-thinking" : null;
  const other = choice.id === "a" ? second : first;
  const picked = choice.value;
  if (picked.d === other.d) return null; // picked the smaller one with the same pieces
  if (picked.n > other.n) return "compared-tops-only"; // bigger top, but the pieces are smaller
  if (picked.d > other.d) return "bigger-bottom-is-bigger";
  return null;
}

test("the compare skill is in the pack and follows the contract", () => {
  assert.deepEqual(validatePack(pack), { ok: true, errors: [] });
  assert.ok(skill, "fractions.compare is in the pack");
  assert.equal(skill.curriculum.code, "TODO", "codes stay TODO until confirmed (D-023)");
});

for (const level of [1, 2, 3]) {
  test(`level ${level}, ${SEEDS} seeds: the right choice is really the bigger one, and wrong picks are named`, () => {
    const kinds = { matching: 0, oneAway: 0 };
    for (let seed = 0; seed < SEEDS; seed++) {
      const q = skill.generate(createRng(seed), level);
      const { first, second } = q.data;
      const where = `seed ${seed}: ${q.prompt}`;
      assert.equal(q.widget, "multiple-choice", where);
      for (const f of [first, second]) assert.ok(DENOMINATORS.includes(f.d) && f.n >= 1 && f.n < f.d, where);
      assert.ok(first.n !== second.n || first.d !== second.d, `${where}: two different fractions`);
      assert.deepEqual(q.choices.map((c) => c.label), [toText(first), toText(second), "They're the same"], where);

      if (level === 1) assert.equal(first.d, second.d, `${where}: same bottom number`);
      if (level === 2) assert.equal(first.n, second.n, `${where}: same top number`);
      if (level === 3) assert.ok(first.d !== second.d && first.n !== second.n, `${where}: different pieces`);

      // The answer, worked out independently: "same", or the bigger fraction.
      const order = compare(first, second);
      assert.deepEqual(q.answer, order === 0 ? "same" : order > 0 ? first : second, where);
      if (order === 0) kinds.matching++;
      if (order !== 0 && first.n === first.d - 1 && second.n === second.d - 1) kinds.oneAway++;

      for (const c of q.choices) {
        const result = diagnose(skill, q, c.id);
        if (result.correct) {
          assert.deepEqual(c.value, q.answer, where);
          continue;
        }
        assert.equal(result.mistakeId, expectedMistake(q, c), `${where}: picked ${c.label}`);
        assertHintsReadable(q, c.id, result.mistakeId, `${where}: picked ${c.label}`);
      }
      const steps = skill.workedExample(q);
      const last = order === 0 ? `So ${toText(first)} = ${toText(second)}. They're the same.` : `So ${toText(q.answer)} > ${toText(order > 0 ? second : first)}.`;
      assert.equal(steps.at(-1), last, where);
      for (const step of steps) assert.ok(!/undefined|NaN|null|\[object/.test(step), `${where}: "${step}"`);
    }
    if (level < 3) assert.deepEqual(kinds, { matching: 0, oneAway: 0 }, "matching pairs only appear at level 3");
    if (level === 3) {
      // About 1 in 6 each (LESSON.md); allow plenty of room for chance.
      assert.ok(kinds.matching > 120 && kinds.matching < 220, `matching pairs: ${kinds.matching} of ${SEEDS}`);
      assert.ok(kinds.oneAway > 120 && kinds.oneAway < 220, `one-away pairs: ${kinds.oneAway} of ${SEEDS}`);
    }
  });
}

/** The real generated question that shows this exact pair, so its choices and mistakes are the real ones. */
function lessonQuestion(first, second) {
  for (let seed = 0; seed < 20000; seed++) {
    for (const level of [1, 2, 3]) {
      const q = skill.generate(createRng(seed), level);
      if (toText(q.data.first) === toText(first) && toText(q.data.second) === toText(second)) return q;
    }
  }
  throw new Error(`no seed makes ${toText(first)} or ${toText(second)}`);
}

test("with the lesson's own example numbers, the fill-ins say exactly what the lesson says", () => {
  const unit = lessonQuestion({ n: 1, d: 4 }, { n: 1, d: 8 });
  const eighth = unit.choices.find((c) => c.label === "1/8");
  assert.equal(diagnose(skill, unit, eighth.id).mistakeId, "bigger-bottom-is-bigger");
  assert.equal(hintFor(skill, unit, 1, "bigger-bottom-is-bigger", eighth.id).text, "Would you rather have 1 slice of a pizza cut into 4, or into 8?");
  assert.equal(hintFor(skill, unit, 2, "bigger-bottom-is-bigger", eighth.id).text, "More pieces, smaller pieces. Eighths are smaller than quarters, so 1/8 < 1/4.");

  const tops = lessonQuestion({ n: 2, d: 8 }, { n: 1, d: 2 });
  const twoEighths = tops.choices.find((c) => c.label === "2/8");
  assert.equal(diagnose(skill, tops, twoEighths.id).mistakeId, "compared-tops-only");
  assert.equal(hintFor(skill, tops, 1, "compared-tops-only", twoEighths.id).text, "Are the pieces the same size?");
  assert.equal(
    hintFor(skill, tops, 2, "compared-tops-only", twoEighths.id).text,
    "Make the pieces the same size first (1/2 = 4/8), or check: is 2/8 more or less than half?",
  );

  const gap = lessonQuestion({ n: 3, d: 4 }, { n: 5, d: 6 });
  assert.equal(diagnose(skill, gap, "c").mistakeId, "gap-thinking");
  assert.equal(hintFor(skill, gap, 1, "gap-thinking", "c").text, "Both are one piece away from a whole. Are those missing pieces the same size?");
  assert.equal(hintFor(skill, gap, 2, "gap-thinking", "c").text, "A sixth is smaller than a quarter, so 5/6 is closer to the whole. 5/6 > 3/4.");

  const worked = lessonQuestion({ n: 3, d: 4 }, { n: 5, d: 8 });
  assert.deepEqual(skill.workedExample(worked), [
    "The pieces aren't the same size (quarters and eighths).",
    "Cut each quarter into 2 → 3/4 = 6/8.",
    "Now compare eighths: 6/8 is more than 5/8.",
    "So 3/4 > 5/8.",
  ]);
});

test("the pizza nudge uses the player's own slices when the tops are different", () => {
  const q = lessonQuestion({ n: 3, d: 4 }, { n: 1, d: 12 });
  const twelfth = q.choices.find((c) => c.label === "1/12");
  assert.equal(diagnose(skill, q, twelfth.id).mistakeId, "bigger-bottom-is-bigger");
  assert.equal(hintFor(skill, q, 1, "bigger-bottom-is-bigger", twelfth.id).text, "Would you rather have 3 slices of a pizza cut into 4, or 1 slice of a pizza cut into 12?");
});
