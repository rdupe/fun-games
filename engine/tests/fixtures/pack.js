// Skill pack examples: a tiny "demo" pack (adding small numbers), and bad copies that each break one rule.
// Test-only content: real topics follow their LESSON.md, and this wording is not a lesson.

/** Make a fresh demo pack (packs hold functions, so each example gets its own copy). */
export function makePack() {
  /** @type {import("../../types.js").Skill} */
  const add = {
    id: "demo.add",
    title: "Adding small numbers",
    practises: "Adding two small numbers together",
    curriculum: { code: "TODO", summary: "TODO", url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics" },
    prerequisites: [],
    levels: [
      { level: 1, about: "numbers up to 5, pick the answer" },
      { level: 2, about: "numbers up to 10, type the answer" },
    ],
    widgets: ["multiple-choice", "number-entry"],
    generate(rng, level) {
      const a = rng.int(1, level === 1 ? 5 : 10);
      const b = rng.int(1, level === 1 ? 5 : 10);
      const answer = a + b;
      const question = { skillId: "demo.add", level, prompt: `What is ${a} + ${b}?`, data: { a, b }, answer };
      if (level === 2) return { ...question, widget: "number-entry" };
      const options = rng.shuffle([
        { value: answer, mistakeId: null },
        { value: answer - 1, mistakeId: "off-by-one" },
        { value: answer + 1, mistakeId: "off-by-one" },
        { value: Math.abs(a - b), mistakeId: "subtracted" },
      ]);
      const choices = options.map((o, i) => ({ id: "abcd"[i], label: String(o.value), ...o }));
      return { ...question, widget: "multiple-choice", choices };
    },
    check(question, response) {
      const n = Number(response);
      if (n === question.answer) return { correct: true, mistakeId: null };
      if (Math.abs(n - question.answer) === 1) return { correct: false, mistakeId: "off-by-one" };
      if (n === Math.abs(question.data.a - question.data.b)) return { correct: false, mistakeId: "subtracted" };
      return { correct: false, mistakeId: null };
    },
    mistakes: {
      "off-by-one": { label: "Counted one too many or too few", nudge: "So close! Count again carefully.", hint: "Start at the bigger number and count up one at a time." },
      subtracted: {
        label: "Took away instead of adding",
        // A fill-in-the-blanks nudge (D-025): written with the question's own numbers.
        nudge: (question) => `Look at the sign in ${question.data.a} + ${question.data.b}. Is it + or -?`,
        hint: "Adding makes the number bigger.",
      },
    },
    genericHints: { nudge: "Try counting on from the bigger number.", hint: "Hold the bigger number in your head, then count up." },
    workedExample(question) {
      const { a, b } = question.data;
      return [`Start at ${Math.max(a, b)}.`, `Count up ${Math.min(a, b)} more.`, `So ${a} + ${b} = ${a + b}.`];
    },
  };
  return { schemaVersion: 1, id: "demo", title: "Demo", grade: 5, lesson: "LESSON.md", skills: [add] };
}

export const good = makePack();

/** A fresh demo pack, changed by `change` (which gets the pack and its first skill). */
function broken(change) {
  const pack = makePack();
  change(pack, pack.skills[0]);
  return pack;
}

/** Wrap a skill's generator so every question it makes is changed by `edit`. */
function editQuestions(skill, edit) {
  const original = skill.generate;
  skill.generate = (rng, level) => { const q = original(rng, level); edit(q); return q; };
}

const firstWrong = (q) => q.choices.find((c) => c.value !== q.answer);

export const bad = [
  { name: "duplicate skill ids", value: broken((p, s) => p.skills.push({ ...s })), mentions: ["skills[1].id", "unique"] },
  { name: "prerequisite pointing to an unknown skill", value: broken((p, s) => s.prerequisites.push("demo.multiply")), mentions: ["skills[0].prerequisites[0]", "demo.multiply"] },
  { name: "skill id not starting with the pack id", value: broken((p, s) => (s.id = "maths.add")), mentions: ["skills[0].id", "demo."] },
  { name: "mistake missing its nudge", value: broken((p, s) => delete s.mistakes["off-by-one"].nudge), mentions: ["skills[0].mistakes.off-by-one", "nudge"] },
  { name: "a nudge that is neither text nor a fill-in", value: broken((p, s) => (s.mistakes.subtracted.nudge = 42)), mentions: ["skills[0].mistakes.subtracted.nudge", "function"] },
  { name: "levels not numbered 1, 2, 3", value: broken((p, s) => (s.levels[1].level = 3)), mentions: ["skills[0].levels[1].level", "2"] },
  { name: "type-in skill with no check()", value: broken((p, s) => delete s.check), mentions: ["skills[0]", "check"] },
  { name: "unknown widget type in a skill", value: broken((p, s) => s.widgets.push("slider")), mentions: ["skills[0].widgets[2]", "slider"] },
  {
    name: "generator making two correct choices",
    value: broken((p, s) => editQuestions(s, (q) => { if (q.choices) firstWrong(q).value = q.answer; })),
    mentions: ["skills[0].generate(level 1", "2 correct choices"],
  },
  {
    name: "generator making a choice with no mistakeId field",
    value: broken((p, s) => editQuestions(s, (q) => { if (q.choices) delete firstWrong(q).mistakeId; })),
    mentions: ["skills[0].generate(level 1", "mistakeId"],
  },
  {
    name: "generator naming a mistake the skill doesn't have",
    value: broken((p, s) => editQuestions(s, (q) => { if (q.choices) firstWrong(q).mistakeId = "guessed"; })),
    mentions: ["skills[0].generate(level 1", "guessed"],
  },
  {
    name: "generator using a widget the skill doesn't list",
    value: broken((p, s) => editQuestions(s, (q) => { if (q.level === 2) q.widget = "fraction-bar"; })),
    mentions: ["skills[0].generate(level 2", "fraction-bar"],
  },
  {
    name: "generator giving a different question for the same seed",
    value: broken((p, s) => { let calls = 0; editQuestions(s, (q) => { calls += 1; q.prompt += ` (try ${calls})`; }); }),
    mentions: ["skills[0].generate", "same seed"],
  },
  {
    name: "generator that crashes",
    value: broken((p, s) => (s.generate = () => { throw new Error("oops"); })),
    mentions: ["skills[0].generate(level 1", "oops"],
  },
];
