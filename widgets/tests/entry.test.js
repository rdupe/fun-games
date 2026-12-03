import { test } from "node:test";
import assert from "node:assert/strict";
import { tidyAnswer, answerShape, pressKey, KEYPAD, HELP } from "../lib/entry.js";

test("tidying: spaces at the ends and around / go, but a mixed number keeps its one space (D-043)", () => {
  assert.equal(tidyAnswer("  12 "), "12");
  assert.equal(tidyAnswer("3 / 4"), "3/4");
  assert.equal(tidyAnswer("  2  1 / 3 "), "2 1/3");
  assert.equal(tidyAnswer("2 1/3"), "2 1/3");
  assert.equal(tidyAnswer("21/3"), "21/3", "twenty-one thirds stays twenty-one thirds");
});

test("the three answer shapes, and everything else is refused", () => {
  assert.equal(answerShape("3"), "whole");
  assert.equal(answerShape("3/4"), "fraction");
  assert.equal(answerShape("2 1/3"), "mixed");
  assert.equal(answerShape(" 2  1 / 3 "), "mixed", "it tidies first");
  for (const bad of ["", " ", "abc", "3/", "/4", "3/0", "2 1", "1.5", "-3", "2 1/3/4", "3//4"]) {
    assert.equal(answerShape(bad), null, JSON.stringify(bad));
  }
  assert.equal(HELP, "Type a number like 3, 3/4 or 2 1/3.");
});

test("the keypad: digits, / and space type; delete takes one back", () => {
  let text = "";
  for (const key of ["2", "space", "1", "/", "3"]) text = pressKey(text, key);
  assert.equal(text, "2 1/3");
  assert.equal(pressKey(text, "delete"), "2 1/");
  assert.equal(pressKey("", "delete"), "");
  assert.equal(pressKey("12345678901", "4"), "12345678901", "no more than 11 characters");
});

test("every keypad key has a label for the button and one for screen readers", () => {
  const keys = KEYPAD.map((k) => k.key);
  assert.deepEqual(keys, ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", "/", "space", "delete", "enter"]);
  for (const k of KEYPAD) assert.ok(k.label && k.aria, k.key);
  assert.equal(KEYPAD.find((k) => k.key === "space").aria, "space (for mixed numbers like 2 1/3)");
});
