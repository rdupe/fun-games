import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyBar, toggle, shadeResponse, shadedBar, partLabel, barLabel, checkBarData } from "../lib/bar.js";

test("a new bar has every part unshaded", () => {
  assert.deepEqual(emptyBar(4), [false, false, false, false]);
});

test("toggling shades and unshades one part, and never changes the old bar", () => {
  const bar = emptyBar(4);
  const once = toggle(bar, 2);
  assert.deepEqual(once, [false, false, true, false]);
  assert.deepEqual(toggle(once, 2), [false, false, false, false]);
  assert.deepEqual(bar, [false, false, false, false]);
});

test("the shade response counts shaded parts, wherever they are", () => {
  assert.deepEqual(shadeResponse([true, false, true, false, false, false, false, false]), { n: 2, d: 8 });
  assert.deepEqual(shadeResponse(emptyBar(4)), { n: 0, d: 4 });
});

test("a reference or compare bar is shaded from the left", () => {
  assert.deepEqual(shadedBar({ n: 3, d: 8 }), [true, true, true, false, false, false, false, false]);
});

test("screen-reader labels say where the part is and whether it's shaded", () => {
  assert.equal(partLabel(2, 8, true), "part 3 of 8, shaded");
  assert.equal(partLabel(0, 4, false), "part 1 of 4, not shaded");
  assert.equal(barLabel("First", { n: 3, d: 8 }), "First bar: 3 of 8 parts shaded");
  assert.equal(barLabel("Second", { n: 1, d: 2 }), "Second bar: 1 of 2 parts shaded");
});

test("checkBarData accepts the two modes in the contract and explains anything else", () => {
  assert.deepEqual(checkBarData({ mode: "shade", parts: 8, reference: { n: 1, d: 2 } }), []);
  assert.deepEqual(checkBarData({ mode: "shade", parts: 4 }), []);
  assert.deepEqual(checkBarData({ mode: "compare", first: { n: 3, d: 8 }, second: { n: 5, d: 8 } }), []);
  assert.match(checkBarData({ mode: "read" }).join(), /"read" mode isn't built yet/);
  assert.match(checkBarData({ mode: "shade", parts: 1 }).join(), /parts must be a whole number from 2 to 24/);
  assert.match(checkBarData({ mode: "shade", parts: 8, reference: { n: 3, d: 2 } }).join(), /reference/);
  assert.match(checkBarData({ mode: "compare", first: { n: 1, d: 2 } }).join(), /second/);
  assert.match(checkBarData({}).join(), /mode must be "shade" or "compare"/);
  assert.match(checkBarData(null).join(), /mode/);
});
