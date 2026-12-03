// A store that keeps progress in memory: the default, and what tests use. It forgets everything
// when the page closes. Same shape as every store (CONTRACTS.md section 4): load, save, backup.

/** @typedef {import("../types.js").Progress} Progress */

/**
 * @param {Progress | null} [initial]  Progress to start with, or null for none.
 */
export function memoryStore(initial = null) {
  /** @type {Progress | null} */
  let saved = initial === null ? null : structuredClone(initial);
  /** @type {unknown[]} */
  const backups = [];
  return {
    /** @returns {Progress | null} */
    load: () => (saved === null ? null : structuredClone(saved)),
    /** @param {Progress} progress */
    save: (progress) => { saved = structuredClone(progress); },
    /** @param {unknown} data */
    backup: (data) => { backups.push(structuredClone(data)); },
    /** Backups kept so far, oldest first. */
    backups,
    /** @type {import("../types.js").Problem[]} */
    problems: [],
  };
}
