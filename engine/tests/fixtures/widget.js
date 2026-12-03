// Widget examples: one good widget, and bad copies that each break one rule.

/** @type {import("../../types.js").Widget} */
export const good = {
  schemaVersion: 1,
  type: "multiple-choice",
  mount(slot, question, { onAnswer }) {
    return { lock() {}, unlock() {}, destroy() {} };
  },
};

export const bad = [
  { name: "unknown widget type", value: { ...good, type: "slider" }, mentions: ["type", "slider"] },
  { name: "mount is not a function", value: { ...good, mount: "draw it" }, mentions: ["mount"] },
];
