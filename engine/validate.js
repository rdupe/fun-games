// Validators: check that something follows its contract in docs/CONTRACTS.md.
// Each returns { ok, errors }, where errors are plain sentences naming the exact spot.
// They never throw: bad input is reported, not crashed on.

import { createRng } from "./rng.js";
import { isId, isSkillId, isHexColour, isNickname, isPlainObject, sameValue, describe, at, createReport } from "./lib/check.js";

/** @typedef {import("./types.js").ValidationResult} ValidationResult */
/** @typedef {ReturnType<typeof createReport>} Report */
/** @typedef {Record<string, any>} Obj */

/** The five known widget types (CONTRACTS.md section 5). */
export const KNOWN_WIDGETS = Object.freeze(["multiple-choice", "number-entry", "fraction-bar", "number-line", "bar-model"]);
/** Every game style must support these three. */
export const CORE_WIDGETS = Object.freeze(["multiple-choice", "number-entry", "fraction-bar"]);

const LINE_KEYS = ["correct", "wrongGentle", "hintIntro", "levelUp", "mastered", "roundEnd"];
const MAX_LINE_LENGTH = 60;

// ---------- Shared checks ----------

/**
 * Wrap a contract check so it always returns { ok, errors } and never throws.
 * @param {string} label  How to name the whole thing in messages, e.g. "The world".
 * @param {(value: Obj, report: Report, label: string) => void} check
 * @returns {(value: unknown) => ValidationResult}
 */
function validator(label, check) {
  return (value) => {
    const report = createReport();
    try {
      if (!isPlainObject(value)) report.add("", `${label} must be an object, but got ${describe(value)}`);
      else check(value, report, label);
    } catch (error) {
      report.add("", `${label} could not be fully checked (${error instanceof Error ? error.message : String(error)})`);
    }
    return report.result();
  };
}

/** Report a missing field. At the top level, name the thing itself ("The world is missing ..."). */
function missing(/** @type {Report} */ report, /** @type {string} */ path, /** @type {string} */ key, /** @type {string} */ label) {
  report.add("", `${path === "" ? label : path} is missing "${key}"`);
}

/** @param {Report} report @param {Obj} obj @param {string} label */
function checkSchemaVersion(report, obj, label) {
  if (obj.schemaVersion === undefined) missing(report, "", "schemaVersion", label);
  else if (obj.schemaVersion !== 1) report.add("schemaVersion", `must be 1, but got ${describe(obj.schemaVersion)}`);
}

/** @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label @param {string} example */
function checkId(report, obj, path, key, label, example) {
  const value = obj[key];
  if (value === undefined) missing(report, path, key, label);
  else if (!isId(value)) {
    report.add(at(path, key), `must be lowercase words joined by dashes (like "${example}"), but got ${describe(value)}`);
  }
}

/** @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label */
function checkText(report, obj, path, key, label) {
  const value = obj[key];
  if (value === undefined) missing(report, path, key, label);
  else if (typeof value !== "string" || value.trim() === "") report.add(at(path, key), `must be some text, but got ${describe(value)}`);
}

/**
 * A nudge or hint: fixed text, or a fill-in function (question, response) => text (D-025).
 * @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label
 */
function checkWording(report, obj, path, key, label) {
  const value = obj[key];
  if (value === undefined) missing(report, path, key, label);
  else if (typeof value !== "function" && (typeof value !== "string" || value.trim() === "")) {
    report.add(at(path, key), `must be some text, or a function that writes it from the question, but got ${describe(value)}`);
  }
}

/** @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label */
function checkFunction(report, obj, path, key, label) {
  if (obj[key] === undefined) missing(report, path, key, label);
  else if (typeof obj[key] !== "function") report.add(at(path, key), `must be a function, but got ${describe(obj[key])}`);
}

/** The biggest seed the random generator tells apart (D-019). */
const MAX_SEED = 4294967295;

/**
 * A whole number from `min` to `max`.
 * @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label
 * @param {number} min @param {number} [max]
 */
