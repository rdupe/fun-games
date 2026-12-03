import { test } from "node:test";
import assert from "node:assert/strict";
import { isFraction, parseFraction, toText, gcd, simplify, scale, sameAmount, compare } from "../lib/fractions.js";

test("isFraction accepts { n, d } with a whole top (0 or more) and a whole bottom (1 or more)", () => {
  for (const ok of [{ n: 3, d: 4 }, { n: 0, d: 5 }, { n: 7, d: 3 }]) assert.equal(isFraction(ok), true, JSON.stringify(ok));
  for (const bad of [{ n: 1, d: 0 }, { n: -1, d: 2 }, { n: 1.5, d: 2 }, { n: 1 }, "3/4", null, undefined]) {
    assert.equal(isFraction(bad), false, JSON.stringify(bad));
  }
});

test("parseFraction reads typed answers; spaces around the parts don't matter", () => {
  assert.deepEqual(parseFraction("3/4"), { n: 3, d: 4 });
  assert.deepEqual(parseFraction(" 3 / 4 "), { n: 3, d: 4 });
  assert.deepEqual(parseFraction("12/8"), { n: 12, d: 8 }, "not simplified: the engine decides what counts");
  assert.deepEqual(parseFraction("5"), { n: 5, d: 1 }, "a whole number");
  assert.deepEqual(parseFraction(5), { n: 5, d: 1 }, "a number, not text");
});

test("parseFraction says 'not understood' (null) instead of guessing", () => {
  for (const bad of ["", "   ", "3/0", "-1/2", "3/4/5", "1.5/2", "abc", "3/", "/4", 2.5, -3, null, undefined, {}]) {
    assert.equal(parseFraction(bad), null, String(bad));
  }
});

test("parseFraction never turns a mixed number like '2 1/3' into 21/3", () => {
  assert.equal(parseFraction("2 1/3"), null);
  assert.equal(parseFraction("1 2"), null);
});

test("toText writes a fraction the way kids read it", () => {
  assert.equal(toText({ n: 3, d: 4 }), "3/4");
});

test("gcd finds the biggest number that divides both", () => {
  assert.equal(gcd(12, 8), 4);
  assert.equal(gcd(7, 3), 1);
  assert.equal(gcd(0, 5), 5);
});

test("simplify gives the same amount with the smallest pieces possible", () => {
  assert.deepEqual(simplify({ n: 6, d: 8 }), { n: 3, d: 4 });
  assert.deepEqual(simplify({ n: 4, d: 8 }), { n: 1, d: 2 });
  assert.deepEqual(simplify({ n: 5, d: 5 }), { n: 1, d: 1 });
  assert.deepEqual(simplify({ n: 0, d: 4 }), { n: 0, d: 1 });
});

test("scale cuts every piece into k smaller pieces (top and bottom times k)", () => {
  assert.deepEqual(scale({ n: 1, d: 2 }, 4), { n: 4, d: 8 });
});

test("sameAmount is true when two fractions cover the same part of the bar", () => {
  assert.equal(sameAmount({ n: 1, d: 2 }, { n: 2, d: 4 }), true);
  assert.equal(sameAmount({ n: 3, d: 4 }, { n: 6, d: 8 }), true);
  assert.equal(sameAmount({ n: 1, d: 2 }, { n: 2, d: 3 }), false, "added the same number to top and bottom");
  assert.equal(sameAmount({ n: 3, d: 4 }, { n: 5, d: 6 }), false, "gap thinking");
});

test("compare says which is bigger: 1 (first), -1 (second) or 0 (the same)", () => {
  assert.equal(compare({ n: 3, d: 4 }, { n: 5, d: 8 }), 1);
  assert.equal(compare({ n: 1, d: 8 }, { n: 1, d: 4 }), -1);
  assert.equal(compare({ n: 1, d: 2 }, { n: 4, d: 8 }), 0);
  assert.equal(compare({ n: 5, d: 6 }, { n: 3, d: 4 }), 1);
});
