import { PaintEngine } from "./engine.js";

const canvas = document.getElementById("canvas");
const engine = new PaintEngine(canvas);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let last = performance.now();
let idleTimeout;

function loop(now) {
  const dt = Math.min(now - last, 48);
  last = now;
  engine.step(reduceMotion ? dt * 0.25 : dt);
  requestAnimationFrame(loop);
}

function handlePointer(x, y) {
  engine.setPointer(x, y, true);
  clearTimeout(idleTimeout);
  idleTimeout = setTimeout(() => engine.setPointer(-9999, -9999, false), 2000);
}

window.addEventListener("resize", () => engine.resize());

window.addEventListener("pointermove", (e) => handlePointer(e.clientX, e.clientY));
window.addEventListener("pointerleave", () => engine.setPointer(-9999, -9999, false));

window.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
  },
  { passive: true }
);
window.addEventListener("touchend", () => engine.setPointer(-9999, -9999, false));

requestAnimationFrame(loop);
