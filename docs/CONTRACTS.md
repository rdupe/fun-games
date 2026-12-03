# Contracts (v1)

> **Status: v1**, agreed 2026-12-02 (D-022), with additions from sessions 6 and 7 that don't break anything (D-033 to D-044). `engine/types.js` and `engine/validate.js` put these rules into code, and `engine/stub.js` and the real engine must pass the same contract tests (`engine/tests/contract/`). Any change follows the change process at the bottom of this file.

Contracts are the agreed shapes that let the engine, the skill packs, the widgets, my son's game styles and his worlds be built separately and still fit together.

| Contract | Lives in | Written by | Used by |
|---|---|---|---|
| 1. Skill pack | `lessons/<topic>/pack.js` | parent | engine |
| 2. Question and public question | made by the engine | engine | engine, games, widgets |
| 3. Answer result and hint | made by the engine | engine | games |
| 4. Event API | `engine/index.js` | parent | games |
| 5. Question widget | `widgets/<type>.js` | parent | games |
| 6. Game style | `game-styles/<name>/style.js` | son | play page |
| 7. World | `worlds/<name>/world.json` | son | games |
| 8. Progress data | browser storage | engine | engine, parent view |

Every file that follows a contract carries `schemaVersion` (currently `1`).

**Ids** are lowercase letters and digits joined by single dashes (`fractions`, `lightning-league`). A skill id is `<pack>.<skill>` (for example `fractions.equivalent`) and starts with its own pack's id.

---

## 1. Skill pack

One file per topic. A pack holds one or more skills. The teaching method comes from `LESSON.md` in the same folder.

```js
// lessons/fractions/pack.js
import { equivalent } from "./skills/equivalent.js";

export default {
  schemaVersion: 1,
  id: "fractions",
  title: "Fractions",
  grade: 5,
  lesson: "LESSON.md",                 // the class method, from the interview
  skills: [equivalent],
};
```

```js
// lessons/fractions/skills/equivalent.js
export const equivalent = {
  id: "fractions.equivalent",           // "<pack>.<skill>", lowercase, no spaces
  title: "Equivalent fractions",
  practises: "Finding fractions that name the same amount",   // plain words, shown to kids and parents
  curriculum: {
    code: "TODO",                      // Ontario expectation code, checked on the official site; never guessed
    summary: "TODO",                   // one line in our own words; never copied text
    url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics",
  },
  prerequisites: [],                   // skill ids that must be mastered first
  levels: [
    { level: 1, about: "halves and quarters" },
    { level: 2, about: "thirds, sixths and eighths" },
    { level: 3, about: "any denominator up to 12" },
  ],
  widgets: ["multiple-choice", "fraction-bar"],

  // Returns a question WITHOUT id or seed (the engine adds those).
  // Must use only `rng`. No Math.random, no DOM, no outside state.
  generate(rng, level) { /* … */ },

  // Free-entry answers: returns { correct, mistakeId }.
  // Multiple-choice packs can use the engine's checkChoice helper instead.
  check(question, response) { /* … */ },

  mistakes: {
    "same-numerator": {
      label: "Kept the top number the same",
      nudge: "Look at the size of each piece. Are they the same size?",
      hint: "If you cut each piece in half, how many pieces do you have now?",
    },
  },
  genericHints: {                      // used when the mistake isn't recognised
    nudge: "Picture the fraction bar. What does each piece show?",
    hint: "Try drawing both fractions on the same bar.",
  },

  // Steps written in the class method from LESSON.md.
  workedExample(question) { return ["Step 1 …", "Step 2 …"]; },
};
```

