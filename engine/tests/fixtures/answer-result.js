// Answer result examples (what engine.answer() returns): good ones, and bad copies that each break one rule.

/** A first miss: a nudge, and try the same question again. @type {import("../../types.js").AnswerResult} */
export const good = {
  correct: false,
  firstTry: false,
  mistakeId: "off-by-one",
  hint: { level: 1, kind: "nudge", text: "So close! Count again carefully.", steps: null },
  next: "same-question",
  progress: { skillId: "demo.add", level: 1, status: "learning", recent: [true, false] },
};

/** More good results: right first time, and a third miss with the worked example. */
export const alsoGood = [
  { ...good, correct: true, firstTry: true, mistakeId: null, hint: null, next: "next-question" },
  {
    ...good,
    mistakeId: null,
    hint: { level: 3, kind: "worked", text: "Let's work it out together.", steps: ["Start at 4.", "Count up 3 more.", "So 3 + 4 = 7."] },
    next: "retry-similar",
  },
];

/** A fresh copy of the good result, changed by `change`. */
function broken(change) {
  const result = structuredClone(good);
  change(result);
  return result;
}

export const bad = [
  { name: "firstTry on a wrong answer", value: broken((r) => (r.firstTry = true)), mentions: ["firstTry", "correct"] },
  {
    name: "a hint on a correct answer",
    value: broken((r) => Object.assign(r, { correct: true, mistakeId: null, next: "next-question" })),
    mentions: ["hint", "correct"],
  },
  { name: "hint kind doesn't match its level", value: broken((r) => (r.hint.level = 2)), mentions: ["hint.kind", "level 2"] },
  {
    name: "worked example with no steps",
    value: broken((r) => Object.assign(r, { hint: { level: 3, kind: "worked", text: "Let's work it out.", steps: null }, next: "retry-similar" })),
    mentions: ["hint.steps"],
  },
  {
    name: "third miss doesn't move on to a retry",
    value: broken((r) => (r.hint = { level: 3, kind: "worked", text: "Let's work it out.", steps: ["Step 1"] })),
    mentions: ["next", "retry-similar"],
  },
];
