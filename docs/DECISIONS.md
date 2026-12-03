# Decisions

Each decision gets the next number. To change one, add a new decision that replaces it; don't edit the old one.

## D-001 · Build the engine first, tested against a real mini skill pack · 2026-12-02
Every game style, world and skill pack plugs into the engine, and the teaching quality lives there. A small real fractions pack is used from session 4, so the engine is never designed in a vacuum.

## D-002 · Plain JavaScript, no build step, no runtime dependencies · 2026-12-02
ES modules with JSDoc type comments. This works on GitHub Pages as static files, is readable for a parent who knows "some" JavaScript, and is easy for AI models to edit. No frameworks and no TypeScript.

## D-003 · The engine lives in the existing public `arcade` repo · 2026-12-02
An `engine/` folder beside `games/`. One repo, one deploy, and games import the engine directly.

## D-004 · Tests use Node's built-in runner and run in GitHub Actions on every push and PR · 2026-12-02
No test framework to install.

## D-005 · Eight contracts with `schemaVersion` · 2026-12-02
Skill pack, question, answer result, event API, widget, game style, world and progress data (see CONTRACTS.md). Changes follow the change process.

## D-006 · The engine owns all teaching; games never see answers · 2026-12-02
Public questions have no answer and no mistake tags. Games show questions with widgets and react to events.

## D-007 · Mastery v1: 4 of the last 5 first-try correct; step down after 2 first-try misses in a row · 2026-12-02
Answers given after a hint count as practice, not mastery. BKT replaces this later behind the same interface.

## D-008 · Curriculum: codes, our own words and links, never copied text or invented codes · 2026-12-02
Ontario curriculum is Crown copyright. We store the expectation code, a one-line summary in our own words, and a link. Unknown codes are written as "TODO".

## D-009 · Licences: MIT for code, CC BY-SA 4.0 for lesson content, plus an Ontario notice · 2026-12-02
Open item: the licence for world art the player makes. It's a family decision, so decide it before going open source.

## D-010 · No AI at play time, no accounts, no backend · 2026-12-02
Progress is stored in the browser, with an export code to move it. API keys can't go in a public repo, and this keeps personal data at zero.

## D-011 · Original characters only · 2026-12-02
No real athletes, celebrities or licensed characters. Inspired-by archetypes are fine.

## D-012 · Two tools, one set of docs · 2026-12-02
The engine lane uses Claude Code (CLAUDE.md). The game lane uses Cline (.clinerules). Files in `docs/` are the source of truth for both.

## D-013 · The first topic is Grade 5 fractions, taught with the class method from the interview · 2026-12-02
The lesson-design interview writes `lessons/fractions/LESSON.md` before session 4.

## D-014 · The engine lane works on `session-NN` branches and merges by pull request after CI is green · 2026-12-02
The game lane keeps its current workflow. Both lanes pull before and after each session.

## D-015 · A stand-in engine (`engine/stub.js`) lets the game lane start early · 2026-12-02
The stub and the real engine pass the same contract tests, so swapping them in session 9 should need no game changes.

## D-016 · The repo is `fun-games`, served at `/fun-games/` · 2026-12-02
Replaces the repo name in D-003. The engine lives in the existing public `fun-games` repo (there is no separate `arcade` repo), and GitHub Pages serves it under `/fun-games/`. "Arcade" stays as the name of the game collection, which the game lane already uses. The `package.json` name and the copyright line use `fun-games`.
