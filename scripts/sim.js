// npm run sim: let the pretend players play the fractions pack and print how each one got on.
// Change the number of questions or the seed like this: npm run sim -- 300 7
// (300 questions per player, seed 7). Only Node's built-in modules are used.

import pack from "../lessons/fractions/pack.js";
import { simReport } from "../engine/tests/sim/report.js";

const [questions = 150, seed = 1] = process.argv.slice(2).map(Number);
if (!Number.isInteger(questions) || questions < 1 || !Number.isInteger(seed) || seed < 0) {
  console.error("Usage: npm run sim -- [questions] [seed]   (whole numbers, like: npm run sim -- 300 7)");
  process.exit(1);
}
console.log(simReport({ pack, questions, seed }));
