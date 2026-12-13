//and gaesetlye  PARCORE MASTER — a first-person 3D parkour game for the learning engine.
//
// The engine is the teacher; this game is the stadium.
//   - The engine picks every question (shown at each level gate), checks the answer and
//     chooses the hint. This file never contains answers, hint wording, skill levels or
//     mastery rules.
//
// Rules (docs/CONTRACTS.md "Game style", .clinerules/03-engine-games.md):
//   - Show the engine's hint exactly as it is (in a character's speech bubble).
//   - Work with keyboard, mouse AND touch; have a pause button; no punishing timers.
//   - Don't touch the page until start() runs. (The tests load this file without a page.)
//
// The 3D view is drawn by this file's own tiny software renderer: a 2D canvas, a painter's
// algorithm (far faces first) and simple perspective. No external libraries.

// ----- CONFIG: every tunable number in one place -----
const CONFIG = {
  eyeHeight: 1.6,        // how high the camera sits above the feet
  moveSpeed: 5.5,        // walking speed, units per second
  jumpSpeed: 8.6,        // how fast the player leaps up
  gravity: 20,           // how fast they fall back down
  startW: 16, startD: 16,// the big starting platform
  platW: 7, platD: 7,    // the size of the platforms you jump between
  platH: 1.1,            // how thick each platform is
  gapBase: 2.6, gapStep: 0.9,   // desired gap between platforms (grows with each level, then the physics cap steps in)
  gapMax: 4.6,            // biggest gap near the summit
  sideBase: 1.4, sideMax: 3.2, // sideways wiggle grows up the hill
  riseMax: 1.1,           // highest a step can rise as the hill climbs
  hills: { hillLength: 34, towerEvery: 9, towerMin: 3.6, towerMax: 6, gatesEvery: 10 },
  upBase: 1.2, upStep: 0.5,     // highest a platform can rise in one jump
  downBase: 2.2, downStep: 0.6, // how far a platform can drop
  perLevel: 10,          // platforms you must clear before a question gate
  coyoteTime: 0.12,      // jump still works a moment after leaving an edge
  jumpBuffer: 0.15,      // pressing jump just before landing still jumps
  landPad: 0.25,         // a tiny bit of extra edge when landing/standing (forgiveness)
  landTolerance: 1.2,    // how far below a top a late landing still snaps up
  wallReach: 0.75,       // how close to a wall counts as touching it
  wallSlide: 3.5,        // slow fall speed while sliding down a wall
  wallJumpV: 8.0,        // upward speed of a wall jump
  wallJumpPush: 3.6,     // horizontal kick away from the wall (enough to stay in reach)
  summitBonus: 60,       // bonus tokens for reaching the top
  winsKey: "summits",    // saved count of hilltop wins
  fov: 74 * Math.PI / 180,
  near: 0.15, far: 500,
  maxPitch: 1.5,         // how far you can look up or down
  lookSpeed: 0.0038,     // mouse look
  lookTouch: 0.0055,     // touch look
  camDist: 3.1,          // third-person camera: how far behind the ninja
  camUp: 1.9,            // and how high above their feet
  cameraLean: 0.4,       // how much the view turns to follow diagonal strafes
  lookDown: 0.24,        // default tilt so you see the ninja and the path ahead
  maxPitchUp: 0.6,       // how far the mouse can look up
  maxPitchDown: 0.55,    // how far the mouse can look down
  tokenCorrect: 15,      // tokens for a correct answer
  tokenCorrectHint: 8,   // tokens for a correct answer after hints
  tokenEffort: 2,        // small tokens for trying (never nothing)
  shakeMax: 0.4,         // screen shake on landing (reduced if prefers-reduced-motion)
  maxParticles: 130,
  fallRespawn: 6,        // fall this far below a platform and you respawn on it
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// A tiny random number generator for laying out the course (not for teaching).
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The camera's three pointing directions, given where it is looking.
function cameraBasis(yaw, pitch) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const F = { x: Math.sin(yaw) * cp, y: sp, z: -Math.cos(yaw) * cp }; // forward
  const R = { x: Math.cos(yaw), y: 0, z: Math.sin(yaw) };             // right
  // Up is right × forward, so up really points up (this keeps the world the right way round).
  const U = {
    x: R.y * F.z - R.z * F.y,
    y: R.z * F.x - R.x * F.z,
    z: R.x * F.y - R.y * F.x,
  };
  return { F, R, U };
}

// Mix a base colour toward the sky, the further away it is (simple distance fog).
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [120, 140, 190];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ----- SHOP DATA: playable ninjas and weapons on their backs -----
// All characters are original (house rule: never copy movie, game or TV characters).
const CHARACTERS = [
  { id: "shadow", name: "Shadow", price: 0, suit: "#22222a", accent: "#d62828", band: "#e63946", emblem: "#e63946" },
  { id: "ember",  name: "Ember",  price: 60,  suit: "#4a1620", accent: "#f4a261", band: "#f77f00", emblem: "#f4a261" },
  { id: "frost",  name: "Frost",  price: 100, suit: "#16324a", accent: "#7fd8ff", band: "#4cc9f0", emblem: "#a8e6ff" },
  { id: "storm",  name: "Storm",  price: 140, suit: "#1d2233", accent: "#ffe066", band: "#ffd60a", emblem: "#ffd60a" },
  { id: "moss",   name: "Moss",   price: 190, suit: "#1c3018", accent: "#a5d6a7", band: "#6fbf43", emblem: "#a5d6a7" },
  { id: "moon",   name: "Moon",   price: 260, suit: "#3a3a44", accent: "#f1f3f5", band: "#e9ecef", emblem: "#ffffff" },
  { id: "kitsune", name: "Kitsune", price: 340, suit: "#3b2a1a", accent: "#f4a261", band: "#ef476f", emblem: "#ffd166", mark: "fox" },
  { id: "tengu",  name: "Tengu",  price: 440, suit: "#1f1a2e", accent: "#9d4edd", band: "#f77f00", emblem: "#e9c46a", mark: "wing" },
  { id: "oni",    name: "Oni",    price: 540, suit: "#33121f", accent: "#d90429", band: "#ffd60a", emblem: "#c1121f", mark: "horns" },
  { id: "ronin",  name: "Ronin",  price: 640, suit: "#1c1c22", accent: "#adb5bd", band: "#f77f00", emblem: "#fefae0", mark: "mon" },
];

const WEAPONS = [
  { id: "none",      name: "Bare hands",       price: 0,   kind: "none",      icon: "🥋" },
  { id: "shuriken",  name: "Ninja star",       price: 30,  kind: "shuriken",  icon: "✴️" },
  { id: "katana-1",  name: "One katana",       price: 80,  kind: "katana",    count: 1, icon: "🗡️" },
  { id: "katana-2",  name: "Two katanas",      price: 140, kind: "katana",    count: 2, icon: "🗡️🗡️" },
  { id: "katana-3",  name: "Three katanas",    price: 200, kind: "katana",    count: 3, icon: "🗡️🗡️🗡️" },
  { id: "nunchucks", name: "Nunchucks",        price: 90,  kind: "nunchucks", icon: "⛓️" },
  { id: "staff",     name: "Bō staff",         price: 120, kind: "staff",     icon: "🥢" },
];
const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));
const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

// ----- AREAS: the hill climbs through themed zones, not just plain platforms -----
// Each has a platform colour, a prop to draw, and how likely spikes appear.
const ZONES = [
  { t: 0.00, name: "Forest", plat: [104, 160, 98],  dark: [70, 116, 66],  prop: "tree",    hazard: 0.12 },
  { t: 0.28, name: "Cliff",  plat: [158, 126, 100], dark: [114, 90, 72],  prop: "crystal", hazard: 0.26 },
  { t: 0.55, name: "Ember",  plat: [200, 94, 54],   dark: [128, 52, 30],  prop: "ember",   hazard: 0.36 },
  { t: 0.80, name: "Peak",   plat: [150, 198, 214], dark: [92, 132, 160], prop: "snow",    hazard: 0.2 },
];
// The one that applies at progress t (0..1 up the hill).
function zoneAt(t) {
  let z = ZONES[0];
  for (const zone of ZONES) if (t >= zone.t) z = zone;
  return z;
}

