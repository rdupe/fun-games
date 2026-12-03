# Session 7 prompt: fraction-bar widget, widget polish, and the real-engine harness

Paste everything below the line into Claude Code, with the `fun-games` repo open.

---

Session 7: fraction-bar widget, widget polish, and the real-engine harness. Follow CLAUDE.md.

First:
1. Run the /start-session routine (or .claude/commands/start-session.md). Session 6 should be merged; if not, stop and tell me. Create branch session-07.
2. Save this prompt as docs/sessions/SESSION-07.md.
3. Before any code, explain in plain English: how a widget shows a question without knowing anything about the engine, and how we can test widget logic in Node even though widgets draw on a web page. Then give me your plan and wait for my OK.

Decide these with me before coding. Each is a small, non-breaking addition to CONTRACTS.md, made through the change process with a decision recorded:
- The fraction-bar `data` shape and response. Suggest modes:
  - "read": show a shaded bar, the player picks or types the fraction
  - "shade": the player taps parts to shade, and the response is { n, d }
  - "compare": two bars side by side, and the player picks the bigger one
- Theming: CSS variable names that widgets use (suggest --arcade-primary, --arcade-accent, --arcade-bg, --arcade-text), set by the game from the world's palette.
- The answer formats number-entry accepts (suggest: whole numbers, "3/4", and mixed numbers like "2 1/3"; spaces ignored).

Tasks:

A. Pattern: keep widget logic testable
   - Put each widget's pure logic in widgets/lib/ (for example: toggle a part, work out the response, parse typed input), with Node tests. The widget file itself only draws and handles input.

B. widgets/fraction-bar.js
   - Follows the Widget contract and the modes we agree. SVG or plain HTML.
   - Equal-sized parts, clear outlines, and shading that doesn't rely on colour alone (a pattern or a strong outline as well).
   - Keyboard: arrow keys move between parts, Space shades or unshades, Enter submits. Touch targets at least 44px.
   - Screen-reader labels like "part 3 of 8, shaded".
   - Fits any slot from 320 × 200 up, and uses the theme variables.

C. Polish widgets/multiple-choice.js and widgets/number-entry.js
   - Both use the theme variables and meet the same keyboard, touch and label rules.
   - number-entry gets an on-screen keypad for the touchscreen (digits, "/", space, delete, enter) and accepts the formats we agree.
   - showHint shows worked-example steps one at a time, with a "next step" button.

D. Use the new widget in the fractions pack
   - Change some equivalent and compare question types to use fraction-bar (for example "shade 2/4 to match 1/2", or "which bar shows more?").
   - Keep all 1,000-seed tests passing, and update them for the new question types.

E. harness/index.html on the real engine
   - Type a nickname, pick a skill, play a 10-question round with all three widgets, see the hints and the end-of-round summary.
   - Buttons: "Copy my progress code", "Load a progress code", and "Reset this profile" (confirmed with an on-page message, never a browser pop-up).
   - A "Parent panel" toggle that shows the current level, the last-5 results, the try-again queue and mistake counts.
   - Tell me the address to open with npm run serve, and the address it will have on GitHub Pages after merging.

F. A manual check I'll do in the browser (write it as a checklist in the session log)
   - A whole round using only the keyboard
   - A whole round using only touch (on the Chromebook if possible)
   - The widget still usable at 320 × 200 and at 200% browser zoom
   - Wrong answers show nudge → hint → worked steps

Rules for today:
- Engine code stays DOM-free. Widgets never import from engine/.
- Don't touch game-styles/ (including _template), worlds/ or games/. If the template needs updating for the theme variables, note it under "For the game lane".
- Small steps, tests after each one, plain-English summary after each step.

Done when:
- npm test passes, including the widget logic tests and the 1,000-seed tests.
- I can play a full round in harness/index.html on the real engine, using all three widgets, with keyboard and with touch.
- The contract additions are recorded in CONTRACTS.md and DECISIONS.md.

Finish with /end-session. In "Next session starts with" write: "Session 8: mixed numbers and improper fractions (levels M1–M2 from LESSON.md), then a 10-minute playtest with my son and fixes."
