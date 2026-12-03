// The shape of every contract in docs/CONTRACTS.md, written as JSDoc typedefs.
// This file is comments only: nothing here runs. Other files point to it like this:
//   /** @param {import("./types.js").World} world */
// If this file and CONTRACTS.md ever disagree, CONTRACTS.md wins: fix this file.

// ---------- 1. Skill pack ----------

/**
 * @typedef {"multiple-choice" | "number-entry" | "fraction-bar" | "number-line" | "bar-model"} WidgetType
 *   The five known widget types. Any other type is rejected.
 */

/**
 * @typedef {object} SkillPack  One topic, from lessons/<topic>/pack.js.
 * @property {1} schemaVersion
 * @property {string} id  Lowercase with dashes, for example "fractions".
 * @property {string} title  Shown to players, for example "Fractions".
 * @property {number} grade  School grade, for example 5.
 * @property {string} lesson  The class method file, usually "LESSON.md".
 * @property {Skill[]} skills
 */

/**
 * @typedef {object} Skill  One thing to practise inside a pack.
 * @property {string} id  "<pack>.<skill>", for example "fractions.equivalent".
 * @property {string} title
 * @property {string} practises  Plain words for kids and parents.
 * @property {Curriculum} curriculum
 * @property {string[]} prerequisites  Skill ids that must be mastered first.
 * @property {Level[]} levels  Numbered 1, 2, 3… with no gaps.
 * @property {WidgetType[]} widgets  Widgets this skill's questions may use.
 * @property {(rng: import("./rng.js").Rng, level: number) => GeneratedQuestion} generate
 * @property {(question: Question, response: Response) => { correct: boolean, mistakeId: string | null }} [check]
 *   Required unless every widget the skill uses is "multiple-choice".
 * @property {Object<string, Mistake>} mistakes  Keyed by mistake id, for example "same-numerator".
 * @property {{ nudge: string, hint: string }} genericHints  Used when the mistake isn't recognised.
 * @property {(question: Question) => string[]} workedExample  Steps in the class method.
 */

/**
 * @typedef {object} Curriculum  Ontario reference: never copied text, never a guessed code.
 * @property {string} code  Expectation code, or "TODO".
 * @property {string} summary  One line in our own words, or "TODO".
 * @property {string} url  Link to the official page.
 */

/** @typedef {{ level: number, about: string }} Level */

/**
 * @typedef {object} Mistake  A specific wrong idea the engine can spot.
 * @property {string} label  For the parent view, for example "Kept the top number the same".
 * @property {string | ((question: Question, response: Response) => string)} nudge  First-miss hint: fixed text, or a fill-in (D-025).
 * @property {string | ((question: Question, response: Response) => string)} hint  Second-miss hint: fixed text, or a fill-in (D-025).
 */

// ---------- 2. Question and public question ----------

/**
 * @typedef {object} Question  The full question, kept inside the engine.
 * @property {string} id  Added by the engine.
 * @property {number} seed  Added by the engine; replays this exact question. A whole number from 0 to 4,294,967,295.
 * @property {string} skillId
 * @property {number} level
 * @property {WidgetType} widget
 * @property {string} prompt
 * @property {object} data  Widget-specific extras, for example bar sizes.
 * @property {*} answer  The canonical answer.
 * @property {Choice[]} [choices]  Multiple choice only.
 */

/** @typedef {Omit<Question, "id" | "seed">} GeneratedQuestion  What a skill's generate() returns. */

/**
 * @typedef {object} Choice
 * @property {string} id  Unique within the question, for example "a".
 * @property {string} label  What the player sees.
 * @property {*} value  The correct choice's value equals the question's answer.
 * @property {string | null} mistakeId  A key from the skill's mistakes, or null.
 */

/**
 * @typedef {object} PublicQuestion  What games and widgets get: no answer, no seed, no mistake tags.
 * @property {string} id
 * @property {string} skillId
 * @property {number} level
 * @property {WidgetType} widget
 * @property {string} prompt
 * @property {object} data
 * @property {{ id: string, label: string }[]} [choices]
 */

