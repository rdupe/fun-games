// Multiple-choice widget: shows the question and one big button per choice.
// Follows the Question widget contract (docs/CONTRACTS.md section 5). It knows nothing about the engine.
//
// Keyboard: Tab moves between buttons, Enter or Space picks one, or press 1, 2, 3… to pick the
// first, second, third choice. Touch: every button is at least 56px tall.
// After an answer the widget locks itself, so a double tap can't answer twice.
// The game calls unlock() to let the player try again.

const CSS = `
.fg-mc { font: 20px/1.4 system-ui, sans-serif; display: grid; gap: 12px; color: var(--fg-text, inherit); }
.fg-mc .fg-prompt { margin: 0; font-size: 22px; font-weight: 600; }
.fg-mc .fg-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
.fg-mc button {
  font: inherit; min-height: 56px; padding: 8px 16px; border-radius: 12px; cursor: pointer; touch-action: manipulation;
  border: 2px solid var(--fg-accent, #1e88e5); background: var(--fg-button, #ffffff); color: var(--fg-button-text, #111111);
}
.fg-mc button:focus-visible { outline: 4px solid var(--fg-focus, #ffb300); outline-offset: 2px; }
.fg-mc button:disabled { opacity: 0.55; cursor: default; }
.fg-mc .fg-hint:empty { display: none; }
.fg-mc .fg-hint p { margin: 0; }
.fg-mc .fg-hint ol { margin: 4px 0 0; padding-left: 24px; }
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
    /** Make an element, with an optional class and text. */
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
    const hint = make("div", "fg-hint");
    hint.setAttribute("aria-live", "polite"); // screen readers read new hints out loud

    let locked = false;
    const buttons = (question.choices ?? []).map((choice, i) => {
      const button = make("button", "", choice.label);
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

    // Number keys pick a choice, but only while the focus is inside this widget.
    root.addEventListener("keydown", (event) => {
      const n = Number(event.key);
      if (Number.isInteger(n) && n >= 1 && n <= buttons.length && !locked) {
        event.preventDefault();
        buttons[n - 1].click();
      }
    });

    group.append(...buttons);
    root.append(make("style", "", CSS), prompt, group, hint);
    slot.append(root);
    buttons[0]?.focus({ preventScroll: true });

    return {
      showHint(h) {
        hint.replaceChildren(make("p", "", h.text));
        if (h.steps) {
          const list = make("ol");
          list.append(...h.steps.map((step) => make("li", "", step)));
          hint.append(list);
        }
      },
      lock() { setLocked(true); },
      unlock() { setLocked(false); buttons[0]?.focus({ preventScroll: true }); },
      destroy() { root.remove(); },
    };
  },
};
