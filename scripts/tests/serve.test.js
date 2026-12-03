import { test, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createStaticServer } from "../serve.js";

const root = fileURLToPath(new URL("../..", import.meta.url));
const server = createStaticServer(root);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
after(() => server.close());

test("serves repo files under /fun-games/, like GitHub Pages", async () => {
  const page = await fetch(`${base}/fun-games/README.md`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /fun-games/);
});

test("sends JavaScript with a type browsers accept for modules", async () => {
  const js = await fetch(`${base}/fun-games/engine/rng.js`);
  assert.equal(js.status, 200);
  assert.match(js.headers.get("content-type"), /^text\/javascript/);
});

test("sends visitors from / to /fun-games/", async () => {
  const home = await fetch(`${base}/`, { redirect: "manual" });
  assert.equal(home.status, 302);
  assert.equal(home.headers.get("location"), "/fun-games/");
});

test("never serves files outside the repo, and 404s on missing files", async () => {
  for (const sneaky of ["/fun-games/../package.json", "/fun-games/%2e%2e/%2e%2e/Windows/win.ini", "/fun-games/..%5c..%5cWindows%5cwin.ini"]) {
    const res = await fetch(`${base}${sneaky}`);
    assert.ok(res.status === 404 || res.status === 403, `${sneaky} gave ${res.status}`);
  }
  assert.equal((await fetch(`${base}/fun-games/no-such-file.js`)).status, 404);
});
