// The browser store: keeps progress in the browser's localStorage under "arcade.progress".
// This is the only file in engine/ that touches browser storage. If the browser won't let us save
// (private mode, storage full, or no localStorage at all), it falls back to memory and says so in
// `problems`, which the engine adds to engine.problems() (D-039).

import { memoryStore } from "./memory.js";

/** @typedef {import("../types.js").Progress} Progress */
/** @typedef {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void, removeItem: (key: string) => void }} StorageBox */

export const PROGRESS_KEY = "arcade.progress";

/** Can we really write to this box? @param {StorageBox | null | undefined} box */
function usable(box) {
  if (!box) return false;
  try {
    box.setItem(`${PROGRESS_KEY}.check`, "1");
    box.removeItem(`${PROGRESS_KEY}.check`);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {{ key?: string, storage?: StorageBox | null }} [options]  `storage` is for tests; leave it out in the browser.
 */
export function localStore({ key = PROGRESS_KEY, storage } = {}) {
  let box = storage;
  if (box === undefined) {
    try {
      box = /** @type {any} */ (globalThis).localStorage;
    } catch {
      box = null; // some browsers throw just for looking at localStorage when it's blocked
    }
  }
  if (!usable(box)) {
    const fallback = memoryStore();
    fallback.problems.push({
      kind: "storage-unavailable",
      message: "This browser won't let the game save, so progress is only kept until the page is closed.",
    });
    return fallback;
  }
  const store = /** @type {StorageBox} */ (box);
  return {
    /** The saved progress, the saved text if it isn't readable (so it can be backed up), or null. */
    load() {
      const text = store.getItem(key);
      if (text === null) return null;
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    },
    /** @param {Progress} progress */
    save(progress) {
      store.setItem(key, JSON.stringify(progress));
    },
    /** Keep damaged data under the next free "arcade.progress.backup-N", so backups never overwrite each other. @param {unknown} data */
    backup(data) {
      let n = 1;
      while (store.getItem(`${key}.backup-${n}`) !== null) n++;
      store.setItem(`${key}.backup-${n}`, typeof data === "string" ? data : JSON.stringify(data));
    },
    /** @type {import("../types.js").Problem[]} */
    problems: [],
  };
}