**Rules for packs**
- `generate` is deterministic: the same `rng` seed and level always give the same question.
- `generate(rng, level)` returns the whole question except `id` and `seed`. That includes `skillId` and `level`, which must match the skill and the level asked for.
- Multiple-choice questions have exactly one correct choice: the choice whose `value` equals the question's `answer`. Every wrong choice has a `mistakeId`, or `null` if it's a plain distractor.
- Every choice has a `mistakeId` field: either a key from this skill's `mistakes`, or `null`. Choice ids are unique within a question, and there are at least 2 choices.
- A skill's `widgets` lists only known widget types (see section 5), and every question uses a widget from its skill's list.
- `check(question, response)` is required, unless every widget the skill uses is `multiple-choice` (those use the engine's `checkChoice` helper). For multiple-choice questions the engine always uses `checkChoice`; a skill's `check()` is only used for other widgets.
- Prerequisites from the same pack must be skills in that pack. Prerequisites from another pack only need a well-formed id for now; the skill map (`curriculum/`) checks them across packs.
- Levels are numbered 1, 2, 3… in order, with no gaps.
- Every mistake has a `label`, a `nudge` and a `hint`. `genericHints` has a `nudge` and a `hint`.
- A mistake's `nudge` or `hint` is either fixed text or a fill-in: a function `(question, response) => text` that writes it with the player's own numbers, for example "Does 4/9 cover the same part of the bar as 2/3?". Games always receive finished text. If a fill-in fails, the engine uses the general hint.
- `lesson` is required. The validator can't check that the file exists, because engine code never reads files.
- Numbers stay inside the level's limits. Words suit a 10-year-old.
- Hints and worked examples use only the LESSON.md method.
- Tests run every generator for 1,000 seeds per level and check the answer independently.

---

## 2. Question and public question

**Question** (inside the engine only):

```js
{
  id: "q-000123",                        // added by the engine
  seed: 918273,                          // added by the engine; replays this exact question
  skillId: "fractions.equivalent",
  level: 1,
  widget: "multiple-choice",             // which widget shows it
  prompt: "Which fraction is the same amount as 1/2?",
  data: { /* widget-specific, e.g. bar sizes */ },
  answer: { n: 2, d: 4 },                // canonical answer
  choices: [                             // multiple-choice only
    { id: "a", label: "2/4", value: { n: 2, d: 4 }, mistakeId: null },
    { id: "b", label: "1/4", value: { n: 1, d: 4 }, mistakeId: "same-numerator" },
    { id: "c", label: "2/2", value: { n: 2, d: 2 }, mistakeId: null },   // a plain wrong answer
  ],
}
```

A multiple-choice question must have `choices` (at least 2); other widgets leave them out. Seeds are whole numbers from 0 to 4,294,967,295, so every seed gives its own question.

**Public question** (what games and widgets get): the same object, minus `answer`, minus each choice's `value` and `mistakeId`, and minus `seed`.

```js
{ id, skillId, level, widget, prompt, data, choices: [{ id, label }] }
```

Only these fields are allowed: a public question with any other field is rejected, and each choice may only have `id` and `label`. `data` is free-form, so pack authors must keep answers out of it.

**Response** (what the widget sends back): a choice `id` for multiple choice, or the entered value for other widgets.

---

## 3. Answer result and hint

Returned by `engine.answer(questionId, response)`:

```js
{
  correct: false,
  firstTry: false,                         // only first-try answers count toward mastery
  mistakeId: "same-numerator",             // null if correct or not recognised
  hint: {                                  // null when correct
    level: 1,                              // 1 nudge · 2 hint · 3 worked example
    kind: "nudge",                         // "nudge" | "hint" | "worked"
    text: "Look at the size of each piece…",
    steps: null,                           // array of strings when kind is "worked"
  },
  next: "same-question",                   // "same-question" | "retry-similar" | "next-question"
  progress: { skillId: "fractions.equivalent", level: 1, status: "learning", recent: [true, false] },
}
```

**`firstTry`** is true only when the answer is correct on the first attempt. Every wrong answer, and every correct answer after a hint, has `firstTry: false`.

**Hint ladder:** 1st miss → `nudge` (mistake-specific if known) · 2nd miss → `hint` · 3rd miss → `worked`, and `next` becomes `retry-similar`. The engine then serves a similar question (same skill and level, new seed) and adds the missed one to the try-again queue.

---

## 4. Event API

The only way a game talks to the engine:

```js
import { createEngine } from "../../engine/index.js";
import fractions from "../../lessons/fractions/pack.js";
import { localStore } from "../../engine/adapters/local-storage.js";

const engine = createEngine({ packs: [fractions], store: localStore(), seed: Date.now() });
// Optional: `now`, a function returning the current time in milliseconds (like Date.now).
// Leave it out to use the real clock; tests pass a fake clock, e.g. now: () => Date.UTC(2026, 11, 5).

engine.start({ profile: "Striker", skillId: "fractions.equivalent", roundLength: 10 });
const q = engine.next();                 // public question, or null when the round is over
const r = engine.answer(q.id, "b");      // answer result
const off = engine.on("levelUp", (e) => { /* celebrate */ });   // returns an unsubscribe function
engine.summary();                        // { greatAt, practiseNext, questions, firstTryCorrect }
engine.exportProgress();                 // short text code
engine.importProgress(code);
engine.problems();                       // [] or things that went wrong, like { kind: "damaged-progress", message }
```

| Event | When | Payload |
|---|---|---|
| `question` | a question is served | `{ question }` (public) |
| `correct` | right answer | `{ questionId, firstTry }` |
| `wrong` | wrong answer | `{ questionId, mistakeId }` |
| `hint` | a hint is given | `{ questionId, hint }` |
| `retry` | a similar retry question is coming | `{ skillId, level }` |
| `levelUp` / `levelDown` | the level changes | `{ skillId, from, to }` |
| `mastered` | the top level is passed | `{ skillId }` |
| `roundEnd` | the round is over | `{ summary }` |

**Engine rules**
- Calling the engine the wrong way stops with a clear error, because it's a bug in the game: `next()` before `start()`, `answer()` with an unknown question id, or `answer()` on a question that's finished (answered correctly, or after its worked example).
- Every question `next()` serves counts toward `roundLength`, retries included, so a round always ends.
- `roundEnd` fires on the `next()` call that returns `null`.
- Passing the top level fires `mastered` (not `levelUp`), and the skill's status becomes `"mastered"`.
- `importProgress()` with a broken or wrong code stops with a kid-friendly error and leaves existing progress untouched.
- `start({ skillId })` picks the round's skill: it becomes the scheduler's current skill. Due try-again questions and the occasional review question can still come from other skills. If the skill's prerequisites aren't mastered, the round practises the first one that isn't; if the skill is mastered, the round reviews it. An unknown skill id stops with a clear error (D-038).
- The `profile` nickname is 1–20 letters (any language), numbers or spaces, with no space at the start or end and no `@`. A bad nickname stops `start()` with a kid-friendly error (D-036).
- `on()` only accepts the event names in the table; any other name stops with a clear error. If a game's listener crashes, the engine keeps going: the error is recorded in `problems()` and printed to the console, and the other listeners still run (D-033).
- `problems()` lists things that went wrong but didn't stop the engine, oldest first, as `{ kind, message }`. Kinds: `"listener-error"`, `"damaged-progress"`, `"storage-unavailable"`. A damaged save is found while the engine is created, before a game can listen to events, which is why this is a list and not an event (D-039).
- `exportProgress()` returns every profile on this device as a code: `ARC1-`, the progress as URL-safe text, `-`, and a 4-character checksum that catches typos. It isn't secret; it only holds nicknames and progress. `importProgress()` checks the checksum, then migrates and validates the data before using anything, then replaces each profile named in the code (other profiles on this device are untouched; nothing is merged) (D-035, D-040).

**Store adapter** (the `store` passed to `createEngine`): an object with `load()`, which returns the saved progress data or `null` if there's none, and `save(progress)`, which saves it. It may also have `backup(data)`, which keeps a copy of damaged or unreadable saved data somewhere separate (D-034, D-039). It may also have `problems`, a list of problems found while setting it up, which the engine adds to `problems()`. The engine uses an in-memory store if none is given; the browser's localStorage store (`engine/adapters/local-storage.js`) has the same shape and falls back to memory, with a `"storage-unavailable"` problem, if the browser won't let it save.

**Round summary** (from `engine.summary()` and the `roundEnd` event). The engine decides what goes in it; the game only shows it:

```js
{
  greatAt: [{ skillId: "fractions.equivalent", title: "Equivalent fractions",
              text: "You're great at making and spotting fractions that show the same amount!" }],
  practiseNext: [
    { skillId: "fractions.compare", title: "Comparing fractions",
      mistakeId: "compared-tops-only", label: "Compared numerators when the pieces are different sizes",   // both null if no clear mistake
      text: "Keep practising deciding which of two fractions is bigger. Watch out: sometimes you compared numerators when the pieces are different sizes." },
  ],
  questions: 10,
  firstTryCorrect: 7,
}
```

`text` is a short, kind sentence a game can show as it is, built from the skill's `practises` line and the mistake's `label` (D-037). There are no scores that feel like grades.

**Who goes where** (D-037), for each skill played in this round:
- **great at**: at least 4 out of 5 of its questions this round were right first time (80% or more), or it went up a level or was mastered this round
- **practise next**: any other skill played this round with at least one first-try miss; `mistakeId` and `label` name its most common mistake this round (null if none was named)
- a skill is in one list at most, and both lists keep pack order

`engine/stub.js` has exactly the same API, with practice questions, so games can be built before the engine exists. The stub and the real engine pass the same contract tests.

---

## 5. Question widget

One file per question type. It draws inside a slot the game provides, and knows nothing about the engine.

```js
// widgets/multiple-choice.js
export default {
  schemaVersion: 1,
  type: "multiple-choice",
  mount(slot, question, { onAnswer }) {
    // draw inside `slot` (a DOM element); call onAnswer(response) once per attempt
    return {
      showHint(hint) {},   // optional: show the hint inside the widget
      lock() {},           // stop input while the game animates
      unlock() {},
      destroy() {},        // remove everything it added
    };
  },
};
```

**Rules for widgets:** they work with keyboard and touch, fit any slot of at least 320 × 200, use text of at least 18 px, have no timers, and give every button an accessible label. Core widgets: `multiple-choice`, `number-entry`, `fraction-bar`. Later: `number-line`, `bar-model`.

The widget shows the question's `prompt`, so the game doesn't repeat it. After it calls `onAnswer`, the widget locks itself, so a double tap can't answer twice; the game calls `unlock()` when the player should try again.

**Theme colours** (D-042). Widgets style themselves with four CSS variables, which the game sets from the world's `palette`:

| Variable | From `palette` | Widgets use it for |
|---|---|---|
| `--arcade-primary` | `primary` | main buttons (filled) and shading |
| `--arcade-accent` | `accent` | the focus ring and selected items |
| `--arcade-bg` | `background` | the widget's background, and the text on main buttons |
| `--arcade-text` | `text` | all other text and outlines |

Shading never relies on colour alone: shaded parts also get a stripe pattern and a thick outline. Until games switch to these names, widgets also read the older `--fg-*` names, then fall back to built-in colours.

**`number-entry` answers** (D-043). It accepts a whole number (`3`), a fraction (`3/4`) or a mixed number (`2 1/3`). It tidies what was typed before sending it: spaces at either end and around `/` are dropped, and several spaces count as one, but the single space in a mixed number is kept (`"  2  1 / 3 "` → `"2 1/3"`, never `"21/3"`). Anything else gets a kind message ("Type a number like 3, 3/4 or 2 1/3") and isn't sent, so it doesn't count as a try. The response is the tidied text; the skill decides if it's right. It has an on-screen keypad (digits, `/`, space, delete, enter) for touchscreens.

**`fraction-bar` modes** (D-041). `data.mode` says which one:

| Mode | The player | `data` it reads | Response |
|---|---|---|---|
| `"shade"` | taps parts of a bar cut into `parts` equal parts to shade or unshade them, then checks. An optional `reference` bar, already shaded, is shown above it to match. | `{ mode: "shade", parts: 8, reference: { n: 1, d: 2 } }` (`reference` may be left out) | `{ n, d }`: how many parts are shaded, out of `parts` |
| `"compare"` | sees two labelled bars and taps the bigger one, or "They're the same" | `{ mode: "compare", first: { n, d }, second: { n, d } }` | `"first"`, `"second"` or `"same"` |
| `"read"` | (reserved: shows a shaded bar to name; built when a lesson level needs it) | | |

The skill can keep its own extra keys in `data`; the widget only reads the ones above. Keyboard: arrow keys move between parts (or bars), Space shades or unshades, Enter checks. Each part is at least 44 px to tap and is labelled for screen readers, like "part 3 of 8, shaded".

**Known widget types** are exactly these five. A widget, skill or game style naming any other type is rejected. Adding a new type means adding it here first (change process).

---

## 6. Game style

```js
// game-styles/garden/style.js
export default {
  schemaVersion: 1,
  id: "garden",
  title: "Garden Grower",
  widgets: ["multiple-choice", "number-entry", "fraction-bar"],   // must support every core widget
  start({ engine, world, widgets, root }) {
    // root: the DOM element to draw the game in
    // loop: q = engine.next() → widgets[q.widget].mount(slot, q, { onAnswer }) → engine.answer(q.id, response) → react
    return { pause() {}, resume() {}, stop() {} };
  },
};
```

**Rules for game styles:** no teaching logic. Show hint text exactly as given (inside a character's speech bubble is fine). Support keyboard and touch, run at 60 fps on the Chromebook, have a pause button, and use no punishing timers. Show `engine.summary()` at the end of each round. `widgets` must list all three core widgets, so any topic can play in any game style.

---

## 7. World

```json
{
  "schemaVersion": 1,
  "id": "lightning-league",
  "title": "Lightning League",
  "palette": { "primary": "#1E88E5", "accent": "#FFC107", "background": "#0D1B2A", "text": "#FFFFFF" },
  "characters": [
    { "id": "guide", "name": "Bolt", "role": "guide", "sprite": "sprites/bolt.png" }
  ],
  "lines": {
    "correct": ["Goal!", "Top corner!"],
    "wrongGentle": ["Close one. Let's look again."],
    "hintIntro": ["Coach Bolt says:"],
    "levelUp": ["You're moving up a division!"],
    "mastered": ["Trophy unlocked!"],
    "roundEnd": ["Full time! Here's your match report."]
  },
  "sounds": { "correct": "sounds/goal.mp3" }
}
```

**Rules for worlds:** lines set the tone only. They never teach math or give answers, and each is at most 60 characters. Characters are original: no real people, no licensed characters. Art and sound credits go in `worlds/<id>/CREDITS.md`.

- `lines` has all six keys shown (`correct`, `wrongGentle`, `hintIntro`, `levelUp`, `mastered`, `roundEnd`), each a list with at least one line.
- The four `palette` colours are hex colours, written `#1E88E5` (6 digits) or `#FFF` (3 digits).
- Each character has an `id`, a `name` and a `role`. `role` is free text (for example "guide" or "keeper"). `sprite` is optional, so a character can be designed before it's drawn.
- `sounds` is optional.

---

## 8. Progress data

Stored by the engine through the storage adapter under one key (`arcade.progress`):

```js
{
  schemaVersion: 1,
  profiles: {
    "Striker": {                                  // nickname only
      skills: {
        "fractions.equivalent": {
          level: 2,
          status: "learning",                     // "new" | "learning" | "mastered"
          recent: [true, true, false, true, true],  // last 5 first-try results at this level
          tryAgain: [{ seed: 123, level: 2, dueAfter: 3 }],   // comes back after 3 more questions
          mistakes: { "same-numerator": 4 },      // counts, for the parent view
          lastPlayed: "2026-12-05",               // YYYY-MM-DD, or null if never played
        },
      },
    },
  },
}
```

`store.js` holds a `migrate(data)` step for every older `schemaVersion`, so an engine upgrade never wipes progress.

Nicknames (the keys of `profiles`) follow the nickname rule in section 4 (D-036); `validateProgress` checks it.

If saved progress is damaged, fails `validateProgress`, or comes from an unknown `schemaVersion`, the engine never wipes it silently: it hands a copy to the store's `backup()`, starts fresh, and reports a `"damaged-progress"` problem (D-034).

---

## Change process

1. Explain the change and why it's needed (for the game lane, add it to `docs/REQUESTS.md`).
2. The parent approves.
3. Update this file. If the change breaks old files, bump `schemaVersion` and add a migration or compatibility step.
4. Record it in `docs/DECISIONS.md`.
5. Update the validators, the contract tests and `engine/stub.js`.
6. Note it under "For the game lane" in `docs/SESSION-LOG.md`.
