// Number-entry widget: shows the question, a box to type the answer in, and a Check button.
// Follows the Question widget contract (docs/CONTRACTS.md section 5). It knows nothing about the engine.
//
// Keyboard: type the answer and press Enter. Touch: phones and tablets show a number keypad.
// It sends what was typed (trimmed) and lets the engine decide if it's right.
// After an answer the widget locks itself; the game calls unlock() to let the player try again.

const CSS = `
.fg-entry { font: 20px/1.4 system-ui, sans-serif; display: grid; gap: 12px; color: var(--fg-text, inherit); }
.fg-entry .fg-prompt { margin: 0; font-size: 22px; font-weight: 600; }
.fg-entry form { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; }
.fg-entry label { display: grid; gap: 4px; font-size: 18px; }
.fg-entry input {
  font: inherit; font-size: 24px; width: 8ch; min-height: 56px; padding: 4px 12px; border-radius: 12px;
  border: 2px solid var(--fg-accent, #1e88e5); background: var(--fg-button, #ffffff); color: var(--fg-button-text, #111111);
}
.fg-entry button {
  font: inherit; min-height: 56px; padding: 8px 20px; border-radius: 12px; cursor: pointer; touch-action: manipulation;
  border: 2px solid var(--fg-accent, #1e88e5); background: var(--fg-accent, #1e88e5); color: #ffffff;
}
.fg-entry input:focus-visible, .fg-entry button:focus-visible { outline: 4px solid var(--fg-focus, #ffb300); outline-offset: 2px; }
.fg-entry button:disabled { opacity: 0.55; cursor: default; }
.fg-entry .fg-hint:empty { display: none; }
.fg-entry .fg-hint p { margin: 0; }
.fg-entry .fg-hint ol { margin: 4px 0 0; padding-left: 24px; }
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
    /** Make an element, with an optional class and text. */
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
    input.inputMode = "decimal"; // number keypad on phones and tablets
    input.autocomplete = "off";
    input.setAttribute("aria-describedby", prompt.id);
    label.append(input);
    const button = /** @type {HTMLButtonElement} */ (make("button", "", "Check"));
    button.type = "submit";
    button.setAttribute("aria-label", "Check my answer");
    form.append(label, button);

    const hint = make("div", "fg-hint");
    hint.setAttribute("aria-live", "polite"); // screen readers read new hints out loud

    let locked = false;
    function setLocked(value) {
      locked = value;
      input.readOnly = value;
      button.disabled = value;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault(); // stay on the page
      const typed = input.value.trim();
      if (locked || typed === "") return input.focus();
      setLocked(true);
      onAnswer(typed);
    });

    root.append(make("style", "", CSS), prompt, form, hint);
    slot.append(root);
    input.focus({ preventScroll: true });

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
      unlock() { setLocked(false); input.select(); input.focus({ preventScroll: true }); },
      destroy() { root.remove(); },
    };
  },
};
