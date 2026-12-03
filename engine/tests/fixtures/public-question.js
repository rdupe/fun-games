// Public question examples (what games and widgets get): one good, and bad copies that leak secrets.

/** @type {import("../../types.js").PublicQuestion} */
export const good = {
  id: "q-000001",
  skillId: "demo.add",
  level: 1,
  widget: "multiple-choice",
  prompt: "What is 3 + 4?",
  data: {},
  choices: [
    { id: "a", label: "7" },
    { id: "b", label: "6" },
    { id: "c", label: "1" },
  ],
};

/** A fresh copy of the good public question, changed by `change`. */
function broken(change) {
  const question = structuredClone(good);
  change(question);
  return question;
}

export const bad = [
  { name: "leaks its answer", value: broken((q) => (q.answer = 7)), mentions: ["answer", "must not"] },
  { name: "leaks its seed", value: broken((q) => (q.seed = 918273)), mentions: ["seed", "must not"] },
  { name: "leaks a choice's mistakeId", value: broken((q) => (q.choices[1].mistakeId = "off-by-one")), mentions: ["choices[1].mistakeId", "must not"] },
  { name: "has a field not on the public list", value: broken((q) => (q.solution = "7")), mentions: ["solution", "not allowed"] },
  { name: "a choice has a field not on the public list", value: broken((q) => (q.choices[0].isCorrect = true)), mentions: ["choices[0].isCorrect", "not allowed"] },
];
