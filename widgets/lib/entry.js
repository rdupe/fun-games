// The number-entry widget's logic (D-043): tidying what was typed, checking it looks like an answer,
// and the on-screen keypad. Pure logic, no web page needed, so it's tested in Node (widgets/tests/entry.test.js).

export const HELP = "Type a number like 3, 3/4 or 2 1/3.";
const MAX_LENGTH = 11;

/**
 * Tidy typed text: no spaces at the ends or around "/", and several spaces count as one,
 * but the space in a mixed number is kept ("  2  1 / 3 " → "2 1/3", never "21/3").
 * @param {string} text
 */
export function tidyAnswer(text) {
  return String(text).trim().replace(/\s+/g, " ").replace(/ ?\/ ?/g, "/");
}

/**
 * Is this a whole number ("3"), a fraction ("3/4") or a mixed number ("2 1/3")? Null if it's none of them.
 * @param {string} text
 * @returns {"whole" | "fraction" | "mixed" | null}
 */
export function answerShape(text) {
  const tidy = tidyAnswer(text);
  if (/^\d+$/.test(tidy)) return "whole";
  const match = /^(?:\d+ )?\d+\/(\d+)$/.exec(tidy);
  if (!match || Number(match[1]) === 0) return null;
  return tidy.includes(" ") ? "mixed" : "fraction";
}

/** The keypad, in the order it's drawn (3 columns). */
export const KEYPAD = Object.freeze([
  ..."789456123".split("").map((d) => ({ key: d, label: d, aria: d })),
  { key: "0", label: "0", aria: "0" },
  { key: "/", label: "/", aria: "fraction bar" },
  { key: "space", label: "space", aria: "space (for mixed numbers like 2 1/3)" },
  { key: "delete", label: "⌫", aria: "delete" },
  { key: "enter", label: "Check", aria: "check my answer" },
]);

/**
 * What the text becomes after a keypad key (enter is handled by the widget). At most 11 characters.
 * @param {string} text @param {string} key
 */
export function pressKey(text, key) {
  if (key === "delete") return text.slice(0, -1);
  const typed = key === "space" ? " " : key;
  if (!/^[0-9/ ]$/.test(typed) || text.length >= MAX_LENGTH) return text;
  return text + typed;
}
