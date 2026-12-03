# Session 6 prompt: createEngine, events, rounds and saving progress

Paste everything below the line into Claude Code, with the `fun-games` repo open.

---

Session 6: createEngine, events, rounds and saving progress. Follow CLAUDE.md.

First:
1. Run the /start-session routine (or .claude/commands/start-session.md). Session 5 should be merged; if not, stop and tell me. Create branch session-06.
2. Save this prompt as docs/sessions/SESSION-06.md.
3. Run `npm run sim` and show me the "learner" results. Ask me whether the pace feels right for a 10-year-old. If I want changes, tune the agreed numbers through a decision, not quietly.
4. Before any code, explain in plain English: what createEngine does (it joins all the pieces from sessions 4–5), how events work, and how progress gets saved and moved between devices. Then give me your plan and wait for my OK.

Decide these with me before coding (record each as a decision):
- If a game's event listener crashes, what happens? (Suggest: the engine keeps running and records the error; one bad listener never breaks a round.)
- If saved progress is damaged or from an unknown version, what happens? (Suggest: never wipe silently; keep a backup copy, start fresh, and report it.)
- Does importing a progress code replace or merge a profile? (Suggest: replace that one profile only, after validating.)
- Nickname rules (suggest: 1–20 letters, numbers or spaces; reject anything that looks like an email or has an @).

Tasks:

A. engine/events.js
   - on(event, fn) returns an unsubscribe function; plus off and emit. Only the event names in CONTRACTS.md are allowed. Listener errors are handled as agreed.

B. engine/round.js
   - Round length (default 10), counts, and summary(): { greatAt, practiseNext, questions, firstTryCorrect }.
   - greatAt and practiseNext are short, kind, kid-readable sentences built from each skill's "practises" line and the most common mistake's label. No scores that feel like grades.

C. engine/store.js and engine/adapters/
   - Progress data exactly as in CONTRACTS.md section 8, checked with validateProgress on load.
   - adapters/memory.js (tests) and adapters/local-storage.js (browser only; if localStorage is unavailable, fall back to memory and say so).
   - migrate(data): handles v1 now, structured so future versions add one step each.
   - exportProgress / importProgress: a copy-paste code (prefix "ARC1-", URL-safe text, with a checksum so typos are caught). Import validates and migrates before using anything.
   - Saves after every answer.

D. engine/index.js: createEngine({ packs, store, seed, now })
   - Validates packs at creation and fails with a clear list of problems.
   - Joins questions, diagnose, hints, mastery, scheduler, round, events and store behind exactly the API in CONTRACTS.md section 4.
   - Emits events in the documented order. Only public questions ever leave it.
   - engine/tests/engine.contract.test.js runs runEngineContract against the real engine with the fractions pack.
   - If a contract test only passed because of stub-specific behaviour, tell me and follow the change process. Don't bend the real engine to match the stub.

E. Extra tests
   - Progress survives a "reload": a new engine with the same store resumes at the same level, with the try-again queue intact.
   - Export → import round-trips between two separate stores.
   - Damaged saved data is handled as agreed, with no crash and no silent wipe.
   - A crashing listener doesn't break the round.

Stretch (only if A–E are done and green): harness/engine.html, a copy of the stub harness page running on the real engine with the fractions pack and the two existing widgets.

Rules for today:
- Engine code stays DOM-free; only adapters/local-storage.js touches browser storage.
- Don't change engine/stub.js unless a contract change requires it.
- Don't touch widgets/, game-styles/, worlds/ or games/.
- Small steps, tests after each one, plain-English summary after each step.

Done when:
- npm test passes, and the real engine passes every contract test the stub passes.
- The reload, export/import, damaged-data and crashing-listener tests pass.

Finish with /end-session. Under "For the game lane" write: "The real engine exists. Keep building on the stub until session 9; the switch should need no game changes." In "Next session starts with" write: "Session 7: fraction-bar widget, polish the two widgets, harness/index.html on the real engine, and the rest of the fractions pack."
