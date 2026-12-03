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

## D-017 · Contract clarifications before coding the validators · 2026-12-02
Twelve gaps in the v0 draft were settled by the parent and written into CONTRACTS.md, so the validators don't have to guess:
1. The correct choice is the one whose `value` equals the question's `answer`; exactly one must match.
2. `generate()` returns everything except `id` and `seed`, including `skillId` and `level`, which must match.
3. Known widget types are exactly `multiple-choice`, `number-entry`, `fraction-bar`, `number-line` and `bar-model`.
4. `check()` is required unless all of a skill's widgets are `multiple-choice`.
5. Same-pack prerequisites must exist; other-pack prerequisites only need a well-formed id until the skill map checks them.
6. World `lines` need all six keys, each with at least one line; `sounds` is optional; colours may be `#RRGGBB` or `#RGB`.
7. Characters need `id`, `name` and `role`; `role` is free text; `sprite` is optional.
8. A choice's `mistakeId` is a key from the skill's `mistakes` or `null`; choice ids are unique; at least 2 choices.
9. Levels are numbered 1, 2, 3… with no gaps.
10. `lesson` is required, but the validator doesn't check the file exists.
11. Ids are lowercase with single dashes; skill ids are `<pack>.<skill>` and start with their pack's id.
12. A game style must list all three core widgets.
No `schemaVersion` bump: nothing uses the contracts yet.

