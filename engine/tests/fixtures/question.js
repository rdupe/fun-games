// Question examples (the full question, inside the engine): one good, and bad copies that each break one rule.

/** @type {import("../../types.js").Question} */
export const good = {
  id: "q-000001",
  seed: 918273,
  skillId: "demo.add",
  level: 1,
  widget: "multiple-choice",
  prompt: "What is 3 + 4?",
  data: {},
  answer: 7,
  choices: [
    { id: "a", label: "7", value: 7, mistakeId: null },
    { id: "b", label: "6", value: 6, mistakeId: "off-by-one" },
    { id: "c", label: "1", value: 1, mistakeId: "subtracted" },
  ],
};

/** A fresh copy of the good question, changed by `change`. */
function broken(change) {
  const question = structuredClone(good);
  change(question);
  return question;
}

export const bad = [
  { name: "choice with no mistakeId field", value: broken((q) => delete q.choices[2].mistakeId), mentions: ["choices[2]", "mistakeId"] },
  { name: "two correct choices", value: broken((q) => (q.choices[1].value = 7)), mentions: ["choices", "2 correct choices"] },
  { name: "two choices with the same id", value: broken((q) => (q.choices[2].id = "a")), mentions: ["choices[2].id", "unique"] },
];
