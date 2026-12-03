// The hint area every widget shares: a nudge or hint as a sentence, or a worked example shown one step
// at a time with a "Next step" button (logic in widgets/lib/steps.js). Screen readers read new hints out loud.

import { stepView } from "../lib/steps.js";

/**
 * @param {(tag: string, className?: string, text?: string) => HTMLElement} make
 * @returns {{ element: HTMLElement, show: (hint: { text: string, steps?: string[] | null }) => void }}
 */
export function createHintBox(make) {
  const element = make("div", "fg-hint");
  element.setAttribute("aria-live", "polite");

  /** @param {string} text @param {string[]} steps @param {number} shown */
  function draw(text, steps, shown) {
    const view = stepView(steps, shown);
    const list = make("ol");
    list.append(...view.visible.map((step) => make("li", "", step)));
    element.replaceChildren(make("p", "", text), list);
    if (view.more) {
      const next = make("button", "", /** @type {string} */ (view.nextLabel));
      /** @type {HTMLButtonElement} */ (next).type = "button";
      next.addEventListener("click", () => {
        draw(text, steps, shown + 1);
        // Keep keyboard focus here: on the next "Next step" button, or on the last step once all are shown.
        const again = /** @type {HTMLElement | null} */ (element.querySelector("button"));
        const last = /** @type {HTMLElement | null} */ (element.querySelector("li:last-child"));
        if (again) again.focus();
        else if (last) { last.tabIndex = -1; last.focus(); }
      });
      element.append(next);
    }
  }

  return {
    element,
    show(hint) {
      if (hint.steps && hint.steps.length > 0) draw(hint.text, hint.steps, 1);
      else element.replaceChildren(make("p", "", hint.text));
    },
  };
}
