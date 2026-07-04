(function () {
  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  const posEl = document.getElementById("pos");
  const stateEl = document.getElementById("state");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width, height, dpr;
  let points = [];
  let mouse = { x: -9999, y: -9999, active: false };
  let idleTimer = null;

  const SPACING = 64;         // grid spacing -> sparsity ("abstract and still")
  const REPEL_RADIUS = 140;   // how far the cursor disturbs points
  const LINK_RADIUS = 110;    // distance under which points link to each other
  const REPEL_STRENGTH = 34;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGrid();
  }

  function buildGrid() {
    points = [];
    const cols = Math.ceil(width / SPACING) + 1;
    const rows = Math.ceil(height / SPACING) + 1;
    const offsetX = (width - (cols - 1) * SPACING) / 2;
    const offsetY = (height - (rows - 1) * SPACING) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        points.push({
          ox: offsetX + c * SPACING,
          oy: offsetY + r * SPACING,
          x: offsetX + c * SPACING,
          y: offsetY + r * SPACING,
          vx: 0,
          vy: 0,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 0.5
        });
      }
    }
  }

  function setState(active) {
    stateEl.textContent = active ? "active" : "idle";
    stateEl.classList.toggle("active", active);
  }

  function onMove(clientX, clientY) {
    mouse.x = clientX;
    mouse.y = clientY;
    mouse.active = true;
    posEl.textContent =
      String(Math.round(clientX)).padStart(3, "0") +
      ", " +
      String(Math.round(clientY)).padStart(3, "0");
    setState(true);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      mouse.active = false;
      setState(false);
    }, 1400);
  }

  window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY));
  window.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  window.addEventListener("resize", resize);

  let t = 0;

  function tick() {
    t += 0.016;
    ctx.clearRect(0, 0, width, height);

    // gentle idle breathing + cursor repulsion
    for (const p of points) {
      let tx = p.ox;
      let ty = p.oy;

      if (!reduceMotion) {
        const drift = Math.sin(t * p.speed + p.phase) * 2.5;
        tx += drift;
        ty += Math.cos(t * p.speed + p.phase) * 2.5;

        if (mouse.active) {
          const dx = p.ox - mouse.x;
          const dy = p.oy - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < REPEL_RADIUS) {
            const force = (1 - dist / REPEL_RADIUS) * REPEL_STRENGTH;
            const angle = Math.atan2(dy, dx);
            tx += Math.cos(angle) * force;
            ty += Math.sin(angle) * force;
          }
        }
      }

      p.vx += (tx - p.x) * 0.08;
      p.vy += (ty - p.y) * 0.08;
      p.vx *= 0.82;
      p.vy *= 0.82;
      p.x += p.vx;
      p.y += p.vy;
    }

    // links between nearby points (denser near the cursor)
    ctx.lineWidth = 1;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const near = mouse.active
        ? Math.hypot(a.x - mouse.x, a.y - mouse.y) < REPEL_RADIUS * 1.6
        : false;
      if (!near) continue;
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_RADIUS) {
          const alpha = (1 - dist / LINK_RADIUS) * 0.35;
          ctx.strokeStyle = `rgba(255, 179, 0, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // dots
    for (const p of points) {
      const dist = mouse.active ? Math.hypot(p.x - mouse.x, p.y - mouse.y) : 9999;
      const glow = mouse.active ? Math.max(0, 1 - dist / REPEL_RADIUS) : 0;
      const r = 1.4 + glow * 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = glow > 0.05
        ? `rgba(255, 179, 0, ${0.35 + glow * 0.5})`
        : "rgba(237, 234, 234, 0.22)";
      ctx.fill();
    }

    requestAnimationFrame(tick);
  }

  resize();
  tick();
})();
