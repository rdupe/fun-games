# engine/adapters/

The only browser-specific code in the engine, such as the `localStorage` adapter. Adapters are passed into the engine, so the engine itself never touches browser globals and tests can use an in-memory version instead.

**Lane:** parent (engine lane).
