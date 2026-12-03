// Session 5's "done when": pretend players play the real fractions pack through
// questions.js, diagnose.js, hints.js, mastery.js and scheduler.js.

import { test } from "node:test";
import assert from "node:assert/strict";
import pack from "../../../lessons/fractions/pack.js";
import { runPlayer, numbersOf } from "./run.js";
import { alwaysRight, alwaysWrong, mistakeMaker, coinFlip, learner, rightAnswer, wrongAnswer } from "./players.js";
import { fourOfFive } from "../../mastery.js";
import { hintFor } from "../../hints.js";
import { TRY_AGAIN_GAP } from "../../scheduler.js";

const EQUIVALENT = "fractions.equivalent";
const COMPARE = "fractions.compare";
const skillOf = (id) => pack.skills.find((s) => s.id === id);
/** The question number of the first event with this name and skill, or null. */
const whenEvent = (log, name, skillId) => log.find((q) => q.events.some((e) => e.name === name && e.skillId === skillId))?.n ?? null;

test("always right masters both fractions skills, 12 questions each plus a little review", (t) => {
  const { log, progress } = runPlayer({ pack, player: alwaysRight(), questions: 60, seed: 1 });
  const equivalentDone = whenEvent(log, "mastered", EQUIVALENT);
  const compareDone = whenEvent(log, "mastered", COMPARE);
  t.diagnostic(`equivalent mastered after ${equivalentDone} questions; compare mastered after ${compareDone} questions in all`);
  assert.equal(equivalentDone, 12, "4 right at each of 3 levels");
  assert.ok(compareDone > 24 && compareDone < 40, `compare mastered at question ${compareDone}`);
  assert.equal(progress[EQUIVALENT].status, "mastered");
  assert.equal(progress[COMPARE].status, "mastered");
  assert.ok(log.every((q) => q.firstTry), "never a hint");
});

test("always wrong steps down to level 1 and stays there, with no errors, and always gets nudge → hint → worked", () => {
  const start = { [EQUIVALENT]: { ...fourOfFive.start(), status: "learning", level: 3 } };
  const { log, progress } = runPlayer({ pack, player: alwaysWrong(), questions: 100, seed: 2, progress: start });
  const levelEvents = log.flatMap((q) => q.events);
  assert.deepEqual(levelEvents, [
    { name: "levelDown", skillId: EQUIVALENT, from: 3, to: 2 },
    { name: "levelDown", skillId: EQUIVALENT, from: 2, to: 1 },
  ]);
  assert.equal(progress[EQUIVALENT].level, 1);
  assert.equal(log.length, 100, "it kept going for all 100 questions");
  for (const q of log) {
    assert.deepEqual(q.answers.map((a) => a.hint.kind), ["nudge", "hint", "worked"], `question ${q.n}`);
    assert.equal(q.answers.at(-1).hint.steps.length > 0, true, `question ${q.n}: a worked example with steps`);
  }
  assert.ok(log.slice(1).every((q, i) => log[i].answers.length === 3 ? q.source === "retry" : true), "a retry follows every worked example");
});

test("a mistake maker gets that mistake's own nudge and hint", () => {
  const skill = skillOf(EQUIVALENT);
  const { log, progress } = runPlayer({ pack, player: mistakeMaker("added-same-number"), questions: 40, seed: 3 });
  const showed = log.filter((q) => q.answers[0].mistakeId === "added-same-number");
  assert.ok(showed.length >= 20, `the mistake came up on ${showed.length} questions`);
  for (const q of showed) {
    const [first, second] = q.answers;
    assert.equal(first.hint.text, hintFor(skill, q.question, 1, "added-same-number", first.response).text, `question ${q.n}: its own nudge`);
    assert.notEqual(first.hint.text, skill.genericHints.nudge, `question ${q.n}: not the general nudge`);
    assert.equal(second.hint.text, hintFor(skill, q.question, 2, "added-same-number", second.response).text, `question ${q.n}: its own hint`);
  }
  assert.equal(progress[EQUIVALENT].mistakes["added-same-number"], showed.length * 3, "counted on every try: all three before the worked example");
});

test("a missed question comes back exactly 3 questions later, with new numbers", () => {
  // Wrong only on the first try of question 5, then right on its second try.
  const missesOnce = { name: "misses once", answer: (q, { attempt, n, rng }) => (n === 5 && attempt === 1 ? wrongAnswer(q, rng) : rightAnswer(q)) };
  const { log } = runPlayer({ pack, player: missesOnce, questions: 12, seed: 4 });
  const missed = log[4];
  assert.equal(missed.firstTry, false);
  const back = log.filter((q) => q.source === "try-again");
  assert.equal(back.length, 1);
  assert.equal(back[0].n, 5 + TRY_AGAIN_GAP + 1, "the 4th question after the miss");
  assert.deepEqual(back[0].missed, { seed: missed.seed, level: missed.level });
  assert.notEqual(numbersOf(back[0]), numbersOf(missed), "new numbers");
});

test("with lots of misses, try-again questions are never early and always have new numbers", () => {
  const { log } = runPlayer({ pack, player: coinFlip(0.5), questions: 300, seed: 5 });
  const back = log.filter((q) => q.source === "try-again");
  assert.ok(back.length > 30, `${back.length} try-again questions`);
  for (const q of back) {
    const original = log.find((m) => m.seed === q.missed.seed && m.level === q.missed.level && m.skillId === q.skillId);
    assert.ok(original && !original.firstTry, `question ${q.n} brings back a missed question`);
    assert.ok(q.n - original.n > TRY_AGAIN_GAP, `question ${q.n}: not before the gap (missed at ${original.n})`);
    assert.notEqual(numbersOf(q), numbersOf(original), `question ${q.n}: new numbers`);
  }
});

test("review questions only appear after mastery", () => {
  const { log } = runPlayer({ pack, player: alwaysRight(), questions: 120, seed: 6 });
  const firstMastered = whenEvent(log, "mastered", EQUIVALENT);
  const reviews = log.filter((q) => q.source === "review");
  assert.ok(reviews.length > 0);
  assert.ok(reviews.every((q) => q.n > firstMastered && q.mastered.includes(q.skillId)));
  assert.ok(log.slice(-20).every((q) => q.source === "review"), "with everything mastered, it's all review");
});

test("prerequisites are respected", () => {
  // A copy of the pack where comparing needs equivalent fractions mastered first.
  const withPrereq = { ...pack, skills: pack.skills.map((s) => (s.id === COMPARE ? { ...s, prerequisites: [EQUIVALENT] } : s)) };
  const { log } = runPlayer({ pack: withPrereq, player: learner(), questions: 300, seed: 7 });
  const compareQuestions = log.filter((q) => q.skillId === COMPARE);
  assert.ok(compareQuestions.length > 0, "comparing opened up in the end");
  assert.ok(compareQuestions.every((q) => q.mastered.includes(EQUIVALENT)), "only while equivalent fractions were mastered");
});

test("the same seed gives the same run", () => {
  const play = (seed) => runPlayer({ pack, player: learner(), questions: 150, seed });
  assert.deepEqual(play(8), play(8));
  assert.notDeepEqual(play(8).log, play(9).log);
});
