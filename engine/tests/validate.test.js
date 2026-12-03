import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateWorld, validateWidget, validateGameStyle,
  validateQuestion, validatePublicQuestion, validateProgress,
} from "../validate.js";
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
];

const junk = [undefined, null, 42, "text", [], {}, { get schemaVersion() { throw new Error("boom"); } }];

for (const { name, validate, examples } of contracts) {
  test(`the good ${name} example passes`, () => {
    assert.deepEqual(validate(examples.good), { ok: true, errors: [] });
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
