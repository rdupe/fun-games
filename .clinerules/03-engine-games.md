# 03 · Building games on the learning engine

These rules apply when we build a **game style** or a **world** for the learning engine. The older single-file games in `games/` keep following rules 01 and 02.

## The big idea

The engine is the teacher. The game is the stadium.

- The engine picks the question, checks the answer, chooses the hint and tracks progress.
- The game shows the question using a widget, reacts when the player is right or wrong, and makes it fun.
- So game code never contains answers, hint wording, levels or mastery rules.
- For these games, the engine handles section 13 of rule 02 (guided learning). The game's job is to show the engine's hints clearly and kindly.

## Read before building

- `docs/CONTRACTS.md`: the sections "Event API", "Question widget", "Game style" and "World".
- Until the real engine is ready, import `engine/stub.js`. It works exactly like the real engine, using practice questions, so the game won't need changes later.

## Game styles (`game-styles/<name>/`)

- Follow the Game style contract (`style.js` plus `index.html`).
- Talk to the engine only through `engine.next()`, `engine.answer()`, `engine.on()` and `engine.summary()`.
- Show each question with a widget from `widgets/`. Give the widget its own clear spot on screen (the "slot"), at least 320 × 200.
- Show the engine's hint text exactly as given. It's fine to put it in a character's speech bubble.
- The game must work with keyboard and touch, fit the Chromebook screen, run smoothly at 60 fps, and have a pause button.
- No countdown pressure, no losing progress, no penalties for wrong answers.

## Worlds (`worlds/<name>/world.json`)

- Worlds are data, not code. Follow the World contract.
- Lines set the mood ("Goal!"). They never teach math or give answers. Keep each line under 60 characters.
- Original characters only: no real players, celebrities, or characters from movies, games or TV.
- Use art you made, or free art marked CC0. Credit it in `worlds/<name>/CREDITS.md`.

## Lessons

- For engine topics, LESSON.md lives at `lessons/<topic>/LESSON.md`. When the lesson-design skill runs for an engine topic, save the file there instead of in `games/<name>/`.
- After the interview, the parent turns LESSON.md into the skill pack.

## Hands off

- Don't edit `engine/`, `widgets/`, `lessons/` (except a LESSON.md from an interview) or `docs/CONTRACTS.md`. Those are the parent's lane.
- If the game needs something the engine doesn't do, add it to `docs/REQUESTS.md` and tell the parent.