function checkWhole(report, obj, path, key, label, min, max = Infinity) {
  const value = obj[key];
  if (value === undefined) missing(report, path, key, label);
  else if (!Number.isInteger(value) || value < min || value > max) {
    const range = max === Infinity ? `a whole number from ${min} up` : `a whole number from ${min.toLocaleString("en-US")} to ${max.toLocaleString("en-US")}`;
    report.add(at(path, key), `must be ${range}, but got ${describe(value)}`);
  }
}

/** @param {Report} report @param {Obj} obj @param {string} path @param {string} key @param {string} label */
function checkSkillId(report, obj, path, key, label) {
  const value = obj[key];
  if (value === undefined) missing(report, path, key, label);
  else if (!isSkillId(value)) report.add(at(path, key), `must be a skill id like "fractions.equivalent", but got ${describe(value)}`);
}

/** Show a value exactly, for messages about answers. @param {unknown} value */
function show(value) {
  try {
    return JSON.stringify(value) ?? describe(value);
  } catch {
    return describe(value);
  }
}

/** @param {Report} report @param {unknown} value @param {string} path */
function checkWidgetType(report, value, path) {
  if (!KNOWN_WIDGETS.includes(/** @type {any} */ (value))) {
    report.add(path, `must be one of the known widget types (${KNOWN_WIDGETS.join(", ")}), but got ${describe(value)}`);
  }
}

// ---------- 1. Skill pack ----------

const SEEDS_PER_LEVEL = 5;

export const validatePack = validator("The pack", (pack, report, label) => {
  checkSchemaVersion(report, pack, label);
  checkId(report, pack, "", "id", label, "fractions");
  checkText(report, pack, "", "title", label);
  checkWhole(report, pack, "", "grade", label, 1);
  checkText(report, pack, "", "lesson", label);

  const skills = pack.skills;
  if (skills === undefined) return missing(report, "", "skills", label);
  if (!Array.isArray(skills)) return report.add("skills", `must be a list of skills, but got ${describe(skills)}`);
  if (skills.length === 0) report.add("skills", "needs at least one skill");
  const prefix = isId(pack.id) ? `${pack.id}.` : null;
  const skillIds = skills.map((skill) => (isPlainObject(skill) ? skill.id : undefined));
  const seen = new Set();
  skills.forEach((skill, i) => {
    const path = at("skills", i);
    if (!isPlainObject(skill)) return report.add(path, `must be an object, but got ${describe(skill)}`);
    checkSkillId(report, skill, path, "id", label);
    if (prefix && isSkillId(skill.id) && !skill.id.startsWith(prefix)) {
      report.add(at(path, "id"), `must start with the pack id "${prefix}" (like "${prefix}add"), but got ${describe(skill.id)}`);
    }
    if (seen.has(skill.id)) report.add(at(path, "id"), `is "${skill.id}", which another skill already uses; skill ids must be unique`);
    seen.add(skill.id);
    checkSkill(report, skill, path, label, prefix, skillIds);
  });
});

