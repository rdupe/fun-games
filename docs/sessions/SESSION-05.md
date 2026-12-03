# Session 5 prompt: Mastery, scheduling and simulated players

Paste everything below the line into Claude Code, with the `fun-games` repo open.

> Note: there is no `npm run preview` script; the page command is `npm run serve` (`harness/stub.html`). No review notes were given for this session, so step 3 was skipped.

---

Session 5: mastery, scheduling and simulated players. Follow CLAUDE.md.

First:
1. Run the /start-session routine (or .claude/commands/start-session.md). Session 4 should be merged; if not, stop and tell me. Create branch session-05.
2. Save this prompt as docs/sessions/SESSION-05.md.
3. I'll paste notes from reviewing `npm run preview` with my son. Fix that wording first, in small steps, and keep the 1,000-seed tests passing. If I have no notes, skip this.
4. Before any code, explain in plain English: how the 4-of-5 rule works, what the try-again queue does, and what a "simulated player" is and why it lets us test the engine without anyone playing. Then give me your plan and wait for my OK.

Decide these with me before coding (record each one as a decision in DECISIONS.md):
- The try-again gap: how many questions before a missed question comes back (suggest 3).
- The maximum size of the try-again queue (suggest 10).
- The mix when choosing the next question (suggest about 70% current skill, 20% try-again when one is due, 10% review of a mastered skill).
- What happens when a mastered skill is missed during review (suggest: 2 first-try misses in a row on review sets it back to "learning" at its top level).

Tasks:

A. engine/mastery.js
   - Follows D-007: move up a level at 4 of the last 5 FIRST-TRY correct answers; step down after 2 first-try misses in a row (never below level 1); mastered after passing the top level. Answers after a hint count as practice only.
   - Reset `recent` when the level changes. Count mistakes per mistakeId (for the parent view later).
   - record(skillState, outcome) returns { state, events } (levelUp, levelDown, mastered) and never changes its input.
   - Shape it as a "mastery model" with a small interface documented in engine/types.js, so BKT can replace it in session 13 without touching anything else.

B. engine/scheduler.js
   - chooseNext(...) returns { skillId, level, source }, where source is "retry" | "try-again" | "current" | "review".
   - Order: an immediate retry-similar after a 3rd miss comes first; then any due try-again item; then the weighted mix we agreed.
   - Only offers skills whose prerequisites are mastered. Never serves the exact same question twice in a row. All randomness from engine/rng.js, so it's deterministic.
   - Try-again items come back as similar questions (new numbers), not the identical one.

C. Simulated players (engine/tests/sim/)
   - players.js: alwaysRight, alwaysWrong, mistakeMaker(mistakeId), coinFlip(p), and a "learner" whose chance of being right grows with practice.
   - run.js: a small loop that plays N questions using questions.js, diagnose.js, hints.js, mastery.js and scheduler.js (the full engine comes in session 6).
   - Tests:
     - alwaysRight masters a fractions skill (report how many questions it took)
     - alwaysWrong steps down to level 1 and stays there, with no errors, and always gets nudge → hint → worked in order
     - mistakeMaker gets that mistake's own nudge
     - missed questions return after the agreed gap with new numbers
     - review questions appear after mastery
     - prerequisites are respected
     - the same seed gives the same run
   - scripts/sim.js plus "sim": "node scripts/sim.js" in package.json: prints a short readable table per player (questions to each level-up, final level, mistakes seen) so I can see the engine's behaviour.

Rules for today:
- Engine code stays DOM-free. Don't touch the stub, widgets, game-styles/, worlds/ or games/.
- Small steps, tests after each one, plain-English summary after each step.

Done when:
- npm test passes.
- alwaysRight reaches mastery; alwaysWrong steps down without errors; missed questions come back after the agreed gap with new numbers.
- npm run sim prints a table I can read and explain to my son.

Finish with /end-session. In "Next session starts with" write: "Session 6: createEngine and the event API, events.js, round.js, store.js. The real engine must pass the same contract tests as the stub."
