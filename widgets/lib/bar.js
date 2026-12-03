// The fraction bar's logic (D-041): shading parts, the response, labels, and checking the question data.
// Pure logic, no web page needed, so it's tested in Node (widgets/tests/bar.test.js).

/** @typedef {{ n: number, d: number }} Fraction */

/** A bar with every part unshaded. @param {number} parts @returns {boolean[]} */
export function emptyBar(parts) {
  return Array.from({ length: parts }, () => false);
}

/** Shade or unshade one part. Returns a new bar. @param {boolean[]} bar @param {number} index */
export function toggle(bar, index) {
  return bar.map((shaded, i) => (i === index ? !shaded : shaded));
}

/** What the shade mode sends: how many parts are shaded, out of how many. @param {boolean[]} bar @returns {Fraction} */
export function shadeResponse(bar) {
  return { n: bar.filter(Boolean).length, d: bar.length };
}

/** A bar shaded from the left, for reference and compare bars. @param {Fraction} f */
export function shadedBar({ n, d }) {
  return Array.from({ length: d }, (_, i) => i < n);
}

/** "part 3 of 8, shaded". @param {number} index @param {number} parts @param {boolean} shaded */
export function partLabel(index, parts, shaded) {
  return `part ${index + 1} of ${parts}, ${shaded ? "shaded" : "not shaded"}`;
}

/** "First bar: 3 of 8 parts shaded". @param {string} which @param {Fraction} f */
export function barLabel(which, { n, d }) {
  return `${which} bar: ${n} of ${d} parts shaded`;
}

/** @param {unknown} f */
const isBarFraction = (f) =>
  typeof f === "object" && f !== null && Number.isInteger(/** @type {any} */ (f).n) && Number.isInteger(/** @type {any} */ (f).d) &&
  /** @type {any} */ (f).d >= 1 && /** @type {any} */ (f).d <= 24 && /** @type {any} */ (f).n >= 0 && /** @type {any} */ (f).n <= /** @type {any} */ (f).d;

/**
 * Problems with a fraction-bar question's data, as sentences; [] if it's fine. The widget shows them
 * instead of crashing, so a mistake in a skill pack is easy to spot.
 * @param {unknown} data
 * @returns {string[]}
 */
export function checkBarData(data) {
  const d = /** @type {any} */ (data ?? {});
  if (d.mode === "read") return ['The fraction bar\'s "read" mode isn\'t built yet (D-041).'];
  if (d.mode === "shade") {
    const problems = [];
    if (!Number.isInteger(d.parts) || d.parts < 2 || d.parts > 24) problems.push("parts must be a whole number from 2 to 24.");
    if (d.reference !== undefined && d.reference !== null && !isBarFraction(d.reference)) {
      problems.push("reference must be a fraction like { n: 1, d: 2 }, no bigger than 1.");
    }
    return problems;
  }
  if (d.mode === "compare") {
    return ["first", "second"].filter((k) => !isBarFraction(d[k])).map((k) => `${k} must be a fraction like { n: 3, d: 8 }, no bigger than 1.`);
  }
  return ['mode must be "shade" or "compare".'];
}