// ----- The game style -----
export default {
  schemaVersion: 1,
  id: "parcore-master",
  title: "Parcore Master",
  widgets: ["multiple-choice", "number-entry", "fraction-bar"], // every game must support all three

  /**
   * The play page calls this once, after the engine has started a round.
   * @param {{ engine: any, world: any, widgets: Record<string, any>, root: HTMLElement }} parts
   */
  start({ engine, world, widgets, root }) {
    // ----- 1. Build the screen -----
    root.innerHTML = `
      <style>
        .pm { position: fixed; inset: 0; overflow: hidden; font-family: system-ui, sans-serif;
              color: var(--fg-text); background: var(--fg-background); touch-action: none; user-select: none; }
        canvas#pmc { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
        .pm-hud { position: absolute; top: 12px; left: 12px; right: 12px; display: flex; gap: 10px;
                  align-items: flex-start; pointer-events: none; }
        .pm-hud .l { flex: 1; display: grid; gap: 8px; }
        .pm-hud .r { display: flex; gap: 8px; pointer-events: auto; }
        .pm-pill { background: rgb(0 0 0 / .45); border-radius: 12px; padding: 8px 14px; font-size: 18px; line-height: 1.35; }
        .pm-pill b { font-size: 22px; }
        .pm-btn { font: inherit; font-size: 18px; min-height: 48px; min-width: 48px; padding: 6px 16px;
                  border-radius: 12px; border: 0; background: var(--fg-accent); color: #fff; cursor: pointer; }
        .pm-btn:focus-visible { outline: 4px solid #ffb300; outline-offset: 2px; }
        .pm-bubble { position: absolute; left: 14px; bottom: 104px; max-width: 46%; background: #fff; color: #111;
                     border-radius: 16px; padding: 10px 14px; font-size: 20px; line-height: 1.4; pointer-events: none; }
        .pm-name { font-weight: 700; }
        .pm-overlay { position: absolute; inset: 0; display: grid; place-content: center; gap: 16px;
                      text-align: center; padding: 20px; box-sizing: border-box; background: rgb(10 14 30 / .74); }
        .pm-overlay[hidden] { display: none; }
        #pm-shop { place-content: start center; overflow-y: auto; padding: 20px 16px 48px; }
        .pm-title { font-size: 44px; margin: 0; }
        .pm-sub { font-size: 20px; max-width: 560px; margin: 0 auto; line-height: 1.55; }
        .pm-slot { background: rgb(0 0 0 / .35); border-radius: 16px; padding: 16px; min-width: 320px; min-height: 200px; }
        .pm-touch { position: absolute; bottom: 16px; background: rgb(255 255 255 / .06);
                    border: 2px solid rgb(255 255 255 / .25); border-radius: 50%; }
        .pm-joy { left: 16px; width: 100px; height: 100px; }
        .pm-look { right: 104px; width: min(44%, 420px); height: 92px; border-radius: 18px; }
        .pm-jump { right: 16px; width: 76px; height: 76px; font-size: 30px; color: #fff; background: var(--fg-accent); border: 0; }
        .pm-joy[hidden], .pm-look[hidden], .pm-jump[hidden] { display: none; }
        .pm-tokens { background: rgb(0 0 0 / .45); border-radius: 12px; padding: 6px 12px; font-size: 18px;
                     display: inline-flex; align-items: center; gap: 6px; }
        .pm-toast { position: absolute; left: 50%; bottom: 130px; transform: translateX(-50%);
                    background: var(--fg-accent); color: #141e30; font-weight: 700; font-size: 22px;
                    border-radius: 14px; padding: 8px 18px; pointer-events: none; }
        .pm-toast[hidden] { display: none; }
        .pm-shop-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; max-width: 720px; }
        .pm-shop-grid button { font: inherit; font-size: 18px; min-height: 92px; padding: 10px; border-radius: 14px; cursor: pointer;
                               border: 2px solid rgb(255 255 255 / .35); background: rgb(255 255 255 / .08); color: var(--fg-text); }
        .pm-shop-grid button.pm-owned { border-color: var(--fg-accent); }
        .pm-shop-grid button.pm-equipped { background: var(--fg-accent); color: #141e30; font-weight: 700; }
        .pm-shop-grid button:focus-visible { outline: 4px solid #ffb300; outline-offset: 2px; }
        .pm-shop-head { font-size: 16px; letter-spacing: 1px; opacity: .8; margin: 4px 0 0; }
        .pm-ninja-badge { width: 46px; height: 54px; margin: 0 auto 6px; border-radius: 10px; position: relative;
                          box-shadow: inset 0 0 0 2px rgb(255 255 255 / .25); }
        .pm-ninja-badge::after { content: ""; position: absolute; left: 0; right: 0; top: 8px; height: 7px;
                                 background: var(--nb-band, #fff); border-radius: 3px; }
        .pm-shop p { margin: 4px 0; }
        #pm-flash { position: absolute; inset: 0; background: #ff3b30; pointer-events: none;
                    opacity: 0; transition: opacity .4s; z-index: 5; }
        .pm-alt { display: flex; align-items: center; gap: 8px; }
        .pm-alt-bar { flex: 1; height: 10px; min-width: 90px; background: rgb(255 255 255 / .25);
                      border-radius: 6px; overflow: hidden; }
        #pm-alt-fill { display: block; height: 100%; width: 0; background: var(--fg-accent);
                       border-radius: 6px; transition: width .3s; }
      </style>
      <div class="pm">
        <canvas id="pmc"></canvas>
        <div class="pm-hud">
          <div class="l">
            <div class="pm-pill">Zone <b id="pm-zone">1</b> · Platform <b id="pm-count">0</b>/<span id="pm-per">10</span></div>
            <div class="pm-pill">Best zone: <b id="pm-best">1</b> · Summits: <b id="pm-wins">0</b></div>
            <div class="pm-pill pm-alt" id="pm-alt" role="progressbar" aria-label="Altitude 0 percent to the summit">
              ⛰️ <span class="pm-alt-bar"><span id="pm-alt-fill"></span></span>
            </div>
          </div>
          <div class="r">
            <button class="pm-btn" id="pm-shop-btn" aria-label="Ninja shop">🛒</button>
            <button class="pm-btn" id="pm-mute" aria-label="Mute sound">🔊</button>
            <button class="pm-btn" id="pm-pause" aria-label="Pause">⏸</button>
          </div>
        </div>
        <div class="pm-hud">
          <span class="pm-tokens">🪙 <b id="pm-tokens">0</b></span>
        </div>
        <div class="pm-toast" id="pm-toast" hidden></div>
        <div class="pm-bubble" hidden><span class="pm-name"></span><span class="pm-text"></span></div>

        <div class="pm-overlay" id="pm-title">
          <h1 class="pm-title" style="font-size:30px">⛰️ Parcore Mountain</h1>
          <p class="pm-sub">No lobby, no waiting — tap Begin and you're running up the hill. Reach the summit flag,
            dodge the red spikes, and wall-jump up the towers.</p>
          <p class="pm-sub" style="font-size:18px">Arrows: move · Mouse: look · Space: jump · Jump into a wall to wall-jump</p>
          <button class="pm-btn" id="pm-start" style="font-size:26px">▶ Begin</button>
        </div>

        <div id="pm-flash" aria-hidden="true"></div>

        <div class="pm-overlay" id="pm-paused" hidden>
          <p class="pm-title">Paused</p>
          <p class="pm-sub">Take a breath. The platforms will still be here.</p>
          <button class="pm-btn" id="pm-resume">Keep playing</button>
        </div>

        <div class="pm-overlay" id="pm-gate" hidden>
          <p class="pm-title" id="pm-gate-title">Level complete!</p>
          <div class="pm-slot" id="pm-slot"></div>
          <p><button class="pm-btn" id="pm-next" hidden>Next</button></p>
        </div>

        <div class="pm-overlay" id="pm-end" hidden>
          <p class="pm-title" id="pm-end-title">Well played!</p>
          <div id="pm-end-report" class="pm-sub"></div>
          <button class="pm-btn" id="pm-again" style="font-size:22px">Play again</button>
        </div>

        <div class="pm-overlay" id="pm-shop" hidden>
          <p class="pm-title" style="font-size:32px">🛒 Ninja shop</p>
          <p class="pm-sub" style="max-width:none">🪙 <b id="pm-shop-tokens">0</b> tokens · answer questions right to earn more</p>
          <p class="pm-shop-head">NINJAS</p>
          <div class="pm-shop-grid" id="pm-shop-ninjas" style="margin:0 auto"></div>
          <p class="pm-shop-head">WEAPONS (on your back)</p>
          <div class="pm-shop-grid" id="pm-shop-weapons" style="margin:0 auto"></div>
          <p class="pm-sub" id="pm-shop-msg" aria-live="polite" style="min-height:1.6em;max-width:none"></p>
          <button class="pm-btn" id="pm-shop-close">Back to the game</button>
        </div>

        <div class="pm-touch pm-joy" id="pm-joy" hidden></div>
        <div class="pm-touch pm-look" id="pm-look" hidden></div>
        <button class="pm-btn pm-touch pm-jump" id="pm-jump" hidden>↑</button>
      </div>`;

    // Colours the widgets and the game read (see widgets/parts/theme.js).
    root.style.setProperty("--fg-background", world.palette.background);
    root.style.setProperty("--fg-text", world.palette.text);
    root.style.setProperty("--fg-accent", world.palette.accent);

    const $ = (id) => document.getElementById(id);
    const canvas = $("pmc");
    const ctx = canvas.getContext("2d");
    const bubble = document.querySelector(".pm-bubble");
    const bubbleName = document.querySelector(".pm-name");
    const bubbleText = document.querySelector(".pm-text");

    // The character who cheers the player on (from the world file).
    const guide = world.characters.find((c) => c.role === "guide") ?? world.characters[0];
    if (guide) bubbleName.textContent = `${guide.name}: `;
    /** Say a random line of the given kind, from the world. */
    function say(kind) {
      const lines = world.lines[kind] ?? world.lines.correct;
      bubbleText.textContent = lines[Math.floor(Math.random() * lines.length)];
      bubble.hidden = false;
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => { bubble.hidden = true; }, 2600);
    }
    let sayTimer = 0;

    // ----- 2. STATE: everything that changes while playing -----
    const state = {
      mode: "title",          // title | playing | paused | gate | shop | end
      yaw: Math.PI,           // face down the course (+Z)
      pitch: 0,
      x: 0, y: 0, z: 0,       // feet position
      vy: 0,
      grounded: true,
      onPlatform: 0,
      lastSafe: 0,
      nextTarget: 1,
      cleared: 0,
      gameLevel: 1,
      bestLevel: 1,
      platforms: [],
      particles: [],
      shake: 0,
      squash: 0,              // landing squash-and-stretch (0..1)
      moveF: 0, moveR: 0,     // movement input from keyboard or joystick
      kickX: 0, kickZ: 0,     // horizontal kick from a wall jump (decays)
      jumpBuffer: 0,          // how long a jump press stays "remembered"
      coyote: 0,              // how long jumping still works after leaving an edge
      wallSlide: 0,           // 1 while sliding down a wall (for the ninja pose)
      lastHurt: 0,            // timestamp of the last time spikes hurt (brief protection)
      wins: 0,                // times the player reached the summit
      summitIndex: 0,
      summitTop: 0,
      bob: 0,
      raf: 0,
      last: performance.now(),
      tokens: 0,              // shop money earned by answering questions
      character: "shadow",    // the ninja the player sees (equipped)
      weapon: "none",         // the weapon on their back (equipped)
      ownedCharacters: ["shadow"],
      ownedWeapons: ["none"],
    };
    const rng = mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0);

    // ----- 8. AUDIO (generated sound effects, Web Audio API) -----
    let muted = false;
    let actx = null, master = null;
    function ensureAudio() {
      if (actx) return;
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        master = actx.createGain();
        master.gain.value = muted ? 0 : 0.5;
        master.connect(actx.destination);
      } catch { /* no audio: the game still works */ }
    }
    function tone(freq, dur, type = "sine", vol = 0.3, slide = null) {
      if (!actx || !master) return;
      const t = actx.currentTime;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur);
    }
    const playJump = () => tone(220, 0.15, "triangle", 0.22, 480);
    const playLand = () => tone(120, 0.12, "sine", 0.28, 70);
    const playCorrect = () => { tone(660, 0.12, "triangle", 0.25); setTimeout(() => tone(880, 0.16, "triangle", 0.25), 110); };
    const playWrong = () => tone(200, 0.3, "sawtooth", 0.16, 140);
    const playLevelUp = () => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.14, "triangle", 0.22), i * 110)); };
    const playMastered = () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, "triangle", 0.22), i * 120)); };
    function setMuted(m) {
      muted = m;
      if (master) master.gain.value = muted ? 0 : 0.5;
      $("pm-mute").textContent = muted ? "🔇" : "🔊";
      saveGame();
    }

    // ----- 9. STORAGE (settings, tokens and shop; try/catch so embedded frames still play) -----
    const SAVE_KEY = "arcade.parcore-master.v1";
    function validList(list, ids) {
      return Array.isArray(list) ? list.filter((x) => typeof x === "string" && ids.has(x)) : [];
    }
    function loadGame() {
      try {
        const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
        if (typeof data.muted === "boolean") muted = data.muted;
        if (Number.isInteger(data.bestLevel) && data.bestLevel >= 1) state.bestLevel = data.bestLevel;
        if (Number.isInteger(data.tokens) && data.tokens >= 0) state.tokens = data.tokens;
        if (Number.isInteger(data.wins) && data.wins >= 0) state.wins = data.wins;
        const charIds = new Set(CHARACTERS.map((c) => c.id));
        const weapIds = new Set(WEAPONS.map((w) => w.id));
        const chars = validList(data.ownedCharacters, charIds);
        const weaps = validList(data.ownedWeapons, weapIds);
        if (chars.length > 0) state.ownedCharacters = chars;
        if (weaps.length > 0) state.ownedWeapons = weaps;
        if (state.ownedCharacters.includes(data.character)) state.character = data.character;
        if (state.ownedWeapons.includes(data.weapon)) state.weapon = data.weapon;
      } catch { /* saving blocked: play anyway */ }
    }
    function saveGame() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          muted, bestLevel: state.bestLevel, tokens: state.tokens, wins: state.wins,
          character: state.character, weapon: state.weapon,
          ownedCharacters: state.ownedCharacters, ownedWeapons: state.ownedWeapons,
        }));
      } catch { /* ignore */ }
    }

    // ----- 3. SETUP: canvas sizing (high-DPI aware) -----
    function resize() {
      // The canvas fills the browser window (the game container may be 0-tall on some pages,
      // so always measure the window itself).
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas._dpr = dpr;
    }
    window.addEventListener("resize", resize);

    // ----- 5. UPDATE: the hill, falling, landing -----
    // A row of spiky hazard points across a platform's middle.
    function buildSpikeRow() {
      const n = 4 + Math.floor(rng() * 2);
      const xs = [];
      const start = -((n - 1) / 2) * 1.25;
      for (let k = 0; k < n; k++) xs.push(start + k * 1.25);
      return { xs, z: (rng() - 0.5) * 1.4 };
    }
    // Is the player standing on a spike that hurts them?
    function hitSpike(p, x, z) {
      if (!p || !p.spikes) return false;
      if (Math.abs(z - p.cz - p.spikes.z) > 0.45) return false;
      for (const sx of p.spikes.xs) if (Math.abs(x - (p.cx + sx)) < 0.45) return true;
      return false;
    }
    // One great hill: platforms climb, gaps grow, towers need wall-jumps, and a
    // summit platform at the top is the goal. Question gates appear every so often.
    function buildHill() {
      const { hillLength, towerEvery, towerMin, towerMax, gatesEvery } = CONFIG.hills;
      const plats = [{ i: 0, cx: 0, top: 0, cz: 0, w: CONFIG.startW, d: CONFIG.startD, h: CONFIG.platH }];
      let px = 0, pz = 0, pTop = 0;
      const v = CONFIG.jumpSpeed, g = CONFIG.gravity, speed = CONFIG.moveSpeed;
      for (let i = 1; i <= hillLength; i++) {
        const t = i / hillLength; // 0..1 up the hill
        const prevTop = pTop;
        // Mostly climb, with an occasional small drop for variety.
        const rise = rng() < 0.72 ? rng() * CONFIG.riseMax * (0.6 + t * 0.8) : -rng() * 0.9;
        pTop = Math.max(0, pTop + rise);
        // Tall towers need wall-jumps: close in front, straight ahead, very tall.
        const isTower = (i % towerEvery === 0) && i < hillLength;
        const h = isTower ? lerp(towerMin, towerMax, rng()) : CONFIG.platH;
        if (isTower) pTop = pTop + h - 1.4; // the tower's top rises h-1.4 above the ground
        const riseNeeded = pTop - prevTop; // what this jump must climb
        const sideOff = isTower ? 0 : (rng() - 0.5) * 2 * CONFIG.sideBase * (1 + t);
        const wantGap = isTower
          ? 1.7 + rng() * 0.9
          : CONFIG.gapBase * (1 + t) * (0.8 + rng() * 0.4);
        const air = (v + Math.sqrt(Math.max(0.01, v * v - 2 * g * riseNeeded))) / g;
        const reach = speed * air * 0.9 - Math.abs(sideOff);
        const gapHere = Math.min(Math.max(1.6, reach), wantGap);
        pz += CONFIG.platD + gapHere;
        px += sideOff;
        const zone = zoneAt(t);
        const spikes = (rng() < zone.hazard * (isTower ? 0.5 : 1)) ? buildSpikeRow() : null;
        plats.push({ i, cx: px, top: pTop, cz: pz, w: CONFIG.platW, d: CONFIG.platD, h,
                     col: zone.plat, zoneName: zone.name, prop: rng() < 0.5 ? zone.prop : null, spikes });
      }
      // The summit: the whole point of the climb.
      const summitTop = Math.max(...plats.map((p) => p.top)) + 3.2 + rng() * 1.4;
      pz += CONFIG.platD + 3.4;
      const summit = { i: hillLength + 1, cx: 0, top: summitTop, cz: pz, w: CONFIG.startW * 0.8, d: CONFIG.startD * 0.8, h: 2.2, summit: true };
      plats.push(summit);
      state.platforms = plats;
      state.nextTarget = 1;
      state.cleared = 0;
      state.onPlatform = 0;
      state.lastSafe = 0;
      state.x = 0; state.y = 0; state.z = 0; state.vy = 0; state.grounded = true;
      state.summitIndex = summit.i;
      state.summitTop = summitTop;
      $("pm-zone").textContent = "1";
      $("pm-per").textContent = gatesEvery;
      $("pm-best").textContent = Math.max(state.bestLevel, state.gameLevel);
      updateHud();
    }
    function updateHud() {
      const s = state;
      const g = CONFIG.hills.gatesEvery;
      $("pm-count").textContent = Math.min(s.cleared, g);
      $("pm-zone").textContent = Math.min(Math.floor(s.cleared / g) + 1, CONFIG.hills.hillLength / g + 1);
      const currentTop = s.platforms[s.onPlatform >= 0 ? s.onPlatform : s.lastSafe]?.top ?? 0;
      const pct = s.summitTop > 0 ? clamp(Math.round((currentTop / s.summitTop) * 100), 0, 100) : 0;
      $("pm-alt-fill").style.width = `${pct}%`;
      $("pm-alt").setAttribute("aria-label", `Altitude ${pct} percent to the summit`);
    }

    function respawn() {
      const p = state.platforms[state.lastSafe] ?? state.platforms[0];
      state.x = p.cx; state.z = p.cz; state.y = p.top;
      state.vy = 0; state.grounded = true; state.onPlatform = p.i;
      bump(0.18);
      say("wrongGentle");
    }

    function puff(x, y, z, color, n = 10) {
      for (let k = 0; k < n && state.particles.length < CONFIG.maxParticles; k++) {
        state.particles.push({
          x, y, z,
          vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2 + 1, vz: (Math.random() - 0.5) * 3,
          life: 1, max: 0.5 + Math.random() * 0.4, color,
        });
      }
    }
    function updateParticles(dt) {
      const ps = state.particles;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.life -= dt / p.max;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 6 * dt;
        if (p.life <= 0) ps.splice(i, 1);
      }
    }
    function bump(amount) { state.shake = Math.min(CONFIG.shakeMax, state.shake + amount); }

    // Is the player's feet within a platform's bounds (with a little forgiveness)?
    function onPlatformBounds(p, x, z) {
      return x >= p.cx - p.w / 2 - CONFIG.landPad && x <= p.cx + p.w / 2 + CONFIG.landPad &&
             z >= p.cz - p.d / 2 - CONFIG.landPad && z <= p.cz + p.d / 2 + CONFIG.landPad;
    }

    function updatePlayer(dt) {
      const s = state;
      const fhx = Math.sin(s.yaw), fhz = -Math.cos(s.yaw);
      const rx = Math.cos(s.yaw), rz = Math.sin(s.yaw);
      let dx = fhx * s.moveF + rx * s.moveR;
      let dz = fhz * s.moveF + rz * s.moveR;
      const len = Math.hypot(dx, dz);
      if (len > 1) { dx /= len; dz /= len; }
      s.x += (dx * CONFIG.moveSpeed + s.kickX) * dt;
      s.z += (dz * CONFIG.moveSpeed + s.kickZ) * dt;
      // The wall-jump kick fades away.
      s.kickX *= Math.max(0, 1 - dt * 3.2);
      s.kickZ *= Math.max(0, 1 - dt * 3.2);

      if (s.grounded && (s.moveF !== 0 || s.moveR !== 0)) s.bob += dt * 11;
      else s.bob += dt * 2;

      // ---- Wall contact: touching the side of a platform while below its top ----
      let wall = null, wallDx = 0, wallDz = 0;
      if (!s.grounded) {
        for (const p of s.platforms) {
          const nx = clamp(s.x, p.cx - p.w / 2, p.cx + p.w / 2);
          const nz = clamp(s.z, p.cz - p.d / 2, p.cz + p.d / 2);
          const dwx = s.x - nx, dwz = s.z - nz;
          const d = Math.hypot(dwx, dwz);
          if (d < CONFIG.wallReach && s.y < p.top - 0.35) {
            const dl = d || 1;
            wall = p; wallDx = dwx / dl; wallDz = dwz / dl;
            break;
          }
        }
      }

      // ---- Jump: normal, coyote, or a wall jump off the wall ----
      if (s.jumpBuffer > 0) s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
      if (s.coyote > 0) s.coyote = Math.max(0, s.coyote - dt);
      if (s.jumpBuffer > 0 && (s.grounded || s.coyote > 0 || wall)) {
        s.jumpBuffer = 0;
        if (wall) {
          // Wall jump: kick off and up, away from the wall.
          s.vy = CONFIG.wallJumpV;
          s.coyote = 0;
          s.kickX += wallDx * CONFIG.wallJumpPush;
          s.kickZ += wallDz * CONFIG.wallJumpPush;
          s.wallSlide = 0;
          playJump();
          puff(s.x, s.y + 0.5, s.z, "rgba(255,255,255,0.4)", 6);
        } else {
          s.vy = CONFIG.jumpSpeed;
          s.coyote = 0;
          playJump();
          const p = s.platforms[s.onPlatform >= 0 ? s.onPlatform : 0] ?? s.platforms[0];
          puff(p.cx, p.top + 0.1, p.cz, "rgba(255,255,255,0.5)", 6);
        }
      }

      // ---- Slide slowly down a wall instead of dropping like a stone ----
      if (wall && s.vy < 0) {
        s.vy = Math.max(s.vy, -CONFIG.wallSlide);
        s.wallSlide = 1;
      } else {
        s.wallSlide = Math.max(0, s.wallSlide - dt * 10);
      }

      // ---- Gravity ----
      const prevY = s.y;
      s.vy -= CONFIG.gravity * dt;
      s.y += s.vy * dt;

      // ---- Land: catch crossings and late arrivals, but never suck you up a tall wall ----
      if (!s.grounded) {
        let landedOn = -1;
        for (const p of s.platforms) {
          if (onPlatformBounds(p, s.x, s.z)) {
            const crossing = prevY >= p.top - 0.2 && s.y <= p.top;
            const nearTop = s.y <= p.top && s.y >= p.top - CONFIG.landTolerance;
            if (crossing || nearTop) { landedOn = p.i; break; }
          }
        }
        if (landedOn >= 0) {
          const p = s.platforms[landedOn];
          s.y = p.top; s.vy = 0; s.grounded = true; s.onPlatform = landedOn;
          s.coyote = 0;
          playLand(); bump(0.06); s.squash = 1;
          puff(p.cx, p.top + 0.1, p.cz, "rgba(255,255,255,0.5)", 8);
          onLand(landedOn);
        } else {
          // Solid-body push-out: if we are inside a platform's body (deep below its top),
          // push us out to the nearest face instead of clipping through the block.
          for (const p of s.platforms) {
            const insideTrue = s.x > p.cx - p.w / 2 && s.x < p.cx + p.w / 2 &&
                               s.z > p.cz - p.d / 2 && s.z < p.cz + p.d / 2;
            const bodyBottom = p.top - (p.h ?? CONFIG.platH);
            if (insideTrue && s.y < p.top - CONFIG.landTolerance && s.y > bodyBottom) {
              const left = s.x - (p.cx - p.w / 2);
              const right = (p.cx + p.w / 2) - s.x;
              const near = s.z - (p.cz - p.d / 2);
              const far = (p.cz + p.d / 2) - s.z;
              const min = Math.min(left, right, near, far);
              if (min === left) s.x = p.cx - p.w / 2 - 0.05;
              else if (min === right) s.x = p.cx + p.w / 2 + 0.05;
              else if (min === near) s.z = p.cz - p.d / 2 - 0.05;
              else s.z = p.cz + p.d / 2 + 0.05;
              if (s.vy < 0) s.vy = Math.max(s.vy, -CONFIG.wallSlide); // stay on the wall
              break;
            }
          }
          const safe = s.platforms[s.lastSafe] ?? s.platforms[0];
          if (s.y < safe.top - CONFIG.fallRespawn) respawn();
        }
      } else {
        // Standing: keep the feet glued to the surface, and watch for walking off.
        const p = s.platforms[s.onPlatform];
        if (p) {
          s.y = p.top;
          s.vy = 0;
          if (hitSpike(p, s.x, s.z)) hurt();
          if (!onPlatformBounds(p, s.x, s.z)) {
            s.grounded = false;
            s.coyote = CONFIG.coyoteTime; // a last chance to jump from the edge
            s.onPlatform = -1;
          }
        }
      }
    }

    let flashTimer = 0;
    // Spikes knocked you back: a red flash, then pop back to your last safe platform.
    function hurt() {
      const s = state;
      const now = Date.now();
      if (now - s.lastHurt < 500) return; // a moment of protection after being hurt
      s.lastHurt = now;
      const flash = $("pm-flash");
      flash.style.opacity = "0.65";
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => { flash.style.opacity = "0"; }, 200);
      playWrong();
      bump(0.3);
      respawn();
    }

    function onLand(i) {
      const s = state;
      if (i > s.cleared) s.lastSafe = i;
      if (i >= s.nextTarget) {
        const gained = i - s.nextTarget + 1;
        s.cleared += gained;
        s.nextTarget = i + 1;
        s.lastSafe = i;
        updateHud();
        if (i === s.summitIndex) { win(); return; }
        const g = CONFIG.hills.gatesEvery;
        if (s.cleared % g === 0 && s.cleared < CONFIG.hills.hillLength) openGate();
      }
    }

    function win() {
      const s = state;
      s.wins += 1;
      s.cleared = CONFIG.hills.hillLength;
      s.nextTarget = s.summitIndex + 1;
      updateHud();
      s.mode = "end";
      widget?.destroy(); widget = null;
      $("pm-gate").hidden = true;
      $("pm-paused").hidden = true;
      s.tokens += CONFIG.summitBonus;
      if (s.gameLevel > s.bestLevel) s.bestLevel = s.gameLevel;
      $("pm-wins").textContent = s.wins;
      updateTokenHud(); saveGame();
      toast(`+${CONFIG.summitBonus} 🪙 summit bonus!`);
      playMastered();
      const report = $("pm-end-report");
      report.replaceChildren();
      for (const text of [
        "🏔️ You climbed the whole hill!",
        `Summits reached: ${s.wins}`,
        `Height climbed: ${Math.floor(s.summitTop)} units`,
        `Tokens: 🪙 ${s.tokens}`,
      ]) {
        const p = document.createElement("p");
        p.textContent = text;
        report.append(p);
      }
      $("pm-end-title").textContent = "Summit reached! 🏔️";
      $("pm-end").hidden = false;
      $("pm-again").focus();
      say("mastered");
    }

    // ----- 6. RENDER: draw the 3D world with a painter's algorithm -----
    const bgRGB = hexToRgb(world.palette.background);
    const platRGB = hexToRgb(world.palette.primary);   // reached platforms
    const goalRGB = hexToRgb(world.palette.accent);    // the glowing next platform
    // A warm red-sky horizon, like embers at sunset.
    const horizonRGB = [
      bgRGB[0] * 0.55 + goalRGB[0] * 0.45,
      bgRGB[1] * 0.55 + goalRGB[1] * 0.45,
      bgRGB[2] * 0.55 + goalRGB[2] * 0.45,
    ];
    // Drifting embers floating up in the red sky.
    const embers = [];
    for (let i = 0; i < 30; i++) embers.push({ x: Math.random(), y: Math.random(), speed: 0.015 + Math.random() * 0.05, r: 0.8 + Math.random() * 1.8, seed: Math.random() * 100 });

    // A few distant city-block boxes for atmosphere (original, drawn in code).
    const cityBlocks = [];
    for (let i = 0; i < 26; i++) {
      const a = rng() * TAU;
      const dist = 60 + rng() * 200;
      cityBlocks.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, w: 8 + rng() * 18, h: 10 + rng() * 45, d: 8 + rng() * 18, shade: 0.55 + rng() * 0.25 });
    }
    // A calm night sky: a few static stars.
    const stars = [];
    for (let i = 0; i < 60; i++) stars.push({ x: Math.random(), y: Math.random() * 0.5, r: 0.6 + Math.random() * 1.2 });

    function shade(rgb, f) {
      return [Math.min(255, Math.round(rgb[0] * f)), Math.min(255, Math.round(rgb[1] * f)), Math.min(255, Math.round(rgb[2] * f))];
    }

    // World point -> screen, given the camera. Returns null if it's behind us.
    function project(p, cam, basis, out) {
      const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z;
      const xl = dx * basis.R.x + dy * basis.R.y + dz * basis.R.z;
      const yl = dx * basis.U.x + dy * basis.U.y + dz * basis.U.z;
      const zl = dx * basis.F.x + dy * basis.F.y + dz * basis.F.z;
      if (zl < CONFIG.near) return null;
      const focal = (canvas.height / 2) / Math.tan(CONFIG.fov / 2);
      out.x = canvas.width / 2 + (xl * focal) / zl;
      out.y = canvas.height / 2 - (yl * focal) / zl;
      out.zl = zl;
      out.dist = Math.hypot(dx, dy, dz);
      return out;
    }

    function drawFace(points, rgb, alpha) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
      ctx.fill();
    }

    // Add a box's six faces to the face list, shaded by which way each points, with distance fog.
    // Corners behind the camera are clamped to the near plane so the face keeps drawing
    // (the ground under your feet extends behind you — dropping it would leave a hole).
    function addBoxFaces(box, rgb, cam, basis, faces, alphaMax, bright) {
      const { x, y, z, w, h, d } = box;
      const x1 = x + w, y1 = y + h, z1 = z + d;
      const focal = (canvas.height / 2) / Math.tan(CONFIG.fov / 2);
      const defs = [
        { pts: [[x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]], f: 1.0 },
        { pts: [[x, y, z], [x1, y, z], [x1, y, z1], [x, y, z1]], f: 0.32 },
        { pts: [[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], f: 0.6 },
        { pts: [[x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z]], f: 0.5 },
        { pts: [[x1, y, z], [x1, y, z1], [x1, y1, z1], [x1, y1, z]], f: 0.55 },
        { pts: [[x, y, z], [x, y, z1], [x, y1, z1], [x, y1, z]], f: 0.45 },
      ];
      for (const def of defs) {
        const proj = [];
        let inFront = 0, depth = 0;
        for (const [px, py, pz] of def.pts) {
          const r = project({ x: px, y: py, z: pz }, cam, basis, {});
          if (r) {
            inFront += 1;
            proj.push(r);
            depth += r.dist;
            continue;
          }
          // Behind the camera: clamp to the near plane and project anyway.
          const dx = px - cam.x, dy = py - cam.y, dz = pz - cam.z;
          const xl = dx * basis.R.x + dy * basis.R.y + dz * basis.R.z;
          const yl = dx * basis.U.x + dy * basis.U.y + dz * basis.U.z;
          const zl = CONFIG.near;
          proj.push({ x: canvas.width / 2 + (xl * focal) / zl, y: canvas.height / 2 - (yl * focal) / zl, zl, dist: Math.hypot(dx, dy, dz) });
          depth += Math.hypot(dx, dy, dz);
        }
        if (inFront === 0) continue; // completely behind the camera: skip
        depth /= 4;
        const fog = clamp(1 - (depth - 60) / (CONFIG.far - 60), 0.18, alphaMax);
        faces.push({ pts: proj, rgb: shade(rgb, def.f * bright), alpha: fog, dist: depth });
      }
    }

    // Spiky hazards, drawn as little red blades poking up from a platform.
    function drawSpikes(cam, basis, focal, dpr) {
      for (const p of state.platforms) {
        if (!p.spikes) continue;
        for (const sx of p.spikes.xs) {
          const sp = project({ x: p.cx + sx, y: p.top + 0.05, z: p.cz + p.spikes.z }, cam, basis, {});
          if (!sp) continue;
          const su = (focal * 0.5) / sp.zl * dpr;
          ctx.fillStyle = "#c1121f";
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - su);
          ctx.lineTo(sp.x - su * 0.42, sp.y + su * 0.45);
          ctx.lineTo(sp.x + su * 0.42, sp.y + su * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - su * 0.55, su * 0.12, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Area props: trees, crystals, ember rocks, snow caps (drawn as simple billboards).
    function drawProps(cam, basis, focal, dpr, time) {
      const s = state;
      for (const p of s.platforms) {
        if (!p.prop || p.i === 0) continue;
        const ox = (p.w / 2 - 0.7) * (p.i % 2 === 0 ? 1 : -1);
        const oz = -(p.d / 2 - 0.7);
        const pr = project({ x: p.cx + ox, y: p.top, z: p.cz + oz }, cam, basis, {});
        if (!pr) continue;
        const su = (focal * 1) / pr.zl * dpr;
        const name = p.zoneName;
        if (name === "Forest") {
          ctx.strokeStyle = "#5d3a22";
          ctx.lineWidth = Math.max(1.5, 0.1 * su);
          ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y - su * 0.5); ctx.stroke();
          ctx.fillStyle = "#2f7d3a";
          ctx.beginPath(); ctx.moveTo(pr.x, pr.y - su * 1.7); ctx.lineTo(pr.x - su * 0.65, pr.y - su * 0.4); ctx.lineTo(pr.x + su * 0.65, pr.y - su * 0.4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#3f9c4a";
          ctx.beginPath(); ctx.arc(pr.x, pr.y - su * 1.35, su * 0.34, 0, TAU); ctx.fill();
        } else if (name === "Cliff") {
          const sway = Math.sin(time * 2 + p.i) * 0.05;
          ctx.fillStyle = "#b483d8";
          ctx.beginPath(); ctx.moveTo(pr.x, pr.y - su * 1.3); ctx.lineTo(pr.x - su * 0.5 * (1 + sway), pr.y); ctx.lineTo(pr.x + su * 0.5 * (1 + sway), pr.y); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#e2c4f2";
          ctx.beginPath(); ctx.moveTo(pr.x, pr.y - su * 0.85); ctx.lineTo(pr.x - su * 0.25, pr.y); ctx.lineTo(pr.x + su * 0.25, pr.y); ctx.closePath(); ctx.fill();
        } else if (name === "Ember") {
          ctx.fillStyle = "#7a3218";
          ctx.beginPath(); ctx.arc(pr.x, pr.y - su * 0.55, su * 0.6, 0, TAU); ctx.fill();
          ctx.fillStyle = "#ff6b35";
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 4 + p.i);
          ctx.beginPath(); ctx.arc(pr.x, pr.y - su * 0.55, su * 0.25, 0, TAU); ctx.fill();
          ctx.globalAlpha = 1;
        } else if (name === "Peak") {
          ctx.fillStyle = "#eef6fb";
          ctx.beginPath(); ctx.arc(pr.x, pr.y - su * 0.45, su * 0.62, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(pr.x + su * 0.4, pr.y - su * 0.32, su * 0.5, 0, TAU); ctx.fill();
        }
      }
    }

    function render(time) {
      const s = state;
      const dpr = canvas._dpr || 1;
      const W = canvas.width, H = canvas.height;
      const focal = (H / 2) / Math.tan(CONFIG.fov / 2);

      const shakeX = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 40 * dpr : 0;
      const shakeY = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 40 * dpr : 0;
      // Third-person camera: ride behind and above the ninja, looking at the path ahead.
      // The view turns a little into diagonal strafes and dips when falling, for a lively feel.
      const camYaw = s.yaw + s.moveR * CONFIG.cameraLean;
      const camPitch = (s.pitch - CONFIG.lookDown) - Math.min(0, s.vy) * 0.004;
      const cFx = Math.sin(camYaw), cFz = -Math.cos(camYaw);
      const basis = cameraBasis(camYaw, camPitch);
      const cam = {
        x: s.x - cFx * CONFIG.camDist,
        y: s.y + CONFIG.eyeHeight + CONFIG.camUp + Math.sin(s.bob) * 0.03,
        z: s.z - cFz * CONFIG.camDist,
      };

      // Sky: deep red up top, warm ember glow near the horizon.
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `rgb(${bgRGB[0]},${bgRGB[1]},${bgRGB[2]})`);
      sky.addColorStop(0.55, `rgb(${Math.round(horizonRGB[0])},${Math.round(horizonRGB[1])},${Math.round(horizonRGB[2])})`);
      sky.addColorStop(1, `rgb(${Math.round(goalRGB[0] * 0.8)},${Math.round(goalRGB[1] * 0.6)},${Math.round(goalRGB[2] * 0.45)})`);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // The red sun's soft glow.
      const sunX = W * 0.7, sunY = H * 0.44;
      const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * 0.55);
      sun.addColorStop(0, "rgba(255,120,50,0.5)");
      sun.addColorStop(0.35, "rgba(255,90,40,0.2)");
      sun.addColorStop(1, "rgba(255,90,40,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
      // Stars, then embers drifting up through the red sky.
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (const st of stars) {
        ctx.globalAlpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(time + st.x * 50));
        ctx.fillRect(st.x * W, st.y * H, st.r * dpr, st.r * dpr);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffb26b";
      for (const em of embers) {
        const yy = (em.y - time * em.speed + 1) % 1;
        ctx.globalAlpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 3 + em.seed));
        ctx.beginPath();
        ctx.arc(em.x * W, yy * H, em.r * dpr, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      const faces = [];
      for (const b of cityBlocks) {
        addBoxFaces({ x: b.x - b.w / 2, y: -2 - b.h, z: b.z - b.d / 2, w: b.w, h: b.h, d: b.d }, [58, 26, 42], cam, basis, faces, 1, b.shade);
      }
      for (const p of s.platforms) {
        const isGoal = p.i === s.nextTarget;
        const h = p.h ?? CONFIG.platH;
        const col = isGoal ? goalRGB : (p.col ?? platRGB);
        addBoxFaces({ x: p.cx - p.w / 2, y: p.top - h, z: p.cz - p.d / 2, w: p.w, h, d: p.d },
          col, cam, basis, faces, 1, isGoal ? 1.0 : 0.9);
      }

      faces.sort((a, b) => b.dist - a.dist);
      for (const f of faces) drawFace(f.pts, f.rgb, f.alpha);

      // Zone props and spike hazards on top of the platforms.
      drawProps(cam, basis, focal, dpr, time);
      drawSpikes(cam, basis, focal, dpr);

      // The glowing goal marker above the next platform.
      const g = s.platforms[s.nextTarget];
      if (g) {
        const mp = project({ x: g.cx, y: g.top + 2.4 + Math.sin(time * 2) * 0.25, z: g.cz }, cam, basis, {});
        if (mp) {
          const rr = (focal * 0.5) / mp.zl * dpr;
          const grad = ctx.createRadialGradient(mp.x, mp.y, 0, mp.x, mp.y, rr * 3);
          grad.addColorStop(0, "rgba(255,214,90,0.95)");
          grad.addColorStop(0.4, "rgba(255,180,60,0.4)");
          grad.addColorStop(1, "rgba(255,180,60,0)");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(mp.x, mp.y, rr * 3, 0, TAU); ctx.fill();
          ctx.fillStyle = "#ffe082";
          const ar = rr * 1.6;
          ctx.beginPath();
          ctx.moveTo(mp.x, mp.y - ar * 2);
          ctx.lineTo(mp.x - ar, mp.y - ar * 0.2);
          ctx.lineTo(mp.x + ar, mp.y - ar * 0.2);
          ctx.closePath(); ctx.fill();
        }
      }

      // The summit flag, waving at the very top of the hill.
      const summitPlat = s.platforms[s.summitIndex];
      if (summitPlat) {
        const fp = project({ x: summitPlat.cx, y: summitPlat.top + 3.4, z: summitPlat.cz }, cam, basis, {});
        if (fp) {
          const su = (focal * 1) / fp.zl * dpr;
          const poleH = 3.2 * su;
          ctx.strokeStyle = "#e9e2d2";
          ctx.lineWidth = Math.max(2, 0.12 * su);
          ctx.beginPath(); ctx.moveTo(fp.x, fp.y - poleH); ctx.lineTo(fp.x, fp.y + 0.2 * su); ctx.stroke();
          const fw = Math.sin(time * 4) * 0.16;
          ctx.fillStyle = "#ff6b35";
          ctx.beginPath();
          ctx.moveTo(fp.x, fp.y - poleH);
          ctx.quadraticCurveTo(fp.x + 1.2 * su, fp.y - poleH + 0.3 * su + fw * su, fp.x + 1.7 * su, fp.y - poleH + 0.8 * su - fw * su);
          ctx.quadraticCurveTo(fp.x + 0.9 * su, fp.y - poleH + 0.9 * su, fp.x, fp.y - poleH + 1.15 * su);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Particles as small glowing puffs.
      for (const pt of s.particles) {
        const pr = project({ x: pt.x, y: pt.y, z: pt.z }, cam, basis, {});
        if (!pr) continue;
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, (focal * 0.06) / pr.zl * dpr, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Your ninja, right in the middle of the action.
      drawNinja(cam, basis, focal, dpr, time);
      ctx.restore();
    }

    function update(dt) {
      updatePlayer(dt);
      updateParticles(dt);
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
      if (state.squash > 0) state.squash = Math.max(0, state.squash - dt * 4);
    }

    // A clan mark worn on the back: each ninja has their own (fox, wing, horns or crest).
    function drawMark(x, y, u, char) {
      ctx.save();
      ctx.translate(x * u, -y * u);
      ctx.fillStyle = char.emblem;
      const mark = char.mark;
      if (mark === "fox") {
        ctx.beginPath();
        ctx.moveTo(-0.14, -0.14);
        ctx.lineTo(-0.08, -0.2);
        ctx.lineTo(-0.02, -0.11);
        ctx.lineTo(0.05, -0.2);
        ctx.lineTo(0.14, -0.1);
        ctx.lineTo(0.1, 0.07);
        ctx.quadraticCurveTo(0, 0.14, -0.1, 0.06);
        ctx.closePath();
        ctx.fill();
      } else if (mark === "wing") {
        ctx.beginPath();
        ctx.moveTo(0.02, 0);
        ctx.quadraticCurveTo(0.16, -0.04, 0.02, -0.22);
        ctx.quadraticCurveTo(0.22, -0.14, 0.2, 0.04);
        ctx.quadraticCurveTo(0.12, 0.12, 0, 0.08);
        ctx.closePath();
        ctx.fill();
      } else if (mark === "horns") {
        ctx.beginPath();
        ctx.moveTo(-0.06, 0.02);
        ctx.quadraticCurveTo(-0.13, -0.12, -0.04, -0.22);
        ctx.lineTo(-0.01, 0.02);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0.06, 0.02);
        ctx.quadraticCurveTo(0.13, -0.12, 0.04, -0.22);
        ctx.lineTo(0.01, 0.02);
        ctx.closePath();
        ctx.fill();
      } else if (mark === "mon") {
        ctx.beginPath();
        ctx.arc(0, 0, 0.11, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#101018";
        ctx.fillRect(-0.035, -0.035, 0.07, 0.07);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 0.09, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // ----- The player's ninja, drawn as a billboard that always faces the camera -----
    // We see their back: the suit, the headband tails and whatever weapon they carry.
    function drawNinja(cam, basis, focal, dpr, time) {
      const s = state;
      const char = CHARACTER_BY_ID[s.character] ?? CHARACTERS[0];
      const weapon = WEAPON_BY_ID[s.weapon] ?? WEAPONS[0];
      const feet = project({ x: s.x, y: s.y, z: s.z }, cam, basis, {});
      const chest = project({ x: s.x, y: s.y + 1.05, z: s.z }, cam, basis, {});
      if (!feet || !chest) return;
      const u = Math.max(4, feet.y - chest.y); // pixels per world-unit at this distance
      const fx = feet.x, fy = feet.y;
      const air = !s.grounded;

      // A soft shadow, cast onto whatever platform is below the ninja.
      let gy = s.y;
      for (const p of s.platforms) {
        if (p.top <= s.y + 0.01 && s.x >= p.cx - p.w / 2 && s.x <= p.cx + p.w / 2 &&
            s.z >= p.cz - p.d / 2 && s.z <= p.cz + p.d / 2) gy = p.top;
      }
      const sfeet = project({ x: s.x, y: gy, z: s.z }, cam, basis, {});
      if (sfeet) {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(sfeet.x, sfeet.y, 0.5 * u, 0.14 * u, 0, 0, TAU);
        ctx.fill();
      }

      const swing = s.moveF !== 0 || s.moveR !== 0 ? Math.sin(s.bob) : 0;
      const sq = s.squash || 0;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(1 + sq * 0.18, 1 - sq * 0.24); // squash-and-stretch on landing
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const limb = (pts, w, color) => {
        // A light outline first, so the ninja is easy to spot against the red sky.
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = Math.max(2.5, (w + 0.06) * u);
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * u, -pts[0][1] * u);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * u, -pts[i][1] * u);
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, w * u);
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * u, -pts[0][1] * u);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * u, -pts[i][1] * u);
        ctx.stroke();
      };
      const dot = (x, y, r, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x * u, -y * u, r * u, 0, TAU);
        ctx.fill();
      };
      const hipY = 0.78;
      // Legs (with a knee bend), swinging when they run, tucked when airborne.
      const legA = air ? 0.4 : swing * 0.6;
      const legB = air ? -0.4 : -swing * 0.6;
      limb([[-0.11, 0], [-0.19 + legA * 0.3, 0.45], [-0.11 + legA, hipY]], 0.15, char.suit);
      limb([[0.11, 0], [0.19 - legB * 0.3, 0.45], [0.11 - legB, hipY]], 0.15, char.suit);
      dot(-0.11 + legA, 0.02, 0.07, char.accent);
      dot(0.11 - legB, 0.02, 0.07, char.accent);
      // Torso with a belt.
      limb([[0, hipY], [0, 1.3]], 0.5, char.suit);
      limb([[0, 0.85], [0, 0.93]], 0.52, char.accent);
      // Arms (with elbows), swinging the opposite way; on a wall slide they stretch out.
      const wallRide = s.wallSlide > 0.5;
      const armA = wallRide ? -0.1 : (air ? 0.55 : swing * 0.5);
      const armB = wallRide ? -0.1 : (air ? 0.55 : -swing * 0.5);
      if (wallRide) {
        limb([[0.24, 1.22], [0.44, 1.16], [0.54, 1.0]], 0.13, char.suit);
        limb([[-0.24, 1.22], [-0.44, 1.16], [-0.54, 1.0]], 0.13, char.suit);
        dot(0.54, 0.98, 0.07, char.accent);
        dot(-0.54, 0.98, 0.07, char.accent);
      } else {
        limb([[0.24, 1.22], [0.34 + armA * 0.2, 1.0], [0.3 + armA * 0.4, 0.78]], 0.13, char.suit);
        limb([[-0.24, 1.22], [-0.34 - armB * 0.2, 1.0], [-0.3 - armB * 0.4, 0.78]], 0.13, char.suit);
        dot(0.3 + armA * 0.4, 0.76, 0.07, char.accent);
        dot(-0.3 - armB * 0.4, 0.76, 0.07, char.accent);
      }
      // Clan mark on the back.
      drawMark(0, 1.02, u, char);
      // The head, with a pointed hood on top, then the headband and its tails.
      ctx.fillStyle = char.suit;
      ctx.beginPath();
      ctx.moveTo(0, -1.88 * u);
      ctx.quadraticCurveTo(-0.2 * u, -1.62 * u, -0.24 * u, -1.44 * u);
      ctx.quadraticCurveTo(0, -1.5 * u, 0.24 * u, -1.44 * u);
      ctx.quadraticCurveTo(0.2 * u, -1.62 * u, 0, -1.88 * u);
      ctx.closePath();
      ctx.fill();
      dot(0, 1.6, 0.23, char.suit);
      // Scarf at the neck, with one tail flying out.
      ctx.strokeStyle = char.accent;
      ctx.lineWidth = Math.max(1.5, 0.13 * u);
      ctx.beginPath(); ctx.moveTo(-0.2 * u, -1.42 * u); ctx.lineTo(0.2 * u, -1.42 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.16 * u, -1.44 * u); ctx.quadraticCurveTo(-0.34 * u, -1.3 * u, -0.26 * u, -1.12 * u); ctx.stroke();
      // The headband (a band across the back of the head) and its long flowing tails.
      limb([[-0.2, 1.58], [0.2, 1.58]], 0.1, char.band);
      const wave = Math.sin(time * 6) * 0.06;
      ctx.strokeStyle = char.band;
      ctx.lineWidth = Math.max(1.5, 0.07 * u);
      ctx.beginPath();
      ctx.moveTo(0.13 * u, -1.56 * u);
      ctx.quadraticCurveTo(0.55 * u, -1.5 * u, 0.62 * u, -1.28 * u + wave * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.13 * u, -1.6 * u);
      ctx.quadraticCurveTo(0.5 * u, -1.7 * u, 0.66 * u, -1.5 * u + wave * u);
      ctx.stroke();
      // Weapon strapped on the back.
      drawWeapon(0, 1.05, u, weapon, char);
      ctx.restore();
    }

    // A weapon drawn on the ninja's back (screen space, scaled by u).
    function drawWeapon(wx, wy, u, weapon, char) {
      const k = weapon.kind;
      ctx.save();
      ctx.translate(wx * u, -wy * u);
      if (k === "katana") {
        const n = weapon.count || 1;
        for (let i = 0; i < n; i++) {
          ctx.save();
          ctx.rotate((i - (n - 1) / 2) * 0.32);
          ctx.fillStyle = "#dbe4f0";
          ctx.fillRect(-0.035 * u, -1.35 * u, 0.07 * u, 1.25 * u);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-0.035 * u, -1.35 * u, 0.02 * u, 1.25 * u);
          ctx.fillStyle = "#8a5a2b";
          ctx.fillRect(-0.09 * u, -0.16 * u, 0.18 * u, 0.05 * u);
          ctx.fillStyle = "#2b2b33";
          ctx.fillRect(-0.035 * u, -0.11 * u, 0.07 * u, 0.32 * u);
          ctx.restore();
        }
      } else if (k === "shuriken") {
        ctx.fillStyle = "#c2ccd8";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + Math.PI / 8;
          const r = i % 2 === 0 ? 0.3 : 0.13;
          const px = Math.cos(a) * r * u, py = Math.sin(a) * r * u;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = char.band;
        ctx.beginPath();
        ctx.arc(0, 0, 0.05 * u, 0, TAU);
        ctx.fill();
      } else if (k === "nunchucks") {
        ctx.lineCap = "round";
        ctx.strokeStyle = "#b07a3e";
        ctx.lineWidth = 0.09 * u;
        ctx.beginPath(); ctx.moveTo(-0.16 * u, 0.12 * u); ctx.lineTo(-0.16 * u, -0.3 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.16 * u, 0.12 * u); ctx.lineTo(0.16 * u, -0.3 * u); ctx.stroke();
        ctx.strokeStyle = "#9aa2ad";
        ctx.lineWidth = 0.04 * u;
        ctx.beginPath(); ctx.moveTo(-0.16 * u, 0.12 * u); ctx.lineTo(0.16 * u, 0.12 * u); ctx.stroke();
      } else if (k === "staff") {
        ctx.lineCap = "round";
        ctx.strokeStyle = "#2b2b33";
        ctx.lineWidth = 0.1 * u;
        ctx.beginPath(); ctx.moveTo(0.2 * u, -0.24 * u); ctx.lineTo(0.28 * u, -0.34 * u); ctx.stroke();
        ctx.strokeStyle = "#8a5a2b";
        ctx.lineWidth = 0.1 * u;
        ctx.beginPath(); ctx.moveTo(-0.28 * u, 0.1 * u); ctx.lineTo(0.28 * u, -0.34 * u); ctx.stroke();
      }
      ctx.restore();
    }

    // ----- 4. INPUT: keyboard, mouse look, touch controls -----
    const pressed = new Set();
    function recomputeMove() {
      state.moveF = (pressed.has("ArrowUp") ? 1 : 0) - (pressed.has("ArrowDown") ? 1 : 0);
      state.moveR = (pressed.has("ArrowRight") ? 1 : 0) - (pressed.has("ArrowLeft") ? 1 : 0);
    }
    function onKeyDown(e) {
      ensureAudio();
      const k = e.key;
      if (state.mode === "shop" && (k === "Escape" || k === "p" || k === "P")) { closeShop(); return; }
      if (state.mode === "title" && (k === "Enter" || k === " ")) { startGame(); return; }
      if (state.mode === "paused" && (k === "Escape" || k === " " || k === "Enter" || k === "p" || k === "P")) { resume(); return; }
      if (state.mode === "playing") {
        if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight") {
          e.preventDefault();
          pressed.add(k); recomputeMove();
          return;
        }
        if (k === " ") { e.preventDefault(); state.jumpBuffer = CONFIG.jumpBuffer; return; }
        if (k === "p" || k === "P" || k === "Escape") { pause(); return; }
      }
      if (k === "m" || k === "M") setMuted(!muted);
    }
    function onKeyUp(e) {
      if (pressed.delete(e.key)) recomputeMove();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Mouse: click and drag to look around (works on mouse and touch, and embedded frames).
    let looking = false, lookX = 0, lookY = 0;
    canvas.addEventListener("pointerdown", (e) => {
      if (state.mode !== "playing") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      looking = true;
      lookX = e.clientX; lookY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!looking) return;
      const dx = e.clientX - lookX, dy = e.clientY - lookY;
      lookX = e.clientX; lookY = e.clientY;
      const speed = e.pointerType === "touch" ? CONFIG.lookTouch : CONFIG.lookSpeed;
      state.yaw += dx * speed;
      state.pitch = clamp(state.pitch - dy * speed, -CONFIG.maxPitchDown, CONFIG.maxPitchUp);
    });
    const stopLook = () => { looking = false; };
    canvas.addEventListener("pointerup", stopLook);
    canvas.addEventListener("pointercancel", stopLook);

    // Touch controls: a left joystick, a right look pad, and a big jump button.
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
      $("pm-joy").hidden = false;
      $("pm-look").hidden = false;
      $("pm-jump").hidden = false;
    }
    const joy = $("pm-joy");
    let joyActive = false, joyX = 0, joyY = 0;
    joy.addEventListener("pointerdown", (e) => {
      joyActive = true; joyX = e.clientX; joyY = e.clientY;
      joy.setPointerCapture(e.pointerId); e.preventDefault();
    });
    joy.addEventListener("pointermove", (e) => {
      if (!joyActive) return;
      const dx = e.clientX - joyX, dy = e.clientY - joyY;
      const l = Math.hypot(dx, dy) || 1;
      const c = Math.min(l / 46, 1);
      state.moveF = (-dy / l) * c;
      state.moveR = (dx / l) * c;
    });
    const joyEnd = () => { joyActive = false; state.moveF = 0; state.moveR = 0; };
    joy.addEventListener("pointerup", joyEnd);
    joy.addEventListener("pointercancel", joyEnd);

    const lookPad = $("pm-look");
    let lookActive = false, padX = 0, padY = 0;
    lookPad.addEventListener("pointerdown", (e) => {
      lookActive = true; padX = e.clientX; padY = e.clientY;
      lookPad.setPointerCapture(e.pointerId); e.preventDefault();
    });
    lookPad.addEventListener("pointermove", (e) => {
      if (!lookActive) return;
      const dx = e.clientX - padX, dy = e.clientY - padY;
      padX = e.clientX; padY = e.clientY;
      state.yaw += dx * CONFIG.lookTouch;
      state.pitch = clamp(state.pitch - dy * CONFIG.lookTouch, -CONFIG.maxPitchDown, CONFIG.maxPitchUp);
    });
    const lookEnd = () => { lookActive = false; };
    lookPad.addEventListener("pointerup", lookEnd);
    lookPad.addEventListener("pointercancel", lookEnd);

    $("pm-jump").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (state.mode === "playing") state.jumpBuffer = CONFIG.jumpBuffer;
    });

    // ----- 7. UI + ENGINE GATE: every 10 platforms, a question from the engine -----
    let widget = null;
    let currentQuestion = null;
    let gateWaiting = false;
    const slot = $("pm-slot");
    const nextBtn = $("pm-next");

    function openGate() {
      const s = state;
      s.nextTarget = CONFIG.hills.hillLength + 1; // hide the goal marker during the question
      updateHud();
      s.mode = "gate";
      $("pm-gate-title").textContent = `Zone ${s.gameLevel} complete!`;
      $("pm-gate").hidden = false;
      playLevelUp();
      say("levelUp");
      nextGateQuestion();
    }

    function nextGateQuestion() {
      widget?.destroy();
      widget = null; currentQuestion = null;
      nextBtn.hidden = true;
      const q = engine.next();
      if (!q) return; // the round ended; the roundEnd event shows the end screen
      currentQuestion = q;
      const maker = widgets[q.widget];
      if (!maker) {
        slot.textContent = `This game can't show "${q.widget}" questions yet.`;
        return;
      }
      widget = maker.mount(slot, q, { onAnswer: gateAnswer });
      gateWaiting = true;
      $("pm-gate-title").textContent = `Zone ${state.gameLevel}: answer to continue`;
    }

    function gateAnswer(response) {
      gateWaiting = false;
      const result = engine.answer(currentQuestion.id, response);
      if (result.correct) {
        // Right! Earn tokens to spend in the shop.
        const gain = result.firstTry ? CONFIG.tokenCorrect : CONFIG.tokenCorrectHint;
        state.tokens += gain;
        updateTokenHud(); saveGame();
        toast(`+${gain} 🪙`);
        playCorrect();
        say("correct");
        advanceLevel();
        return;
      }
      // Wrong: be kind, show the engine's hint exactly as the engine wrote it, and
      // give a tiny token for trying (never nothing, never a punishment).
      state.tokens += CONFIG.tokenEffort;
      updateTokenHud(); saveGame();
      playWrong();
      say("wrongGentle");
      widget.showHint(result.hint);
      if (result.next === "same-question") {
        gateWaiting = true;
        widget.unlock();
      } else {
        nextBtn.hidden = false;
        nextBtn.focus();
      }
    }

    function advanceLevel() {
      widget?.destroy(); widget = null;
      $("pm-gate").hidden = true;
      const s = state;
      s.gameLevel += 1; // climbed another zone
      if (s.gameLevel > s.bestLevel) { s.bestLevel = s.gameLevel; $("pm-best").textContent = s.bestLevel; saveGame(); }
      updateHud();
      s.mode = "playing";
      playLevelUp();
      say("levelUp");
    }
    nextBtn.addEventListener("click", nextGateQuestion);

    function startGame() {
      ensureAudio();
      resize();
      state.mode = "playing";
      $("pm-title").hidden = true;
      state.jumpBuffer = 0.3; // one small hop to celebrate
      playJump();
      say("correct");
    }
    $("pm-start").addEventListener("click", startGame);

    function showEnd(summary) {
      state.mode = "end";
      widget?.destroy(); widget = null;
      $("pm-gate").hidden = true;
      $("pm-paused").hidden = true;
      const report = $("pm-end-report");
      report.replaceChildren();
      const lines = [
        `Level reached: ${state.gameLevel}`, `Best level: ${state.bestLevel}`, `Tokens: 🪙 ${state.tokens}`,
        `Right first time: ${summary.firstTryCorrect} of ${summary.questions}`,
        `Great at: ${summary.greatAt.map((x) => x.title).join(", ") || "keep going!"}`,
        `Practise next: ${summary.practiseNext.map((x) => x.label ?? x.title).join(", ") || "nothing, nice!"}`,
      ];
      for (const text of lines) {
        const p = document.createElement("p");
        p.textContent = text;
        report.append(p);
      }
      $("pm-end").hidden = false;
      $("pm-again").focus();
      say("roundEnd");
    }
    $("pm-again").addEventListener("click", () => location.reload());

    // Pause: button, keys, hidden tab, lost focus. No penalties, just a breather.
    function pause() {
      if (state.mode !== "playing") return;
      state.mode = "paused";
      widget?.lock();
      $("pm-paused").hidden = false;
      $("pm-resume").focus();
    }
    function resume() {
      state.mode = "playing";
      $("pm-paused").hidden = true;
      if (gateWaiting) widget?.unlock();
    }
    $("pm-pause").addEventListener("click", () => { if (state.mode === "playing") pause(); });
    $("pm-resume").addEventListener("click", resume);
    const onHidden = () => { if (document.hidden && state.mode === "playing") pause(); };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", onHidden);
    window.addEventListener("orientationchange", resize);

    // ----- TOKENS + TOAST: feedback for earning and spending -----
    let toastTimer = 0;
    function toast(text) {
      const el = $("pm-toast");
      el.textContent = text;
      el.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.hidden = true; }, 1400);
    }
    function updateTokenHud() {
      $("pm-tokens").textContent = state.tokens;
      $("pm-shop-tokens").textContent = state.tokens;
    }

    // ----- THE SHOP: ninjas and weapons, bought with tokens -----
    let shopFrom = ""; // where the shop was opened from: "title" | "playing"
    function openShop(from) {
      shopFrom = from;
      if (state.mode === "playing") widget?.lock(); // freeze the question widget if one is up
      state.mode = "shop";
      buildShop();
      $("pm-shop").hidden = false;
      $("pm-shop-close").focus();
    }
    function closeShop() {
      $("pm-shop").hidden = true;
      $("pm-shop-msg").textContent = "";
      if (shopFrom === "title") { state.mode = "title"; $("pm-start").focus(); }
      else { state.mode = "playing"; if (gateWaiting) widget?.unlock(); }
    }
    function buildShop() {
      const ninjaBox = $("pm-shop-ninjas");
      const weapBox = $("pm-shop-weapons");
      ninjaBox.replaceChildren();
      weapBox.replaceChildren();
      $("pm-shop-tokens").textContent = state.tokens;
      for (const c of CHARACTERS) {
        const owned = state.ownedCharacters.includes(c.id);
        const equipped = state.character === c.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = owned ? "pm-owned" : "";
        if (equipped) btn.className += " pm-equipped";
        const badge = document.createElement("div");
        badge.className = "pm-ninja-badge";
        badge.style.background = c.suit;
        badge.style.setProperty("--nb-band", c.band);
        const name = document.createElement("p"); name.textContent = c.name;
        const info = document.createElement("p");
        info.textContent = equipped ? "✓ equipped" : owned ? "Owned — tap to equip" : `🪙 ${c.price}`;
        btn.append(badge, name, info);
        btn.addEventListener("click", () => buyCharacter(c.id));
        ninjaBox.append(btn);
      }
      for (const w of WEAPONS) {
        const owned = state.ownedWeapons.includes(w.id);
        const equipped = state.weapon === w.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = owned ? "pm-owned" : "";
        if (equipped) btn.className += " pm-equipped";
        const icon = document.createElement("p"); icon.textContent = w.icon;
        icon.style.fontSize = "26px"; icon.style.margin = "2px 0";
        const name = document.createElement("p"); name.textContent = w.name;
        const info = document.createElement("p");
        info.textContent = equipped ? "✓ equipped" : owned ? "Owned — tap to equip" : `🪙 ${w.price}`;
        btn.append(icon, name, info);
        btn.addEventListener("click", () => buyWeapon(w.id));
        weapBox.append(btn);
      }
      playLand(); // small click so the shop feels alive
    }
    function buyCharacter(id) {
      const c = CHARACTER_BY_ID[id];
      if (!c) return;
      if (state.ownedCharacters.includes(id)) {
        state.character = id; saveGame(); buildShop();
        toast(`${c.name} equipped!`); playCorrect();
        return;
      }
      if (state.tokens >= c.price) {
        state.tokens -= c.price;
        state.ownedCharacters.push(id);
        state.character = id;
        saveGame(); buildShop();
        toast(`Bought ${c.name}!`); playCorrect();
      } else {
        $("pm-shop-msg").textContent = `You need ${c.price - state.tokens} more 🪙 for ${c.name}. Answer questions right to earn tokens!`;
        playWrong();
      }
    }
    function buyWeapon(id) {
      const w = WEAPON_BY_ID[id];
      if (!w) return;
      if (state.ownedWeapons.includes(id)) {
        state.weapon = id; saveGame(); buildShop();
        toast(`${w.name} equipped!`); playCorrect();
        return;
      }
      if (state.tokens >= w.price) {
        state.tokens -= w.price;
        state.ownedWeapons.push(id);
        state.weapon = id;
        saveGame(); buildShop();
        toast(`Bought ${w.name}!`); playCorrect();
      } else {
        $("pm-shop-msg").textContent = `You need ${w.price - state.tokens} more 🪙 for ${w.name}. Answer questions right to earn tokens!`;
        playWrong();
      }
    }
    $("pm-shop-btn").addEventListener("click", () => { if (state.mode === "playing") openShop("playing"); });
    $("pm-shop-close").addEventListener("click", closeShop);

    // ----- The engine's own events: skill level-ups and round end -----
    const unsubscribe = [
      engine.on("levelUp", () => say("levelUp")),
      engine.on("mastered", () => { say("mastered"); playMastered(); }),
      engine.on("roundEnd", ({ summary }) => showEnd(summary)),
    ];

    // ----- The main loop (requestAnimationFrame, delta time) -----
    state.last = performance.now();
    function frame(now) {
      const dt = Math.min((now - state.last) / 1000, 0.1);
      state.last = now;
      if (state.mode === "playing") update(dt);
      else updateParticles(dt);
      render(now / 1000);
      state.raf = requestAnimationFrame(frame);
    }

    // ----- Go! -----
    loadGame();
    $("pm-mute").textContent = muted ? "🔇" : "🔊";
    $("pm-best").textContent = state.bestLevel;
    $("pm-wins").textContent = state.wins;
    updateTokenHud();
    buildShop();
    buildHill(); // build the world now so it shows behind the Begin card
    resize();

    // A small debug handle for automated tests (no private data in here).
    globalThis.__parcore = { state, CONFIG, CHARACTERS, WEAPONS };

    frame(state.last);

    $("pm-mute").addEventListener("click", () => { ensureAudio(); setMuted(!muted); });

    return {
      pause,
      resume,
      stop() {
        cancelAnimationFrame(state.raf);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", resize);
        window.removeEventListener("blur", onHidden);
        window.removeEventListener("orientationchange", resize);
        document.removeEventListener("visibilitychange", onHidden);
        for (const off of unsubscribe) off();
        widget?.destroy();
        root.replaceChildren();
      },
    };
  },
};
