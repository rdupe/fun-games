import { test } from "node:test";
import assert from "node:assert/strict";
import { createRound, DEFAULT_ROUND_LENGTH } from "../round.js";
import pack from "../../lessons/fractions/pack.js";

const SKILLS = pack.skills;
const EQ = "fractions.equivalent";
const CMP = "fractions.compare";

/** Serve and finish one question. */
function play(round, skillId, firstTry, mistakeIds = [], events = []) {
  round.served(skillId);
  round.finished(skillId, { firstTry, mistakeIds, events });
}

test("a round is 10 questions unless the game asks for another length", () => {
  assert.equal(DEFAULT_ROUND_LENGTH, 10);
  const round = createRound();
  assert.equal(round.roundLength, 10);
  for (let i = 0; i < 9; i++) round.served(EQ);
  assert.equal(round.isOver(), false);
  round.served(EQ);
  assert.equal(round.isOver(), true);
  assert.equal(createRound({ roundLength: 4 }).roundLength, 4);
});

test("an empty round has an empty summary", () => {
  assert.deepEqual(createRound().summary(SKILLS), { greatAt: [], practiseNext: [], questions: 0, firstTryCorrect: 0 });
});

test("questions counts every question served; firstTryCorrect counts first-try rights", () => {
  const round = createRound();
  play(round, EQ, true);
  play(round, EQ, false, ["changed-top-only"]);
  play(round, CMP, true);
  round.served(CMP); // served but not answered yet
  const { questions, firstTryCorrect } = round.summary(SKILLS);
  assert.deepEqual([questions, firstTryCorrect], [4, 2]);
});

test("great at: 4 out of 5 right first time is enough; 3 out of 5 is practise next (D-037)", () => {
  const great = createRound();
  for (const r of [true, true, false, true, true]) play(great, EQ, r);
  assert.deepEqual(great.summary(SKILLS).greatAt.map((g) => g.skillId), [EQ]);
  assert.deepEqual(great.summary(SKILLS).practiseNext, []);

  const notYet = createRound();
  for (const r of [true, false, true, false, true]) play(notYet, EQ, r);
  assert.deepEqual(notYet.summary(SKILLS).greatAt, []);
  assert.deepEqual(notYet.summary(SKILLS).practiseNext.map((p) => p.skillId), [EQ]);
});

test("going up a level or mastering a skill this round also counts as great at", () => {
  for (const event of [{ name: "levelUp", skillId: EQ, from: 1, to: 2 }, { name: "mastered", skillId: EQ }]) {
    const round = createRound();
    play(round, EQ, false);
    play(round, EQ, false);
    play(round, EQ, true, [], [event]);
    const summary = round.summary(SKILLS);
    assert.deepEqual([summary.greatAt.map((g) => g.skillId), summary.practiseNext], [[EQ], []], event.name);
  }
});

test("practise next names the most common mistake this round, or null if none was named", () => {
  const round = createRound();
  play(round, CMP, false, ["gap-thinking", "compared-tops-only", "compared-tops-only"]);
  play(round, CMP, false, ["gap-thinking"]);
  play(round, CMP, false, ["compared-tops-only"]);
  const [item] = round.summary(SKILLS).practiseNext;
  assert.equal(item.mistakeId, "compared-tops-only");
  assert.equal(item.label, "Compared numerators when the pieces are different sizes");

  const unnamed = createRound();
  play(unnamed, EQ, false);
  const [plain] = unnamed.summary(SKILLS).practiseNext;
  assert.deepEqual([plain.mistakeId, plain.label], [null, null]);

  const tie = createRound();
  play(tie, CMP, false, ["gap-thinking", "compared-tops-only"]);
  assert.equal(tie.summary(SKILLS).practiseNext[0].mistakeId, "gap-thinking", "a tie goes to the mistake seen first");
});

test("each skill is in one list at most, both lists keep pack order, and skills not played aren't listed", () => {
  const round = createRound();
  play(round, CMP, true);
  play(round, EQ, false);
  const summary = round.summary(SKILLS);
  assert.deepEqual(summary.greatAt.map((g) => g.skillId), [CMP]);
  assert.deepEqual(summary.practiseNext.map((p) => p.skillId), [EQ]);

  const both = createRound();
  play(both, CMP, false);
  play(both, EQ, false);
  assert.deepEqual(both.summary(SKILLS).practiseNext.map((p) => p.skillId), [EQ, CMP], "pack order, not playing order");
});

test("the sentences are short, kind and built from the skill's practises line and the mistake's label", () => {
  const round = createRound();
  play(round, EQ, true);
  play(round, CMP, false, ["compared-tops-only"]);
  play(round, CMP, true);
  const summary = round.summary(SKILLS);
  assert.deepEqual(summary.greatAt, [
    { skillId: EQ, title: "Equivalent fractions", text: "You're great at making and spotting fractions that show the same amount!" },
  ]);
  assert.deepEqual(summary.practiseNext, [{
    skillId: CMP, title: "Comparing fractions", mistakeId: "compared-tops-only", label: "Compared numerators when the pieces are different sizes",
    text: "Keep practising deciding which of two fractions is bigger. Watch out: sometimes you compared numerators when the pieces are different sizes.",
  }]);

  const plain = createRound();
  play(plain, EQ, false);
  assert.equal(plain.summary(SKILLS).practiseNext[0].text, "Keep practising making and spotting fractions that show the same amount.");
});

test("no scores that feel like grades: the sentences never mention numbers or percentages", () => {
  const round = createRound();
  for (const r of [true, false, true, false]) play(round, EQ, r, r ? [] : ["added-same-number"]);
  for (const r of [true, true, true]) play(round, CMP, r);
  const { greatAt, practiseNext } = round.summary(SKILLS);
  for (const { text } of [...greatAt, ...practiseNext]) assert.doesNotMatch(text, /\d|%|score|out of/i, text);
});
