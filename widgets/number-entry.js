// Number-entry widget: shows the question, a box to type the answer in, an on-screen keypad, and Check.
// Follows the Question widget contract (docs/CONTRACTS.md section 5). It knows nothing about the engine.
//
// Accepts whole numbers (3), fractions (3/4) and mixed numbers (2 1/3) (D-043). It tidies what was
// typed ("  2  1 / 3 " → "2 1/3") and sends that; anything else gets a kind message and isn't sent,
// so it doesn't use up a try. The engine decides if the answer is right.
// Keyboard: type and press Enter. Touch: the on-screen keypad (the device keyboard stays hidden).
// After an answer the widget locks itself; the game calls unlock() to let the player try again.
// The logic (tidying, answer shapes, keypad) lives in widgets/lib/entry.js. Theme colours: D-042.

import { tidyAnswer, answerShape, pressKey, KEYPAD, HELP } from "./lib/entry.js";
import { THEME_CSS } from "./parts/theme.js";
import { createHintBox } from "./parts/hint-box.js";

const CSS = `
.fg-entry form { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; }
.fg-entry label { display: grid; gap: 4px; font-size: 18px; }
.fg-entry input {
  font: inherit; font-size: 24px; width: 8ch; min-height: 56px; padding: 4px 12px; border-radius: 12px;
  border: 2px solid var(--w-text); background: var(--w-bg); color: var(--w-text);
}
.fg-entry input:focus-visible { outline: 4px solid var(--w-accent); outline-offset: 2px; }
.fg-entry .fg-keypad { display: grid; grid-template-columns: repeat(3, minmax(56px, 88px)); gap: 8px; }
.fg-entry .fg-keypad button { min-height: 52px; padding: 4px; font-size: 22px; }
.fg-entry .fg-keypad .fg-key-space { font-size: 18px; }
`;

export default {
  schemaVersion: 1,
  type: "number-entry",

  /**
   * @param {HTMLElement} slot  The space the game gives us (at least 320 × 200).
   * @param {import("../engine/types.js").PublicQuestion} question
   * @param {{ onAnswer: (response: string) => void }} options
   */
  mount(slot, question, { onAnswer }) {
    const doc = slot.ownerDocument;
    const make = (tag, className = "", text = "") => {
      const element = doc.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      return element;
    };

    const root = make("div", "fg-widget fg-entry");
    const prompt = make("p", "fg-prompt", question.prompt);
    prompt.id = `fg-prompt-${question.id}`;

    const form = make("form");
    const label = make("label", "", "Your answer");
    const input = /** @type {HTMLInputElement} */ (make("input"));
    input.type = "text";
    input.inputMode = "none"; // touchscreens use our keypad (it has "/" and space); typing still works
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-describedby", prompt.id);
    label.append(input);
    form.append(label);

    const note = make("p", "fg-note");
    note.setAttribute("aria-live", "polite");
    const hint = createHintBox(make);

    // The on-screen keypad. Its keys are out of the Tab order (keyboard users just type and press Enter),
    // except Check, which is the widget's one Check button. Every key keeps its label for screen readers.
    const keypad = make("div", "fg-keypad");
    keypad.setAttribute("role", "group");
    keypad.setAttribute("aria-label", "Keypad");
    const keys = KEYPAD.map(({ key, label: text, aria }) => {
      const button = /** @type {HTMLButtonElement} */ (make("button", key === "enter" ? "fg-main" : key === "space" ? "fg-key-space" : "", text));
      button.type = "button";
      button.tabIndex = key === "enter" ? 0 : -1;
      button.setAttribute("aria-label", aria);
      button.addEventListener("click", () => {
        if (locked) return;
        if (key === "enter") return submit();
        input.value = pressKey(input.value, key);
        note.textContent = "";
      });
      return button;
    });
    keypad.append(...keys);

    let locked = false;
    function setLocked(value) {
      locked = value;
      input.readOnly = value;
      for (const k of keys) k.disabled = value;
    }

    function submit() {
      if (locked) return;
      const typed = tidyAnswer(input.value);
      if (answerShape(typed) === null) {
        note.textContent = HELP; // not sent, so it doesn't use up a try
        input.focus({ preventScroll: true });
        return;
      }
      note.textContent = "";
      input.value = typed;
      setLocked(true);
      onAnswer(typed);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault(); // stay on the page
      submit();
    });

    root.append(make("style", "", THEME_CSS + CSS), prompt, form, note, keypad, hint.element);
    slot.append(root);
    input.focus({ preventScroll: true });

    return {
      showHint: (h) => hint.show(h),
      lock() { setLocked(true); },
      unlock() { setLocked(false); input.select(); input.focus({ preventScroll: true }); },
      destroy() { root.remove(); },
    };
  },
};
