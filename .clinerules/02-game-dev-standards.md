# Game development standards

Best practices for every game in this arcade. If anything here conflicts with 01-house-rules.md, the house rules win.

## 1. File layout (inside each single index.html)
Organise the script in this order, each with a clear comment header:
1. CONFIG: every tunable number in one object at the top (speeds, timings, scores, colours, question ranges) so we can tweak the game without hunting through code.
2. STATE: one `state` object holding everything that changes during play.
3. SETUP: canvas, resize handling, loading saved data.
4. INPUT: keyboard, pointer (mouse + touch) and on-screen buttons.
5. UPDATE: game logic, using delta time.
6. RENDER: drawing only, no game logic.
7. UI: menus, HUD, overlays.
8. AUDIO: generated sound effects.
9. STORAGE: saving and loading.
Use clear names (`ballSpeed`, not `bs`). Prefer small functions. If a file grows past about 800 lines, tell us before going further.

## 2. Game loop
- Use `requestAnimationFrame`, never `setInterval`, for the main loop.
- Move things using delta time (seconds since the last frame) so speed is the same on fast and slow computers. Cap delta at 0.1 s so a lag spike doesn't teleport objects.
- Pause automatically when the tab is hidden (`visibilitychange`) or the window loses focus, and show a "Paused, tap to continue" overlay.

## 3. Game states
Every game uses a simple state machine: `title` → `playing` → `paused` → `gameOver`.
- Title screen: game name, a one-line goal, a "How to play" panel (keys AND touch controls), and a big Start button.
- Game over screen: score, personal best, what you learned or got right, and a big "Play again" button.
- Players can pause at any time (P / Escape key and an on-screen pause button).

## 4. Screen and graphics
- Use a canvas with a fixed logical size (for example 800×600) scaled to fit the window while keeping its shape (letterbox if needed).
- Handle sharp drawing on high-resolution screens using `devicePixelRatio`.
- Re-fit on window resize and phone rotation.
- `body { margin: 0; overflow: hidden; }` and the game fills its frame (`100vw` / `100vh`).
- Draw with shapes, gradients and emoji. No image files unless we ask.
- Keep one consistent visual style per game: limit the palette to the colours in the game's README.

## 5. Input
- Support keyboard AND pointer. Use Pointer Events (`pointerdown`, `pointermove`, `pointerup`) so mouse and touch share one code path.
- On touch devices, show on-screen buttons at least 48×48 px with space between them.
- Add `touch-action: none` on the game area so swipes don't scroll the page.
- Never rely on hover or right-click.
- Embedded games (Google Sites) only get keyboard input after being clicked: show "Click or tap to start" so the game gains focus.

## 6. Sound
- Generate sound effects with the Web Audio API (no audio files).
- Only start audio after the player's first click or tap (browsers block it before that).
- Always include a mute button, remembered between visits. Keep volume moderate.

## 7. Saving data
- Use `localStorage` keys named `arcade.<game-name>.v1` (for example `arcade.fraction-soccer.v1`), storing one JSON object.
- Always wrap storage in try/catch: embedded frames sometimes block it, and the game must still work without saving.
- Check loaded data is valid before using it; reset to defaults if not.
- Shared leaderboards follow the house rules (nickname + score only).

## 8. Performance (must run smoothly on a Chromebook)
- Target 60 frames per second.
- Don't create new objects inside the game loop when avoidable; reuse arrays and objects (object pools for bullets, particles).
- Cap particle counts (for example 150 at once).
- Only redraw what's needed when the game is idle on a menu.

## 9. Accessibility and safety
- Text at least 18 px; important text 24 px or larger. High contrast between text and background.
- Never use colour alone to show meaning: add a shape, icon or word (✓ / ✗) for colour-blind players.
- No flashing or strobing faster than 3 times per second.
- Respect `prefers-reduced-motion`: reduce screen shake and big animations.
- Menus can be used with keyboard only (Tab / Enter / arrow keys).
- Never use `alert()`, `confirm()` or `prompt()`: they are blocked in embedded frames. Use in-game overlays.

## 10. Learning design
- One clear learning goal per game, written in the README.
- Instant feedback on every answer: a happy sound and effect when right; when wrong, show the correct answer and a short why.
- Generate questions with code and calculate the correct answer in code. Never hard-code an answer that could be typed wrong. Avoid floating-point surprises (store fractions as whole-number numerator/denominator pairs).
- Difficulty rises gradually: start easy, get harder after a run of correct answers, ease off after mistakes.
- Rounds last 2 to 3 minutes so players want "one more go".
- Offer a hint button. Mistakes should never feel like punishment.
- Show progress: score, streaks, stars or levels.

## 11. Fun and feel ("juice")
- Make actions feel good: small screen shake, particles, squash-and-stretch, a score that pops when it changes.
- Every player action gets a visible AND audible response within a fraction of a second.
- Introduce one new idea at a time.

## 12. Before we call a change done
Check, and tell us the results:
- [ ] No errors in the browser console (Ctrl+Shift+J).
- [ ] Works with keyboard, mouse and touch.
- [ ] Looks right when the window is small, large and resized.
- [ ] Pauses when the tab is hidden; resumes cleanly.
- [ ] High score saves and loads; game still works if saving is blocked.
- [ ] Mute works and is remembered.
- [ ] Questions and answers are correct (test at least 10).
- [ ] Title, How to play, and Game over screens all work.
- [ ] Works when embedded in a Google Site (no alerts, focus prompt shown).
- [ ] LESSON.md exists and the game follows its method, mistakes table and hint ladder
- [ ] Tested at least one wrong answer for each common mistake: the right hint shows, then a similar retry question

## 13. Guided learning (every game)
Every game teaches, not just quizzes. Before building or changing a game, read games/<name>/LESSON.md and follow it. If it's missing, run the lesson-design skill first.

The path
- Learn → practise → master, in small levels. Each level starts with a short "Here's how" example using the method in LESSON.md.
- Level up when the mastery rule in LESSON.md is met (default: 4 of the last 5 correct). After 2 misses in a row, drop to easier questions or replay the example.
- Missed questions come back later in the round (a "try again" queue) with new numbers.

When a player is wrong
1. Diagnose: match the wrong answer to a common mistake in the LESSON.md mistakes table. Build wrong multiple-choice options from these mistakes, so each choice shows what went wrong.
2. Hint ladder: 1st miss → a nudge for that specific mistake. 2nd miss → a bigger hint. 3rd miss → a step-by-step worked example showing the correct answer.
3. Retry: straight after, give a similar question (same skill, new numbers).
4. Be kind. Never say "wrong" harshly, never wipe out progress, and never add penalties that make players guess fast.

Method
- Teach only with the method in LESSON.md (the way the player learns at school). Never switch methods. If LESSON.md has no method, ask us.
- Explanations: short, simple words, one idea at a time. Show, don't tell (visuals, number lines, groups of objects).

Progress
- Save level, mastery and the list of missed skills in localStorage (see section 7).
- Show progress clearly (stars, a path map, badges). Celebrate when a level is mastered.
- End-of-round screen: one thing you're great at, plus one thing to practise next.

Content
- Facts must be correct for the grade level. Generate questions in code from rules where possible, and check every generated answer.
- If unsure about a fact or method, ask instead of guessing.