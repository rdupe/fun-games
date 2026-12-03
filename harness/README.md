# harness/

A plain quiz page for testing the engine with no game around it: just questions, answers and hints. Useful for checking a skill pack before it goes into a game.

- `stub.html`: a practice round on the stand-in engine
- `engine.html`: a fractions round on the real engine (`?skill=fractions.compare` picks the skill, `?seed=7` replays a round). Progress is saved in the browser under `arcade.harness.progress`, separately from games

Run `npm run serve` and open http://localhost:8000/fun-games/harness/engine.html

**Lane:** parent (engine lane).
