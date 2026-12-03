import { test } from "node:test";
import assert from "node:assert/strict";
import { isId, isSkillId, isHexColour, isPlainObject, sameValue, describe, at, createReport } from "../lib/check.js";

test("isId accepts lowercase words joined by single dashes", () => {
  for (const ok of ["fractions", "lightning-league", "level-2", "a1"]) assert.equal(isId(ok), true, ok);
  for (const bad of ["Fractions", "lightning_league", "two  words", "-start", "end-", "double--dash", "", 5, null]) {
    assert.equal(isId(bad), false, String(bad));
  }
});

test("isHexColour accepts #RRGGBB and #RGB, in either case", () => {
  for (const ok of ["#1E88E5", "#ffc107", "#FFF", "#0a0"]) assert.equal(isHexColour(ok), true, ok);
  for (const bad of ["1E88E5", "#1E88E", "#GGGGGG", "blue", "#FFFF", "", null]) assert.equal(isHexColour(bad), false, String(bad));
});

test("isPlainObject is true only for { } objects", () => {
  assert.equal(isPlainObject({ a: 1 }), true);
  for (const bad of [null, [], "x", 3, undefined]) assert.equal(isPlainObject(bad), false, String(bad));
});

test("sameValue compares numbers, text, lists and objects by their contents", () => {
  assert.equal(sameValue({ n: 2, d: 4 }, { n: 2, d: 4 }), true);
  assert.equal(sameValue({ n: 2, d: 4 }, { d: 4, n: 2 }), true, "key order doesn't matter");
  assert.equal(sameValue([1, [2, 3]], [1, [2, 3]]), true);
  assert.equal(sameValue({ n: 2, d: 4 }, { n: 1, d: 2 }), false, "equal amounts are still different values");
  assert.equal(sameValue({ n: 2 }, { n: 2, d: 4 }), false, "extra field");
  assert.equal(sameValue(2, "2"), false);
  assert.equal(sameValue(null, {}), false);
  assert.equal(sameValue([1, 2], { 0: 1, 1: 2 }), false);
});

test("describe turns any value into short words for error messages", () => {
  assert.equal(describe(undefined), "nothing");
  assert.equal(describe(null), "null");
  assert.equal(describe("abc"), 'text "abc"');
  assert.equal(describe(7), "the number 7");
  assert.equal(describe(true), "true");
  assert.equal(describe([1, 2, 3]), "a list of 3");
  assert.equal(describe({}), "an object");
  assert.equal(describe(() => {}), "a function");
  assert.ok(describe("x".repeat(100)).length < 50, "long text is shortened");
});

test("at builds the exact location of a field", () => {
  assert.equal(at("", "skills"), "skills");
  assert.equal(at("skills", 0), "skills[0]");
  assert.equal(at("skills[0]", "mistakes"), "skills[0].mistakes");
  assert.equal(at("skills[0].mistakes", "same-numerator"), "skills[0].mistakes.same-numerator");
});

test("at puts names with dots or spaces in brackets, so the location stays clear", () => {
  assert.equal(at("profiles.Striker.skills", "fractions.equivalent"), 'profiles.Striker.skills["fractions.equivalent"]');
  assert.equal(at("profiles", "Super Striker"), 'profiles["Super Striker"]');
});

test("isSkillId accepts <pack>.<skill> made of two valid ids", () => {
  for (const ok of ["fractions.equivalent", "demo.add", "number-sense.place-value"]) assert.equal(isSkillId(ok), true, ok);
  for (const bad of ["fractions", "Fractions.Equivalent", "a.b.c", ".add", "demo.", 7, null]) assert.equal(isSkillId(bad), false, String(bad));
});

test("createReport collects problems as sentences and returns { ok, errors }", () => {
  const empty = createReport();
  assert.deepEqual(empty.result(), { ok: true, errors: [] });

  const report = createReport();
  report.add("skills[0].mistakes.same-numerator", "is missing a nudge");
  report.add("", "The pack must be an object");
  assert.deepEqual(report.result(), {
    ok: false,
    errors: ["skills[0].mistakes.same-numerator is missing a nudge", "The pack must be an object"],
  });
});

test("helpers never throw, whatever they are given", () => {
  const odd = [undefined, null, NaN, Symbol("s"), () => {}, Object.create(null), [undefined]];
  for (const value of odd) {
    assert.doesNotThrow(() => { isId(value); isHexColour(value); isPlainObject(value); describe(value); sameValue(value, value); });
  }
});
