// The theme colours every widget uses (D-042). The game sets --arcade-* from the world's palette;
// until it does, the older --fg-* names are read, then built-in colours.

export const THEME_CSS = `
.fg-widget {
  --w-primary: var(--arcade-primary, var(--fg-accent, #1e66c9));
  --w-accent: var(--arcade-accent, var(--fg-focus, #ffb300));
  --w-bg: var(--arcade-bg, var(--fg-background, #ffffff));
  --w-text: var(--arcade-text, var(--fg-text, #111111));
  font: 20px/1.4 system-ui, sans-serif; color: var(--w-text);
  display: grid; gap: 12px; min-width: 0; max-width: 100%;
}
.fg-widget .fg-prompt { margin: 0; font-size: 22px; font-weight: 600; }
.fg-widget button {
  font: inherit; min-height: 48px; min-width: 44px; padding: 6px 16px; border-radius: 12px; cursor: pointer; touch-action: manipulation;
  border: 2px solid var(--w-text); background: var(--w-bg); color: var(--w-text);
}
.fg-widget button.fg-main { background: var(--w-primary); border-color: var(--w-primary); color: var(--w-bg); font-weight: 600; }
.fg-widget button:focus-visible { outline: 4px solid var(--w-accent); outline-offset: 2px; }
.fg-widget button:disabled { opacity: 0.55; cursor: default; }
.fg-widget .fg-note { margin: 0; font-size: 18px; min-height: 1.4em; }
.fg-widget .fg-hint:empty { display: none; }
.fg-widget .fg-hint p { margin: 0; }
.fg-widget .fg-hint ol { margin: 4px 0 8px; padding-left: 24px; }
`;