/** @param {Report} report @param {Obj} skill @param {string} path @param {string} label @param {string | null} prefix @param {unknown[]} skillIds */
function checkSkill(report, skill, path, label, prefix, skillIds) {
  checkText(report, skill, path, "title", label);
  checkText(report, skill, path, "practises", label);

  const curriculum = skill.curriculum;
  if (curriculum === undefined) missing(report, path, "curriculum", label);
  else if (!isPlainObject(curriculum)) report.add(at(path, "curriculum"), `must be an object, but got ${describe(curriculum)}`);
  else for (const key of ["code", "summary", "url"]) checkText(report, curriculum, at(path, "curriculum"), key, label);

  const prereqs = skill.prerequisites;
  if (prereqs === undefined) missing(report, path, "prerequisites", label);
  else if (!Array.isArray(prereqs)) report.add(at(path, "prerequisites"), `must be a list of skill ids, but got ${describe(prereqs)}`);
  else {
    prereqs.forEach((id, i) => {
      const p = at(at(path, "prerequisites"), i);
      if (!isSkillId(id)) report.add(p, `must be a skill id like "fractions.equivalent", but got ${describe(id)}`);
      else if (prefix && id.startsWith(prefix) && !skillIds.includes(id)) report.add(p, `is "${id}", which isn't a skill in this pack`);
    });
  }

  const levelsOk = checkLevels(report, skill, path, label);

  const widgets = skill.widgets;
  if (widgets === undefined) missing(report, path, "widgets", label);
  else if (!Array.isArray(widgets)) report.add(at(path, "widgets"), `must be a list of widget types, but got ${describe(widgets)}`);
  else {
    if (widgets.length === 0) report.add(at(path, "widgets"), "needs at least one widget type");
    widgets.forEach((type, i) => checkWidgetType(report, type, at(at(path, "widgets"), i)));
    const typeIn = widgets.filter((type) => type !== "multiple-choice");
    if (skill.check === undefined && typeIn.length > 0) {
      report.add(path, `needs a check() function, because it uses ${typeIn.join(", ")} (only multiple-choice skills can leave it out)`);
    }
  }
  if (skill.check !== undefined) checkFunction(report, skill, path, "check", label);
  checkFunction(report, skill, path, "generate", label);
  checkFunction(report, skill, path, "workedExample", label);

  const mistakes = skill.mistakes;
  if (mistakes === undefined) missing(report, path, "mistakes", label);
  else if (!isPlainObject(mistakes)) report.add(at(path, "mistakes"), `must be an object keyed by mistake id, but got ${describe(mistakes)}`);
  else {
    for (const [id, mistake] of Object.entries(mistakes)) {
      const p = at(at(path, "mistakes"), id);
      if (!isId(id)) report.add(p, `is not a mistake id like "same-numerator"`);
      if (!isPlainObject(mistake)) { report.add(p, `must be an object, but got ${describe(mistake)}`); continue; }
      checkText(report, mistake, p, "label", label);
      for (const key of ["nudge", "hint"]) checkWording(report, mistake, p, key, label);
    }
  }

  const generic = skill.genericHints;
  if (generic === undefined) missing(report, path, "genericHints", label);
  else if (!isPlainObject(generic)) report.add(at(path, "genericHints"), `must be an object, but got ${describe(generic)}`);
  else for (const key of ["nudge", "hint"]) checkText(report, generic, at(path, "genericHints"), key, label);

  if (levelsOk && typeof skill.generate === "function") checkGenerated(report, skill, path, label);
}

/** Levels must be numbered 1, 2, 3… Returns true when they're all fine. @param {Report} report @param {Obj} skill @param {string} path @param {string} label */
function checkLevels(report, skill, path, label) {
  const levels = skill.levels;
  const where = at(path, "levels");
  if (levels === undefined) { missing(report, path, "levels", label); return false; }
  if (!Array.isArray(levels)) { report.add(where, `must be a list of levels, but got ${describe(levels)}`); return false; }
  if (levels.length === 0) { report.add(where, "needs at least one level"); return false; }
  let ok = true;
  levels.forEach((level, i) => {
    const p = at(where, i);
    if (!isPlainObject(level)) { report.add(p, `must be an object, but got ${describe(level)}`); ok = false; return; }
    if (level.level !== i + 1) { report.add(at(p, "level"), `must be ${i + 1} (levels are numbered 1, 2, 3… in order), but got ${describe(level.level)}`); ok = false; }
    checkText(report, level, p, "about", label);
  });
  return ok;
}

/**
 * Run the skill's generate() with 5 seeds at every level and check each question it makes.
 * Stops at the first bad seed for a level, so one mistake doesn't produce five messages.
 * @param {Report} report @param {Obj} skill @param {string} path @param {string} label
 */
