// TEMPLATE GAME STYLE: copy this whole folder to start your own game.
//
// The big idea: the engine is the teacher, your game is the stadium.
//   - The engine picks each question, checks the answer, and chooses the hint.
//   - Your game shows the question (using a widget), reacts, and makes it fun.
//
// The rules (docs/CONTRACTS.md "Game style", and .clinerules/03-engine-games.md):
//   - Never put answers, hint words, levels or maths in your game. The engine does all of that.
//   - Show the engine's hint exactly as it is. A character's speech bubble is a great place.
//   - Work with keyboard and touch, have a pause button, and no countdown timers.
//   - Don't touch the page until start() runs. (The tests load this file without a page.)

export default {
  schemaVersion: 1,
  id: "template", // your game's name: lowercase words joined by dashes, like "goal-rush"
  title: "Template Game", // the name players see
  widgets: ["multiple-choice", "number-entry", "fraction-bar"], // every game must support all three

  /**
   * The play page calls this once, after the engine has started a round.
   * @param {{ engine: any, world: any, widgets: Record<string, any>, root: HTMLElement }} parts
   */
  start({ engine, world, widgets, root }) {
    // ----- 1. Build the screen -----
    root.innerHTML = `
      <style>
        .tpl { font: 20px/1.4 system-ui, sans-serif; background: var(--fg-background); color: var(--fg-text);
               min-height: 100vh; padding: 16px; box-sizing: border-box; }
        .tpl-top { display: flex; align-items: center; gap: 12px; }
        .tpl-top h1 { font-size: 26px; margin: 0; flex: 1; }
        .tpl-stars { font-size: 24px; letter-spacing: 2px; }
        .tpl button.tpl-big { font: inherit; min-height: 52px; padding: 8px 20px; border-radius: 12px; border: 0;
                              background: var(--fg-accent); color: #fff; cursor: pointer; }
        .tpl button:focus-visible { outline: 4px solid #ffb300; outline-offset: 2px; }
        .tpl-coach { display: flex; align-items: center; gap: 12px; margin: 16px 0; }
        .tpl-coach strong { white-space: nowrap; }
        .tpl-bubble { background: #fff; color: #111; border-radius: 16px; padding: 10px 16px; margin: 0; min-height: 1.4em; }
        .tpl-slot { background: rgb(255 255 255 / 0.08); border-radius: 16px; padding: 16px; min-width: 320px; min-height: 200px; }
        .tpl-paused { position: fixed; inset: 0; background: rgb(0 0 0 / 0.75); display: grid; place-content: center; gap: 16px; text-align: center; }
        .tpl [hidden] { display: none !important; }
      </style>
      <div class="tpl">
        <header class="tpl-top">
          <h1 class="tpl-title"></h1>
          <span class="tpl-stars" role="status" aria-label="Stars: 0"></span>
          <button class="tpl-big tpl-pause">Pause</button>
        </header>
        <div class="tpl-coach"><strong class="tpl-name"></strong><p class="tpl-bubble" aria-live="polite"></p></div>
        <div class="tpl-slot"></div>
        <p><button class="tpl-big tpl-next" hidden>Next</button></p>
        <div class="tpl-paused" hidden><p>Paused</p><button class="tpl-big tpl-resume">Keep playing</button></div>
      </div>`;
    const find = (selector) => root.querySelector(selector);
    const slot = find(".tpl-slot");
    const bubble = find(".tpl-bubble");
    const nextButton = find(".tpl-next");
    const starsBox = find(".tpl-stars");

    // ----- 2. Paint it with the world's colours (the widgets use these too) -----
    root.style.setProperty("--fg-background", world.palette.background);
    root.style.setProperty("--fg-text", world.palette.text);
    root.style.setProperty("--fg-accent", world.palette.accent);
    find(".tpl-title").textContent = world.title;
    const guide = world.characters.find((c) => c.role === "guide") ?? world.characters[0];
    find(".tpl-name").textContent = guide ? `${guide.name}:` : "";

    /** The guide says a random line from the world, like "Goal!". */
    function say(kind, extra = "") {
      const lines = world.lines[kind];
      bubble.textContent = `${lines[Math.floor(Math.random() * lines.length)]} ${extra}`.trim();
    }

    // ----- 3. Listen to the engine's events -----
    const unsubscribe = [
      engine.on("levelUp", () => say("levelUp")),
      engine.on("mastered", () => say("mastered")),
      engine.on("roundEnd", ({ summary }) => showEnd(summary)),
    ];

    // ----- 4. The game loop: question → answer → react → next question -----
    let widget = null;
    let question = null;
    let stars = 0;
    let paused = false;
    let waitingForAnswer = false;

    function nextQuestion() {
      widget?.destroy();
      widget = null;
      nextButton.hidden = true;
      question = engine.next(); // null means the round is over (the roundEnd event shows the end screen)
      if (!question) return;
      const maker = widgets[question.widget];
      if (!maker) return (bubble.textContent = `This game can't show "${question.widget}" questions yet.`);
      widget = maker.mount(slot, question, { onAnswer });
      waitingForAnswer = true;
      if (paused) widget.lock();
    }

    function onAnswer(response) {
      waitingForAnswer = false;
      const result = engine.answer(question.id, response);
      if (result.correct) {
        stars += 1;
        starsBox.textContent = "★".repeat(stars);
        starsBox.setAttribute("aria-label", `Stars: ${stars}`);
        say("correct");
        return showNextButton();
      }
      // Wrong: be kind, and show the engine's hint exactly as it wrote it.
      say("wrongGentle", world.lines.hintIntro[0]);
      widget.showHint(result.hint);
      if (result.next === "same-question") {
        waitingForAnswer = true;
        if (!paused) widget.unlock(); // let the player try again
      } else {
        showNextButton(); // after the worked example, the engine has a similar question ready
      }
    }

    function showNextButton() {
      nextButton.hidden = false;
      nextButton.focus();
    }

    function showEnd(summary) {
      widget?.destroy();
      say("roundEnd");
      slot.innerHTML = "";
      const report = document.createElement("div");
      const great = summary.greatAt.map((s) => s.title).join(", ") || "keep going!";
      const practise = summary.practiseNext.map((s) => s.label ?? s.title).join(", ") || "nothing, nice!";
      for (const text of [`Right first time: ${summary.firstTryCorrect} of ${summary.questions}`, `Great at: ${great}`, `Practise next: ${practise}`]) {
        const p = document.createElement("p");
        p.textContent = text;
        report.append(p);
      }
      const again = document.createElement("button");
      again.className = "tpl-big";
      again.textContent = "Play again";
      again.addEventListener("click", () => location.reload());
      report.append(again);
      slot.append(report);
      again.focus();
    }

    // ----- 5. Pause and resume -----
    function pause() {
      paused = true;
      widget?.lock();
      find(".tpl-paused").hidden = false;
      find(".tpl-resume").focus();
    }
    function resume() {
      paused = false;
      find(".tpl-paused").hidden = true;
      if (waitingForAnswer) widget?.unlock();
    }
    find(".tpl-pause").addEventListener("click", pause);
    find(".tpl-resume").addEventListener("click", resume);
    nextButton.addEventListener("click", nextQuestion);

    // ----- Go! -----
    bubble.textContent = "Let's play!";
    nextQuestion();

    return {
      pause,
      resume,
      stop() {
        for (const off of unsubscribe) off();
        widget?.destroy();
        root.replaceChildren();
      },
    };
  },
};
