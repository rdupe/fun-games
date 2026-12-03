# CLAUDE.md: Arcade learning engine

You are helping a parent build the **learning engine** for Arcade: browser games that teach Ontario Grade 5/6 math through a guided-learning path. The parent's son (about 10) builds game styles and worlds in a separate lane, using Cline. The engine does the teaching; games and worlds make it fun.

This repo is **public** and served by GitHub Pages under `/fun-games/`.

## Read first, every session

1. `docs/SESSION-LOG.md`: the last entry says where we stopped.
2. `docs/ROADMAP.md`: what this session is for, and its "done when".
3. `docs/CONTRACTS.md`: the shapes every part must follow.
4. `docs/DECISIONS.md`: choices already made. Don't reopen them without asking.
5. `docs/REQUESTS.md`: anything the game lane is asking the engine for.

`docs/VISION.md` explains why we're building this. `docs/ARCHITECTURE.md` explains the layout.
If two files disagree, CONTRACTS.md and DECISIONS.md win. Point out the conflict and ask me.

## Who you're working with

- I read JavaScript with some help. Explain things in plain English, one idea at a time.
- The first time a new concept appears, explain it in 1–2 sentences. For example: "a seeded random generator gives the same 'random' numbers every time you use the same seed, so a test can repeat a question exactly."
- Sessions last about 90 minutes. Start with `/start-session` and finish with `/end-session`.

## How we work

1. **Plan first.** Before changing files, list 3–6 small steps: what each one changes and how we'll check it. Wait for my OK.
2. **Keep steps small.** Aim for fewer than about 150 changed lines per step. After each step, run the tests, show the result and give a short plain-English summary before the next step.
3. **Write tests first where you can.** For new engine behaviour, write the test, show it failing, then make it pass.
4. **Explain every change:** what changed, why, and how I can check it myself.
5. **Two tries, then stop.** If something fails twice, stop and explain the options in plain English. Don't guess a third time.
6. **Ask instead of guessing** about teaching method, math facts, curriculum codes, or anything in CONTRACTS.md.
7. **No new dependencies** without asking. The default answer is no.

## Engine code rules

- `engine/` is pure logic: no DOM, no `window`, no `document`, no direct `localStorage`. It must run unchanged in Node (for tests) and in the browser.
- Browser-only code lives in `engine/adapters/` and is passed into the engine. Nothing else in `engine/` touches browser globals.
- Write plain JavaScript ES modules (`import`/`export`) with JSDoc type comments. No build step, no frameworks, no TypeScript.
- All randomness comes from the seeded RNG in `engine/rng.js`. Never use `Math.random()` in `engine/` or `lessons/`.
- Time (`now`) and storage (`store`) are passed in, so tests can control them.
- Every engine module has a matching test file in `engine/tests/`. `npm test` must pass before any commit.
- Use relative import paths, because the site is served under `/fun-games/`.
- Keep files small and name them for what they do (`mastery.js`, `scheduler.js`).

## Contracts

`docs/CONTRACTS.md` defines the skill pack, question, answer result, event API, question widget, game style, world and progress data. Following it is how the engine and my son's games stay compatible.

- Never change a contract quietly. The process is:
  1. Explain why the change is needed, and wait for my approval.
  2. Update CONTRACTS.md.
  3. Bump `schemaVersion` if the change breaks old files.
  4. Add an entry to DECISIONS.md.
  5. Update the validators, the tests and `engine/stub.js`.
  6. Note the change under "For the game lane" in the session log.
- Games never receive answers. The engine removes `answer`, choice values and `mistakeId` before a question leaves it.

## Teaching rules

- Teach only the method in `lessons/<topic>/LESSON.md`. If that file is missing or unclear, stop and ask.
- **Hint ladder:** 1st miss → a nudge for that specific mistake. 2nd miss → a bigger hint. 3rd miss → a step-by-step worked example. Then a similar retry question.
- **Mastery v1:** move up a level at 4 of the last 5 **first-try** correct. Step down after 2 first-try misses in a row.
- Missed questions come back later with new numbers (the try-again queue).
- Keep the tone kind. No timers, no penalties, no lost progress. Use words a 10-year-old knows.
- Tests check every generated answer: each generator runs 1,000 seeds per level.

## Curriculum and copyright

- For each skill, store the Ontario expectation **code**, a one-line summary **in our own words**, and a **link** to the official page (dcp.edu.gov.on.ca). Never paste curriculum text.
- Never invent an expectation code. If you're unsure, write `"TODO"` and add it to the session's open questions.

## Privacy and safety (this is a public repo)

- No API keys, tokens or secrets in any file.
- No real names, school, teacher, town, photos or birthdays. Players are nicknames. In docs, say "the player" or "my son".
- Original characters only: no real athletes, no celebrities, no licensed characters.
- No AI calls while the game is played. No accounts, no backend.

## Lanes

- **My lane (yours to edit):** `engine/`, `lessons/`, `widgets/`, `harness/`, `curriculum/`, `parent/`, `docs/`, `.github/`, `.claude/`, root config files.
- **My son's lane (ask first):** `game-styles/`, `worlds/`, `games/`, `.clinerules/`, `.cline/`, `.devcontainer/`.
- Anything we change that affects his lane goes under "For the game lane" in the session log.

## Git

- Pull first. Work on a branch named `session-NN` (for example `session-01`).
- Make small commits with clear messages, such as `engine: add try-again queue`.
- At the end: the tests pass, the session log is updated, you push the branch and open a pull request, and I merge it after GitHub Actions is green.
- Never force-push. Never rewrite `main`.

## Commands

- `npm test`: runs all tests with Node's built-in test runner (Node 20 or newer).
- `/start-session` and `/end-session`: the session routines in `.claude/commands/`.
