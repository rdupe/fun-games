import { test } from "node:test";
import assert from "node:assert/strict";
import pack from "../pack.js";
import { createRng } from "../../../engine/rng.js";
import { validatePack } from "../../../engine/validate.js";
import { diagnose } from "../../../engine/diagnose.js";
import { hintFor } from "../../../engine/hints.js";
import { sameAmount, toText } from "../../../engine/lib/fractions.js";

const skill = pack.skills.find((s) => s.id === "fractions.equivalent");
const SEEDS = 1000;
const LEVEL_DENOMINATORS = { 1: [2, 4, 8], 2: [3, 5, 6, 10, 12] };

/** Every nudge and hint the player could see for this answer must be real, finished text. */
function assertHintsReadable(question, response, mistakeId) {
  for (const miss of [1, 2]) {
    const { text } = hintFor(skill, question, miss, mistakeId, response);
    assert.ok(text.length > 0 && !/undefined|NaN|null|\[object/.test(text), `miss ${miss}: "${text}"`);
  }
}

test("the fractions pack follows the skill pack contract", () => {
  assert.deepEqual(validatePack(pack), { ok: true, errors: [] });
  assert.ok(skill, "fractions.equivalent is in the pack");
  assert.equal(skill.curriculum.code, "TODO", "codes stay TODO until confirmed (D-023)");
});

test(`level 1, ${SEEDS} seeds: shading the bar (D-044): the right shading is the same amount, and wrong shadings are named`, () => {
  for (let seed = 0; seed < SEEDS; seed++) {
    const q = skill.generate(createRng(seed), 1);
    const { from, to, mode, parts, reference } = q.data;
    const where = `seed ${seed}: ${q.prompt} (${parts} parts)`;
    assert.equal(q.widget, "fraction-bar", where);
    assert.deepEqual([mode, parts, reference], ["shade", to, from], `${where}: what the bar widget reads`);
    assert.equal(q.prompt, `Shade the bar to show the same amount as ${from.n}/${from.d}.`);
    assert.ok(LEVEL_DENOMINATORS[1].includes(from.d) && LEVEL_DENOMINATORS[1].includes(to), where);
    assert.ok(sameAmount(q.answer, from) && q.answer.d === parts, where);

    const shade = (n) => ({ n, d: parts });
    assert.deepEqual(diagnose(skill, q, shade(q.answer.n)), { correct: true, mistakeId: null }, where);
    const changedBottom = shade(from.n);
    const addedSame = shade(from.n + (to - from.d));
    assert.deepEqual(diagnose(skill, q, changedBottom), { correct: false, mistakeId: "changed-bottom-only" }, where);
    assert.deepEqual(diagnose(skill, q, addedSame), { correct: false, mistakeId: "added-same-number" }, where);
    for (const odd of [shade(0), { n: 2, d: parts + 1 }, "2", null]) {
      assert.deepEqual(diagnose(skill, q, odd), { correct: false, mistakeId: null }, `${where}: ${JSON.stringify(odd)}`);
    }
    assertHintsReadable(q, changedBottom, "changed-bottom-only");
    assertHintsReadable(q, addedSame, "added-same-number");
    assert.match(skill.workedExample(q).at(-1), new RegExp(`= ${q.answer.n}/${to}\\.$`), where);
  }
});

for (const level of [2]) {
  test(`level ${level}, ${SEEDS} seeds: the missing top number makes the same amount, and wrong answers are named`, () => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const q = skill.generate(createRng(seed), level);
      const { from, to } = q.data;
      const where = `seed ${seed}: ${q.prompt}`;
      assert.equal(q.widget, "number-entry", where);
      assert.ok(LEVEL_DENOMINATORS[level].includes(from.d) && LEVEL_DENOMINATORS[level].includes(to), where);
      assert.ok(from.n >= 1 && from.n < from.d, where);
      assert.ok(sameAmount({ n: q.answer, d: to }, from), where);

      assert.deepEqual(diagnose(skill, q, String(q.answer)), { correct: true, mistakeId: null }, where);
      assert.deepEqual(diagnose(skill, q, ` ${q.answer} `), { correct: true, mistakeId: null }, "spaces don't matter");
      const changedBottom = String(from.n);
      const addedSame = String(from.n + (to - from.d));
      assert.deepEqual(diagnose(skill, q, changedBottom), { correct: false, mistakeId: "changed-bottom-only" }, where);
      assert.deepEqual(diagnose(skill, q, addedSame), { correct: false, mistakeId: "added-same-number" }, where);
      assert.deepEqual(diagnose(skill, q, "999"), { correct: false, mistakeId: null }, where);
      assertHintsReadable(q, changedBottom, "changed-bottom-only");
      assertHintsReadable(q, addedSame, "added-same-number");
      assert.match(skill.workedExample(q).at(-1), new RegExp(`= ${q.answer}/${to}\\.$`), where);
    }
  });
}

test(`level 3, ${SEEDS} seeds: exactly one choice is the same amount, and every wrong choice is a lesson mistake`, () => {
  for (let seed = 0; seed < SEEDS; seed++) {
    const q = skill.generate(createRng(seed), 3);
    const where = `seed ${seed}: ${q.prompt}`;
    assert.equal(q.widget, "multiple-choice", where);
    const same = q.choices.filter((c) => sameAmount(c.value, q.data.from));
    assert.equal(same.length, 1, where);
    assert.deepEqual(same[0].value, q.answer, where);
    assert.equal(new Set(q.choices.map((c) => c.label)).size, 4, `${where}: four different choices`);
    for (const c of q.choices) {
      if (c === same[0]) continue;
      assert.ok(Object.hasOwn(skill.mistakes, c.mistakeId), `${where}: ${c.label} is a lesson mistake`);
      assert.deepEqual(diagnose(skill, q, c.id), { correct: false, mistakeId: c.mistakeId }, where);
      assertHintsReadable(q, c.id, c.mistakeId);
    }
    assert.match(skill.workedExample(q).at(-1), new RegExp(`= ${toText(q.answer)}\\.$`), where);
  }
});

test("with the lesson's own example numbers, the fill-ins say exactly what the lesson says", () => {
  const typeIn = { skillId: skill.id, level: 1, widget: "number-entry", prompt: "", data: { from: { n: 1, d: 2 }, to: 4 }, answer: 2 };
  assert.equal(hintFor(skill, typeIn, 2, "changed-bottom-only", "1").text, "Each half splits into 2 quarters, so 1 half = 2 quarters: 1/2 = 2/4.");

  const pick = {
    skillId: skill.id, level: 3, widget: "multiple-choice", prompt: "", data: { from: { n: 1, d: 2 } }, answer: { n: 2, d: 4 },
    choices: [
      { id: "a", label: "2/4", value: { n: 2, d: 4 }, mistakeId: null },
      { id: "b", label: "2/3", value: { n: 2, d: 3 }, mistakeId: "added-same-number" },
      { id: "c", label: "2/2", value: { n: 2, d: 2 }, mistakeId: "changed-top-only" },
      { id: "d", label: "1/4", value: { n: 1, d: 4 }, mistakeId: "changed-bottom-only" },
    ],
  };
  assert.equal(hintFor(skill, pick, 1, "added-same-number", "b").text, "Equal fractions show the same amount. Does 2/3 cover the same part of the bar as 1/2?");
  assert.equal(hintFor(skill, pick, 1, "changed-top-only", "c").text, "2/2 is the whole bar. Is that the same as 1/2?");
  assert.equal(hintFor(skill, pick, 2, "changed-top-only", "c").text, "Whatever you do to the bottom, do to the top.");
});
