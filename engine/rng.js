// Seeded random numbers for the engine.
//
// The same seed always gives the same numbers, so any question can be
// rebuilt from its seed: in tests, in the try-again queue, and in bug reports.
// Everything in engine/ and lessons/ gets its randomness from here, never from Math.random().
//
// The recipe is mulberry32 (a small, fast, well-known generator). Don't change it:
// a new recipe would turn saved seeds into different questions. A test guards this.

/**
 * @typedef {object} Rng
 * @property {() => number} next  A number from 0 up to (but not including) 1.
 * @property {(min: number, max: number) => number} int  A whole number from min to max, both included.
 * @property {<T>(items: readonly T[]) => T} pick  One item from the array.
 * @property {<T>(items: readonly T[]) => T[]} shuffle  A new array with the same items in a random order.
 */

/**
 * Make a random number generator that always gives the same sequence for the same seed.
 * @param {number} seed  Any number. Only its whole-number part is used (as a 32-bit value).
 * @returns {Rng}
 */
export function createRng(seed) {
  if (typeof seed !== "number" || !Number.isFinite(seed)) {
    throw new TypeError(`createRng needs a number for its seed, but got ${String(seed)}`);
  }
  let state = seed >>> 0;

  /** mulberry32: scramble the state and turn it into a number from 0 to just under 1. */
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * A whole number from min to max, both included.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function int(min, max) {
    if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
      throw new RangeError(`int needs whole numbers with min <= max, but got ${min} and ${max}`);
    }
    return min + Math.floor(next() * (max - min + 1));
  }

  /**
   * One item from the array.
   * @template T
   * @param {readonly T[]} items
   * @returns {T}
   */
  function pick(items) {
    if (items.length === 0) throw new RangeError("pick needs at least one item");
    return items[int(0, items.length - 1)];
  }

  /**
   * A new array with the same items in a random order (Fisher-Yates shuffle).
   * The original array is not changed.
   * @template T
   * @param {readonly T[]} items
   * @returns {T[]}
   */
  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  return { next, int, pick, shuffle };
}
