// Fraction-bar widget (D-041): a bar cut into equal parts, the lesson's main picture.
// Follows the Question widget contract (docs/CONTRACTS.md section 5). It knows nothing about the engine.
//
//   shade:   tap parts to shade or unshade them, then Check. An optional reference bar shows what to match.
//            Sends { n: parts shaded, d: parts }.
//   compare: two labelled bars; tap the bigger one, or "They're the same". Sends "first", "second" or "same".
//
// Keyboard: arrow keys move between parts (or bars), Space shades or unshades, Enter checks.
// Shaded parts have stripes and a thick outline as well as colour. The logic lives in widgets/lib/bar.js.

import { emptyBar, toggle, shadeResponse, shadedBar, partLabel, barLabel, checkBarData } from "./lib/bar.js";
import { moveFocus } from "./lib/keys.js";
import { THEME_CSS } from "./parts/theme.js";
import { createHintBox } from "./parts/hint-box.js";

const CSS = `
.fg-bar .fg-row { display: grid; gap: 4px; }
.fg-bar .fg-caption { font-size: 18px; margin: 0; }
.fg-bar .fg-cells { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; height: 64px;
  border: 3px solid var(--w-text); border-radius: 6px; overflow: hidden; background: var(--w-bg); }
.fg-bar .fg-cell { border: 0; border-left: 2px solid var(--w-text); border-radius: 0; margin: 0; padding: 0;
  min-width: 0; min-height: 0; height: 100%; background: var(--w-bg); }
.fg-bar .fg-cell:first-child { border-left: 0; }
.fg-bar .fg-cell.fg-on, .fg-bar .fg-cell[aria-pressed="true"] {
  background: repeating-linear-gradient(135deg, var(--w-primary) 0 7px, var(--w-bg) 7px 11px);
  box-shadow: inset 0 0 0 4px var(--w-text);
}
.fg-bar .fg-cell:focus-visible { outline: 4px solid var(--w-accent); outline-offset: -6px; }
.fg-bar .fg-pick { display: grid; gap: 4px; text-align: left; padding: 8px; height: auto; }
.fg-bar .fg-pick .fg-cells { height: 48px; }
.fg-bar .fg-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.fg-bar .fg-problem { color: #b00020; }
`;

/** Bar cells for display only (reference and compare bars). */
function displayCells(make, fraction) {
  const cells = make("div", "fg-cells");
  cells.setAttribute("aria-hidden", "true");
  cells.append(...shadedBar(fraction).map((on) => make("span", on ? "fg-cell fg-on" : "fg-cell")));
  return cells;
}