## D-018 · Round summary shape, and an optional clock for the engine · 2026-12-02
- `summary()` returns `greatAt` as a list of `{ skillId, title }` and `practiseNext` as a list of `{ skillId, title, mistakeId, label }` (`mistakeId` and `label` are `null` when there's no clear mistake). The engine fills these in kid-readable form so the game never decides anything about teaching. What counts as "great at" is settled in session 6.
- `createEngine()` takes an optional `now`: a function returning the current time in milliseconds, like `Date.now`. Left out, the engine uses the real clock; tests pass a fake one. This matches the CLAUDE.md rule that time is passed in.
No `schemaVersion` bump: nothing uses the contracts yet.

## D-019 · Five contract answers from session 2's open questions · 2026-12-02
1. The CONTRACTS.md example choice "2/2" becomes a plain wrong answer (`mistakeId: null`); real fraction mistakes come from the lesson interview.
2. A multiple-choice question must have choices (at least 2). Other widgets leave them out.
3. `lastPlayed` is a real date written YYYY-MM-DD, or `null` when the skill has never been played.
4. A public question may contain only `id`, `skillId`, `level`, `widget`, `prompt`, `data` and `choices`, and each choice only `id` and `label`. Any other field is rejected. Pack authors still keep answers out of `data`.
5. Seeds are whole numbers from 0 to 4,294,967,295, so every allowed seed gives its own question sequence.
To be written into CONTRACTS.md, the validators and their tests in session 3.

## D-020 · Engine behaviour where the contract was silent · 2026-12-02
1. `next()` before `start()` stops with a clear error.
2. `answer()` with an unknown question id stops with a clear error naming the id.
3. `answer()` on a finished question (answered correctly, or after its worked example) stops with a clear error.
4. Every question `next()` serves counts toward `roundLength`, retries included, so a round always ends.
5. `roundEnd` fires on the `next()` call that returns `null`.
6. Passing the top level fires `mastered` (not `levelUp`) and sets the status to "mastered".
7. `importProgress()` with a broken or wrong code stops with a kid-friendly error and leaves progress untouched.
8. A store adapter has `load()` (saved progress or `null`) and `save(progress)`; the default is an in-memory store.
1–3 fail loudly because they are bugs in the game, best caught while building it.

## D-021 · `firstTry` means "right on the first attempt" · 2026-12-02
`firstTry` is true only when the answer is correct on the first attempt; every wrong answer, and every correct answer after a hint, has `firstTry: false`. This matches the existing CONTRACTS.md example, and it's what games celebrate and what mastery counts. `hint.level` already tells a game how many tries a question has taken.

## D-022 · Contracts v1 · 2026-12-02
`docs/CONTRACTS.md` moves from the v0 draft to v1. v1 holds the eight contracts (D-005) plus everything agreed since: the clarifications in D-017, the round summary and clock in D-018, the five answers in D-019, the engine behaviours in D-020, `firstTry` in D-021, and two widget behaviours agreed in session 3 (the widget shows the prompt; it locks itself after an answer until the game calls `unlock()`). `schemaVersion` stays 1, because nothing was saved under the draft. From now on every change follows the change process. (The session 3 prompt called this D-016, which was already taken.)

## D-023 · The fractions lesson is approved as written, before the player check · 2026-12-02
`lessons/fractions/LESSON.md` is approved by the parent so session 4 can build the first fractions pack. Its teaching method is still the assumed one (the fraction bar); after the 10-minute check with the player, the lesson is updated and the pack follows. Expectation codes stay "TODO" in the pack until they're confirmed on the official page. Three teaching additions were agreed and written into the lesson: general hints taken from the method's tricks, a "They're the same" choice in comparing questions (with real matching pairs at C3), and words-only worked examples until the fraction-bar widget exists. This builds on D-013.

## D-024 · Multiple-choice answers are always checked with `checkChoice` · 2026-12-02
For multiple-choice questions the engine always uses `checkChoice` (the tapped choice is right if its value equals the answer, and a wrong choice brings its own mistake tag). A skill's `check()` is only used for typed answers and other widgets, so pack authors only write checking code for those. This clarifies CONTRACTS.md v1 rather than changing it; no `schemaVersion` bump.

## D-025 · Hints can be fill-in-the-blanks sentences · 2026-12-02
A mistake's `nudge` or `hint` may be fixed text or a function `(question, response) => text`, so hints use the player's own numbers ("Does 4/9 cover the same part of the bar as 2/3?") instead of the lesson's example numbers. This keeps the approved lesson wording: its examples become templates. Games still receive plain finished text, so the game lane is unaffected. If a fill-in fails, the engine falls back to the skill's general hint rather than breaking the game. Backward compatible (fixed text still works), so `schemaVersion` stays 1. Validators, hint ladder and tests updated; the stub needed no change.

## D-026 · Try-again gap: 3 questions · 2026-12-02
A question missed on its first try comes back after 3 more questions (any skill), so it is the 4th question after the miss. In progress data this is the try-again item's `dueAfter: 3`, counted down by one for every question served.

## D-027 · Try-again queue: at most 10 items per skill · 2026-12-02
Each skill keeps at most 10 try-again items (progress data already keeps the list per skill). When the list is full, the oldest item drops off to make room. An item leaves the list when it is served; if it's missed again, it goes back on as a new item.

## D-028 · Choosing the next question · 2026-12-02
In order: (1) the immediate similar retry after a worked example; (2) any due try-again item, oldest first; (3) otherwise about 90% the current skill and 10% review of a mastered skill. With nothing mastered yet, it's always the current skill; with everything mastered, it's always review. Due try-again items always come first so the gap stays exact (the session 5 prompt's "20% try-again" share could never be used once due items come first). The current skill is the first skill in the pack that isn't mastered and whose prerequisites are all mastered.

## D-029 · Missing during review · 2026-12-02
A mastered skill's review questions use the same `recent` list. 2 first-try misses in a row on review set the skill back to "learning" at its top level, with a fresh `recent` list. One miss changes nothing. No event fires: the game isn't told, so there is no "you lost it" moment (no penalties, CLAUDE.md teaching rules); the skill simply comes back as the current skill.

## D-030 · Each question counts once for mastery: its first answer · 2026-12-02
Mastery hears about a question once, when it's finished: was the first answer right (`firstTry`, D-021), and which named mistakes were made along the way. Retry and try-again questions count like any other question. Every named mistake is counted in `mistakes`, on any try.

## D-031 · Try-again questions use the skill's current level · 2026-12-02
A try-again question comes back as a similar question (same skill, new numbers) at the skill's current level, not the level it was missed at, so it matches where the player is now. The stored `level` stays as a record of where it was missed.

## D-032 · The scheduler chooses the seed · 2026-12-02
`chooseNext` returns `{ skillId, level, source, seed }`: one field more than the session 5 prompt asked for. Choosing the seed is how the scheduler guarantees "never the same question twice in a row" and "new numbers on try-again", and it keeps every run repeatable from one starting seed.

## D-033 · A crashing listener never breaks a round · 2026-12-02
If a game's event listener throws, the engine catches it, records it in `problems()` as a `"listener-error"`, prints it to the console (so it's visible while building a game), and carries on; the other listeners for that event still run. `on()` only accepts the event names in CONTRACTS.md section 4, so a typo is caught straight away.

## D-034 · Damaged or unknown saved progress is backed up, never wiped silently · 2026-12-02
If saved progress can't be read, fails `validateProgress`, or has a `schemaVersion` this engine doesn't know, the engine hands a copy to the store's `backup()`, starts with fresh progress and records a `"damaged-progress"` problem. If the store has no `backup()`, the problem says so. Nothing is overwritten without a backup or a report.

## D-035 · Importing a code replaces profiles one at a time; it never merges · 2026-12-02
A code holds every profile on the device it came from (the contract exam exports from an engine where no round has started, so a code can't be tied to one player). On import, each nickname in the code replaces that nickname's progress on this device; other profiles are left alone. Nothing is merged skill by skill. The code is checked, migrated and validated before anything changes.

## D-036 · Nickname rule · 2026-12-02
1–20 characters: letters (any language), numbers and spaces, with no space at the start or end and no `@` (so an email address can't be used). `start()` stops with a kid-friendly message for a bad nickname, and `validateProgress` rejects bad nicknames, including in imported codes. Real names are still kept out by CLAUDE.md's privacy rules, not by code.

## D-037 · The round summary gets kid sentences, and the "great at" rule · 2026-12-02
Each `greatAt` and `practiseNext` item gets a `text` field: a short, kind sentence built from the skill's `practises` line and, for practise next, the most common mistake's `label`. This adds a field (games that ignore it keep working), so `schemaVersion` stays 1; the session 6 prompt asked for sentences, while the contract fixed the items as data, so both are kept. "Great at": 80% or more right first time this round, or a level up or mastered this round. "Practise next": any other skill played this round with a first-try miss. A skill is in one list at most. No scores that feel like grades.

## D-038 · What `start({ skillId })` means · 2026-12-02
The named skill becomes the round's current skill (D-028). Due try-again questions and the occasional review question can still come from any skill. If the skill's prerequisites aren't mastered, the round practises the first one that isn't (questions carry their `skillId`, so a game can tell); if the skill is mastered, the round reviews it. An unknown skill id stops with a clear error, because it's a bug in the game. The stub keeps ignoring `skillId` (it only has practice questions).

## D-039 · `problems()`, and an optional `backup()` on the store · 2026-12-02
The engine API gets `problems()`: a list of things that went wrong without stopping the engine, as `{ kind, message }` (`"listener-error"`, `"damaged-progress"`, `"storage-unavailable"`). It's a list rather than an event because a damaged save is found while the engine is being created, before a game can listen. Store adapters may have `backup(data)` to keep a copy of damaged data. Both are additions, so `schemaVersion` stays 1; the stub gets `problems()` too, so both engines keep exactly the same API.

## D-040 · The progress code · 2026-12-02
`ARC1-` + the progress as URL-safe base64 text + `-` + a 4-character checksum of that text, so a mistyped or cut-off code is rejected before anything is read. It is not encrypted: anyone with the code can read the nicknames and levels, which is fine because progress holds nicknames only. The stub keeps its own `FG1-` codes; they don't import into the real engine, which is fine because stub progress is practice only.

## D-041 · Fraction-bar modes · 2026-12-02
The `fraction-bar` widget has a `mode` in its question `data`. `"shade"`: a bar of `parts` equal parts, with an optional already-shaded `reference` bar to match; the player shades parts and checks; the response is `{ n, d }` (parts shaded, out of `parts`). `"compare"`: two labelled bars (`first`, `second`) and a "They're the same" button; the response is `"first"`, `"second"` or `"same"`. `"read"` (name a shaded bar) is reserved and built when a lesson level needs it. Keyboard, touch (44 px parts) and screen-reader labels as in CONTRACTS.md section 5. An addition: nothing existing changes.

## D-042 · Theme colours for widgets · 2026-12-02
Widgets use four CSS variables set by the game from the world's palette: `--arcade-primary`, `--arcade-accent`, `--arcade-bg`, `--arcade-text`. Main buttons are filled with the primary colour and use the background colour for their text, so they read well in dark and light worlds. Shading also uses a stripe pattern and a thick outline, never colour alone. The older `--fg-*` names (used by today's widgets and the game template) are still read as a fallback until the game lane switches.

## D-043 · What number-entry accepts · 2026-12-02
Whole numbers, fractions (`3/4`) and mixed numbers (`2 1/3`). Spaces at the ends and around `/` don't matter and several spaces count as one, but the single space in a mixed number is kept, so "2 1/3" never becomes "21/3" (the open question from session 4). Anything else gets a kind message and isn't sent, so it doesn't use up a try. The response stays the (tidied) text; working out the value of a mixed number is for the skill, and arrives with the mixed-number pack in session 8. Adds an on-screen keypad for touchscreens.

## D-044 · The fractions pack uses the fraction bar for E1, C1 and C2 · 2026-12-02
E1 becomes "shade the bar to show the same amount as 1/2" (shade mode, with the reference bar shown). C1 and C2 show both fractions as bars (compare mode). E2, E3 and C3 stay as they are: C3 is about reasoning, so drawn bars would give the answer away. The lesson's mistakes still apply (shading the same number of smaller parts is "changed only the denominator"). Worked examples stay words-only for now, shown one step at a time. Recorded in LESSON.md's change log.
