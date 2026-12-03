// Progress examples: one good, and bad copies that each break one rule.

/** @type {import("../../types.js").Progress} */
export const good = {
  schemaVersion: 1,
  profiles: {
    Striker: {
      skills: {
        "demo.add": {
          level: 2,
          status: "learning",
          recent: [true, true, false, true, true],
          tryAgain: [{ seed: 123, level: 2, dueAfter: 3 }],
          mistakes: { "off-by-one": 4 },
          lastPlayed: "2026-12-05",
        },
        "demo.subtract": { level: 1, status: "new", recent: [], tryAgain: [], mistakes: {}, lastPlayed: null },
      },
    },
  },
};

/** A fresh copy of the good progress, with the demo.add skill changed by `change`. */
function broken(change) {
  const progress = structuredClone(good);
  change(progress.profiles.Striker.skills["demo.add"]);
  return progress;
}

const skill = 'profiles.Striker.skills["demo.add"]';

export const bad = [
  { name: "recent longer than 5", value: broken((s) => s.recent.push(true)), mentions: [`${skill}.recent`, "5"] },
  { name: "unknown status", value: broken((s) => (s.status = "expert")), mentions: [`${skill}.status`, "expert"] },
  { name: "lastPlayed is not a date", value: broken((s) => (s.lastPlayed = "5 Dec")), mentions: [`${skill}.lastPlayed`, "YYYY-MM-DD"] },
];
