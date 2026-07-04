import { makeNoise2D } from "./noise.js";
import { pickWarmColor, pickCoolColor, hexToRgba, lerpColor } from "./palette.js";

// ===========================================================================
// Starcatcher
// Pawan Koirala - MIT to all
// A small canvas game that borrows its palette and its paint-trail
// aesthetic from the homepage's generative sky, so it reads as part of
// the same studio rather than a bolted-on arcade cabinet. The player
// sweeps a brush beneath falling motes of starlight; cobalt storm
// drops cost a life on contact; a rare vermilion comet is worth
// chasing across the whole canvas.
// ===========================================================================

const BEST_SCORE_KEY = "yadallest.starcatcher.best";
const STARTING_LIVES = 3;
const REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

class Starcatcher {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;
    this.noise = makeNoise2D();

    this.state = "start"; // start | playing | paused | over
    this.time = 0;
    this.lastSpawn = 0;

    this.brush = { x: 0, y: 0, targetX: 0, targetY: 0, radius: 22, flash: 0 };
    this.items = [];
    this.ambient = [];
    this.pointerActive = false;

    this.score = 0;
    this.best = Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
    this.lives = STARTING_LIVES;
    this.combo = 1;
    this.comboTimer = 0;
    this.motesCaught = 0;
    this.shake = 0;

    this.resize();
    this.seedAmbient();
    this.resetBrushPosition();

    this.ui.setBest(this.best);

    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resetBrushPosition() {
    this.brush.x = this.brush.targetX = this.width / 2;
    this.brush.y = this.brush.targetY = this.height - 90;
  }

