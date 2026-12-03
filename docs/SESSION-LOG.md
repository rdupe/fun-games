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

## Session 03 · 2026-12-02 · Contract tests, stand-in engine, first widgets (sessions 2–3, second half)
**Goal:** the contract tests, the stand-in engine, the first two widgets, a page to try it in the browser, and the hand-off to the game lane.
**Done:**
- Session 2's five contract questions answered (D-019); engine behaviour where the contract was silent (D-020); `firstTry` defined as "right on the first attempt" (D-021)
- Validators updated for D-019 (public questions allow only listed fields; seeds 0 to 4,294,967,295; `lastPlayed` may be `null`), and `validateAnswerResult` added. 41 bad examples in all
- The contract exam: 14 tests in `engine/tests/contract/engine-contract.js` that any engine must pass. The stub passes all of them; breaking the stub on purpose (twice) made the exam fail
- `engine/stub.js` (exactly the `createEngine` API; memory store by default; levels up after 3 first-try correct, mastered after level 3) and `engine/practice-pack.js` (practice fraction questions as a real skill pack, "[practice]" hints, tested over 1,000 seeds per level)
- Widgets: `widgets/multiple-choice.js` and `widgets/number-entry.js` (keyboard and touch, 20px text, accessible labels, no timers)
- `npm run serve` (`scripts/serve.js`) and `harness/stub.html`; a full 10-question round checked in headless Chrome
- `game-styles/_template/` (style.js, index.html, sample-world.json) runs on the stub; `docs/GAME-LANE-START.md`; `npm test` now checks every game style and world
- CONTRACTS.md is v1 (D-022); roadmap updated (basic widgets moved into session 3)
**Tests:** 107 passing
**Decisions:** D-019, D-020, D-021, D-022
**Open questions / TODO:**
- Parent: click through a 10-question round in `harness/stub.html` (the last "done when" item for this session)
- Walk my son through the World and Game style contracts, using the "5 big ideas" in `docs/GAME-LANE-START.md`
- The stub never steps down a level; the real engine's step-down rule comes in session 5
- The stub ignores the requested skill id and always serves practice fractions
- After a correct answer, the last hint stays on screen until "Next" (widget polish, sessions 7–8)
- Carried over: Node 20 vs 24 in CI; the root MIT licence covers `games/`; licence for world art; Ontario codes for Grade 5 fractions; **book the fractions lesson interview: session 4 can't start without `lessons/fractions/LESSON.md`**
**For the game lane:**
- Start from game-styles/_template/ and docs/GAME-LANE-START.md.
- `npm test` now checks every game style and world against the contracts: run it before pushing
- CONTRACTS.md is v1; the fraction-bar widget isn't built yet (sessions 7–8)
**Next session starts with:** Session 4 needs lessons/fractions/LESSON.md, approved by the parent. Check it exists before starting.
**Model used:** Claude Opus 5.5

## Session 04 · 2026-12-02 · Questions, diagnosis, hints
**Goal:** the engine builds questions, works out which mistake an answer shows, and gives the hint ladder; a first fractions pack from the approved lesson.
**Done:**
- `lessons/fractions/LESSON.md` approved by the parent as written, before the player check (D-023); general hints, the "They're the same" choice for comparing and words-only worked examples added to it
- `engine/lib/fractions.js`: read, write, simplify, scale and compare fractions (`{ n, d }`)
- `engine/questions.js`: build a question from a skill and a seed, add its id and seed, and make the public copy games get; `engine/stub.js` now uses it
- `engine/diagnose.js`: right or wrong, and which mistake; multiple choice always uses `checkChoice` (D-024)
- `engine/hints.js`: nudge → hint → worked example, then a similar question; unknown mistakes get the skill's general hints
- Fill-in hints (D-025): a nudge or hint can use the player's own numbers; if one ever fails, the general hint is shown instead
- The fractions pack (`lessons/fractions/pack.js`): equivalent fractions (E1–E3) and comparing (C1–C3), using the lesson's mistakes, hints and worked examples, each generator tested over 1,000 seeds per level; with the lesson's own example numbers, the hints come out word for word
- The "done when" test (`lessons/fractions/tests/hint-ladder.test.js`): a question answered wrong three different ways (every order, 200 questions) gets nudge → hint → worked example with the right mistake each time, using only what a game can see
**Tests:** 152 passing
**Decisions:** D-023, D-024, D-025
**Open questions / TODO:**
- **For session 5:** at C1 (same bottom number), a wrong pick gets the general nudge "More pieces, smaller pieces.", which doesn't fit when the pieces are the same size. Idea: let general hints change by level (a small contract change like D-025), with new wording for the parent to approve, for example "The pieces are the same size. Which one has more of them?"
- Parent to check the wording beyond the lesson's examples: the "changed only the numerator" nudges ("6/4 is more than the whole bar…", "Is 4/6 the same amount as 2/6?") and the pizza nudge with different tops ("3 slices of a pizza cut into 4, or 1 slice of a pizza cut into 12?")
- The lesson's 2nd hint for "changed only the denominator" gives the answer away; reconsider after the player check
- Comparing design choices to confirm: about 2 in 3 C2 questions are unit fractions; about 1 in 6 C3 questions are "one piece away" pairs; C3 only uses pairs that can be cut into twelfths or bigger pieces
- Player check: try the lesson for 10 minutes with my son (LESSON.md checklist)
- Confirm the codes B1.3, B1.4 and B2.5 on the official Grade 5 page (the skills store "TODO")
- Before the mixed-number pack: "spaces don't matter" can't apply to mixed numbers ("2 1/3" must not become "21/3")
- Carried over: the stub never steps down a level; Node 20 vs 24 in CI; the root MIT licence covers `games/`; licence for world art; walk my son through the "5 big ideas" in `docs/GAME-LANE-START.md`; parent click-through of `harness/stub.html`
**For the game lane:**
- No contract changes that affect games: hints still arrive as finished text, and fill-ins are worked out inside the engine (D-025)
- The real fractions questions aren't in the stub yet; games keep using the practice questions until the real engine arrives (session 6)
**Next session starts with:** Session 5: mastery and scheduling (`engine/mastery.js`, `engine/scheduler.js`, simulated players). First, decide on level-based general hints for C1 (see the open questions).
**Model used:** Claude Opus 5.5

