# harness/

A plain quiz page for testing the engine with no game around it: just questions, answers and hints. Useful for checking a skill pack before it goes into a game.

- `index.html`: **the practice page**. Type a nickname, pick a skill and play 10 questions on the real engine with all three widgets. Copy, load or reset progress, and open the Parent panel (level, last 5 first tries, try-again queue, mistakes). Saves to the real `arcade.progress`
- `widgets.html`: a gallery for checking widgets by hand (`?w=320&h=200`, `&show=shade`, `&theme=dark`)
- `stub.html`: a practice round on the stand-in engine
- `engine.html`: a fractions round on the real engine (`?skill=fractions.compare` picks the skill, `?seed=7` replays a round). Progress is saved in the browser under `arcade.harness.progress`, separately from games

Run `npm run serve` and open http://localhost:8000/fun-games/harness/index.html (after merging, also at https://rdupe.github.io/fun-games/harness/index.html)

**Lane:** parent (engine lane).
