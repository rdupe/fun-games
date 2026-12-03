// Small helpers shared by the validators in engine/validate.js.
// None of them throw: whatever they're given, they answer or describe it.

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX_COLOUR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Is this a valid id: lowercase letters and digits joined by single dashes?
 * @param {unknown} value
 * @returns {boolean}
 */
export function isId(value) {
  return typeof value === "string" && ID.test(value);
}

/**
 * Is this a skill id: "<pack>.<skill>", two valid ids joined by a dot (like "fractions.equivalent")?
 * @param {unknown} value
 * @returns {boolean}
 */
export function isSkillId(value) {
  if (typeof value !== "string") return false;
  const parts = value.split(".");
  return parts.length === 2 && parts.every(isId);
}

const NICKNAME = /^[\p{L}\p{M}\p{N}](?:[\p{L}\p{M}\p{N} ]*[\p{L}\p{M}\p{N}])?$/u;

/**
 * Is this a nickname (D-036): 1–20 letters (any language), numbers or spaces, with no space at
 * either end? There's no room for "@", so an email address can't be a nickname.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isNickname(value) {
  return typeof value === "string" && [...value].length <= 20 && NICKNAME.test(value);
}

/**
 * Is this a hex colour like "#1E88E5" or "#FFF"?
 * @param {unknown} value
 * @returns {boolean}
 */
export function isHexColour(value) {
  return typeof value === "string" && HEX_COLOUR.test(value);
}

/**
 * Is this a plain { } object (not null, not a list)?
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Do two values have the same contents? Works for numbers, text, true/false, null,
 * lists and objects (key order doesn't matter). Used to find the correct choice.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
export function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => sameValue(item, b[i]));
  }
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return keysA.length === keysB.length && keysA.every((key) => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
}

/**
 * Describe any value in a few words, for error messages ("but got text \"abc\"").
 * @param {unknown} value
 * @returns {string}
 */
export function describe(value) {
  if (value === undefined) return "nothing";
  if (value === null) return "null";
  if (typeof value === "string") return `text "${value.length > 30 ? value.slice(0, 27) + "..." : value}"`;
  if (typeof value === "number") return `the number ${String(value)}`;
  if (typeof value === "boolean") return String(value);
  if (typeof value === "function") return "a function";
  if (Array.isArray(value)) return `a list of ${value.length}`;
  if (typeof value === "object") return "an object";
  return String(value);
}

/**
 * Build the location of a field for error messages:
 * at("skills", 0) → "skills[0]", at("skills[0]", "mistakes") → "skills[0].mistakes".
 * Names with dots or spaces go in brackets: at("skills", "demo.add") → 'skills["demo.add"]'.
 * @param {string} path  Where we are so far ("" at the top).
 * @param {string | number} key  The next field name or list position.
 * @returns {string}
 */
export function at(path, key) {
  if (typeof key === "number") return `${path}[${key}]`;
  if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(key)) return `${path}[${JSON.stringify(key)}]`;
  return path === "" ? key : `${path}.${key}`;
}

/**
 * Collect problems as plain sentences, then hand back { ok, errors }.
 * @returns {{ add: (path: string, problem: string) => void, result: () => import("../types.js").ValidationResult }}
 */
export function createReport() {
  /** @type {string[]} */
  const errors = [];
  return {
    add(path, problem) {
      errors.push(path === "" ? problem : `${path} ${problem}`);
    },
    result() {
      return { ok: errors.length === 0, errors: [...errors] };
    },
  };
}
