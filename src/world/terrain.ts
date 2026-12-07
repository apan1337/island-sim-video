// Ring island around a lagoon, with the Center Isle in the middle. Pure math: no three.js.
export const SEED = 11;
export const R0 = 82;      // ring centre-line radius
export const HW = 20;      // ring half width

export function mulberry32(a: number) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hash2(ix: number, iz: number, s: number) { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(s | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x: number, z: number, s: number) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz; }
export function fbm(x: number, z: number, s: number, oct = 5) { let v = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += amp * vnoise(x * f, z * f, s + i * 17); n += amp; amp *= 0.5; f *= 2.03; } return v / n; }

export function landMask(x: number, z: number) {
  const r = Math.hypot(x, z);
  const off = (fbm(x * 0.02 + 5, z * 0.02 - 3, SEED) - 0.5) * 16;
  const edge = (fbm(x * 0.06 - 9, z * 0.06 + 2, SEED + 4) - 0.5) * 7;
  const ring = 1 - sstep(HW - 5, HW + 3, Math.abs(r - R0 - off) + edge);
  const isle = 1 - sstep(6.5, 11.5, r + (fbm(x * 0.12, z * 0.12, SEED + 7) - 0.5) * 5);
  return Math.max(ring, isle);
}

export function heightAt(x: number, z: number) {
  const r = Math.hypot(x, z);
  const land = landMask(x, z);
  const floor = r < R0 - HW ? -2.6 - 1.5 * sstep(20, 0, r) * 0 : -2.6 - 5.5 * sstep(R0 - 4, R0 + HW + 10, r); // lagoon is shallow
  const hills = fbm(x * 0.035 + 11, z * 0.035 + 5, SEED + 3);
  const ridge = Math.pow(sstep(0.55, 0.85, fbm(x * 0.022 - 40, z * 0.022 + 9, SEED + 9)), 1.6);
  const inland = sstep(0.35, 1, land);
  const base = 1.4 + hills * 5 * inland + ridge * 22 * inland;
  return floor + (base - floor) * land;
}
