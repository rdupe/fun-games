# Session 3 prompt: Contract tests, stand-in engine, first widgets

Paste everything below the line into Claude Code, with the `fun-games` repo open.

> Note: D-016 was already taken (the repo name), so "Contracts v1" is recorded under the next free decision number.

---

Session 3: contract tests, stand-in engine, first widgets. Follow CLAUDE.md.

First:
1. Run the /start-session routine (or .claude/commands/start-session.md). Session 2 should be merged; if its pull request isn't merged yet, stop and tell me. Create branch session-03.
2. Save this prompt as docs/sessions/SESSION-03.md.
3. Check the session log for contract questions from session 2. Go through them with me first, one at a time, and record what we agree.
4. Before any code, explain in plain English: what "contract tests" are, and what a "stand-in engine" (stub) is and why it lets my son start his game now. Then give me your plan and wait for my OK.

Tasks, in priority order. If we run short on time, stop cleanly after any letter and carry the rest to the next session.

A. Contract tests (engine/tests/contract/engine-contract.js)
   - A reusable function, runEngineContract(name, makeEngine), that registers tests ANY engine must pass. engine/tests/stub.contract.test.js runs it against the stub now; in session 6 the real engine runs the same tests.
   - Cover: next() returns a question that passes validatePublicQuestion (no answer leaks); next() returns null after roundLength; a correct first answer gives correct: true, firstTry: true, hint: null; three wrong answers give nudge → hint → worked in order, then next: "retry-similar"; an answer after a hint has firstTry: false; events fire in the right order (question, wrong, hint, correct, retry, levelUp, roundEnd); on() returns a working unsubscribe; summary() has the documented shape; exportProgress/importProgress round-trip; the same seed gives the same question sequence.
   - Add validateAnswerResult to engine/validate.js if it's missing.
   - Where CONTRACTS.md doesn't say what should happen (e.g. answer() with an unknown question id, next() before start()), propose a behaviour, wait for my OK, and record it as a decision.

B. engine/stub.js: the stand-in engine
   - Exactly the createEngine API from CONTRACTS.md. Uses engine/rng.js, engine/validate.js and an in-memory store by default (accepts a store adapter).
   - Practice questions only: simple fraction questions in multiple-choice and number-entry form. Every stub hint starts with "[practice]" so nobody mistakes it for real teaching.
   - Moves up a level after 3 first-try correct answers so games can test levelUp, and is mastered after level 3.
   - Must pass the full contract test suite.

C. Two basic widgets (widgets/multiple-choice.js, widgets/number-entry.js)
   - Follow the Widget contract: mount(slot, question, { onAnswer }) returning showHint, lock, unlock, destroy.
   - Keyboard and touch, text at least 18px, accessible labels, no timers. Plain and simple; polish comes later.
   - Test what Node can test (shape via validateWidget); I'll check the rest in the browser.

D. Try it in the browser
   - scripts/serve.js: a tiny static file server using only Node's built-in http module, plus "serve": "node scripts/serve.js" in package.json. (ES modules don't load from file:// links.)
   - harness/stub.html: a plain page that runs a 10-question round on the stub with the two widgets, shows each hint, and shows the end-of-round summary.
   - Tell me exactly how to open it: npm run serve, then which address.

E. Hand-off to the game lane
   - With my permission, create game-styles/_template/ (only that folder): a minimal working game style (style.js + index.html) following the Game style contract, running on the stub with the two widgets. It should be plain, with comments my son can follow.
   - docs/GAME-LANE-START.md: a one-page guide for building a game style and a world, starting from the template. Include 5 kid-friendly bullets explaining the World and Game style contracts that I can read with him.
   - Promote docs/CONTRACTS.md from "v0 draft" to v1: remove the DRAFT banner and fold in everything we agreed. Add decision D-016 "Contracts v1".
   - Update docs/ROADMAP.md: the basic widgets moved into session 3; sessions 7–8 now add the fraction-bar widget and polish the others.

Rules for today:
- Engine code stays DOM-free. Widgets, the harness and the template are the only browser code.
- Don't touch any game-styles folder except _template, or worlds/, games/ or .clinerules/.
- Small steps, tests after each one, plain-English summary after each step.

Done when:
- npm test passes, and the stub passes every contract test.
- I can click through a 10-question round in harness/stub.html, seeing hints and the summary.
- game-styles/_template/ runs on the stub, and docs/GAME-LANE-START.md exists.
- CONTRACTS.md is v1, with D-016 recorded.

Finish with /end-session. Under "For the game lane" write: "Start from game-styles/_template/ and docs/GAME-LANE-START.md." In "Next session starts with" write: "Session 4 needs lessons/fractions/LESSON.md, approved by the parent. Check it exists before starting."