  seedAmbient() {
    const count = REDUCE_MOTION ? 40 : Math.min(160, Math.floor((this.width * this.height) / 9000));
    this.ambient = [];
    for (let i = 0; i < count; i++) {
      this.ambient.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.5 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.2 + Math.random() * 0.4
      });
    }
  }

  // -------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------

  reset() {
    this.items = [];
    this.score = 0;
    this.lives = STARTING_LIVES;
    this.combo = 1;
    this.comboTimer = 0;
    this.motesCaught = 0;
    this.time = 0;
    this.lastSpawn = 0;
    this.shake = 0;
    this.resetBrushPosition();
    this.ui.setScore(0);
    this.ui.setCombo(1, false);
    this.ui.setLives(STARTING_LIVES, STARTING_LIVES);
  }

  start() {
    this.reset();
    this.state = "playing";
    this.ui.showOverlay(null);
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.ui.showOverlay("pause");
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.ui.showOverlay(null);
  }

  gameOver() {
    this.state = "over";
    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem(BEST_SCORE_KEY, String(this.best));
    }
    this.ui.setBest(this.best);
    this.ui.showOverlay("over", {
      score: this.score,
      best: this.best,
      motes: this.motesCaught
    });
  }

  // -------------------------------------------------------------------
  // Input
  // -------------------------------------------------------------------

  setPointerTarget(x, y) {
    this.brush.targetX = x;
    this.brush.targetY = y;
    this.pointerActive = true;
  }

  nudgeTarget(dx) {
    this.brush.targetX = Math.max(20, Math.min(this.width - 20, this.brush.targetX + dx));
  }

  // -------------------------------------------------------------------
  // Spawning
  // -------------------------------------------------------------------

  spawnRateMs() {
    // starts slow, tightens as the score climbs, floors out so it
    // never becomes literally unplayable
    return Math.max(260, 900 - this.score * 1.1);
  }

  fallSpeed() {
    return Math.min(340, 90 + this.score * 0.6);
  }

  spawnItem() {
    const roll = Math.random();
    const speed = this.fallSpeed() * (0.85 + Math.random() * 0.3);

    if (roll < 0.14) {
      // storm drop — hazard
      this.items.push({
        type: "hazard",
        x: 24 + Math.random() * (this.width - 48),
        y: -20,
        vx: (Math.random() - 0.5) * 30,
        vy: speed * 1.1,
        r: 13,
        color: pickCoolColor(),
        spin: Math.random() * Math.PI * 2
      });
    } else if (roll < 0.18) {
      // vermilion comet — rare, fast, worth chasing, crosses at an angle
      const fromLeft = Math.random() < 0.5;
      this.items.push({
        type: "comet",
        x: fromLeft ? -20 : this.width + 20,
        y: 40 + Math.random() * this.height * 0.4,
        vx: (fromLeft ? 1 : -1) * (speed * 1.6 + 60),
        vy: speed * 0.35,
        r: 15,
        color: "#C1440E",
        trail: []
      });
    } else {
      // ordinary mote
      this.items.push({
        type: "mote",
        x: 24 + Math.random() * (this.width - 48),
        y: -20,
        vx: (Math.random() - 0.5) * 20,
        vy: speed,
        r: 9 + Math.random() * 4,
        color: pickWarmColor(),
        twinkle: Math.random() * Math.PI * 2
      });
    }
  }

  // -------------------------------------------------------------------
  // Update
  // -------------------------------------------------------------------

  update(dt) {
    this.time += dt;

    // brush eases toward its target — gives the painted-trail feel
    // instead of the cursor teleporting the sprite around
    const ease = REDUCE_MOTION ? 0.35 : 0.22;
    this.brush.x += (this.brush.targetX - this.brush.x) * ease;
    this.brush.y += (this.brush.targetY - this.brush.y) * ease;
    this.brush.flash = Math.max(0, this.brush.flash - dt * 0.004);
    this.shake = Math.max(0, this.shake - dt * 0.006);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.combo > 1) {
        this.combo = 1;
        this.ui.setCombo(1, false);
      }
    }

    if (this.state !== "playing") return;

    if (this.time - this.lastSpawn > this.spawnRateMs()) {
      this.lastSpawn = this.time;
      this.spawnItem();
    }

    const dtSec = dt / 1000;
    for (const item of this.items) {
      item.x += item.vx * dtSec;
      item.y += item.vy * dtSec;
      if (item.type === "comet") {
        item.trail.push({ x: item.x, y: item.y });
        if (item.trail.length > 14) item.trail.shift();
      }
    }

    this.resolveCollisions();

    // drop anything off-screen
    this.items = this.items.filter((item) => {
      const gone =
        item.y > this.height + 40 ||
        item.x < -60 ||
        item.x > this.width + 60;
      if (gone && item.type === "mote" && this.combo > 1) {
        this.combo = 1;
        this.ui.setCombo(1, false);
      }
      return !gone;
    });
  }

  resolveCollisions() {
    const bx = this.brush.x;
    const by = this.brush.y;
    const br = this.brush.radius;

    for (const item of this.items) {
      if (item.caught) continue;
      const dx = item.x - bx;
      const dy = item.y - by;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > br + item.r) continue;

      item.caught = true;
      item.y = this.height + 999; // let the filter sweep it away next tick

      if (item.type === "mote") {
        this.motesCaught++;
        this.combo = Math.min(9, this.combo + 1);
        this.comboTimer = 2200;
        this.score += 10 * this.combo;
        this.brush.flash = 1;
        this.ui.setScore(this.score);
        this.ui.setCombo(this.combo, this.combo > 1);
      } else if (item.type === "comet") {
        this.score += 50;
        this.brush.flash = 1;
        this.ui.setScore(this.score);
        this.ui.pulseHud();
      } else if (item.type === "hazard") {
        this.lives--;
        this.combo = 1;
        this.shake = 1;
        this.ui.setCombo(1, false);
        this.ui.setLives(this.lives, STARTING_LIVES);
        if (this.lives <= 0) {
          this.gameOver();
        }
      }
    }
  }

  // -------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shake > 0) {
      const mag = this.shake * 6;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.renderSky(ctx, w, h);
    this.renderItems(ctx);
    this.renderBrush(ctx);

    ctx.restore();
  }

  renderSky(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#0a1428");
    grad.addColorStop(1, "#152a4d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const t = this.time * 0.0016;
    for (const star of this.ambient) {
      const twinkle = 0.35 + 0.35 * Math.sin(t * star.speed * 4 + star.phase);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba("#F2E9D8", Math.max(0.08, twinkle));
      ctx.fill();
    }
  }

  renderItems(ctx) {
    for (const item of this.items) {
      if (item.type === "comet" && item.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(item.trail[0].x, item.trail[0].y);
        for (const p of item.trail) ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = hexToRgba(item.color, 0.35);
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      const glow = item.type === "hazard" ? 10 : item.type === "comet" ? 24 : 14;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.shadowColor = item.color;
      ctx.shadowBlur = glow;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  renderBrush(ctx) {
    const b = this.brush;
    const flashColor = lerpColor("#F2E9D8", "#F4C430", b.flash);

    ctx.beginPath();
    ctx.moveTo(b.x - b.radius, b.y);
    ctx.quadraticCurveTo(b.x, b.y + 26, b.x + b.radius, b.y);
    ctx.strokeStyle = hexToRgba("#F2E9D8", 0.18 + b.flash * 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x, b.y, 6 + b.flash * 4, 0, Math.PI * 2);
    ctx.fillStyle = flashColor;
    ctx.shadowColor = flashColor;
    ctx.shadowBlur = 16 + b.flash * 20;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// ===========================================================================
// UI glue — keeps DOM writes out of the game loop's hot path
// ===========================================================================

function createUi() {
  const el = {
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    combo: document.getElementById("hud-combo"),
    lives: document.getElementById("hud-lives"),
    overlays: {
      start: document.getElementById("overlay-start"),
      pause: document.getElementById("overlay-pause"),
      over: document.getElementById("overlay-over")
    },
    overScore: document.getElementById("over-score"),
    overBest: document.getElementById("over-best"),
    overMotes: document.getElementById("over-motes"),
    pauseToggle: document.getElementById("pause-toggle")
  };

  return {
    setScore(v) {
      el.score.textContent = v;
    },
    setBest(v) {
      el.best.textContent = v;
    },
    setCombo(multiplier, visible) {
      el.combo.textContent = `×${multiplier} combo`;
      el.combo.dataset.visible = String(visible);
    },
    setLives(current, total) {
      el.lives.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const dot = document.createElement("span");
        dot.className = "hud__life";
        if (i >= current) dot.dataset.lost = "true";
        el.lives.appendChild(dot);
      }
    },
    pulseHud() {
      el.score.style.transform = "scale(1.18)";
      setTimeout(() => (el.score.style.transform = ""), 180);
    },
    showOverlay(name, data) {
      for (const key of Object.keys(el.overlays)) {
        el.overlays[key].hidden = key !== name;
      }
      if (name === "over" && data) {
        el.overScore.textContent = data.score;
        el.overBest.textContent = data.best;
        el.overMotes.textContent = data.motes;
      }
    }
  };
}

// ===========================================================================
// Boot
// ===========================================================================

function boot() {
  const canvas = document.getElementById("game-canvas");
  const ui = createUi();
  const game = new Starcatcher(canvas, ui);

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(now - last, 48);
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---- pointer & touch input ----
  canvas.addEventListener("pointermove", (e) => game.setPointerTarget(e.clientX, e.clientY));
  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches[0]) game.setPointerTarget(e.touches[0].clientX, e.touches[0].clientY);
      e.preventDefault();
    },
    { passive: false }
  );

  // ---- keyboard input ----
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") game.nudgeTarget(-36);
    if (e.key === "ArrowRight") game.nudgeTarget(36);
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (game.state === "playing") game.pause();
      else if (game.state === "paused") game.resume();
    }
    if (e.key === "Enter") {
      if (game.state === "start" || game.state === "over") game.start();
    }
  });

  // ---- buttons ----
  document.getElementById("btn-start").addEventListener("click", () => game.start());
  document.getElementById("btn-retry").addEventListener("click", () => game.start());
  document.getElementById("btn-resume").addEventListener("click", () => game.resume());
  document.getElementById("btn-quit-pause").addEventListener("click", () => {
    game.state = "start";
    ui.showOverlay("start");
  });

  const pauseToggle = document.getElementById("pause-toggle");
  pauseToggle.addEventListener("click", () => {
    if (game.state === "playing") {
      game.pause();
      pauseToggle.setAttribute("aria-pressed", "true");
    } else if (game.state === "paused") {
      game.resume();
      pauseToggle.setAttribute("aria-pressed", "false");
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.state === "playing") game.pause();
  });
}

document.addEventListener("DOMContentLoaded", boot);
