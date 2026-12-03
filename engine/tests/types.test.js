import { test } from "node:test";
import assert from "node:assert/strict";

test("types.js loads and holds no running code (it is comments only)", async () => {
  const types = await import("../types.js");
  assert.deepEqual(Object.keys(types), []);
});
