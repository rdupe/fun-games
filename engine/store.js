// Saving and moving progress (CONTRACTS.md section 8, D-034, D-035, D-040).
//   - loadProgress: read the store, update old versions (migrate), check the result; damaged or unknown
//     data is backed up and reported, never wiped silently
//   - encodeProgress / importInto: the copy-paste code "ARC1-<text>-<checksum>" for moving to another device
// The store itself (memory or browser) is an adapter passed in, so this file never touches browser storage.

import { validateProgress } from "./validate.js";
import { isPlainObject } from "./lib/check.js";

/** @typedef {import("./types.js").Progress} Progress */
/** @typedef {import("./types.js").Store} Store */
/** @typedef {import("./types.js").Problem} Problem */

export const CURRENT_VERSION = 1;
export const CODE_PREFIX = "ARC1-";
const BAD_CODE = "That code doesn't look right. Check it and try again.";

/**
 * One step per old version, each turning version N into version N + 1. Empty until version 2 exists;
 * then add `1: (data) => ({ ...data, schemaVersion: 2, ... })`.
 * @type {Record<number, (data: any) => any>}
 */
export const MIGRATIONS = {};

/** @returns {Progress} */
export function emptyProgress() {
  return { schemaVersion: 1, profiles: {} };
}

/**
 * Bring saved data up to the current version, one step at a time.
 * @param {unknown} data
 * @param {{ current?: number, steps?: Record<number, (data: any) => any> }} [options]  For tests.
 * @returns {{ ok: true, data: any } | { ok: false, reason: string }}
 */
export function migrate(data, { current = CURRENT_VERSION, steps = MIGRATIONS } = {}) {
  if (!isPlainObject(data)) return { ok: false, reason: "it isn't progress data" };
  const version = data.schemaVersion;
  if (!Number.isInteger(version) || /** @type {number} */ (version) < 1) return { ok: false, reason: "it has no version number" };
  if (/** @type {number} */ (version) > current) return { ok: false, reason: `it's from a newer version (${version}) than this engine knows (${current})` };
  let updated = structuredClone(data);
  while (updated.schemaVersion < current) {
    const step = steps[updated.schemaVersion];
    if (!step) return { ok: false, reason: `there's no way to update version ${updated.schemaVersion}` };
    updated = step(updated);
  }
  return { ok: true, data: updated };
}

/** Migrate and check. @param {unknown} data @returns {{ ok: true, progress: Progress } | { ok: false, reason: string }} */
function readable(data) {
  const migrated = migrate(data);
  if (!migrated.ok) return migrated;
  const check = validateProgress(migrated.data);
  return check.ok ? { ok: true, progress: migrated.data } : { ok: false, reason: check.errors[0] };
}

/**
 * Load progress from a store. Never throws, and never saves.
 * @param {Store} store
 * @returns {{ progress: Progress, problems: Problem[] }}
 */
export function loadProgress(store) {
  let saved;
  try {
    saved = store.load();
  } catch (error) {
    const message = `Saved progress couldn't be loaded (${error instanceof Error ? error.message : String(error)}), so the engine started fresh.`;
    return { progress: emptyProgress(), problems: [{ kind: "damaged-progress", message }] };
  }
  if (saved === null || saved === undefined) return { progress: emptyProgress(), problems: [] };
  const result = readable(saved);
  if (result.ok) return { progress: result.progress, problems: [] };

  let kept = false;
  try {
    if (typeof store.backup === "function") {
      store.backup(saved);
      kept = true;
    }
  } catch {
    kept = false;
  }
  const backup = kept ? "A backup copy was kept." : "Sorry, no backup copy could be kept.";
  const message = `Saved progress couldn't be used (${result.reason}), so the engine started fresh. ${backup}`;
  return { progress: emptyProgress(), problems: [{ kind: "damaged-progress", message }] };
}

// ---------- The progress code ----------

/** A 4-character checksum (FNV-1a, in base 36), so a mistyped code is caught. @param {string} text */
function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return (hash % 36 ** 4).toString(36).toUpperCase().padStart(4, "0");
}

/** @param {string} text */
function toUrlSafe(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** @param {string} body */
function fromUrlSafe(body) {
  const binary = atob(body.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
}

/**
 * Progress → a copy-paste code. Not secret: anyone with the code can read the nicknames and levels.
 * @param {Progress} progress
 */
export function encodeProgress(progress) {
  const body = toUrlSafe(JSON.stringify(progress));
  return `${CODE_PREFIX}${body}-${checksum(body)}`;
}

/** A code → its data, or a kid-friendly error. Spaces and line breaks from pasting are ignored. @param {unknown} code */
function decode(code) {
  const text = String(code ?? "").replace(/\s+/g, "");
  const rest = text.startsWith(CODE_PREFIX) ? text.slice(CODE_PREFIX.length) : "";
  const body = rest.slice(0, -5);
  if (rest.at(-5) !== "-" || !/^[A-Za-z0-9_-]+$/.test(body) || checksum(body) !== rest.slice(-4)) throw new Error(BAD_CODE);
  try {
    return JSON.parse(fromUrlSafe(body));
  } catch {
    throw new Error(BAD_CODE);
  }
}

/**
 * Bring in a code's profiles: each nickname in the code replaces that nickname here; other
 * profiles are left alone, and nothing is merged (D-035). Checked and migrated before anything
 * changes; a bad code throws a kid-friendly error. Returns new progress; `progress` isn't changed.
 * @param {Progress} progress
 * @param {string} code
 * @returns {Progress}
 */
export function importInto(progress, code) {
  const result = readable(decode(code));
  if (!result.ok) throw new Error(BAD_CODE);
  const next = structuredClone(progress);
  for (const [nickname, profile] of Object.entries(result.progress.profiles)) next.profiles[nickname] = profile;
  return next;
}