function checkGenerated(report, skill, path, label) {
  const mistakeIds = isPlainObject(skill.mistakes) ? Object.keys(skill.mistakes) : [];
  const widgets = Array.isArray(skill.widgets) ? skill.widgets : [];
  for (let level = 1; level <= skill.levels.length; level++) {
    for (let seed = 1; seed <= SEEDS_PER_LEVEL; seed++) {
      const where = `${path}.generate(level ${level}, seed ${seed})`;
      const found = createReport();
      const first = runGenerate(skill, level, seed, found, where);
      if (first.ok) {
        checkGeneratedQuestion(found, first.question, where, label, skill, level, mistakeIds, widgets);
        const second = runGenerate(skill, level, seed, found, where);
        if (second.ok && !sameValue(first.question, second.question)) {
          found.add(`${path}.generate`, `gave a different question the second time with the same seed (${seed}) at level ${level}; it must get all its randomness from rng`);
        }
      }
      const { errors } = found.result();
      for (const error of errors) report.add("", error);
      if (errors.length > 0) break;
    }
  }
}

/** @param {Obj} skill @param {number} level @param {number} seed @param {Report} report @param {string} where */
function runGenerate(skill, level, seed, report, where) {
  try {
    return { ok: true, question: skill.generate(createRng(seed), level) };
  } catch (error) {
    report.add(where, `crashed: ${error instanceof Error ? error.message : String(error)}`);
    return { ok: false, question: undefined };
  }
}

/**
 * @param {Report} report @param {unknown} q @param {string} where @param {string} label @param {Obj} skill
 * @param {number} level @param {string[]} mistakeIds @param {unknown[]} widgets
 */
function checkGeneratedQuestion(report, q, where, label, skill, level, mistakeIds, widgets) {
  if (!isPlainObject(q)) return report.add(where, `must return a question object, but returned ${describe(q)}`);
  for (const key of ["id", "seed"]) if (key in q) report.add(at(where, key), "must not be set by generate(); the engine adds it");
  checkQuestionFields(report, q, where, label, { withIdAndSeed: false });
  if (isSkillId(q.skillId) && q.skillId !== skill.id) report.add(at(where, "skillId"), `must be "${skill.id}" (this skill), but got ${describe(q.skillId)}`);
  if (Number.isInteger(q.level) && q.level !== level) report.add(at(where, "level"), `must be ${level} (the level asked for), but got ${describe(q.level)}`);
  if (KNOWN_WIDGETS.includes(/** @type {any} */ (q.widget)) && !widgets.includes(q.widget)) {
    report.add(at(where, "widget"), `is "${q.widget}", which isn't in this skill's widgets list (${widgets.join(", ")})`);
  }
  if (Array.isArray(q.choices)) {
    q.choices.forEach((choice, i) => {
      if (isPlainObject(choice) && isId(choice.mistakeId) && !mistakeIds.includes(choice.mistakeId)) {
        report.add(at(at(at(where, "choices"), i), "mistakeId"), `is "${choice.mistakeId}", which isn't one of this skill's mistakes (${mistakeIds.join(", ")})`);
      }
    });
  }
}

// ---------- 2. Question and public question ----------

/**
 * The checks every full question needs. Also used by validatePack for generated questions,
 * which don't have an id or seed yet.
 * @param {Report} report @param {Obj} q @param {string} path @param {string} label
 * @param {{ withIdAndSeed: boolean }} options
 */