export default {
  schemaVersion: 1,
  type: "fraction-bar",

  /**
   * @param {HTMLElement} slot  The space the game gives us (at least 320 × 200).
   * @param {import("../engine/types.js").PublicQuestion} question
   * @param {{ onAnswer: (response: unknown) => void }} options
   */
  mount(slot, question, { onAnswer }) {
    const doc = slot.ownerDocument;
    const make = (tag, className = "", text = "") => {
      const element = doc.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      return element;
    };
    const root = make("div", "fg-widget fg-bar");
    const prompt = make("p", "fg-prompt", question.prompt);
    prompt.id = `fg-prompt-${question.id}`;
    const note = make("p", "fg-note");
    note.setAttribute("aria-live", "polite");
    const hint = createHintBox(make);
    root.append(make("style", "", THEME_CSS + CSS), prompt);
    slot.append(root);

    const data = /** @type {any} */ (question.data);
    const problems = checkBarData(data);
    /** @type {HTMLButtonElement[]} */
    let controls = [];
    let locked = false;
    const setLocked = (value) => { locked = value; for (const c of controls) c.disabled = value; };
    const handle = (focusFirst) => ({
      showHint: (h) => hint.show(h),
      lock() { setLocked(true); },
      unlock() { setLocked(false); focusFirst(); },
      destroy() { root.remove(); },
    });

    if (problems.length > 0) {
      root.append(make("p", "fg-problem", `This question can't be shown: ${problems.join(" ")}`));
      return handle(() => {});
    }

    if (data.mode === "compare") {
      const pick = (response) => { if (!locked) { setLocked(true); onAnswer(response); } };
      const bars = [["first", "First", data.first], ["second", "Second", data.second]].map(([response, which, f]) => {
        const button = /** @type {HTMLButtonElement} */ (make("button", "fg-pick"));
        button.type = "button";
        button.setAttribute("aria-label", `${barLabel(which, f)}. Pick this bar if it's bigger.`);
        button.append(make("span", "fg-caption", `${f.n}/${f.d}`), displayCells(make, f));
        button.addEventListener("click", () => pick(response));
        return button;
      });
      const same = /** @type {HTMLButtonElement} */ (make("button", "", "They're the same"));
      same.type = "button";
      same.addEventListener("click", () => pick("same"));
      controls = [...bars, same];
      const group = make("div", "fg-row");
      group.setAttribute("role", "group");
      group.setAttribute("aria-labelledby", prompt.id);
      group.append(...controls);
      group.addEventListener("keydown", (event) => {
        const from = controls.indexOf(/** @type {any} */ (doc.activeElement));
        const to = moveFocus(from, event.key, controls.length);
        if (from >= 0 && to !== null) { event.preventDefault(); controls[to].focus(); }
      });
      root.append(group, hint.element);
      controls[0].focus({ preventScroll: true });
      return handle(() => controls[0].focus({ preventScroll: true }));
    }

    // Shade mode.
    let bar = emptyBar(data.parts);
    let current = 0;
    if (data.reference) {
      const ref = make("div", "fg-row");
      const caption = make("p", "fg-caption", `Match this: ${data.reference.n}/${data.reference.d}`);
      ref.append(caption, displayCells(make, data.reference));
      ref.setAttribute("role", "img");
      ref.setAttribute("aria-label", `Bar to match: ${data.reference.n} of ${data.reference.d} parts shaded`);
      root.append(ref);
    }
    const yours = make("div", "fg-row");
    const cells = make("div", "fg-cells");
    cells.setAttribute("role", "group");
    cells.setAttribute("aria-label", `Your bar, ${data.parts} parts. Arrow keys move, Space shades, Enter checks.`);
    const parts = bar.map((_, i) => {
      const cell = /** @type {HTMLButtonElement} */ (make("button", "fg-cell"));
      cell.type = "button";
      cell.addEventListener("click", () => {
        if (locked) return;
        bar = toggle(bar, i);
        current = i;
        draw();
      });
      return cell;
    });
    cells.append(...parts);
    yours.append(make("p", "fg-caption", "Your bar: tap parts to shade them"), cells);

    const check = /** @type {HTMLButtonElement} */ (make("button", "fg-main", "Check"));
    check.type = "button";
    check.setAttribute("aria-label", "Check my answer");
    const submit = () => {
      if (locked) return;
      const response = shadeResponse(bar);
      if (response.n === 0) { note.textContent = "Shade some parts first."; return; }
      setLocked(true);
      onAnswer(response);
    };
    check.addEventListener("click", submit);
    cells.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); submit(); return; }
      const to = moveFocus(current, event.key, parts.length);
      if (to !== null) { event.preventDefault(); current = to; draw(); parts[current].focus(); }
    });

    function draw() {
      parts.forEach((cell, i) => {
        cell.setAttribute("aria-pressed", String(bar[i]));
        cell.setAttribute("aria-label", partLabel(i, parts.length, bar[i]));
        cell.tabIndex = i === current ? 0 : -1; // one Tab stop for the whole bar; arrows move inside it
      });
      const { n, d } = shadeResponse(bar);
      note.textContent = `Shaded: ${n} of ${d} parts`;
    }

    controls = [...parts, check];
    const actions = make("div", "fg-actions");
    actions.append(check);
    root.append(yours, note, actions, hint.element);
    draw();
    parts[0].focus({ preventScroll: true });
    return handle(() => parts[current].focus({ preventScroll: true }));
  },
};
