// Checks the game lane's work against the contracts, automatically, every time `npm test` runs:
//   - every game-styles/<name>/style.js must follow the Game style contract
//   - every worlds/<name>/world.json, and every sample-world.json in a game style, must follow the World contract
// It only reads those folders; it never changes them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateGameStyle, validateWorld } from "../validate.js";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const folders = (dir) => (existsSync(join(repo, dir)) ? readdirSync(join(repo, dir), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);

const styles = folders("game-styles");

test("the game style template exists, so there is always one example to copy", () => {
  assert.ok(styles.includes("_template"), "game-styles/_template/ is missing");
});

for (const name of styles) {
  const file = join(repo, "game-styles", name, "style.js");
  if (!existsSync(file)) continue;
  test(`game-styles/${name}/style.js follows the Game style contract`, async () => {
    const { default: style } = await import(pathToFileURL(file).href);
    const result = validateGameStyle(style);
    assert.ok(result.ok, `\n${result.errors.join("\n")}`);
  });
}

const worldFiles = [
  ...folders("worlds").map((name) => `worlds/${name}/world.json`),
  ...styles.map((name) => `game-styles/${name}/sample-world.json`),
].filter((path) => existsSync(join(repo, path)));

for (const path of worldFiles) {
  test(`${path} follows the World contract`, () => {
    let world;
    try {
      world = JSON.parse(readFileSync(join(repo, path), "utf8"));
    } catch (error) {
      assert.fail(`${path} isn't valid JSON: ${error.message}`);
    }
    const result = validateWorld(world);
    assert.ok(result.ok, `\n${result.errors.join("\n")}`);
  });
}
