# Session 2 prompt: Contracts in code

Paste everything below the line into Claude Code, with the `fun-games` repo open.

---

Session 2: contracts in code. Follow CLAUDE.md.

First:
1. Run the /start-session routine (from .claude/commands/start-session.md if the command isn't available). This includes switching to main, pulling (session 1 is merged), running npm test, and creating branch session-02.
2. Save this prompt as docs/sessions/SESSION-02.md.
3. Before any code, explain in plain English what a JSDoc typedef is, and what a validator is and why we need one. Then give me your plan and wait for my OK.

Today's tasks (ROADMAP, sessions 2–3, first half):

A. engine/types.js
   - JSDoc @typedef for every contract in docs/CONTRACTS.md: SkillPack, Skill, Mistake, Question, Choice, PublicQuestion, AnswerResult, Hint, EngineAPI and its events, Widget, GameStyle, World, Progress.
   - Comments only (plus `export {}`). It's the single reference other files point to.

B. engine/validate.js (small helpers can go in engine/lib/check.js)
   - validatePack, validateQuestion, validatePublicQuestion, validateWidget, validateGameStyle, validateWorld, validateProgress.
   - Each returns { ok, errors }. Errors are plain sentences that name the exact spot, e.g. "skills[0].mistakes.same-numerator is missing a nudge".
   - validatePack also runs each skill's generate() with 5 seeds per level (using engine/rng.js) and validates every question it makes: exactly one correct choice, every choice has a mistakeId field (null allowed), widget type listed in the skill.
   - validatePublicQuestion fails if answer, seed, or any choice value/mistakeId leaks through.
   - validateWorld enforces: schemaVersion 1, lowercase-kebab ids, hex colours, characters with id/name/role, every line at most 60 characters.
   - No dependencies. Validators never throw on bad input; they report it.

C. Examples and tests: engine/tests/fixtures/ and engine/tests/validate.test.js
   - One GOOD example per contract. The good pack is a tiny "demo" pack (simple addition) — NOT fractions; real fractions content waits for LESSON.md.
   - At least 12 BAD examples, each breaking one rule, for example: missing schemaVersion, duplicate skill ids, a prerequisite pointing to an unknown skill, a generator making two correct choices, a choice with no mistakeId field, a public question leaking its answer, an unknown widget type, a world line over 60 characters, a bad hex colour, a character with no name, progress `recent` longer than 5, an unknown progress status.
   - Tests check each bad example is rejected AND that the error message mentions the right field.

Rules for today:
- If the draft CONTRACTS.md is unclear or wrong anywhere, don't guess and don't change it quietly: list the issue, suggest a fix, and wait for my OK (change process in CONTRACTS.md).
- Don't build the stub engine or contract tests yet. That's session 3.
- Small steps, tests after each one, plain-English summary after each step.

Done when:
- npm test passes, including all validator tests.
- All good examples pass; all 12+ bad examples fail with clear messages naming the field.
- Any contract questions are listed for me in the session log.

Finish with /end-session. In the log's "Next session starts with" line write: "Session 3: contract tests, engine/stub.js, harness page, CONTRACTS v1."
