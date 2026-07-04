// Atelier Notes — demo loader.
// Pawan Koirala - MIT to all cheers
// Every plate's demo is inert until the visitor presses "Run demo".
// At that point we lazy-load the real library from a CDN (never
// bundled up front — most visitors won't run every demo, so shipping
// all ten libraries on page load would be wasteful) and hand off to
// a small init function scoped to that plate's stage element.

const CDN = {
  gsap: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
  anime: "https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.2/anime.min.js",
  velocity: "https://cdnjs.cloudflare.com/ajax/libs/velocity/2.0.6/velocity.min.js",
  scrollmagic: "https://cdnjs.cloudflare.com/ajax/libs/ScrollMagic/2.0.8/ScrollMagic.min.js",
  wow: "https://cdnjs.cloudflare.com/ajax/libs/wow/1.1.2/wow.min.js",
  animateCss: "https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css",
  masonry: "https://cdnjs.cloudflare.com/ajax/libs/masonry/4.2.2/masonry.pkgd.min.js",
  pixi: "https://cdnjs.cloudflare.com/ajax/libs/pixi.js/8.0.0/pixi.min.js",
  three: "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"
};

const scriptCache = new Map();
const styleCache = new Set();

function loadScript(src) {
  if (scriptCache.has(src)) return scriptCache.get(src);
  const promise = new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(el);
  });
  scriptCache.set(src, promise);
  return promise;
}

function loadStyle(href) {
  if (styleCache.has(href)) return;
  const el = document.createElement("link");
  el.rel = "stylesheet";
  el.href = href;
  document.head.appendChild(el);
  styleCache.add(href);
}

function showError(stageEl, err) {
  console.error(err);
  stageEl.innerHTML = `<div class="demo-stage__idle"><p>Couldn't load this demo right now (network settings may be blocking the CDN). Its code snippet still shows exactly how it works.</p></div>`;
}

function replaceIdle(stageEl, html) {
  stageEl.innerHTML = html;
}

/* ---------------------------------------------------------------------
   Plate I — GSAP: one comet, one repeating timeline
   ------------------------------------------------------------------- */
async function runGsap(stageEl) {
  replaceIdle(
    stageEl,
    `<div style="width:100%"><div class="demo-comet-track"><div class="demo-comet" id="gsap-comet"></div></div></div>`
  );
  await loadScript(CDN.gsap);
  const comet = stageEl.querySelector("#gsap-comet");
  const track = stageEl.querySelector(".demo-comet-track");
  const travel = () => track.clientWidth - comet.clientWidth;

  const tl = gsap.timeline({ repeat: -1 });
  tl.to(comet, { x: () => travel(), duration: 1.5, ease: "power2.inOut" })
    .to(comet, { x: 0, duration: 0 }, "+=0.35");
}

/* ---------------------------------------------------------------------
   Plate II — Anime.js: staggered dot wave
   ------------------------------------------------------------------- */
async function runAnime(stageEl) {
  replaceIdle(
    stageEl,
    `<div class="demo-dot-row">${"<span></span>".repeat(6)}</div>`
  );
  await loadScript(CDN.anime);
  anime({
    targets: stageEl.querySelectorAll(".demo-dot-row span"),
    translateY: [0, -16, 0],
    delay: anime.stagger(90),
    duration: 900,
    easing: "easeInOutSine",
    loop: true
  });
}

/* ---------------------------------------------------------------------
   Plate III — Velocity.js: slide + re-tint a swatch
   ------------------------------------------------------------------- */
async function runVelocity(stageEl) {
  replaceIdle(stageEl, `<div class="demo-swatch" id="velocity-swatch"></div>`);
  await loadScript(CDN.velocity);
  const swatch = stageEl.querySelector("#velocity-swatch");
  const colors = ["#2E4B8F", "#1F5FA8", "#3E7C5A", "#E8A33D"];
  let i = 0;

  function step() {
    i = (i + 1) % colors.length;
    Velocity(
      swatch,
      { translateX: i % 2 === 0 ? "0px" : "110px", backgroundColor: colors[i] },
      { duration: 700, easing: "ease-in-out", complete: () => setTimeout(step, 500) }
    );
  }
  step();
}

/* ---------------------------------------------------------------------
   Plate IV — ScrollMagic: a scene pinned inside a scrollable well
   ------------------------------------------------------------------- */
async function runScrollMagic(stageEl) {
  replaceIdle(
    stageEl,
    `<div class="demo-scroll-well" id="sm-well">
       <div class="demo-scroll-well__spacer">↓ scroll down inside this well ↓</div>
       <div class="demo-scroll-well__panel" id="sm-panel">Revealed by a ScrollMagic scene</div>
       <div class="demo-scroll-well__end"></div>
     </div>`
  );
  await loadScript(CDN.scrollmagic);
  const well = stageEl.querySelector("#sm-well");
  const panel = stageEl.querySelector("#sm-panel");

  const controller = new ScrollMagic.Controller({ container: well });
  new ScrollMagic.Scene({
    triggerElement: panel,
    triggerHook: 0.85,
    reverse: true
  })
    .on("enter", () => {
      panel.style.transition = "opacity 500ms ease-out, transform 500ms ease-out";
      panel.style.opacity = 1;
      panel.style.transform = "translateY(0) scale(1)";
    })
    .on("leave", () => {
      panel.style.opacity = 0;
      panel.style.transform = "translateY(30px) scale(0.94)";
    })
    .addTo(controller);
}

