import { test } from "node:test";
import assert from "node:assert/strict";
import { moveFocus } from "../lib/keys.js";

test("arrow keys move one place; Home and End jump to the ends", () => {
  assert.equal(moveFocus(2, "ArrowRight", 8), 3);
  assert.equal(moveFocus(2, "ArrowDown", 8), 3);
  assert.equal(moveFocus(2, "ArrowLeft", 8), 1);
  assert.equal(moveFocus(2, "ArrowUp", 8), 1);
  assert.equal(moveFocus(5, "Home", 8), 0);
  assert.equal(moveFocus(2, "End", 8), 7);
});

test("it stops at the ends instead of jumping round", () => {
  assert.equal(moveFocus(7, "ArrowRight", 8), 7);
  assert.equal(moveFocus(0, "ArrowLeft", 8), 0);
});

test("other keys don't move anything", () => {
  for (const key of [" ", "Enter", "a", "Tab"]) assert.equal(moveFocus(3, key, 8), null, key);
});
