# engine/adapters/

The only browser-specific code in the engine, such as the `localStorage` adapter. Adapters are passed into the engine, so the engine itself never touches browser globals and tests can use an in-memory version instead.

- `memory.js`: keeps progress in memory (the default, and what tests use)
- `local-storage.js`: keeps progress in the browser under `arcade.progress`; falls back to memory, and says so, if the browser won't let it save

**Lane:** parent (engine lane).
