# Roadmap: engine lane

One session is about 90 minutes. Session counts are estimates. At one session a week, M1 is about 2 months away and M2 about 3.5 months.

**Models**
- Engine lane (Claude Code): use Opus for contracts, engine design and anything tricky, and Sonnet for routine steps.
- Game lane (Cline): use Flash for routine work. If it fails twice, switch to Ergo, then to a frontier model.

**Milestones**
- **M1 · First playable** (after session 9): his game runs on the real engine with real fractions questions.
- **M2 · Adaptive engine** (after session 14): BKT mastery, spaced review, skill map and parent view.
- **M3 · Ready for contributors** (6–12 months in).

---

## Session 1 · Setup
- [x] `package.json` (type module, `npm test` → `node --test`), `.gitignore`, Node 20+ noted
- [x] Folder skeleton with a short README in each folder (see ARCHITECTURE.md)
- [x] `engine/rng.js` + tests (the first real module, which proves the test setup)
- [x] GitHub Actions workflow running `npm test` on push and pull request
- [x] `LICENSE` (MIT), `lessons/LICENSE.md` (CC BY-SA 4.0), `NOTICE.md` (Ontario curriculum references)
- [x] README updated: what this is, how to run tests, folder map

**Done when:** `npm test` passes locally and in GitHub Actions, the licence and notice files are committed, nothing in `games/` changed, and the session log has entry 1.

## Sessions 2–3 · Contracts in code
- [x] `engine/types.js`: JSDoc typedefs for all 8 contracts
- [x] `engine/validate.js`: validators with clear, kid-readable error messages
- [x] Good and bad example files for each contract, with tests
- [ ] Contract tests: shared tests any engine must pass (served questions have no answers, the hint ladder goes in order, events fire)
- [ ] `engine/stub.js`: a stand-in engine with practice fraction questions that passes the contract tests
- [ ] A tiny page in `harness/` that clicks through stub questions
- [ ] Walk my son through the World and Game style contracts
- [ ] CONTRACTS.md promoted from v0 draft to v1
- [ ] Basic widgets `widgets/multiple-choice.js` and `widgets/number-entry.js` (moved here from sessions 7–8), a local server (`npm run serve`) and a starter game style in `game-styles/_template/`

**Done when:** the validators reject 10+ bad examples with clear messages, the stub passes the contract tests, and the game lane can start building on the stub.

> **Game lane starts here:** design characters and world 1, then build game style 1 on `engine/stub.js`.

## Before session 4 · Lesson interview (with my son, in Cline)
- [ ] Run the lesson-design skill for **fractions**, saving to `lessons/fractions/LESSON.md`
- [ ] Parent reviews and approves the method, the mistakes table and the hint ladder

## Session 4 · Questions, diagnosis, hints
- [ ] `engine/questions.js`: build from a pack, add id and seed, make the public question
- [ ] `engine/diagnose.js` + `checkChoice` helper
- [ ] `engine/hints.js`: the hint ladder
- [ ] `engine/lib/fractions.js` helpers
- [ ] Mini fractions pack: 2–3 question types, mistakes and hints from LESSON.md

**Done when:** a test can generate a question, answer it wrong three ways, and get nudge → hint → worked example with the right mistake each time.

## Session 5 · Mastery and scheduling
- [ ] `engine/mastery.js`: 4 of the last 5 first-try correct, step down after 2 misses in a row
- [ ] `engine/scheduler.js`: current skill, try-again queue, review, prerequisites
- [ ] Simulated players in `engine/tests/sim/`: always-right, always-wrong, makes-mistake-X, coin-flip

**Done when:** always-right reaches mastery, always-wrong steps down without errors, and missed questions come back after the set gap.

## Session 6 · The engine API
- [ ] `engine/index.js`: `createEngine()` and the event API
- [ ] `engine/events.js`, `engine/round.js` (summary: "great at / practise next")
- [ ] `engine/store.js`: memory adapter, localStorage adapter, `migrate()`, export/import code

**Done when:** the real engine passes the same contract tests as the stub.

## Sessions 7–8 · Widgets, harness and the full fractions pack
- [ ] `widgets/fraction-bar.js`, and polish `multiple-choice` and `number-entry` (built in session 3)
- [ ] `harness/index.html`: a plain quiz page on the real engine
- [ ] The full fractions pack, with 1,000-seed tests per level
- [ ] A 10-minute playtest with my son: wrong answers get the right hints

**Done when:** he plays the harness for 10 minutes and the hints match his mistakes.

## Session 9 · Wire up game 1 together → M1
- [ ] Swap `engine/stub.js` for `engine/index.js` in his game style
- [ ] Fix anything the switch reveals (contract fixes follow the change process)

**Done when:** his game runs on the real engine and real fractions pack.

## Sessions 10–11 · Grade 5/6 skill map
- [ ] `curriculum/on-math-g5-g6.json`, starting with the Number strand: codes, our own summaries, links, prerequisites
- [ ] Tests: no loops in prerequisites, every skill has a code or a TODO
- [ ] Topic picker data for the play page

## Session 12 · Parent view
- [ ] `parent/index.html`: mastery by Ontario strand, "great at / practise next", progress export

## Sessions 13–14 · BKT and spaced review → M2
- [ ] BKT behind the same mastery interface, using OATutor-style default settings
- [ ] Spaced review of mastered skills
- [ ] Compare against 4-of-5 using the simulated players

## Session 15 onward · Skill packs
- [ ] A `new-skill-pack` skill that turns a LESSON.md into a pack with tests
- [ ] `number-line` and `bar-model` widgets
- [ ] Grade 5 Number strand, one pack at a time

## Later · Open source → M3
- [ ] CONTRIBUTING guide, code of conduct, DCO sign-off, 5 good first issues
- [ ] Decide the licence for world art (see DECISIONS.md open items)