/** @typedef {*} Response  What a widget sends back: a choice id, or the entered value. */

// ---------- 3. Answer result and hint ----------

/**
 * @typedef {object} Hint
 * @property {1 | 2 | 3} level  1 nudge, 2 hint, 3 worked example.
 * @property {"nudge" | "hint" | "worked"} kind
 * @property {string} text
 * @property {string[] | null} steps  Only when kind is "worked".
 */

/**
 * @typedef {object} AnswerResult  Returned by engine.answer().
 * @property {boolean} correct
 * @property {boolean} firstTry  True only when correct on the first attempt (D-021).
 * @property {string | null} mistakeId  Null if correct or not recognised.
 * @property {Hint | null} hint  Null when correct.
 * @property {"same-question" | "retry-similar" | "next-question"} next
 * @property {{ skillId: string, level: number, status: SkillStatus, recent: boolean[] }} progress
 */

// ---------- 4. Event API ----------

/**
 * @typedef {object} EngineAPI  The only way a game talks to the engine.
 * @property {(options: { profile: string, skillId: string, roundLength: number }) => void} start
 * @property {() => PublicQuestion | null} next  Null when the round is over.
 * @property {(questionId: string, response: Response) => AnswerResult} answer
 * @property {<K extends keyof EngineEvents>(event: K, handler: (payload: EngineEvents[K]) => void) => () => void} on
 *   Returns a function that unsubscribes.
 * @property {() => RoundSummary} summary
 * @property {() => string} exportProgress  A short text code.
 * @property {(code: string) => void} importProgress  Replaces each profile in the code (D-035).
 * @property {() => Problem[]} problems  Things that went wrong without stopping the engine, oldest first (D-039).
 */

/**
 * @typedef {object} Problem
 * @property {"listener-error" | "damaged-progress" | "storage-unavailable"} kind
 * @property {string} message
 */

/**
 * @typedef {object} EngineOptions  What createEngine() takes.
 * @property {SkillPack[]} packs
 * @property {Store} [store]  Where progress is saved. Optional: an in-memory store if left out.
 * @property {number} seed  Starting seed for the engine's random numbers.
 * @property {() => number} [now]  Current time in milliseconds, like Date.now. Optional: the real clock if left out.
 */

/**
 * @typedef {object} Store  A storage adapter: memory for tests, localStorage in the browser.
 * @property {() => Progress | null} load  The saved progress, or null if there's none.
 * @property {(progress: Progress) => void} save
 * @property {(data: unknown) => void} [backup]  Optional: keep a copy of damaged saved data (D-034).
 * @property {Problem[]} [problems]  Optional: problems found while setting up the store, added to engine.problems().
 */

/**
 * @typedef {object} RoundSummary  The end-of-round report. The engine fills it; the game only shows it.
 * @property {{ skillId: string, title: string, text: string }[]} greatAt  text: a kind sentence to show as it is (D-037).
 * @property {{ skillId: string, title: string, mistakeId: string | null, label: string | null, text: string }[]} practiseNext
 * @property {number} questions
 * @property {number} firstTryCorrect
 */

/**
 * @typedef {object} EngineEvents  Each event's name and what it carries.
 * @property {{ question: PublicQuestion }} question
 * @property {{ questionId: string, firstTry: boolean }} correct
 * @property {{ questionId: string, mistakeId: string | null }} wrong
 * @property {{ questionId: string, hint: Hint }} hint
 * @property {{ skillId: string, level: number }} retry
 * @property {{ skillId: string, from: number, to: number }} levelUp
 * @property {{ skillId: string, from: number, to: number }} levelDown
 * @property {{ skillId: string }} mastered
 * @property {{ summary: RoundSummary }} roundEnd
 */

// ---------- 5. Question widget ----------

