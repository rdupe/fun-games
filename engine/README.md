# engine/

The learning engine: it picks the next question, checks the answer, works out which mistake was made, chooses the hint and tracks mastery. It is pure logic (no DOM, no `window`, no direct `localStorage`), so it runs the same in Node for tests and in the browser. Games import only `engine/index.js`; everything else here is internal. See `docs/ARCHITECTURE.md` and `docs/CONTRACTS.md`.

**Lane:** parent (engine lane).