function checkQuestionFields(report, q, path, label, { withIdAndSeed }) {
  if (withIdAndSeed) {
    checkText(report, q, path, "id", label);
    checkWhole(report, q, path, "seed", label, 0, MAX_SEED);
  }
  checkSkillId(report, q, path, "skillId", label);
  checkWhole(report, q, path, "level", label, 1);
  if (q.widget === undefined) missing(report, path, "widget", label);
  else checkWidgetType(report, q.widget, at(path, "widget"));
  checkText(report, q, path, "prompt", label);
  if (q.data === undefined) missing(report, path, "data", label);
  else if (!isPlainObject(q.data)) report.add(at(path, "data"), `must be an object (use {} if there's nothing extra), but got ${describe(q.data)}`);
  if (q.answer === undefined) missing(report, path, "answer", label);

  const choices = q.choices;
  const where = at(path, "choices");
  if (choices === undefined) {
    if (q.widget === "multiple-choice") missing(report, path, "choices", label);
    return;
  }
  if (!Array.isArray(choices)) return report.add(where, `must be a list, but got ${describe(choices)}`);
  if (choices.length < 2) report.add(where, `needs at least 2 choices, but has ${choices.length}`);
  const ids = new Set();
  const correct = [];
  choices.forEach((choice, i) => {
    const p = at(where, i);
    if (!isPlainObject(choice)) return report.add(p, `must be an object, but got ${describe(choice)}`);
    checkText(report, choice, p, "id", label);
    if (ids.has(choice.id)) report.add(at(p, "id"), `is "${choice.id}", which another choice already uses; choice ids must be unique`);
    ids.add(choice.id);
    checkText(report, choice, p, "label", label);
    if (!("value" in choice)) missing(report, p, "value", label);
    if (!("mistakeId" in choice)) report.add("", `${p} is missing "mistakeId" (use null for the correct choice or a plain wrong answer)`);
    else if (choice.mistakeId !== null && !isId(choice.mistakeId)) {
      report.add(at(p, "mistakeId"), `must be a mistake id like "same-numerator", or null, but got ${describe(choice.mistakeId)}`);
    }
    if ("value" in choice && sameValue(choice.value, q.answer)) correct.push(choice.id);
  });
  if (q.answer !== undefined && correct.length === 0) report.add(where, `has no correct choice: no choice's value equals the answer ${show(q.answer)}`);
  if (correct.length > 1) {
    report.add(where, `has ${correct.length} correct choices (${correct.join(", ")}); exactly one choice's value may equal the answer`);
  }
}

export const validateQuestion = validator("The question", (q, report, label) => {
  checkQuestionFields(report, q, "", label, { withIdAndSeed: true });
});

export const validatePublicQuestion = validator("The public question", (q, report, label) => {
  checkText(report, q, "", "id", label);
  checkSkillId(report, q, "", "skillId", label);
  checkWhole(report, q, "", "level", label, 1);
  if (q.widget === undefined) missing(report, "", "widget", label);
  else checkWidgetType(report, q.widget, "widget");
  checkText(report, q, "", "prompt", label);
  if (q.data === undefined) missing(report, "", "data", label);
  else if (!isPlainObject(q.data)) report.add("data", `must be an object, but got ${describe(q.data)}`);
  if ("answer" in q) report.add("answer", "must not be in a public question: games never see answers");
  if ("seed" in q) report.add("seed", "must not be in a public question: a game could use it to rebuild the answer");
  for (const key of Object.keys(q)) {
    if (!PUBLIC_FIELDS.includes(key) && key !== "answer" && key !== "seed") {
      report.add(at("", key), `is not allowed in a public question (allowed: ${PUBLIC_FIELDS.join(", ")})`);
    }
  }

  const choices = q.choices;
  if (choices === undefined) return;
  if (!Array.isArray(choices)) return report.add("choices", `must be a list, but got ${describe(choices)}`);
  choices.forEach((choice, i) => {
    const p = at("choices", i);
    if (!isPlainObject(choice)) return report.add(p, `must be an object, but got ${describe(choice)}`);
    checkText(report, choice, p, "id", label);
    checkText(report, choice, p, "label", label);
    for (const key of Object.keys(choice)) {
      if (key === "value" || key === "mistakeId") report.add(at(p, key), "must not be in a public question: it gives the answer away");
      else if (key !== "id" && key !== "label") report.add(at(p, key), "is not allowed in a public question (a choice may only have id and label)");
    }
  });
});

/** The only fields a public question may have (D-019). */
const PUBLIC_FIELDS = ["id", "skillId", "level", "widget", "prompt", "data", "choices"];

// ---------- 3. Answer result and hint ----------