/**
 * @typedef {object} Widget  One question type, from widgets/<type>.js.
 * @property {1} schemaVersion
 * @property {WidgetType} type
 * @property {(slot: HTMLElement, question: PublicQuestion, options: { onAnswer: (response: Response) => void }) => WidgetHandle} mount
 */

/**
 * @typedef {object} WidgetHandle
 * @property {(hint: Hint) => void} [showHint]  Optional.
 * @property {() => void} lock  Stop input while the game animates.
 * @property {() => void} unlock
 * @property {() => void} destroy  Remove everything it added.
 */

// ---------- 6. Game style ----------

/**
 * @typedef {object} GameStyle  From game-styles/<name>/style.js.
 * @property {1} schemaVersion
 * @property {string} id
 * @property {string} title
 * @property {WidgetType[]} widgets  Must include all three core widgets.
 * @property {(options: { engine: EngineAPI, world: World, widgets: Object<string, Widget>, root: HTMLElement }) => { pause: () => void, resume: () => void, stop: () => void }} start
 */

// ---------- 7. World ----------

/**
 * @typedef {object} World  From worlds/<name>/world.json. Data only.
 * @property {1} schemaVersion
 * @property {string} id
 * @property {string} title
 * @property {{ primary: string, accent: string, background: string, text: string }} palette  Hex colours.
 * @property {Character[]} characters
 * @property {WorldLines} lines  Every line is at most 60 characters.
 * @property {Object<string, string>} [sounds]  Optional: event name to sound file.
 */

/** @typedef {{ id: string, name: string, role: string, sprite?: string }} Character */

/**
 * @typedef {object} WorldLines  Mood lines only: never maths, never answers.
 * @property {string[]} correct
 * @property {string[]} wrongGentle
 * @property {string[]} hintIntro
 * @property {string[]} levelUp
 * @property {string[]} mastered
 * @property {string[]} roundEnd
 */

// ---------- 8. Progress data ----------

/** @typedef {"new" | "learning" | "mastered"} SkillStatus */

/**
 * @typedef {object} Progress  Stored under the key "arcade.progress".
 * @property {1} schemaVersion
 * @property {Object<string, { skills: Object<string, SkillProgress> }>} profiles  Keyed by nickname.
 */

/**
 * @typedef {object} SkillProgress
 * @property {number} level
 * @property {SkillStatus} status
 * @property {boolean[]} recent  Last 5 first-try results at this level (at most 5).
 * @property {{ seed: number, level: number, dueAfter: number }[]} tryAgain  Missed questions to bring back.
 * @property {Object<string, number>} mistakes  Counts per mistake id, for the parent view.
 * @property {string | null} lastPlayed  "YYYY-MM-DD", or null if never played.
 */

// ---------- Mastery model (engine/mastery.js) ----------
// The engine only talks to mastery through this small interface, so a different model
// (BKT, session 13) can replace the 4-of-5 rule without touching anything else.

/**
 * @typedef {object} MasteryOutcome  How one finished question went (D-030).
 * @property {boolean} firstTry  Right on the first attempt (D-021).
 * @property {string[]} mistakeIds  The named mistakes made on this question, one per wrong answer that had one.
 */

/**
 * @typedef {{ name: "levelUp" | "levelDown", skillId: string, from: number, to: number }
 *   | { name: "mastered", skillId: string }} MasteryEvent  Matches the levelUp, levelDown and mastered events.
 */

/**
 * @typedef {object} MasteryModel
 * @property {string} id  Which model this is, like "four-of-five".
 * @property {() => SkillProgress} start  The progress for a skill that has never been played.
 * @property {(state: SkillProgress, outcome: MasteryOutcome, skill: Pick<Skill, "id" | "levels">) =>
 *   { state: SkillProgress, events: MasteryEvent[] }} record
 *   Learn from one finished question. Returns new progress and never changes the one it was given.
 */

// ---------- Validators ----------

/** @typedef {{ ok: boolean, errors: string[] }} ValidationResult  What every validator returns. */

export {};
