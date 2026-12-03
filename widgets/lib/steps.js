// Worked examples shown one step at a time, with a "Next step" button until the last.
// Pure logic, no web page needed, so it's tested in Node (widgets/tests/steps.test.js).

/**
 * What to show when `shown` steps have been revealed (at least one, at most all).
 * @param {string[]} steps @param {number} shown
 * @returns {{ visible: string[], more: boolean, nextLabel: string | null }}
 */
export function stepView(steps, shown) {
  const count = Math.min(steps.length, Math.max(1, shown));
  const more = count < steps.length;
  return { visible: steps.slice(0, count), more, nextLabel: more ? `Next step (${count + 1} of ${steps.length})` : null };
}
