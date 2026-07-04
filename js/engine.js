import { makeNoise2D } from "./noise.js";
import { pickColor, hexToRgba } from "./palette.js";

// The engine keeps a persistent accumulation canvas that strokes are
// painted onto every frame, the way wet paint layers on a real
// canvas. It never fully clears, it only fades very slowly toward
// the base sky tone, so the painting is always mid-motion, never
// starting over from blank.

// Pawan Koirala - MIT is given to everybody

export class PaintEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.acc = document.createElement("canvas");
    this.accCtx = this.acc.getContext("2d");

    this.noise = makeNoise2D();
    this.time = 0;

    this.pointer = { x: -9999, y: -9999, active: false };

    this.resize();
    this.seedAnchors();
    this.seedParticles();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.acc.width = w * dpr;
    this.acc.height = h * dpr;
    this.accCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.accCtx.fillStyle = "#0d1a30";
    this.accCtx.fillRect(0, 0, w, h);
  }

  // A handful of fixed swirl centers, like the radiant stars in
  // Starry Night, each with its own slow pulse.
  seedAnchors() {
    const count = 4 + Math.floor(Math.random() * 3);
    this.anchors = [];
    for (let i = 0; i < count; i++) {
      this.anchors.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.75,
        strength: 85 + Math.random() * 70,
        radius: 100 + Math.random() * 130,
        phase: Math.random() * Math.PI * 2,
        sign: Math.random() < 0.5 ? 1 : -1
      });
    }
  }

  seedParticles() {
    const count = Math.min(1400, Math.floor((this.width * this.height) / 900));
    this.particles = [];
    for (let i = 0; i < count; i++) this.particles.push(this.spawnParticle());
  }

  spawnParticle() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: 0,
      vy: 0,
      color: pickColor(),
      width: 1.2 + Math.random() * 3.2,
      life: 0,
      maxLife: 200 + Math.random() * 400
    };
  }

  setPointer(x, y, active) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = active;
  }

  step(dt) {
    this.time += dt;
    const t = this.time * 0.00022;
    const ctx = this.accCtx;

    // slow fade toward the base sky tone, keeps the painting alive
    // indefinitely without ever washing out to white or black
    ctx.fillStyle = "rgba(13,26,48,0.005)";
    ctx.fillRect(0, 0, this.width, this.height);

    for (const a of this.anchors) {
      a.currentRadius = a.radius * (0.8 + 0.2 * Math.sin(this.time * 0.0006 + a.phase));
    }

    for (const p of this.particles) {
      const nx = p.x * 0.0025 + Math.cos(t) * 2;
      const ny = p.y * 0.0025 + Math.sin(t) * 2;
      const eps = 0.001;

      const n1 = this.noise(nx, ny + eps);
      const n2 = this.noise(nx, ny - eps);
      const n3 = this.noise(nx + eps, ny);
      const n4 = this.noise(nx - eps, ny);

      const dNdY = (n1 - n2) / (2 * eps);
      const dNdX = (n3 - n4) / (2 * eps);

      const FLOW_STRENGTH = 2.4;
      let fx = dNdY * FLOW_STRENGTH;
      let fy = -dNdX * FLOW_STRENGTH;

      for (const a of this.anchors) {
        const dx = p.x - a.x, dy = p.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const r = a.currentRadius || a.radius;
        if (dist < r * 2.2) {
          const falloff = Math.max(0, 1 - dist / (r * 2.2));
          const force = falloff * falloff * a.strength * a.sign;
          fx += (-dy / dist) * force * 0.02;
          fy += (dx / dist) * force * 0.02;
        }
      }

      if (this.pointer.active) {
        const dx = p.x - this.pointer.x, dy = p.y - this.pointer.y;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const radius = 220;
        if (dist < radius) {
          const falloff = 1 - dist / radius;
          const swirl = falloff * falloff * 140;
          fx += (-dy / dist) * swirl * 0.03;
          fy += (dx / dist) * swirl * 0.03;
          fx += (-dx / dist) * falloff * 6;
          fy += (-dy / dist) * falloff * 6;
        }
      }

      p.vx = (p.vx + fx * dt * 0.06) * 0.9;
      p.vy = (p.vy + fy * dt * 0.06) * 0.9;

      const px = p.x, py = p.y;
      p.x += p.vx * dt * 0.06;
      p.y += p.vy * dt * 0.06;
      p.life += dt;

      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const alpha = Math.min(0.5, 0.12 + speed * 0.01);

      ctx.strokeStyle = hexToRgba(p.color, alpha);
      ctx.lineWidth = p.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      const offscreen =
        p.x < -50 || p.x > this.width + 50 || p.y < -50 || p.y > this.height + 50;

      if (p.life > p.maxLife || offscreen) {
        Object.assign(p, this.spawnParticle());
      }
    }

    this.ctx.clearRect(0, 0, this.width, this.height);
    this.ctx.drawImage(this.acc, 0, 0, this.width, this.height);
  }
}
