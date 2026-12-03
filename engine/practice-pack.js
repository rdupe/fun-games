// Practice fraction questions for the stand-in engine (engine/stub.js).
// NOT real teaching: every hint starts with "[practice]". Real fraction lessons come from
// lessons/fractions/LESSON.md (session 4). This pack only gives games something to play with.

/** @typedef {import("./types.js").Skill} Skill */
/** @typedef {import("./rng.js").Rng} Rng */

export const PRACTICE_SKILL_ID = "practice.fractions";

/** How many equal parts, and what each part is called. */
const PART_NAMES = /** @type {Record<number, string>} */ ({ 2: "halves", 3: "thirds", 4: "quarters", 5: "fifths", 6: "sixths", 8: "eighths", 10: "tenths", 12: "twelfths" });
/** The most parts allowed at each level. */
const MAX_PARTS = /** @type {Record<number, number>} */ ({ 1: 4, 2: 8, 3: 12 });

/** @param {Rng} rng @param {number} level */
function pickParts(rng, level) {
  return rng.pick(Object.keys(PART_NAMES).map(Number).filter((parts) => parts <= MAX_PARTS[level]));
}

/** "3 of the 4 equal parts are shaded. What fraction is shaded?" (multiple choice) @param {Rng} rng @param {number} level */
function shadedQuestion(rng, level) {
  const parts = pickParts(rng, level);
  const shaded = rng.int(1, parts - 1);
  const unshaded = parts - shaded;
  const options = rng.shuffle([
    { value: { n: shaded, d: parts }, mistakeId: null },
    { value: { n: parts, d: shaded }, mistakeId: "flipped" },
    unshaded === shaded
      ? { value: { n: shaded + 1, d: parts }, mistakeId: null }
      : { value: { n: unshaded, d: parts }, mistakeId: "counted-unshaded" },
    { value: { n: shaded, d: parts + 1 }, mistakeId: null },
  ]);
  return {
    skillId: PRACTICE_SKILL_ID,
    level,
    widget: /** @type {const} */ ("multiple-choice"),
    prompt: `${shaded} of the ${parts} equal parts ${shaded === 1 ? "is" : "are"} shaded. What fraction is shaded?`,
    data: { shaded, parts },
    answer: { n: shaded, d: parts },
    choices: options.map((option, i) => ({ id: "abcd"[i], label: `${option.value.n}/${option.value.d}`, ...option })),
  };
}

/** "How many quarters make one whole?" or "What is 3/4 of 12?" (type the answer) @param {Rng} rng @param {number} level */
function typeInQuestion(rng, level) {
  const parts = pickParts(rng, level);
  const base = { skillId: PRACTICE_SKILL_ID, level, widget: /** @type {const} */ ("number-entry") };
  if (level === 1) {
    return { ...base, prompt: `How many ${PART_NAMES[parts]} make one whole?`, data: { kind: "parts", parts }, answer: parts };
  }
  const whole = parts * rng.int(2, 5);
  const top = level === 2 ? 1 : rng.int(1, parts - 1);
  return { ...base, prompt: `What is ${top}/${parts} of ${whole}?`, data: { kind: "of", top, parts, whole }, answer: (top * whole) / parts };
}

/** @type {Skill} */
const fractions = {
  id: PRACTICE_SKILL_ID,
  title: "Practice fractions",
  practises: "Practice questions for testing games (not a real lesson)",
  curriculum: { code: "TODO", summary: "TODO", url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics" },
  prerequisites: [],
  levels: [
    { level: 1, about: "halves, thirds and quarters" },
    { level: 2, about: "up to eighths" },
    { level: 3, about: "up to twelfths" },
  ],
  widgets: ["multiple-choice", "number-entry"],

  generate(rng, level) {
    return rng.pick(["shaded", "type-in"]) === "shaded" ? shadedQuestion(rng, level) : typeInQuestion(rng, level);
  },

  check(question, response) {
    if (question.widget === "multiple-choice") {
      const choice = question.choices?.find((c) => c.id === response);
      if (!choice) return { correct: false, mistakeId: null };
      const right = choice.value.n === question.answer.n && choice.value.d === question.answer.d;
      return { correct: right, mistakeId: right ? null : choice.mistakeId };
    }
    const typed = Number(String(response).trim());
    return { correct: typed === question.answer, mistakeId: null };
  },

  mistakes: {
    flipped: {
      label: "Swapped the top and bottom numbers",
      nudge: "[practice] The bottom number counts all the parts.",
      hint: "[practice] Count all the parts first. That's the bottom number.",
    },
    "counted-unshaded": {
      label: "Counted the parts that aren't shaded",
      nudge: "[practice] Which parts are shaded?",
      hint: "[practice] The top number counts only the shaded parts.",
    },
  },
  genericHints: {
    nudge: "[practice] Have another look at the question.",
    hint: "[practice] Try drawing it, then count.",
  },

  workedExample(question) {
    const d = /** @type {Record<string, any>} */ (question.data);
    if (question.widget === "multiple-choice") {
      return [`Count all the parts: there are ${d.parts}.`, `Count the shaded parts: there are ${d.shaded}.`, `So the fraction shaded is ${d.shaded}/${d.parts}.`];
    }
    if (d.kind === "parts") return [`One whole cut into ${PART_NAMES[d.parts]} has ${d.parts} equal parts.`, `So ${d.parts} ${PART_NAMES[d.parts]} make one whole.`];
    const group = d.whole / d.parts;
    return [`Split ${d.whole} into ${d.parts} equal groups: each group has ${group}.`, `Take ${d.top} of those groups: ${d.top} × ${group} = ${d.top * group}.`];
  },
};

/** The practice pack. The stub serves only this skill. */
export default {
  schemaVersion: /** @type {const} */ (1),
  id: "practice",
  title: "Practice",
  grade: 5,
  lesson: "none: practice questions for the stand-in engine",
  skills: [fractions],
};