/** Which kind of hint goes with each level of the hint ladder. */
const HINT_KINDS = /** @type {Record<number, string>} */ ({ 1: "nudge", 2: "hint", 3: "worked" });
const NEXT_STEPS = ["same-question", "retry-similar", "next-question"];

/** @param {Report} report @param {unknown} hint @param {string} label */
function checkHint(report, hint, label) {
  if (!isPlainObject(hint)) return report.add("hint", `must be a hint object, but got ${describe(hint)}`);
  const expectedKind = HINT_KINDS[hint.level];
  if (expectedKind === undefined) report.add("hint.level", `must be 1, 2 or 3, but got ${describe(hint.level)}`);
  else if (hint.kind !== expectedKind) report.add("hint.kind", `must be "${expectedKind}" for a level ${hint.level} hint, but got ${describe(hint.kind)}`);
  checkText(report, hint, "hint", "text", label);
  if (hint.kind === "worked") {
    const steps = hint.steps;
    if (!Array.isArray(steps) || steps.length === 0 || steps.some((step) => typeof step !== "string" || step.trim() === "")) {
      report.add("hint.steps", `must be a list of steps (text) for a worked example, but got ${describe(steps)}`);
    }
  } else if (hint.steps !== null) {
    report.add("hint.steps", `must be null unless the hint is a worked example, but got ${describe(hint.steps)}`);
  }
}

export const validateAnswerResult = validator("The answer result", (r, report, label) => {
  for (const key of ["correct", "firstTry"]) {
    if (r[key] === undefined) missing(report, "", key, label);
    else if (typeof r[key] !== "boolean") report.add(key, `must be true or false, but got ${describe(r[key])}`);
  }
  if (r.firstTry === true && r.correct === false) report.add("firstTry", "can only be true when correct is true (it means right on the first attempt)");

  if (!("mistakeId" in r)) missing(report, "", "mistakeId", label);
  else if (r.mistakeId !== null && !isId(r.mistakeId)) report.add("mistakeId", `must be a mistake id like "same-numerator", or null, but got ${describe(r.mistakeId)}`);
  else if (r.correct === true && r.mistakeId !== null) report.add("mistakeId", "must be null when the answer is correct");

  const hint = r.hint;
  if (!("hint" in r)) missing(report, "", "hint", label);
  else if (r.correct === true && hint !== null) report.add("hint", "must be null when the answer is correct");
  else if (r.correct === false && hint === null) report.add("hint", "must be given when the answer is wrong (the hint ladder)");
  else if (r.correct === false) checkHint(report, hint, label);

  const next = r.next;
  if (next === undefined) missing(report, "", "next", label);
  else if (!NEXT_STEPS.includes(next)) report.add("next", `must be "same-question", "retry-similar" or "next-question", but got ${describe(next)}`);
  else {
    const level = isPlainObject(hint) ? hint.level : undefined;
    const [expected, when] =
      r.correct === true ? ["next-question", "after a correct answer"]
      : level === 3 ? ["retry-similar", "after the worked example (the third miss)"]
      : level === 1 || level === 2 ? ["same-question", "after a nudge or hint, so the player can try again"]
      : [null, ""];
    if (expected !== null && next !== expected) report.add("next", `must be "${expected}" ${when}, but got ${describe(next)}`);
  }

  const progress = r.progress;
  if (progress === undefined) missing(report, "", "progress", label);
  else if (!isPlainObject(progress)) report.add("progress", `must be an object, but got ${describe(progress)}`);
  else {
    checkSkillId(report, progress, "progress", "skillId", label);
    checkWhole(report, progress, "progress", "level", label, 1);
    if (!STATUSES.includes(progress.status)) report.add("progress.status", `must be "new", "learning" or "mastered", but got ${describe(progress.status)}`);
    const recent = progress.recent;
    if (!Array.isArray(recent) || recent.length > 5 || recent.some((x) => typeof x !== "boolean")) {
      report.add("progress.recent", `must be a list of up to 5 true/false results, but got ${describe(recent)}`);
    }
  }
});

