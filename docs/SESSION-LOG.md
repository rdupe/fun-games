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

## Session 02 · 2026-12-02 · Contracts in code (sessions 2–3, first half)
**Goal:** turn the contracts into code: typedefs, validators, and good and bad examples.
**Done:**
- 12 contract clarifications agreed and written into CONTRACTS.md (D-017)
- Round summary shape and an optional engine clock (`now`) agreed (D-018)
- `engine/types.js`: JSDoc typedefs for every contract (comments only)
- `jsconfig.json`: VS Code type checking for the engine lane's folders
- `engine/lib/check.js`: shared helpers (ids, skill ids, hex colours, same-value compare, locations, error report)
- `engine/validate.js`: validatePack, validateQuestion, validatePublicQuestion, validateWidget, validateGameStyle, validateWorld, validateProgress. They never throw. validatePack runs each generator with 5 seeds per level and checks every question, including that the same seed gives the same question
- Examples in `engine/tests/fixtures/`: 7 good (the pack is a test-only "demo" addition pack) and 32 bad, each rejected with a message naming the field
**Tests:** 70 passing
**Decisions:** D-017, D-018
**Open questions / TODO:**
- Contract questions for session 3 (CONTRACTS v1):
  1. The CONTRACTS.md example choice "2/2" names a mistake ("doubled-top-only") the example skill doesn't list. Add the mistake, or mark the choice `null`?
  2. Must every multiple-choice question have choices? (The validators currently say yes.)
  3. Must every saved skill entry have a `lastPlayed` date? (Currently yes.)
  4. Should validatePublicQuestion reject any field not on the public list, not just the four named secrets? (Recommended.)
  5. Can seeds be negative whole numbers? (Currently yes.)
- Carried over: Node 20 vs 24 in CI; the root MIT licence covers `games/`; licence for world art; Ontario codes for Grade 5 fractions; book the fractions lesson interview before session 4
**For the game lane:**
- Contracts clarified: world `lines` need all six keys; colours are `#RRGGBB` or `#RGB`; characters need `id`, `name` and `role` (`sprite` optional); game styles must list all three core widgets; the round summary shape is fixed (D-018)
- `validateWorld` and `validateGameStyle` can now check his work; an easy way for him to run them comes later
- `engine/stub.js` is still to come (session 3)
**Next session starts with:** Session 3: contract tests, engine/stub.js, harness page, CONTRACTS v1.
**Model used:** Claude Opus 5.5
