# fun-games

**Arcade**: browser games that teach Ontario Grade 5/6 math through a guided-learning path. The player picks a topic, a game and a world, and one learning engine does the teaching inside every game: it picks the right next question, works out *why* an answer was wrong, coaches with a hint ladder in the player's own class method, and tracks what has been mastered.

No ads, no accounts, no personal data. Everything runs in the browser.

## Play

The site is published with GitHub Pages at <https://rdupe.github.io/fun-games/>.

- [Math Kick Legends](https://rdupe.github.io/fun-games/games/math-kick-legends/)
- [Parcore Master](https://rdupe.github.io/fun-games/game-styles/parcore-master/)

## Run the tests

You need [Node.js](https://nodejs.org/) 20 or newer. There is nothing to install.

```
npm test
```

The same tests run on GitHub for every push and pull request (see `.github/workflows/test.yml`). They also check every game style in `game-styles/` and every world in `worlds/` against the contracts.

## Try it in the browser

```
npm run serve
```

Then open <http://localhost:8000/fun-games/harness/stub.html> for a practice round on the stand-in engine, or <http://localhost:8000/fun-games/game-styles/_template/> for the starter game. Press Ctrl+C in the terminal to stop the server.

## Folder map

| Folder | What's in it | Lane |
|---|---|---|
| `engine/` | The learning engine: questions, mistakes, hints, mastery, progress | parent |
| `lessons/` | One folder per topic: the class method (`LESSON.md`) and its skill pack | parent |
| `widgets/` | One file per question type (multiple choice, number entry, fraction bar …) | parent |
| `harness/` | Plain pages for testing the engine with no game (`stub.html`) | parent |
| `curriculum/` | The Grade 5/6 skill map: Ontario codes, our own summaries, links | parent |
| `parent/` | The parent progress view (later) | parent |
| `game-styles/` | Game styles built on the engine | son |
| `worlds/` | Worlds: colours, original characters, lines, art and sounds | son |
| `games/` | The original single-file games | son |
| `docs/` | Vision, architecture, contracts, roadmap, decisions and session logs | parent |
| `scripts/` | Helper scripts, such as the local web server | parent |

`CLAUDE.md` holds the rules for the engine lane (Claude Code). `.clinerules/` holds the rules for the game lane (Cline).

## Docs

- [Vision](docs/VISION.md): what we're building and why
- [Architecture](docs/ARCHITECTURE.md): the layers and how a question travels through them
- [Contracts](docs/CONTRACTS.md): the shapes every part must follow (v1)
- [Game lane: start here](docs/GAME-LANE-START.md): building game styles and worlds
- [Roadmap](docs/ROADMAP.md): the plan, session by session
- [Decisions](docs/DECISIONS.md): choices already made
- [Requests](docs/REQUESTS.md): what the game lane needs from the engine
- [Session log](docs/SESSION-LOG.md): what happened in each session

## Licences

- **Code:** MIT, see [`LICENSE`](LICENSE).
- **Lesson content:** CC BY-SA 4.0, see [`lessons/LICENSE.md`](lessons/LICENSE.md).
- **Ontario curriculum references:** see [`NOTICE.md`](NOTICE.md).
- **World art and sounds made by the player:** not decided yet (see D-009 in [Decisions](docs/DECISIONS.md)).
