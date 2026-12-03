// Validators: check that something follows its contract in docs/CONTRACTS.md.
// Each returns { ok, errors }, where errors are plain sentences naming the exact spot.
// They never throw: bad input is reported, not crashed on.

import { isId, isHexColour, isPlainObject, describe, at, createReport } from "./lib/check.js";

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

/** @param {Report} report @param {Obj} obj @param {string} key @param {string} label */
function checkFunction(report, obj, key, label) {
  if (obj[key] === undefined) missing(report, "", key, label);
  else if (typeof obj[key] !== "function") report.add(key, `must be a function, but got ${describe(obj[key])}`);
}

/** @param {Report} report @param {unknown} value @param {string} path */
function checkWidgetType(report, value, path) {
  if (!KNOWN_WIDGETS.includes(/** @type {any} */ (value))) {
    report.add(path, `must be one of the known widget types (${KNOWN_WIDGETS.join(", ")}), but got ${describe(value)}`);
  }
}

// ---------- 5. Widget ----------

export const validateWidget = validator("The widget", (widget, report, label) => {
  checkSchemaVersion(report, widget, label);
  if (widget.type === undefined) missing(report, "", "type", label);
  else checkWidgetType(report, widget.type, "type");
  checkFunction(report, widget, "mount", label);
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
  checkFunction(report, style, "start", label);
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
