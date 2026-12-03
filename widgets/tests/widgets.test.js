// What Node can test about the widgets: they load without a browser, and they follow the Widget contract.
// Drawing, keyboard and touch are checked by hand in the browser (harness/stub.html).
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWidget } from "../../engine/validate.js";

for (const type of ["multiple-choice", "number-entry", "fraction-bar"]) {
  test(`the ${type} widget follows the Widget contract`, async () => {
    const { default: widget } = await import(`../${type}.js`);
    assert.deepEqual(validateWidget(widget), { ok: true, errors: [] });
    assert.equal(widget.type, type, "the type matches the file name");
  });
}
