# Session 1 prompt: Setup

Paste everything below the line into Claude Code, with the `fun-games` repo open.

---

This is session 1 of building the learning engine for our `fun-games` repo. Today is setup only: no engine logic beyond the seeded random number generator.

**Before anything else:** read `CLAUDE.md` and every file in `docs/`, and follow them. Then:

1. Check the repo. List what's already here, especially `games/`, `.clinerules/`, `.cline/`, `.devcontainer/` and the GitHub Pages setup. Confirm that nothing we add today will change or break the existing games or the published site.
2. Give me a plan in 3–6 small steps, saying how we'll check each one. Create the branch `session-01`. Wait for my OK.

**Today's tasks** (from `docs/ROADMAP.md`, session 1):

- **Project files:**
  - `package.json`: name `fun-games`, `"private": true`, `"type": "module"`, a `test` script that runs `node --test`, and an `engines` field for Node 20 or newer. No dependencies.
  - `.gitignore`: `node_modules/` and system files.
- **Folder skeleton:** `engine/` (with `lib/`, `adapters/`, `tests/`, `tests/sim/`), `lessons/`, `widgets/`, `harness/`, `curriculum/`, `parent/`, `game-styles/`, `worlds/`. Give each a short `README.md`: one paragraph on what goes there and whose lane it is, taken from `docs/ARCHITECTURE.md`.
- **The first real module, `engine/rng.js`:** a seeded random number generator (mulberry32 or similar) with:
  - `createRng(seed)`, returning an object with `next()` (0 to 1), `int(min, max)` (inclusive), `pick(array)` and `shuffle(array)` (returns a new array)
  - JSDoc comments on every function
  - tests in `engine/tests/rng.test.js`: the same seed gives the same sequence; different seeds give different sequences; `int` stays in range over 10,000 draws; `pick` and `shuffle` never lose or invent items; `shuffle` doesn't change the original array
  - Before writing it, explain in plain English what a seeded RNG is and why the engine needs one.
- **GitHub Actions:** `.github/workflows/test.yml` runs `npm test` on Node 20 for every push and pull request.
- **Licences:**
  - `LICENSE`: MIT, copyright "fun-games project contributors". No personal names.
  - `lessons/LICENSE.md`: lesson content is CC BY-SA 4.0. A short notice plus a link to the licence.
  - `NOTICE.md`: Ontario curriculum expectation codes and links are references only. The curriculum is © King's Printer for Ontario, no curriculum text is reproduced here, and this project isn't affiliated with the Ontario government or any school board.
- **README.md:** update (or create) it to cover what Arcade is (2–3 sentences from `docs/VISION.md`), how to run the tests, the folder map, and links to the files in `docs/`. Keep any existing content about the games.

**Rules for today:**
- Follow `CLAUDE.md`: small steps, run the tests after each one, and give a plain-English summary after each step.
- Don't add any npm dependencies.
- Don't change anything in `games/`, `.clinerules/`, `.cline/` or `.devcontainer/`.
- Don't put real names, school or location anywhere.

**Done when:**
- `npm test` passes locally, with the rng tests running.
- The workflow file is in place, ready to run on push.
- The licence and notice files are committed.
- The folders and READMEs exist.
- Nothing in `games/` changed.

**Finish with `/end-session`:** add session 01 to `docs/SESSION-LOG.md`, tick off session 1 in `docs/ROADMAP.md`, push `session-01` and open a pull request. Then tell me how to confirm the GitHub Actions run is green before I merge. In the log's "Next session starts with" line, write: "Session 2: contracts in code (`engine/types.js` and `engine/validate.js`)."
