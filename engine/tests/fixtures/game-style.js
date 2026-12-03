// Game style examples: one good game style, and bad copies that each break one rule.

/** @type {import("../../types.js").GameStyle} */
export const good = {
  schemaVersion: 1,
  id: "garden",
  title: "Garden Grower",
  widgets: ["multiple-choice", "number-entry", "fraction-bar"],
  start({ engine, world, widgets, root }) {
    return { pause() {}, resume() {}, stop() {} };
  },
};

export const bad = [
  {
    name: "missing a core widget",
    value: { ...good, widgets: ["multiple-choice", "number-entry"] },
    mentions: ["widgets", "fraction-bar"],
  },
  {
    name: "unknown widget in the list",
    value: { ...good, widgets: [...good.widgets, "slider"] },
    mentions: ["widgets[3]", "slider"],
  },
];
