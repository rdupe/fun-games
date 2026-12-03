import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateWorld, validateWidget, validateGameStyle,
  validateQuestion, validatePublicQuestion, validateProgress, validatePack, validateAnswerResult,
} from "../validate.js";
import * as pack from "./fixtures/pack.js";
import * as answerResult from "./fixtures/answer-result.js";
import * as world from "./fixtures/world.js";
import * as widget from "./fixtures/widget.js";
import * as gameStyle from "./fixtures/game-style.js";
import * as question from "./fixtures/question.js";
import * as publicQuestion from "./fixtures/public-question.js";
import * as progress from "./fixtures/progress.js";

const contracts = [
  { name: "world", validate: validateWorld, examples: world },
  { name: "widget", validate: validateWidget, examples: widget },
  { name: "game style", validate: validateGameStyle, examples: gameStyle },
  { name: "question", validate: validateQuestion, examples: question },
  { name: "public question", validate: validatePublicQuestion, examples: publicQuestion },
  { name: "progress", validate: validateProgress, examples: progress },
  { name: "skill pack", validate: validatePack, examples: pack },
  { name: "answer result", validate: validateAnswerResult, examples: answerResult },
];

test("validatePack runs each skill's generator with 5 seeds at every level", () => {
  const demo = pack.makePack();
  const original = demo.skills[0].generate;
  const asked = { 1: 0, 2: 0 };
  demo.skills[0].generate = (rng, level) => { asked[level] += 1; return original(rng, level); };
  assert.equal(validatePack(demo).ok, true);
  assert.ok(asked[1] >= 5 && asked[2] >= 5, `asked for level 1: ${asked[1]}, level 2: ${asked[2]}`);
});

const junk = [undefined, null, 42, "text", [], {}, { get schemaVersion() { throw new Error("boom"); } }];

for (const { name, validate, examples } of contracts) {
  test(`the good ${name} example passes`, () => {
    assert.deepEqual(validate(examples.good), { ok: true, errors: [] });
    for (const other of examples.alsoGood ?? []) assert.deepEqual(validate(other), { ok: true, errors: [] });
  });

  for (const example of examples.bad) {
    test(`bad ${name} is rejected and named: ${example.name}`, () => {
      const result = validate(example.value);
      assert.equal(result.ok, false, "should be rejected");
      const named = result.errors.find((error) => example.mentions.every((word) => error.includes(word)));
      assert.ok(named, `expected an error mentioning ${example.mentions.join(" and ")}; got: ${result.errors.join(" | ")}`);
    });
  }

  test(`validating a ${name} never throws, even on junk`, () => {
    for (const value of junk) {
      const result = validate(value);
      assert.equal(result.ok, false);
      assert.ok(result.errors.length > 0);
    }
  });
}