/* ---------------------------------------------------------------------
   Plate V — parallax depth (the technique skrollr's data attributes
   encode). No external library: a scroll listener and a depth factor
   per layer is the whole trick.
   ------------------------------------------------------------------- */
function runParallax(stageEl) {
  replaceIdle(
    stageEl,
    `<div class="demo-parallax" id="px-well" style="overflow-y:auto;">
       <div style="height:640px; position:relative;">
         <div class="demo-parallax__layer" data-depth="0.15" style="top:30px; color:var(--pigment-cobalt); font-size:1.6rem;">Sky</div>
         <div class="demo-parallax__layer" data-depth="0.45" style="top:250px; color:var(--pigment-chrome-yellow); font-size:1.3rem;">Clouds</div>
         <div class="demo-parallax__layer" data-depth="0.85" style="top:470px; color:var(--pigment-cream); font-size:1.1rem;">Foreground</div>
       </div>
     </div>`
  );
  const well = stageEl.querySelector("#px-well");
  const layers = [...stageEl.querySelectorAll(".demo-parallax__layer")];

  function onScroll() {
    const st = well.scrollTop;
    layers.forEach((layer) => {
      const depth = parseFloat(layer.dataset.depth);
      layer.style.transform = `translateY(${st * (1 - depth)}px)`;
    });
  }
  well.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------------------------------------------------------------------
   Plate VI — WOW.js: reveal-on-scroll inside a scoped container
   ------------------------------------------------------------------- */
async function runWow(stageEl) {
  replaceIdle(
    stageEl,
    `<div class="demo-scroll-well" id="wow-well" style="height:220px;">
       <div class="demo-scroll-well__spacer">↓ scroll to reveal ↓</div>
       <div class="demo-wow-grid">
         ${Array.from({ length: 6 })
           .map(
             (_, i) =>
               `<div class="demo-wow-card wow fadeInUp" data-wow-delay="${i * 0.08}s"></div>`
           )
           .join("")}
       </div>
       <div class="demo-scroll-well__end"></div>
     </div>`
  );
  loadStyle(CDN.animateCss);
  await loadScript(CDN.wow);
  const well = stageEl.querySelector("#wow-well");
  new WOW.WOW({ scrollContainer: well, boxClass: "wow", live: false }).init();
}

/* ---------------------------------------------------------------------
   Plate VII — Masonry: real cascading grid, reshuffled on click
   ------------------------------------------------------------------- */
async function runMasonry(stageEl) {
  const heights = () => 40 + Math.round(Math.random() * 90);
  replaceIdle(
    stageEl,
    `<div class="demo-masonry" id="masonry-grid">
       ${Array.from({ length: 9 })
         .map(
           (_, i) =>
             `<div class="demo-masonry__item" style="height:${heights()}px; background:${
               ["#1F5FA8", "#2E4B8F", "#3E7C5A", "#E8A33D"][i % 4]
             }"></div>`
         )
         .join("")}
     </div>
     <p style="width:100%;text-align:center;margin-top:0.75rem;font-size:0.72rem;color:var(--ink-muted)">click the grid to reshuffle</p>`
  );
  await loadScript(CDN.masonry);
  const grid = stageEl.querySelector("#masonry-grid");
  const items = [...grid.querySelectorAll(".demo-masonry__item")];
  const msnry = new Masonry(grid, { itemSelector: ".demo-masonry__item", columnWidth: "%", gutter: 8 });

  grid.addEventListener("click", () => {
    items.forEach((item) => (item.style.height = `${heights()}px`));
    msnry.reloadItems();
    msnry.layout();
  });
}

/* ---------------------------------------------------------------------
   Plate VIII — Pixi.js: a small draggable WebGL sprite field
   ------------------------------------------------------------------- */
async function runPixi(stageEl) {
  replaceIdle(stageEl, `<div class="demo-pixi" id="pixi-host"></div>`);
  await loadScript(CDN.pixi);
  const host = stageEl.querySelector("#pixi-host");

  const app = new PIXI.Application();
  await app.init({ background: "#101f3a", resizeTo: host, antialias: true });
  host.appendChild(app.canvas);

  const colors = [0xf4c430, 0xe8a33d, 0x1f5fa8, 0x3e7c5a, 0xf2e9d8];
  const motes = [];

  for (let i = 0; i < 26; i++) {
    const g = new PIXI.Graphics();
    const r = 4 + Math.random() * 8;
    g.circle(0, 0, r).fill(colors[i % colors.length]);
    g.x = Math.random() * app.screen.width;
    g.y = Math.random() * app.screen.height;
    g.eventMode = "static";
    g.cursor = "grab";
    const mote = {
      gfx: g,
      r,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      dragging: false
    };
    g.on("pointerdown", () => (mote.dragging = true));
    g.on("pointerup", () => (mote.dragging = false));
    g.on("pointerupoutside", () => (mote.dragging = false));
    g.on("globalpointermove", (e) => {
      if (mote.dragging) {
        const local = e.getLocalPosition(app.stage);
        g.x = local.x;
        g.y = local.y;
      }
    });
    app.stage.addChild(g);
    motes.push(mote);
  }

  app.ticker.add(() => {
    for (const m of motes) {
      if (m.dragging) continue;
      m.gfx.x += m.vx;
      m.gfx.y += m.vy;
      if (m.gfx.x < m.r || m.gfx.x > app.screen.width - m.r) m.vx *= -1;
      if (m.gfx.y < m.r || m.gfx.y > app.screen.height - m.r) m.vy *= -1;
    }
  });
}

/* ---------------------------------------------------------------------
   Plate IX — Three.js: a lit, rotating wireframe form
   ------------------------------------------------------------------- */
async function runThree(stageEl) {
  replaceIdle(stageEl, `<div class="demo-three" id="three-host"></div>`);
  await loadScript(CDN.three);
  const host = stageEl.querySelector("#three-host");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, host.clientWidth / host.clientHeight, 0.1, 100);
  camera.position.set(0, 0, 4.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  const geometry = new THREE.IcosahedronGeometry(1.3, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    wireframe: true,
    emissive: 0x2e4b8f,
    emissiveIntensity: 0.25
  });
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  scene.add(new THREE.AmbientLight(0x8899cc, 0.6));
  const point = new THREE.PointLight(0xf2e9d8, 1.2);
  point.position.set(3, 3, 3);
  scene.add(point);

  let raf;
  function tick() {
    mesh.rotation.x += 0.004;
    mesh.rotation.y += 0.006;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  tick();

  new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
  }).observe(host);
}

/* ---------------------------------------------------------------------
   Plate X — A-Frame: isolated in its own frame so it never fights the
   parent page for the DOM (A-Frame expects to own <a-scene>'s canvas).
   ------------------------------------------------------------------- */
function runAframe(stageEl) {
  const srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <style>html,body{margin:0;background:#0d1a30;height:100%}</style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/aframe/1.5.0/aframe.min.js"><\/script>
    </head><body>
    <a-scene embedded style="width:100%;height:100%" vr-mode-ui="enabled:false">
      <a-entity light="type: ambient; color: #8899cc; intensity: 0.7"></a-entity>
      <a-entity light="type: point; color: #F2E9D8; intensity: 1.1" position="2 2 2"></a-entity>
      <a-box position="0 1.1 -3" rotation="0 45 0" color="#F4C430" material="wireframe:true">
        <a-animation attribute="rotation" to="0 405 0" dur="6000" easing="linear" repeat="indefinite"></a-animation>
      </a-box>
      <a-sky color="#1B2A4A"></a-sky>
      <a-entity camera look-controls position="0 1.2 0"></a-entity>
    </a-scene>
    </body></html>`;

  replaceIdle(
    stageEl,
    `<div class="demo-aframe-frame"><iframe title="A-Frame demo scene" sandbox="allow-scripts" srcdoc="${srcdoc.replace(
      /"/g,
      "&quot;"
    )}"></iframe></div>`
  );
}