// ---------- 5. Widget ----------

export const validateWidget = validator("The widget", (widget, report, label) => {
  checkSchemaVersion(report, widget, label);
  if (widget.type === undefined) missing(report, "", "type", label);
  else checkWidgetType(report, widget.type, "type");
  checkFunction(report, widget, "", "mount", label);
});

// ---------- 6. Game style ----------

export const validateGameStyle = validator("The game style", (style, report, label) => {
  checkSchemaVersion(report, style, label);
  checkId(report, style, "", "id", label, "garden");
  checkText(report, style, "", "title", label);
  const widgets = style.widgets;
  if (widgets === undefined) missing(report, "", "widgets", label);
  else if (!Array.isArray(widgets)) report.add("widgets", `must be a list of widget types, but got ${describe(widgets)}`);
  else {
    widgets.forEach((type, i) => checkWidgetType(report, type, at("widgets", i)));
    for (const core of CORE_WIDGETS) {
      if (!widgets.includes(core)) report.add("widgets", `is missing the core widget "${core}" (every game style must support all three)`);
    }
  }
  checkFunction(report, style, "", "start", label);
});

// ---------- 7. World ----------

export const validateWorld = validator("The world", (world, report, label) => {
  checkSchemaVersion(report, world, label);
  checkId(report, world, "", "id", label, "lightning-league");
  checkText(report, world, "", "title", label);

  const palette = world.palette;
  if (palette === undefined) missing(report, "", "palette", label);
  else if (!isPlainObject(palette)) report.add("palette", `must be an object with four colours, but got ${describe(palette)}`);
  else {
    for (const key of ["primary", "accent", "background", "text"]) {
      if (palette[key] === undefined) missing(report, "palette", key, label);
      else if (!isHexColour(palette[key])) {
        report.add(at("palette", key), `must be a hex colour like "#1E88E5" or "#FFF", but got ${describe(palette[key])}`);
      }
    }
  }

  const characters = world.characters;
  if (characters === undefined) missing(report, "", "characters", label);
  else if (!Array.isArray(characters)) report.add("characters", `must be a list, but got ${describe(characters)}`);
  else {
    characters.forEach((character, i) => {
      const path = at("characters", i);
      if (!isPlainObject(character)) return report.add(path, `must be an object, but got ${describe(character)}`);
      checkId(report, character, path, "id", label, "coach-bolt");
      checkText(report, character, path, "name", label);
      checkText(report, character, path, "role", label);
      if (character.sprite !== undefined) checkText(report, character, path, "sprite", label);
    });
  }

  const lines = world.lines;
  if (lines === undefined) missing(report, "", "lines", label);
  else if (!isPlainObject(lines)) report.add("lines", `must be an object of line lists, but got ${describe(lines)}`);
  else {
    for (const key of LINE_KEYS) if (lines[key] === undefined) missing(report, "lines", key, label);
    for (const [key, list] of Object.entries(lines)) {
      const path = at("lines", key);
      if (!Array.isArray(list)) { report.add(path, `must be a list of lines, but got ${describe(list)}`); continue; }
      if (list.length === 0) report.add(path, "needs at least one line");
      list.forEach((line, i) => {
        if (typeof line !== "string" || line.trim() === "") return report.add(at(path, i), `must be some text, but got ${describe(line)}`);
        const length = [...line].length;
        if (length > MAX_LINE_LENGTH) report.add(at(path, i), `is ${length} characters long; the most allowed is ${MAX_LINE_LENGTH}`);
      });
    }
  }

  const sounds = world.sounds;
  if (sounds !== undefined) {
    if (!isPlainObject(sounds)) report.add("sounds", `must be an object of sound files, but got ${describe(sounds)}`);
    else for (const key of Object.keys(sounds)) checkText(report, sounds, "sounds", key, label);
  }
});

// ---------- 8. Progress data ----------

const STATUSES = ["new", "learning", "mastered"];

