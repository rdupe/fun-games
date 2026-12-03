// Fraction helpers, shared by the engine and the skill packs in lessons/.
// A fraction is { n, d }: n is the top number (numerator), d is the bottom number (denominator).
// These do the arithmetic only. How fractions are *taught* comes from lessons/fractions/LESSON.md.

/** @typedef {{ n: number, d: number }} Fraction */

/**
 * Is this a fraction: a whole top of 0 or more, and a whole bottom of 1 or more?
 * @param {unknown} value
 * @returns {value is Fraction}
 */
export function isFraction(value) {
  if (typeof value !== "object" || value === null) return false;
  const { n, d } = /** @type {Record<string, unknown>} */ (value);
  return Number.isInteger(n) && Number.isInteger(d) && /** @type {number} */ (n) >= 0 && /** @type {number} */ (d) >= 1;
}

/**
 * Read a typed answer like "3/4", " 3 / 4 " or "5" (a whole number).
 * Spaces around the parts don't matter, but a mixed number like "2 1/3" is refused,
 * so it can never be misread as 21/3. Anything not understood gives null.
 * @param {unknown} input  Text, or a whole number.
 * @returns {Fraction | null}
 */
export function parseFraction(input) {
  if (typeof input === "number") return Number.isInteger(input) && input >= 0 ? { n: input, d: 1 } : null;
  if (typeof input !== "string") return null;
  const match = /^\s*(\d+)\s*(?:\/\s*(\d+)\s*)?$/.exec(input);
  if (!match) return null;
  const n = Number(match[1]);
  const d = match[2] === undefined ? 1 : Number(match[2]);
  return d >= 1 ? { n, d } : null;
}

/**
 * Write a fraction the way kids read it: "3/4".
 * @param {Fraction} f
 */
export function toText(f) {
  return `${f.n}/${f.d}`;
}

/**
 * The biggest whole number that divides both a and b.
 * @param {number} a @param {number} b
 */
export function gcd(a, b) {
  let [x, y] = [Math.abs(a), Math.abs(b)];
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * The same amount with the biggest pieces possible: 6/8 → 3/4.
 * @param {Fraction} f
 * @returns {Fraction}
 */
export function simplify(f) {
  if (f.n === 0) return { n: 0, d: 1 };
  const g = gcd(f.n, f.d);
  return { n: f.n / g, d: f.d / g };
}

/**
 * Cut every piece into k smaller pieces: the top and bottom are both multiplied by k (1/2 → 4/8 when k is 4).
 * @param {Fraction} f @param {number} k
 * @returns {Fraction}
 */
export function scale(f, k) {
  return { n: f.n * k, d: f.d * k };
}

/**
 * Do two fractions cover the same part of the bar? (1/2 and 2/4: yes.)
 * @param {Fraction} a @param {Fraction} b
 */
export function sameAmount(a, b) {
  return a.n * b.d === b.n * a.d;
}

/**
 * Which is bigger? 1 if a is, -1 if b is, 0 if they're the same amount.
 * (Code can cross-multiply; the lesson teaches comparing with same-size pieces or 1/2.)
 * @param {Fraction} a @param {Fraction} b
 * @returns {-1 | 0 | 1}
 */
export function compare(a, b) {
  const difference = a.n * b.d - b.n * a.d;
  return difference > 0 ? 1 : difference < 0 ? -1 : 0;
}
