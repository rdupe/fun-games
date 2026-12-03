# Session log

Newest entry at the bottom. `/end-session` adds an entry using this template:

```
## Session NN · YYYY-MM-DD · <roadmap phase>
**Goal:**
**Done:**
-
**Tests:** N passing
**Decisions:** D-0xx …
**Open questions / TODO:**
-
**For the game lane:**
-
**Next session starts with:**
**Model used:**
```

---

## Session 00 · 2026-12-02 · Planning
**Goal:** set up the plan and the rules before writing code.
**Done:**
- Vision, architecture, contracts (v0 draft), roadmap and decisions written in `docs/`
- `CLAUDE.md` (engine lane) and `.clinerules/03-engine-games.md` (game lane) added
- `/start-session` and `/end-session` commands added
**Tests:** none yet
**Decisions:** D-001 to D-015
**Open questions / TODO:**
- Ontario expectation codes for Grade 5 fractions (look them up on dcp.edu.gov.on.ca, don't guess)
- Licence for world art made by the player (family decision)
- Book the lesson-design interview for fractions before session 4
**For the game lane:**
- Read `.clinerules/03-engine-games.md`. Start designing characters and world 1 now. Build game style 1 on `engine/stub.js` once it exists (after session 3).
**Next session starts with:** paste `docs/sessions/SESSION-01.md` into Claude Code.
**Model used:** n/a

## Session 01 · 2026-12-02 · Setup
**Goal:** set up the project and add the first engine module (the seeded random number generator).
**Done:**
- Kickoff kit committed; docs updated to use the real repo name `fun-games` (D-016)
- `package.json` (no dependencies, Node 20+, `npm test` runs `node --test`) and `.gitignore`
- Folder skeleton with a short README in each folder: `engine/` (`lib/`, `adapters/`, `tests/`, `tests/sim/`), `lessons/`, `widgets/`, `harness/`, `curriculum/`, `parent/`, `game-styles/`, `worlds/`
- `engine/rng.js` (mulberry32: `createRng(seed)` with `next`, `int`, `pick`, `shuffle`), written test-first; includes a test that guards the recipe so saved seeds always replay the same questions
- `.github/workflows/test.yml`: runs `npm test` on Node 20 for every push and pull request
- `LICENSE` (MIT, "fun-games project contributors"), `lessons/LICENSE.md` (CC BY-SA 4.0), `NOTICE.md` (Ontario curriculum references)
- README expanded: what Arcade is, how to play, how to run tests, folder map, docs, licences
- Nothing in `games/`, `.clinerules/01–02` or `.cline/` changed
**Tests:** 12 passing (locally on Node 24; GitHub Actions on Node 20 to confirm on the pull request)
**Decisions:** D-016 (the repo is `fun-games`, served at `/fun-games/`; "Arcade" stays the collection name)
**Open questions / TODO:**
- Node 20 reached end of life in April 2026: keep testing on 20, test on 20 and 24, or raise the minimum to 24?
- The root MIT licence now covers the existing games in `games/`: check this is OK with my son
- Licence for world art made by the player (carried over, D-009). Keep his own art out of the public repo until decided
- Ontario expectation codes for Grade 5 fractions (carried over)
- Book the lesson-design interview for fractions before session 4 (carried over)
**For the game lane:**
- New empty folders `game-styles/` and `worlds/`, each with a README explaining what goes there
- `.clinerules/03-engine-games.md` added (rules for building on the engine)
- The repo name in the docs is `fun-games`; "Arcade" is still the name of the game collection
- The MIT licence at the top of the repo applies to `games/` too
- `engine/stub.js` doesn't exist yet: it arrives after session 3
**Next session starts with:** Session 2: contracts in code (`engine/types.js` and `engine/validate.js`).
**Model used:** Claude Opus 5.5
