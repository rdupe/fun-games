// The engine's announcements (CONTRACTS.md section 4). A game says "tell me when X happens" with on(),
// and the engine announces each moment with emit(). Only the contract's event names are allowed, so a
// typo is caught straight away. If a listener crashes, the others still run and the crash is handed to
// `onListenerError`, so one bad listener never breaks a round (D-033).

/** The event names in CONTRACTS.md section 4, in the order they're listed there. */
export const EVENT_NAMES = Object.freeze(["question", "correct", "wrong", "hint", "retry", "levelUp", "levelDown", "mastered", "roundEnd"]);

/** @param {unknown} event */
function checkName(event) {
  if (!EVENT_NAMES.includes(/** @type {string} */ (event))) {
    throw new Error(`"${String(event)}" isn't an engine event. The events are: ${EVENT_NAMES.join(", ")}.`);
  }
}

/**
 * @param {(event: string, error: unknown) => void} [onListenerError]  Told about every listener that crashes.
 */
export function createEvents(onListenerError = () => {}) {
  /** @type {Map<string, ((payload: any) => void)[]>} */
  const listeners = new Map();

  /** Stop one listener hearing an event. @param {string} event @param {(payload: any) => void} handler */
  function off(event, handler) {
    checkName(event);
    listeners.set(event, (listeners.get(event) ?? []).filter((h) => h !== handler));
  }

  return {
    /**
     * Listen for an event. Returns an off switch.
     * @param {string} event @param {(payload: any) => void} handler
     * @returns {() => void}
     */
    on(event, handler) {
      checkName(event);
      if (typeof handler !== "function") throw new Error(`on("${event}") needs a function to call.`);
      listeners.set(event, [...(listeners.get(event) ?? []), handler]);
      return () => off(event, handler);
    },

    off,

    /**
     * Announce an event to everyone listening, in the order they started listening.
     * @param {string} event @param {object} payload
     */
    emit(event, payload) {
      checkName(event);
      for (const handler of listeners.get(event) ?? []) {
        try {
          handler(payload);
        } catch (error) {
          onListenerError(event, error);
        }
      }
    },
  };
}
