# engine/tests/sim/

Simulated players for testing mastery and scheduling. They play hundreds of questions in a split second, so we can check the engine behaves well without a real player.

- `players.js`: always right, always wrong, makes one mistake, coin flip, and a learner who gets better with practice
- `run.js`: plays a player through a skill pack using the engine's parts (the full engine arrives in session 6)
- `sim.test.js`: the session 5 "done when" tests
- `npm run sim` (`scripts/sim.js`) prints a table of how each player gets on

**Lane:** parent (engine lane).
