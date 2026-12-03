// Keyboard movement shared by widgets: arrow keys move one place, Home and End jump to the ends.
// Pure logic, no web page needed, so it's tested in Node (widgets/tests/keys.test.js).

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Where focus moves for this key, or null if the key doesn't move anything. Stops at the ends.
 * @param {number} index  Where focus is now.
 * @param {string} key  KeyboardEvent.key, like "ArrowRight".
 * @param {number} count  How many places there are.
 * @returns {number | null}
 */
export function moveFocus(index, key, count) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (!(key in STEP)) return null;
  return Math.min(count - 1, Math.max(0, index + STEP[/** @type {keyof typeof STEP} */ (key)]));
}
