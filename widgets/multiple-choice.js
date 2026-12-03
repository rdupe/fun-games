// Multiple-choice widget: shows the question and one big button per choice.
// Follows the Question widget contract (docs/CONTRACTS.md section 5). It knows nothing about the engine.
//
// Keyboard: arrow keys move between choices, Enter or Space picks one, or press 1, 2, 3… to pick the
// first, second, third choice. Touch: every button is at least 48 px tall and 44 px wide.
// After an answer the widget locks itself, so a double tap can't answer twice.
// The game calls unlock() to let the player try again. Theme colours: D-042.

import { moveFocus } from "./lib/keys.js";
import { THEME_CSS } from "./parts/theme.js";
import { createHintBox } from "./parts/hint-box.js";

const CSS = `
.fg-mc .fg-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
.fg-mc .fg-choices button { min-height: 56px; }
`;

export default {
  schemaVersion: 1,
  type: "multiple-choice",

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

    const root = make("div", "fg-widget fg-mc");
    const prompt = make("p", "fg-prompt", question.prompt);
    prompt.id = `fg-prompt-${question.id}`;
    const group = make("div", "fg-choices");
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", prompt.id);
    const hint = createHintBox(make);

    let locked = false;
    const buttons = (question.choices ?? []).map((choice, i) => {
      const button = /** @type {HTMLButtonElement} */ (make("button", "", choice.label));
      button.type = "button";
      button.setAttribute("aria-label", `Choice ${i + 1}: ${choice.label}`);
      button.addEventListener("click", () => {
        if (locked) return;
        setLocked(true);
        onAnswer(choice.id);
      });
      return button;
    });

    function setLocked(value) {
      locked = value;
      for (const button of buttons) button.disabled = value;
    }

    // Number keys pick a choice and arrow keys move, but only while the focus is inside this widget.
    root.addEventListener("keydown", (event) => {
      const n = Number(event.key);
      if (Number.isInteger(n) && n >= 1 && n <= buttons.length && !locked) {
        event.preventDefault();
        buttons[n - 1].click();
        return;
      }
      const from = buttons.indexOf(/** @type {any} */ (doc.activeElement));
      const to = moveFocus(from, event.key, buttons.length);
      if (from >= 0 && to !== null) {
        event.preventDefault();
        buttons[to].focus();
      }
    });

    group.append(...buttons);
    root.append(make("style", "", THEME_CSS + CSS), prompt, group, hint.element);
    slot.append(root);
    buttons[0]?.focus({ preventScroll: true });

    return {
      showHint: (h) => hint.show(h),
      lock() { setLocked(true); },
      unlock() { setLocked(false); buttons[0]?.focus({ preventScroll: true }); },
      destroy() { root.remove(); },
    };
  },
};
