import { test } from "node:test";
import assert from "node:assert/strict";
import { stepView } from "../lib/steps.js";

const STEPS = ["Cut each quarter into 2.", "3/4 = 6/8.", "6/8 is more than 5/8.", "So 3/4 > 5/8."];

test("worked steps are shown one at a time, with a Next step button until the last", () => {
  assert.deepEqual(stepView(STEPS, 1), { visible: STEPS.slice(0, 1), more: true, nextLabel: "Next step (2 of 4)" });
  assert.deepEqual(stepView(STEPS, 3), { visible: STEPS.slice(0, 3), more: true, nextLabel: "Next step (4 of 4)" });
  assert.deepEqual(stepView(STEPS, 4), { visible: STEPS, more: false, nextLabel: null });
});

test("it never shows more steps than there are, or fewer than one", () => {
  assert.deepEqual(stepView(STEPS, 9).visible, STEPS);
  assert.deepEqual(stepView(STEPS, 0).visible, STEPS.slice(0, 1));
  assert.deepEqual(stepView([], 1), { visible: [], more: false, nextLabel: null });
});
