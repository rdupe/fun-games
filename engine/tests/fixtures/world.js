// World examples: one good world, and bad copies that each break one rule.

/** @type {import("../../types.js").World} */
export const good = {
  schemaVersion: 1,
  id: "lightning-league",
  title: "Lightning League",
  palette: { primary: "#1E88E5", accent: "#FFC107", background: "#0D1B2A", text: "#FFF" },
  characters: [
    { id: "coach-bolt", name: "Bolt", role: "guide", sprite: "sprites/bolt.png" },
    { id: "keeper", name: "Wall", role: "keeper" },
  ],
  lines: {
    correct: ["Goal!", "Top corner!"],
    wrongGentle: ["Close one. Let's look again."],
    hintIntro: ["Coach Bolt says:"],
    levelUp: ["You're moving up a division!"],
    mastered: ["Trophy unlocked!"],
    roundEnd: ["Full time! Here's your match report."],
  },
  sounds: { correct: "sounds/goal.mp3" },
};

/** A fresh copy of the good world, changed by `change`. */
function broken(change) {
  const world = structuredClone(good);
  change(world);
  return world;
}

/** Each bad example: what's wrong, the broken world, and what the error must mention. */
export const bad = [
  { name: "missing schemaVersion", value: broken((w) => delete w.schemaVersion), mentions: ["schemaVersion"] },
  { name: "id with capitals and a space", value: broken((w) => (w.id = "Lightning League")), mentions: ["id", "Lightning League"] },
  { name: "bad hex colour", value: broken((w) => (w.palette.accent = "yellow")), mentions: ["palette.accent", "yellow"] },
  { name: "character with no name", value: broken((w) => delete w.characters[1].name), mentions: ["characters[1]", "name"] },
  {
    name: "line over 60 characters",
    value: broken((w) => w.lines.correct.push("What an absolutely incredible strike from all the way out there!")),
    mentions: ["lines.correct[2]", "60"],
  },
  { name: "missing a lines key", value: broken((w) => delete w.lines.roundEnd), mentions: ["lines", "roundEnd"] },
];