## Session 05 · 2026-12-02 · Mastery and scheduling
**Goal:** mastery, the try-again queue, choosing the next question, and simulated players that test it all without anyone playing.
**Done:**
- Seven decisions agreed before coding (D-026 to D-032): try-again gap 3; at most 10 try-again items per skill; retry, then due try-again, then about 90% current skill / 10% review; 2 review misses in a row quietly set a mastered skill back to learning; each question counts once, by its first answer; try-again uses the current level; the scheduler picks the seed
- `engine/types.js`: the mastery model interface (`start`, `record`), so BKT can replace the 4-of-5 rule in session 13
- `engine/mastery.js`: the four-of-five model (D-007): up at 4 of the last 5 first tries, down after 2 misses in a row (never below level 1), mastered after the top level, the review rule, mistake counts; never changes its input
- `engine/scheduler.js`: the try-again queue (`addTryAgain`, `countDown`, `nextDue`, `takeTryAgain`), `chooseNext` (retry → due try-again → mix; prerequisites respected; never the same numbers twice in a row; deterministic) and `afterServing`
- Simulated players in `engine/tests/sim/`: always right, always wrong, mistake maker, coin flip and a learner; `run.js` plays them through the fractions pack with questions, diagnose, hints, mastery and the scheduler
- The "done when" tests: always right masters equivalent fractions in 12 questions and comparing by question 26; always wrong steps down 3 → 2 → 1 and stays there for 100 questions, always nudge → hint → worked; a missed question comes back exactly 3 questions later with new numbers; review only after mastery; prerequisites respected; the same seed gives the same run
- `npm run sim` (`scripts/sim.js`): a readable table per player
- Every new rule was checked by breaking it on purpose and watching the tests fail
**Tests:** 189 passing
**Decisions:** D-026, D-027, D-028, D-029, D-030, D-031, D-032
**Open questions / TODO:**
- From session 4, still open: level-based general hints for C1 (the general nudge "More pieces, smaller pieces." doesn't fit same-bottom questions)
- From `npm run sim`: "always wrong" never gets try-again questions, because a retry after each worked example always comes first (D-028). Probably fine for real players; revisit if the player check shows it matters
- From `npm run sim`: a player who always makes "compared-tops-only" still masters comparing, because only some C3 questions can show that mistake. Teaching question: should C3 use more questions that reveal it? (BKT in session 13 may also help)
- A 50% coin-flipper can master a level by luck (4 of 5); the review rule (D-029) catches it later. Fine for v1
- `MAX_SEED` is now exported from `engine/questions.js`; `engine/stub.js` and `engine/validate.js` keep their own copies (the stub was off limits today)
- Carried over: parent wording check (fill-in variants, the pizza nudge); the "changed only the denominator" hint gives the answer away; comparing design choices; the 10-minute player check; confirm codes B1.3, B1.4, B2.5; spaces in mixed numbers; the stub never steps down; Node 20 vs 24 in CI; MIT licence covers `games/`; world art licence; the "5 big ideas" walk-through; parent click-through of `harness/stub.html`
**For the game lane:**
- Nothing changes for games yet: mastery and the scheduler are used by the real engine in session 6, behind the same event API the stub already has
- `npm run sim` is a fun way to show my son how the engine decides what to ask
**Next session starts with:** Session 6: createEngine and the event API, events.js, round.js, store.js. The real engine must pass the same contract tests as the stub.
**Model used:** Claude Opus 5.5

## Session 06 · 2026-12-02 · The engine API
**Goal:** the real engine: createEngine and the event API, rounds and their summary, and saving and moving progress.
**Done:**
- `npm run sim` "learner" pace reviewed: about 3½ rounds of 10 to master equivalent fractions, 5 rounds for both skills. Numbers kept as they are until the playtest
- Eight decisions (D-033 to D-040): crashing listeners are caught and recorded; damaged or unknown saves are backed up and reported, never wiped silently; importing replaces profiles one at a time; nickname rule; kid sentences in the summary and the "great at" rule; what `start({ skillId })` means; `problems()` and an optional store `backup()`; the `ARC1-` code with a checksum. All additions to CONTRACTS.md v1; `schemaVersion` stays 1
- `engine/events.js`: on (returns an off switch), off, emit; only the contract's event names; a crashing listener never stops the others
- `engine/round.js`: round length (default 10), counts, and the summary with a kind `text` sentence per item (no scores)
- `engine/store.js`: load, migrate (one step per future version) and check saved progress; backups and reports for damaged data; the `ARC1-` code (typos, cut-off and wrong codes caught); import per profile
- `engine/adapters/memory.js` and `engine/adapters/local-storage.js` (the only engine file that touches browser storage; falls back to memory and says so)
- `engine/index.js`: `createEngine({ packs, store, seed, now })`, joining questions, diagnose, hints, mastery, scheduler, round, events and store behind the CONTRACTS.md API; packs checked at creation; saves after every answer; `chooseNext` gained a focus skill (D-038)
- The real engine passes the contract exam (`engine/tests/engine.contract.test.js`). 13 of 14 passed first time; the 14th was the summary shape this session changed. No exam test relied on stub-only behaviour
- The exam grew from 14 to 19 tests for this session's additions; the stub was brought up to them (it now uses events.js and store.js, has `problems()`, refuses bad nicknames and imports one profile at a time)
- Extra tests: reload resumes at the same level with the try-again list intact; export → import between two stores; damaged browser saves; no browser storage; a listener crashing on every event over a full round
- Stretch: `harness/engine.html`, a fractions round on the real engine with the two widgets, played through in headless Chrome (including a reload)
**Tests:** 259 passing
**Decisions:** D-033, D-034, D-035, D-036, D-037, D-038, D-039, D-040
**Open questions / TODO:**
- Mistake labels were written for the parent ("compared numerators…"); they now appear in kid sentences ("Watch out: sometimes you compared numerators when the pieces are different sizes."). Consider a short kid-friendly label per mistake (a decision)
- Still open from session 4: level-based general hints for C1. Seen live in `harness/engine.html`: "More pieces, smaller pieces." on "2/10 or 3/10?"
- Still open from session 5: "always wrong" never reaches try-again questions; a player who always makes "compared-tops-only" can still master comparing; 4-of-5 can be reached by luck (review catches it)
- The stand-in's "great at" sentence reads oddly ("You're great at practice questions for testing games…") because of its practice pack's `practises` line; only seen on the stub page
- The progress code isn't short (a few hundred characters for two skills); fine for copy-paste, revisit if it's ever typed by hand
- `MAX_SEED` has three copies (questions.js, validate.js, stub.js)
- A `npm run serve` from an earlier session was still running on port 8000; harmless, cleared by a restart
- Carried over: parent wording check; the "changed only the denominator" hint gives the answer away; comparing design choices; the 10-minute player check; confirm codes B1.3, B1.4, B2.5; spaces in mixed numbers; Node 20 vs 24 in CI; MIT licence covers `games/`; world art licence; the "5 big ideas" walk-through
**For the game lane:**
- The real engine exists. Keep building on the stub until session 9; the switch should need no game changes.
- Contract additions (nothing removed, nothing breaks): each summary item has a `text` sentence to show as it is; `engine.problems()` lists things that went wrong; `on()` refuses misspelled event names; a crashing listener no longer stops a round; nicknames must be 1–20 letters, numbers or spaces (no `@`). The stub already follows all of these
**Next session starts with:** Session 7: fraction-bar widget, polish the two widgets, harness/index.html on the real engine, and the rest of the fractions pack.
**Model used:** Claude Opus 5.5

## Session 07 · 2026-12-02 · Widgets and the real-engine harness (sessions 7–8, first half)
**Goal:** the fraction-bar widget, polish the two widgets, put the bar into the fractions pack, and a practice page on the real engine.
**Done:**
- Four contract additions agreed and recorded (D-041 to D-044): fraction-bar `shade` and `compare` modes (`read` reserved); theme colours `--arcade-primary`, `--arcade-accent`, `--arcade-bg`, `--arcade-text` (older `--fg-*` still read); what number-entry accepts (whole numbers, 3/4, 2 1/3, with the space in a mixed number kept); E1, C1 and C2 use the fraction bar (LESSON.md change log)
- `widgets/lib/`: the widgets' logic as plain functions with Node tests (keys.js, bar.js, entry.js, steps.js)
- `widgets/parts/`: the shared theme and the hint box (worked steps one at a time with "Next step")
- `widgets/fraction-bar.js`: shade and compare modes; stripes and a thick outline as well as colour; arrow keys, Space and Enter; screen-reader labels like "part 3 of 8, shaded"
- `widgets/multiple-choice.js` (arrow keys) and `widgets/number-entry.js` (tidies and checks answers, a kind message instead of using a try, an on-screen keypad) polished with the theme and the hint box
- The fractions pack: E1 is "Shade the bar to show the same amount as 1/2."; C1 and C2 show bars; 1,000-seed tests updated; the exam's solver and the simulated players can answer bars
- `harness/index.html`: nickname, skill, a 10-question round with all three widgets, hints and summary; copy, load and reset progress (on-page confirmation); Parent panel. `harness/widgets.html`: a widget gallery
- Checked in headless Chrome: a full round by keyboard only and by touch only, all three widgets, codes, reset, 200% zoom; the game template and the stub page still play through
**Tests:** 275 passing
**Decisions:** D-041, D-042, D-043, D-044
**Manual check for the parent** (open http://localhost:8000/fun-games/harness/index.html after `npm run serve`; after merging, https://rdupe.github.io/fun-games/harness/index.html):
- [ ] A whole round using only the keyboard (Tab, typing, arrow keys, Space, Enter)
- [ ] A whole round using only touch, on the Chromebook if possible (keypad, bar parts, choices)
- [ ] Widgets still usable at 320 × 200 (`harness/widgets.html?w=320&h=200`) and at 200% browser zoom (Ctrl and +)
- [ ] Wrong answers show nudge → hint → worked steps, one step at a time
**Open questions / TODO:**
- Slot size: the contract says widgets fit any slot of at least 320 × 200, but a shade question with its reference bar needs about 400 px of height and compare about 300 px, so a 200 px-tall slot scrolls. Either games give widgets about 320 × 420, or the contract's minimum changes (a decision)
- At 320 px wide, 8 bar parts are 37 × 64 px each (12 parts would be about 25 px wide), below the 44 px target width. If small fingers struggle in the playtest, add "shade one more / one less" buttons
- E1 sometimes asks for fractions like 2/4 (not just 1/2, 1/4, 3/4); fine mathematically, but check it feels right in the playtest
- Still open: level-based general hints for C1; kid-friendly mistake labels in summary sentences; the "always wrong" try-again and "compared-tops-only" mastery findings from session 5; the stub's odd "great at" sentence; the code's length; three copies of `MAX_SEED`
- Carried over: parent wording check; the "changed only the denominator" hint gives the answer away; comparing design choices; the 10-minute player check (now session 8); confirm codes B1.3, B1.4, B2.5; Node 20 vs 24 in CI; MIT licence covers `games/`; world art licence; the "5 big ideas" walk-through
**For the game lane:**
- The fraction-bar widget exists (`widgets/fraction-bar.js`), so all three core widgets are ready; the stub still serves only number-entry and multiple-choice practice questions
- Theme colours: widgets now read `--arcade-primary`, `--arcade-accent`, `--arcade-bg` and `--arcade-text`. The template (`game-styles/_template/style.js`) still sets the older `--fg-*` names, which keep working for now; it should switch to the new names (palette primary → `--arcade-primary`, accent → `--arcade-accent`, background → `--arcade-bg`, text → `--arcade-text`)
- Widgets need more height than 200 px for bar questions: give the widget slot about 420 px if you can
**Next session starts with:** Session 8: mixed numbers and improper fractions (levels M1–M2 from LESSON.md), then a 10-minute playtest with my son and fixes.
**Model used:** Claude Opus 5.5
