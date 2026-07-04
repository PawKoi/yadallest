// Pigments drawn from Van Gogh's own palette during the Saint-Rémy
// period (Starry Night, Wheatfield with Cypresses): heavy on
// Prussian and cobalt blues, chrome yellow and ochre for light,
// a little viridian, and a rare spark of vermilion.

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

export function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}