/* ---------------------------------------------------------------------
   Wire every "Run demo" button to its handler, once, on click.
   ------------------------------------------------------------------- */
const RUNNERS = {
  gsap: runGsap,
  anime: runAnime,
  velocity: runVelocity,
  scrollmagic: runScrollMagic,
  parallax: runParallax,
  wow: runWow,
  masonry: runMasonry,
  pixi: runPixi,
  three: runThree,
  aframe: runAframe
};

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-run]");
  if (!btn) return;

  const key = btn.dataset.run;
  const runner = RUNNERS[key];
  const stageEl = btn.closest(".demo-stage__canvas");
  if (!runner || !stageEl || stageEl.dataset.loaded === "true") return;

  stageEl.dataset.loaded = "true";
  btn.disabled = true;
  btn.textContent = "Loading…";

  try {
    await runner(stageEl);
  } catch (err) {
    showError(stageEl, err);
  }
});

// Demos that don't need an external library and are cheap to run can
// start themselves once their plate scrolls into view, so the page
// feels alive on first pass without waiting for a click everywhere.
const AUTO_RUN = new Set(["parallax"]);
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const stage = entry.target;
      const key = stage.closest(".demo-stage")?.dataset.demo;
      if (AUTO_RUN.has(key) && stage.dataset.loaded !== "true") {
        stage.dataset.loaded = "true";
        runParallax(stage);
      }
      observer.unobserve(stage);
    }
  },
  { threshold: 0.4 }
);

document.querySelectorAll(".demo-stage__canvas").forEach((el) => observer.observe(el));
