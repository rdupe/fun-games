// PARCORE MASTER — a first-person 3D parkour game for the learning engine.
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
  moveSpeed: 5.2,        // walking speed, units per second
  jumpSpeed: 8.0,        // how fast the player leaps up
  gravity: 20,           // how fast they fall back down
  startW: 16, startD: 16,// the big starting platform
  platW: 7, platD: 7,    // the size of the platforms you jump between
  platH: 1.1,            // how thick each platform is
  gapBase: 3.4, gapStep: 0.9,   // desired gap between platforms (grows with each level, then the physics cap steps in)
  sideBase: 1.6, sideStep: 0.7, // sideways wiggle in the course
  upBase: 1.2, upStep: 0.5,     // highest a platform can rise in one jump
  downBase: 2.2, downStep: 0.6, // how far a platform can drop
  perLevel: 10,          // platforms you must clear before a question gate
  fov: 74 * Math.PI / 180,
  near: 0.15, far: 500,
  maxPitch: 1.5,         // how far you can look up or down
  lookSpeed: 0.0038,     // mouse look
  lookTouch: 0.0055,     // touch look
  shakeMax: 0.4,         // screen shake on landing (reduced if prefers-reduced-motion)
  maxParticles: 130,
  fallRespawn: 6,        // fall this far below a platform and you respawn on it
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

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
        .pm-title { font-size: 44px; margin: 0; }
        .pm-sub { font-size: 20px; max-width: 560px; margin: 0 auto; line-height: 1.55; }
        .pm-slot { background: rgb(0 0 0 / .35); border-radius: 16px; padding: 16px; min-width: 320px; min-height: 200px; }
        .pm-touch { position: absolute; bottom: 16px; background: rgb(255 255 255 / .06);
                    border: 2px solid rgb(255 255 255 / .25); border-radius: 50%; }
        .pm-joy { left: 16px; width: 100px; height: 100px; }
        .pm-look { right: 104px; width: min(44%, 420px); height: 92px; border-radius: 18px; }
        .pm-jump { right: 16px; width: 76px; height: 76px; font-size: 30px; color: #fff; background: var(--fg-accent); border: 0; }
        .pm-joy[hidden], .pm-look[hidden], .pm-jump[hidden] { display: none; }
      </style>
      <div class="pm">
        <canvas id="pmc"></canvas>
        <div class="pm-hud">
          <div class="l">
            <div class="pm-pill">Level <b id="pm-level">1</b> · Platform <b id="pm-count">0</b>/<span id="pm-per">10</span></div>
            <div class="pm-pill">Best level: <b id="pm-best">1</b></div>
          </div>
          <div class="r">
            <button class="pm-btn" id="pm-mute" aria-label="Mute sound">🔊</button>
            <button class="pm-btn" id="pm-pause" aria-label="Pause">⏸</button>
          </div>
        </div>
        <div class="pm-bubble" hidden><span class="pm-name"></span><span class="pm-text"></span></div>

        <div class="pm-overlay" id="pm-title">
          <h1 class="pm-title">Parcore Master</h1>
          <p class="pm-sub">Jump from platform to platform. Clear 10 platforms, then answer a question to unlock
            the next level. Follow the glowing platform! Best with a keyboard and mouse — on a tablet, use the
            on-screen controls.</p>
          <p class="pm-sub">Arrows: move · Mouse: look · Space: jump · P: pause</p>
          <button class="pm-btn" id="pm-start" style="font-size:24px">▶ Start</button>
        </div>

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
          <p class="pm-title">Well played!</p>
          <div id="pm-end-report" class="pm-sub"></div>
          <button class="pm-btn" id="pm-again" style="font-size:22px">Play again</button>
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
      mode: "title",          // title | playing | paused | gate | end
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
      moveF: 0, moveR: 0,     // movement input from keyboard or joystick
      jumpQueued: false,
      bob: 0,
      raf: 0,
      last: performance.now(),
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

    // ----- 9. STORAGE (only settings and best level; try/catch so embedded frames still play) -----
    const SAVE_KEY = "arcade.parcore-master.v1";
    function loadGame() {
      try {
        const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
        if (typeof data.muted === "boolean") muted = data.muted;
        if (Number.isInteger(data.bestLevel) && data.bestLevel >= 1) state.bestLevel = data.bestLevel;
      } catch { /* saving blocked: play anyway */ }
    }
    function saveGame() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ muted, bestLevel: state.bestLevel })); } catch { /* ignore */ }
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

    // ----- 5. UPDATE: the course, falling, landing -----
    function buildLevel(level) {
      const side = CONFIG.sideBase + (level - 1) * CONFIG.sideStep;
      const up = Math.min(CONFIG.upBase + (level - 1) * CONFIG.upStep, 1.5);
      const down = CONFIG.downBase + (level - 1) * CONFIG.downStep;
      const plats = [{ i: 0, cx: 0, top: 0, cz: 0, w: CONFIG.startW, d: CONFIG.startD }];
      let px = 0, pz = 0, pTop = 0;
      const v = CONFIG.jumpSpeed, g = CONFIG.gravity, speed = CONFIG.moveSpeed;
      for (let i = 1; i <= CONFIG.perLevel; i++) {
        // Choose how much the platform rises or drops, then cap the gap so the jump is always
        // possible: a drop gives more air time (and so a longer jump), a rise gives less.
        const dTop = rng() < 0.55 ? -rng() * down : rng() * up;
        pTop = clamp(pTop + dTop, -3, 2.6);
        const airTime = (v + Math.sqrt(v * v - 2 * g * dTop)) / g;
        const reach = speed * airTime * 0.88; // a little margin for a fair landing
        const sideOff = (rng() - 0.5) * 2 * side;
        const wantGap = (CONFIG.gapBase + (level - 1) * CONFIG.gapStep) * (0.85 + rng() * 0.3);
        const gapHere = Math.min(Math.max(1.6, reach - Math.abs(sideOff)), wantGap);
        pz += CONFIG.platD + gapHere;
        px += sideOff;
        plats.push({ i, cx: px, top: pTop, cz: pz, w: CONFIG.platW, d: CONFIG.platD });
      }
      state.platforms = plats;
      state.nextTarget = 1;
      state.cleared = 0;
      state.onPlatform = 0;
      state.lastSafe = 0;
      state.x = 0; state.y = 0; state.z = 0; state.vy = 0; state.grounded = true;
      $("pm-per").textContent = CONFIG.perLevel;
      $("pm-level").textContent = level;
      $("pm-best").textContent = Math.max(state.bestLevel, level);
      updateHud();
    }
    function updateHud() {
      $("pm-count").textContent = Math.min(state.cleared, CONFIG.perLevel);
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

    function updatePlayer(dt) {
      const s = state;
      const fhx = Math.sin(s.yaw), fhz = -Math.cos(s.yaw);
      const rx = Math.cos(s.yaw), rz = Math.sin(s.yaw);
      let dx = fhx * s.moveF + rx * s.moveR;
      let dz = fhz * s.moveF + rz * s.moveR;
      const len = Math.hypot(dx, dz);
      if (len > 1) { dx /= len; dz /= len; }
      s.x += dx * CONFIG.moveSpeed * dt;
      s.z += dz * CONFIG.moveSpeed * dt;

      if (s.grounded && (s.moveF !== 0 || s.moveR !== 0)) s.bob += dt * 11;
      else s.bob += dt * 2;

      if (s.jumpQueued && s.grounded) {
        s.vy = CONFIG.jumpSpeed; s.grounded = false; s.jumpQueued = false;
        playJump();
        const p = s.platforms[s.onPlatform] ?? s.platforms[0];
        puff(p.cx, p.top + 0.1, p.cz, "rgba(255,255,255,0.5)", 6);
      }

      const prevY = s.y;
      s.vy -= CONFIG.gravity * dt;
      s.y += s.vy * dt;

      if (!s.grounded) {
        let landedOn = -1;
        for (const p of s.platforms) {
          if (s.x >= p.cx - p.w / 2 && s.x <= p.cx + p.w / 2 &&
              s.z >= p.cz - p.d / 2 && s.z <= p.cz + p.d / 2) {
            if (prevY >= p.top && s.y <= p.top) { landedOn = p.i; break; }
          }
        }
        if (landedOn >= 0) {
          s.y = s.platforms[landedOn].top; s.vy = 0; s.grounded = true; s.onPlatform = landedOn;
          playLand(); bump(0.06);
          const p = s.platforms[landedOn];
          puff(p.cx, p.top + 0.1, p.cz, "rgba(255,255,255,0.5)", 8);
          onLand(landedOn);
        } else {
          const safe = s.platforms[s.lastSafe] ?? s.platforms[0];
          if (s.y < safe.top - CONFIG.fallRespawn) respawn();
        }
      } else {
        const p = s.platforms[s.onPlatform];
        if (p && !(s.x >= p.cx - p.w / 2 && s.x <= p.cx + p.w / 2 &&
                   s.z >= p.cz - p.d / 2 && s.z <= p.cz + p.d / 2)) {
          s.grounded = false; // walked off the edge
        }
      }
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
        if (s.cleared >= CONFIG.perLevel) openGate();
      }
    }

    // ----- 6. RENDER: draw the 3D world with a painter's algorithm -----
    const bgRGB = hexToRgb(world.palette.background);
    const platRGB = hexToRgb(world.palette.primary);   // reached platforms
    const goalRGB = hexToRgb(world.palette.accent);    // the glowing next platform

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

    function render(time) {
      const s = state;
      const dpr = canvas._dpr || 1;
      const W = canvas.width, H = canvas.height;
      const focal = (H / 2) / Math.tan(CONFIG.fov / 2);

      const shakeX = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 40 * dpr : 0;
      const shakeY = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 40 * dpr : 0;
      const eye = { x: s.x, y: s.y + CONFIG.eyeHeight + Math.sin(s.bob) * 0.05, z: s.z };
      const basis = cameraBasis(s.yaw, s.pitch);
      const cam = { x: eye.x, y: eye.y, z: eye.z };

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `rgb(${bgRGB[0]},${bgRGB[1]},${bgRGB[2]})`);
      sky.addColorStop(1, `rgb(${Math.round(bgRGB[0] * 0.55)},${Math.round(bgRGB[1] * 0.55)},${Math.round(bgRGB[2] * 0.78)})`);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (const st of stars) {
        ctx.globalAlpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(time + st.x * 50));
        ctx.fillRect(st.x * W, st.y * H, st.r * dpr, st.r * dpr);
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      const faces = [];
      for (const b of cityBlocks) {
        addBoxFaces({ x: b.x - b.w / 2, y: -2 - b.h, z: b.z - b.d / 2, w: b.w, h: b.h, d: b.d }, [96, 116, 168], cam, basis, faces, 1, b.shade);
      }
      for (const p of s.platforms) {
        const isGoal = p.i === s.nextTarget;
        addBoxFaces({ x: p.cx - p.w / 2, y: p.top - CONFIG.platH, z: p.cz - p.d / 2, w: p.w, h: CONFIG.platH, d: p.d },
          isGoal ? goalRGB : platRGB, cam, basis, faces, 1, isGoal ? 1.0 : 0.9);
      }

      faces.sort((a, b) => b.dist - a.dist);
      for (const f of faces) drawFace(f.pts, f.rgb, f.alpha);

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

      // Particles as small glowing puffs.
      for (const pt of s.particles) {
        const pr = project({ x: pt.x, y: pt.y, z: pt.z }, cam, basis, {});
        if (!pr) continue;
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, (focal * 0.06) / pr.zl * dpr, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    function update(dt) {
      updatePlayer(dt);
      updateParticles(dt);
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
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
      if (state.mode === "title" && (k === "Enter" || k === " ")) { startGame(); return; }
      if (state.mode === "paused" && (k === "Escape" || k === " " || k === "Enter" || k === "p" || k === "P")) { resume(); return; }
      if (state.mode === "playing") {
        if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight") {
          e.preventDefault();
          pressed.add(k); recomputeMove();
          return;
        }
        if (k === " ") { e.preventDefault(); state.jumpQueued = true; return; }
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
      state.pitch = clamp(state.pitch - dy * speed, -CONFIG.maxPitch, CONFIG.maxPitch);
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
      state.pitch = clamp(state.pitch - dy * CONFIG.lookTouch, -CONFIG.maxPitch, CONFIG.maxPitch);
    });
    const lookEnd = () => { lookActive = false; };
    lookPad.addEventListener("pointerup", lookEnd);
    lookPad.addEventListener("pointercancel", lookEnd);

    $("pm-jump").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (state.mode === "playing") state.jumpQueued = true;
    });

    // ----- 7. UI + ENGINE GATE: every 10 platforms, a question from the engine -----
    let widget = null;
    let currentQuestion = null;
    let gateWaiting = false;
    const slot = $("pm-slot");
    const nextBtn = $("pm-next");

    function openGate() {
      const s = state;
      s.cleared = CONFIG.perLevel;
      s.nextTarget = CONFIG.perLevel + 1; // hide the goal marker during the question
      updateHud();
      s.mode = "gate";
      $("pm-gate-title").textContent = `Level ${s.gameLevel} complete!`;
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
      $("pm-gate-title").textContent = `Level ${state.gameLevel}: answer to continue`;
    }

    function gateAnswer(response) {
      gateWaiting = false;
      const result = engine.answer(currentQuestion.id, response);
      if (result.correct) {
        playCorrect();
        say("correct");
        advanceLevel();
        return;
      }
      // Wrong: be kind, and show the engine's hint exactly as the engine wrote it.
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
      s.gameLevel += 1;
      if (s.gameLevel > s.bestLevel) { s.bestLevel = s.gameLevel; $("pm-best").textContent = s.bestLevel; saveGame(); }
      buildLevel(s.gameLevel);
      s.mode = "playing";
      playLevelUp();
      say("levelUp");
    }
    nextBtn.addEventListener("click", nextGateQuestion);

    function startGame() {
      ensureAudio();
      resize();
      buildLevel(state.gameLevel);
      state.mode = "playing";
      $("pm-title").hidden = true;
      state.jumpQueued = true; // one small hop to celebrate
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
        `Level reached: ${state.gameLevel}`, `Best level: ${state.bestLevel}`,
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
    resize();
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
