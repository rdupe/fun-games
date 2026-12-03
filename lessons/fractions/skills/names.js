// The names of fraction pieces, for hints and worked examples: "1 half", "3 quarters".

const NAMES = /** @type {Record<number, [string, string]>} */ ({
  2: ["half", "halves"],
  3: ["third", "thirds"],
  4: ["quarter", "quarters"],
  5: ["fifth", "fifths"],
  6: ["sixth", "sixths"],
  8: ["eighth", "eighths"],
  10: ["tenth", "tenths"],
  12: ["twelfth", "twelfths"],
});

/**
 * The name of a piece when the whole is cut into `parts`, for `count` pieces: pieceName(4, 1) → "quarter", pieceName(4, 3) → "quarters".
 * @param {number} parts @param {number} count
 */
export function pieceName(parts, count) {
  const [one, many] = NAMES[parts] ?? [`${parts}th`, `${parts}ths`];
  return count === 1 ? one : many;
}

/** One piece with "a" or "an" in front: onePiece(6) → "a sixth", onePiece(8) → "an eighth". @param {number} parts */
export function onePiece(parts) {
  const name = pieceName(parts, 1);
  return `${/^[aeio]/.test(name) ? "an" : "a"} ${name}`;
}