/** Is this a real calendar date written "YYYY-MM-DD"? @param {unknown} value */
function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** @param {Report} report @param {Obj} s @param {string} path @param {string} label */
function checkSkillProgress(report, s, path, label) {
  checkWhole(report, s, path, "level", label, 1);
  if (s.status === undefined) missing(report, path, "status", label);
  else if (!STATUSES.includes(s.status)) report.add(at(path, "status"), `must be "new", "learning" or "mastered", but got ${describe(s.status)}`);

  const recent = s.recent;
  if (recent === undefined) missing(report, path, "recent", label);
  else if (!Array.isArray(recent)) report.add(at(path, "recent"), `must be a list of true/false results, but got ${describe(recent)}`);
  else {
    if (recent.length > 5) report.add(at(path, "recent"), `has ${recent.length} results; it keeps only the last 5`);
    recent.forEach((r, i) => { if (typeof r !== "boolean") report.add(at(at(path, "recent"), i), `must be true or false, but got ${describe(r)}`); });
  }

  const tryAgain = s.tryAgain;
  if (tryAgain === undefined) missing(report, path, "tryAgain", label);
  else if (!Array.isArray(tryAgain)) report.add(at(path, "tryAgain"), `must be a list, but got ${describe(tryAgain)}`);
  else {
    tryAgain.forEach((item, i) => {
      const p = at(at(path, "tryAgain"), i);
      if (!isPlainObject(item)) return report.add(p, `must be an object, but got ${describe(item)}`);
      checkWhole(report, item, p, "seed", label, 0, MAX_SEED);
      checkWhole(report, item, p, "level", label, 1);
      checkWhole(report, item, p, "dueAfter", label, 0);
    });
  }

  const mistakes = s.mistakes;
  if (mistakes === undefined) missing(report, path, "mistakes", label);
  else if (!isPlainObject(mistakes)) report.add(at(path, "mistakes"), `must be an object of counts, but got ${describe(mistakes)}`);
  else {
    for (const id of Object.keys(mistakes)) {
      if (!isId(id)) report.add(at(at(path, "mistakes"), id), `is not a mistake id like "same-numerator"`);
      checkWhole(report, mistakes, at(path, "mistakes"), id, label, 0);
    }
  }

  if (s.lastPlayed === undefined) missing(report, path, "lastPlayed", label);
  else if (s.lastPlayed !== null && !isDate(s.lastPlayed)) report.add(at(path, "lastPlayed"), `must be a date written YYYY-MM-DD (like "2026-12-05"), or null if never played, but got ${describe(s.lastPlayed)}`);
}

export const validateProgress = validator("The progress data", (data, report, label) => {
  checkSchemaVersion(report, data, label);
  const profiles = data.profiles;
  if (profiles === undefined) return missing(report, "", "profiles", label);
  if (!isPlainObject(profiles)) return report.add("profiles", `must be an object keyed by nickname, but got ${describe(profiles)}`);
  for (const [nickname, profile] of Object.entries(profiles)) {
    const p = at("profiles", nickname);
    if (!isNickname(nickname)) report.add(p, `has the nickname "${nickname}", but a nickname must be 1 to 20 letters, numbers or spaces, without "@" or spaces at either end`);
    if (!isPlainObject(profile)) { report.add(p, `must be an object, but got ${describe(profile)}`); continue; }
    if (profile.skills === undefined) { missing(report, p, "skills", label); continue; }
    if (!isPlainObject(profile.skills)) { report.add(at(p, "skills"), `must be an object keyed by skill id, but got ${describe(profile.skills)}`); continue; }
    for (const [skillId, skill] of Object.entries(profile.skills)) {
      const sp = at(at(p, "skills"), skillId);
      if (!isSkillId(skillId)) report.add(sp, `is not a skill id like "fractions.equivalent"`);
      if (!isPlainObject(skill)) report.add(sp, `must be an object, but got ${describe(skill)}`);
      else checkSkillProgress(report, skill, sp, label);
    }
  }
});
