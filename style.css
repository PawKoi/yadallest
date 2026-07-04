:root {
  --canvas-base: #0d1a30;
  --signature-color: #f2e9d8;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  background: var(--canvas-base);
  overflow: hidden;
}

#canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.vignette {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    rgba(0, 0, 0, 0) 45%,
    rgba(0, 0, 0, 0.35) 100%
  );
}

.grain {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.05;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
  background-size: 180px 180px;
}

.signature {
  position: fixed;
  bottom: 22px;
  right: 30px;
  font-family: "Caveat", cursive;
  font-size: 1.6rem;
  color: var(--signature-color);
  opacity: 0.5;
  letter-spacing: 0.02em;
  pointer-events: none;
  user-select: none;
  text-shadow: 0 0 8px rgba(0, 0, 0, 0.4);
}

@media (max-width: 600px) {
  .signature {
    bottom: 16px;
    right: 18px;
    font-size: 1.3rem;
  }
}
