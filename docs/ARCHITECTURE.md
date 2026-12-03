# Architecture

## The layers

```
        worlds/  (son · data)                 game-styles/  (son · code)
   look, characters, voice lines ───────────► garden, obby, tower defence …
                                                   │                │
                                     event API only│                │ mount(slot, question)
                                                   ▼                ▼
   ┌──────────────────── engine/  (parent) ───────────────┐   widgets/  (parent)
   │ packs → questions → diagnose → hints → mastery       │   multiple-choice,
   │ → scheduler → round → events · store (via adapters)  │   number-entry,
   └───────────────────────────┬──────────────────────────┘   fraction-bar …
                               │ loads
                     lessons/  (parent)  ──────► curriculum/  (parent)
                     skill packs + LESSON.md     Ontario codes, links, skill map
```

**Dependency rule:** imports only point down or sideways as shown, never back up.

| Folder | May import from | Must never import from |
|---|---|---|
| `engine/` | `engine/` only | widgets, game-styles, worlds, the DOM |
| `lessons/` | `engine/lib/` helpers (for example fraction maths) | the rest of engine, widgets, game-styles |
| `widgets/` | nothing in this repo | engine, game-styles |
| `game-styles/` | `engine/index.js` (public API only), `widgets/`, its world's JSON | engine internals, lessons |
| `worlds/` | nothing (it's data) | anything |

## Folder map

```
fun-games/
├── CLAUDE.md                  rules for Claude Code (engine lane)
├── .clinerules/               rules for Cline (game lane): 01, 02, 03
├── .cline/skills/             lesson-design interview skill
├── .claude/commands/          /start-session, /end-session
├── .github/workflows/         test.yml runs npm test on every push and pull request
├── docs/                      vision, architecture, contracts, roadmap, decisions, logs
├── engine/
│   ├── index.js               createEngine(): the public API (the only file games import)
│   ├── rng.js                 seeded random numbers
│   ├── packs.js               loads and validates skill packs
│   ├── questions.js           builds questions, adds id + seed, strips answers for games
│   ├── diagnose.js            right or wrong, and which mistake
│   ├── hints.js               the hint ladder
│   ├── mastery.js             4-of-last-5 levels (BKT later, same interface)
│   ├── scheduler.js           picks the next question; try-again queue
│   ├── round.js               round length, end-of-round summary
│   ├── events.js              on / off / emit
│   ├── store.js               progress data, versions, migrations, export code
│   ├── validate.js            checks packs, questions, worlds, game styles and progress against CONTRACTS.md
│   ├── stub.js                stand-in engine with practice questions, for the game lane
│   ├── practice-pack.js       the stub's practice fraction questions ("[practice]" hints)
│   ├── lib/                   small shared helpers (fractions, number formatting)
│   ├── adapters/              browser-only code (localStorage); passed into the engine
│   └── tests/                 one test file per module, plus sim/ (simulated players)
├── lessons/<topic>/           pack.js + LESSON.md (the method, from the interview)
├── widgets/                   one file per question type
├── harness/                   plain quiz page for testing the engine with no game
├── curriculum/                Grade 5/6 skill map: codes, own-words summaries, links, prerequisites
├── parent/                    parent progress view (later)
├── game-styles/<name>/        son's game styles (start from game-styles/_template/)
├── worlds/<name>/             son's worlds (world.json, sprites, sounds, CREDITS.md)
├── scripts/serve.js           local web server: npm run serve
└── games/                     older single-file games (unchanged)
```

## A question's journey

1. The game calls `engine.next()`.
2. The **scheduler** picks a skill and level: the current skill, the try-again queue, or a review.
3. **questions.js** asks the skill pack's `generate(rng, level)` for a question, adds an `id` and a `seed`, and keeps the full version.
4. The engine returns a **public question** (no answer, no mistake tags) and emits `question`.
5. The game mounts the right **widget** in its slot. The player answers, and the widget calls `onAnswer(response)`.
6. The game calls `engine.answer(id, response)`.
7. **diagnose.js** decides right or wrong and which mistake. **hints.js** picks the hint level. **mastery.js** updates the skill.
8. The engine returns an **answer result** and emits events (`correct`, `wrong`, `hint`, `levelUp`, `mastered` …).
9. The game reacts with the world's lines, animations and sounds, then calls `engine.next()` again.
10. **store.js** saves progress through the storage adapter after every answer.

## Where it runs

- **Browser:** GitHub Pages at `https://<username>.github.io/fun-games/…`. Static files only, no build step, ES modules loaded by relative paths.
- **Tests:** Node 20+ with the built-in runner (`node --test`), locally and in GitHub Actions.
- **Storage:** an in-memory adapter for tests, and a localStorage adapter in the browser. Progress lives under one key (`arcade.progress`) and can be moved between devices with an export code.

## Tech choices (see DECISIONS.md)

- Plain JavaScript ES modules with JSDoc types. No build step, no frameworks, no runtime dependencies.
- A seeded RNG (mulberry32 or similar), so any question can be replayed in a test.
- Contracts are versioned with `schemaVersion`. The engine and the stub pass the same **contract tests**, so the stub is a faithful stand-in.
