// Compact 2D simplex noise, seeded per page load so every visit
// paints a slightly different sky. Based on the classic Gustavson
// simplex construction.

export function makeNoise2D(seed = Math.random()) {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;

  // simple xorshift PRNG seeded from the given seed, used only to
  // shuffle the permutation table deterministically per session
  let s = (seed * 4294967296) >>> 0 || 1;
  function rand() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    s = s >>> 0;
    return s / 4294967295;
  }

  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
  }

  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const grad2 = [
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [1, 0], [-1, 0], [1, 0], [-1, 0],
    [0, 1], [0, -1], [0, 1], [0, -1]
  ];

  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;

  function corner(gi, x, y) {
    let t = 0.5 - x * x - y * y;
    if (t < 0) return 0;
    t *= t;
    const g = grad2[gi];
    return t * t * (g[0] * x + g[1] * y);
  }

  return function noise2D(xin, yin) {
    const sk = (xin + yin) * F2;
    const i = Math.floor(xin + sk);
    const j = Math.floor(yin + sk);
    const t = (i + j) * G2;
    const X0 = i - t, Y0 = j - t;
    const x0 = xin - X0, y0 = yin - Y0;

    let i1, j1;
    if (x0 > y0) { i1 = 1; j1 = 0; } else { i1 = 0; j1 = 1; }

    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;

    const ii = i & 255, jj = j & 255;
    const gi0 = perm[ii + perm[jj]] % 12;
    const gi1 = perm[ii + i1 + perm[jj + j1]] % 12;
    const gi2 = perm[ii + 1 + perm[jj + 1]] % 12;

    const n0 = corner(gi0, x0, y0);
    const n1 = corner(gi1, x1, y1);
    const n2 = corner(gi2, x2, y2);

    return 70 * (n0 + n1 + n2);
  };
}
