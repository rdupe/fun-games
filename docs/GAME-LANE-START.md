# Game lane: start here

For building **game styles** (how a game plays) and **worlds** (how it looks and who's in it) on the learning engine. Your tool is Cline, and its rules are in `.clinerules/` (especially `03-engine-games.md`). The older games in `games/` keep their own rules.

## The 5 big ideas (read these together)

1. **The engine is the teacher; your game is the stadium.** Your game never knows the answers. It asks the engine for a question, shows it with a widget, and the engine says if the answer was right.
2. **A world is a file of facts, not code.** `world.json` holds the world's name, four colours, its characters and the things they say.
3. **Characters cheer; they don't teach.** Every line is 60 characters or fewer (about one short sentence) and never gives maths hints or answers. When the player needs help, show the engine's hint exactly as it is. A speech bubble is perfect.
4. **Everything is made up by you.** No real footballers, no famous people, no characters from TV, films or games. Art and sounds you didn't make must be free to use (CC0) and listed in `CREDITS.md`.
5. **Every game is fair and kind.** It works with a keyboard and with touch, has a pause button, has no countdown timers, and wrong answers never lose points or progress.

## Build your first game style

1. Copy the folder `game-styles/_template/` to `game-styles/<your-game>/`. Use lowercase and dashes, like `goal-rush`.
2. In `style.js`, change `id` (the same as the folder name) and `title`.
3. In the terminal, run `npm run serve`, then open `http://localhost:8000/fun-games/game-styles/<your-game>/`.
4. Make it yours: change the screen, the colours, and what happens when the player gets one right. Keep the loop the template uses: `engine.next()` → show it with a widget → `engine.answer()` → react.
5. Run `npm test` before you push. It checks that your game style and worlds follow the contracts, and explains any problem in plain words, like `lines.correct[2] is 64 characters long; the most allowed is 60`.
6. Commit and push the way you do now.

## Build your first world

1. Make a folder `worlds/<your-world>/` and copy `game-styles/_template/sample-world.json` into it as `world.json`.
2. Change the `id` (the same as the folder name), the `title`, the four colours (hex codes like `#1E88E5`), the characters (each needs an `id`, a `name` and a `role`) and all six kinds of lines.
3. In your game's `index.html`, load it: `fetch("../../worlds/<your-world>/world.json")`.
4. Run `npm test`. It checks every world automatically.

## Good to know

- **The stand-in engine** gives practice questions, and its hints start with `[practice]`. Later (around session 9) your game switches to the real engine with real fractions lessons, and it shouldn't need any other changes.
- **The fraction-bar widget** isn't built yet (sessions 7–8). Your game lists it anyway, and the template shows a message if a question needs it.
- **Need something the engine doesn't do?** Add a row to `docs/REQUESTS.md` and tell the parent.
- **Hands off:** don't edit `engine/`, `widgets/`, `lessons/` or `docs/CONTRACTS.md`. They belong to the parent's lane.
- **Privacy:** players use nicknames. No real names, school, town, photos or birthdays anywhere.
- You need Node 20 or newer for `npm run serve` and `npm test`. Ask the parent if they don't work.
