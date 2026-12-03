import { test } from "node:test";
import assert from "node:assert/strict";
import pack from "../../../lessons/fractions/pack.js";
import { simReport, PLAYERS } from "./report.js";

test("npm run sim: one readable table per player, the same every time", () => {
  const text = simReport({ pack, questions: 150, seed: 1 });
  for (const make of PLAYERS) assert.ok(text.toLowerCase().includes(make().name.toLowerCase()), `a table for ${make().name}`);
  for (const skill of pack.skills) assert.ok(text.includes(skill.title), `a row for ${skill.title}`);
  assert.doesNotMatch(text, /undefined|NaN|null|\[object/);
  assert.match(text, /Always right[\s\S]*Equivalent fractions +4 +8 +12 +mastered/, "always right: level 2 at question 4, level 3 at 8, mastered at 12");
  assert.ok(text.split("\n").every((line) => line.length <= 100), "fits in a terminal");
  assert.equal(simReport({ pack, questions: 150, seed: 1 }), text, "same seed, same report");
});
