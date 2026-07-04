// Pigments drawn from Van Gogh's own palette during the Saint-Rémy
// period (Starry Night, Wheatfield with Cypresses): heavy on
// Prussian and cobalt blues, chrome yellow and ochre for light,
// a little viridian, and a rare spark of vermilion.
//
// This module is imported by the paint engine, the Starcatcher game,
// and the Atelier Notes demos, so every corner of the site draws from
// the same box of pigments.

// Pawan Koirala - MIT to all

export const PALETTE = [
  { color: "#1B2A4A", weight: 22 }, // Prussian blue, deep sky
  { color: "#2E4B8F", weight: 20 }, // ultramarine
  { color: "#1F5FA8", weight: 14 }, // cobalt blue
  { color: "#F4C430", weight: 16 }, // chrome yellow, stars
  { color: "#E8A33D", weight: 10 }, // golden ochre
  { color: "#3E7C5A", weight: 10 }, // viridian
  { color: "#F2E9D8", weight: 6 },  // starlight cream
  { color: "#C1440E", weight: 2 }   // vermilion, rare accent
];

const TOTAL_WEIGHT = PALETTE.reduce((sum, p) => sum + p.weight, 0);

export function pickColor() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const p of PALETTE) {
    if (r < p.weight) return p.color;
    r -= p.weight;
  }
  return PALETTE[0].color;
}

// Weighted pick restricted to the "warm" pigments (yellow, ochre,
// vermilion). Used where something needs to visually read as light
// or a reward, e.g. Starcatcher's collectible motes.
const WARM_COLORS = ["#F4C430", "#E8A33D", "#C1440E"];
export function pickWarmColor() {
  return WARM_COLORS[Math.floor(Math.random() * WARM_COLORS.length)];
}

// Weighted pick restricted to the "cool" pigments (the blues). Used
// for anything that should read as sky, water, or hazard.
const COOL_COLORS = ["#1B2A4A", "#2E4B8F", "#1F5FA8"];
export function pickCoolColor() {
  return COOL_COLORS[Math.floor(Math.random() * COOL_COLORS.length)];
}

export function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

// Linear-interpolate between two hex colors, 0 = a, 1 = b. Used for
// score-based tinting in the game and hover states in demos.
export function lerpColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}
