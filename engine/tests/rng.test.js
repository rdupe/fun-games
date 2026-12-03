import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../rng.js";

/** Draw `count` numbers from a fresh generator with this seed. */
function sequence(seed, count = 20) {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.next());
}

test("the same seed gives the same sequence", () => {
  assert.deepEqual(sequence(12345), sequence(12345));
});

test("different seeds give different sequences", () => {
  assert.notDeepEqual(sequence(1), sequence(2));
});

test("the recipe never changes (saved seeds must replay the same questions)", () => {
  assert.deepEqual(sequence(42, 3), [0.6011037519201636, 0.44829055899754167, 0.8524657934904099]);
});

test("next() is always at least 0 and below 1", () => {
  const rng = createRng(7);
  for (let i = 0; i < 10_000; i++) {
    const x = rng.next();
    assert.ok(x >= 0 && x < 1, `got ${x}`);
  }
});

test("int(min, max) stays in range over 10,000 draws and reaches both ends", () => {
  const rng = createRng(99);
  const seen = new Set();
  for (let i = 0; i < 10_000; i++) {
    const n = rng.int(3, 8);
    assert.ok(Number.isInteger(n) && n >= 3 && n <= 8, `got ${n}`);
    seen.add(n);
  }
  assert.deepEqual([...seen].sort(), [3, 4, 5, 6, 7, 8]);
});

test("int(min, max) works when min equals max", () => {
  assert.equal(createRng(5).int(4, 4), 4);
});

test("int() rejects a backwards or non-whole range", () => {
  const rng = createRng(5);
  assert.throws(() => rng.int(9, 2), RangeError);
  assert.throws(() => rng.int(1.5, 4), RangeError);
});

test("pick() only returns items from the array", () => {
  const rng = createRng(11);
  const items = ["red", "green", "blue"];
  for (let i = 0; i < 1_000; i++) {
    assert.ok(items.includes(rng.pick(items)));
  }
});

test("pick() rejects an empty array", () => {
  assert.throws(() => createRng(1).pick([]), RangeError);
});

test("shuffle() never loses or invents items", () => {
  const rng = createRng(21);
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (let i = 0; i < 1_000; i++) {
    assert.deepEqual([...rng.shuffle(items)].sort((a, b) => a - b), items);
  }
});

test("shuffle() returns a new array and leaves the original alone", () => {
  const items = ["a", "b", "c", "d"];
  const shuffled = createRng(3).shuffle(items);
  assert.notEqual(shuffled, items);
  assert.deepEqual(items, ["a", "b", "c", "d"]);
});

test("createRng() rejects a seed that is not a number", () => {
  assert.throws(() => createRng("abc"), TypeError);
  assert.throws(() => createRng(NaN), TypeError);
});
