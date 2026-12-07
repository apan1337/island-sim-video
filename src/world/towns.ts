// Town sites, founding order, ownership changes in wars, civil-war breakaways and town sizes.
// Pure data (no three.js) so both the 3D world and the HUD use exactly the same towns.
import { heightAt, hash2, mulberry32, R0, SEED } from './terrain';
import { CIVIL_WARS, ISLAND_FULL, WARS, popAt, townsFoundedAt, type Side, FIRST_WALLED, TECH_YEAR } from '../story/history';

export interface Town {
  id: number; x: number; z: number; y: number; angle: number;
  side: Side;            // founding side
  order: number;         // founding order within its side
  founded: number;       // year
  weight: number;        // relative size
  name?: string;
  owners: { year: number; side: Side }[]; // ownership changes (first entry = founding)
  rebel: { start: number; end: number }[];
  walledFrom: number;    // year the town gets walls (Infinity = never)
  center: boolean;       // on the Center Isle
}

const TOTAL = 300, TEN_RING = 123, CENTER_SITES = 2;
const rand = mulberry32(SEED * 7919);

// ---------- sites ----------
function sample(): { x: number; z: number; center: boolean }[] {
  for (let minD = 7.6; minD > 4; minD -= 0.2) {
    const ring: { x: number; z: number; center: boolean }[] = [];
    const r = mulberry32(SEED * 31 + Math.round(minD * 10));
    for (let i = 0; i < 60000 && ring.length < TOTAL - CENTER_SITES; i++) {
      const a = r() * Math.PI * 2, rr = R0 + (r() - 0.5) * 50, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const h = heightAt(x, z);
      if (h < 1.3 || h > 8.5) continue;
      if (Math.abs(heightAt(x + 2.5, z) - h) > 1.6 || Math.abs(heightAt(x, z + 2.5) - h) > 1.6) continue;
      if (ring.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < minD * minD)) continue;
      ring.push({ x, z, center: false });
    }
    if (ring.length < TOTAL - CENTER_SITES) continue;
    const center: { x: number; z: number; center: boolean }[] = [];
    for (let i = 0; i < 4000 && center.length < CENTER_SITES; i++) {
      const x = (r() - 0.5) * 14, z = (r() - 0.5) * 14;
      if (heightAt(x, z) < 1.2 || center.some(o => Math.hypot(o.x - x, o.z - z) < 6)) continue;
      center.push({ x, z, center: true });
    }
    while (center.length < CENTER_SITES) center.push({ x: center.length * 5 - 2.5, z: 0, center: true });
    return [...ring, ...center];
  }
  throw new Error('could not place towns');
}

function invertFounding(side: Side, index: number): number {
  for (let y = 0; y <= ISLAND_FULL; y += 0.25) if (townsFoundedAt(side, y) > index) return y;
  return ISLAND_FULL;
}

function build(): Town[] {
  const sites = sample();
  const ring = sites.filter(s => !s.center).map(s => ({ ...s, angle: Math.atan2(s.z, s.x) }));
  ring.sort((a, b) => Math.abs(a.angle) - Math.abs(b.angle));           // east (angle 0) first
  const ten = ring.slice(0, TEN_RING), hundredRing = ring.slice(TEN_RING);
  const noisy = (v: number) => v + (rand() - 0.5) * 0.22;
  ten.sort((a, b) => noisy(Math.abs(a.angle)) - noisy(Math.abs(b.angle)));
  hundredRing.sort((a, b) => noisy(Math.PI - Math.abs(a.angle)) - noisy(Math.PI - Math.abs(b.angle)));
  const centers = sites.filter(s => s.center).map(s => ({ ...s, angle: Math.atan2(s.z, s.x) }));
  const hundred = [...hundredRing];
  hundred.splice(13, 0, centers[0]); hundred.splice(70, 0, centers[1]);   // first Center Isle town just after the year-86 landing

  const towns: Town[] = [];
  const add = (s: { x: number; z: number; center: boolean; angle: number }, side: Side, order: number) => {
    const founded = invertFounding(side, order);
    towns.push({ id: towns.length, x: s.x, z: s.z, y: heightAt(s.x, s.z), angle: s.angle, side, order, founded,
      weight: 0.65 + rand() * 0.7, owners: [{ year: founded, side }], rebel: [], walledFrom: Infinity, center: s.center });
  };
  ten.forEach((s, i) => add(s, 'ten', i));
  hundred.forEach((s, i) => add(s, 'hundred', i));

  const bySide = (side: Side, i: number) => towns.find(t => t.side === side && t.order === i)!;
  bySide('hundred', 1).name = 'Oakstead';
  const stone = bySide('hundred', 2); stone.name = 'Stoneford'; stone.weight = 2.2;
  bySide('hundred', 40).name = 'Oakwick';
  bySide('ten', 4).name = 'Quantahold';

  // walls: the named first-walled town, then a growing share of towns on that side
  for (const side of ['ten', 'hundred'] as Side[]) {
    const first = FIRST_WALLED[side];
    for (const t of towns.filter(t => t.side === side)) {
      if (t.name === first.town) { t.walledFrom = first.year; continue; }
      const h = hash2(t.id, 77, SEED);
      if (h < 0.7) t.walledFrom = Math.max(first.year + 4, TECH_YEAR[side].Walls ?? first.year, t.founded + 5) + h * 240;
    }
  }
  return towns;
}

export const TOWNS: Town[] = build();
export const townByName = (name: string) => TOWNS.find(t => t.name === name);
export const capital = (side: Side) => TOWNS.find(t => t.side === side && t.order === 0)!;

export function ownerAt(t: Town, year: number): Side {
  let s = t.owners[0].side; for (const o of t.owners) if (o.year <= year) s = o.side; return s;
}
export const existsAt = (t: Town, year: number) => year >= t.founded;
export const isRebel = (t: Town, year: number) => t.rebel.some(r => year >= r.start && year < r.end);

// ---------- wars: towns change hands one at a time across each war, at the nearest frontier ----------
{
  const flips: { year: number; taker: Side }[] = [];
  for (const w of WARS) {
    const list: Side[] = [];
    for (let i = 0; i < Math.max(w.tenTake, w.hundredTake); i++) { if (i < w.tenTake) list.push('ten'); if (i < w.hundredTake) list.push('hundred'); }
    list.forEach((taker, i) => flips.push({ year: w.start + (w.end - w.start) * (i + 1) / (list.length + 1), taker }));
  }
  flips.sort((a, b) => a.year - b.year);
  let north = true;
  for (const f of flips) {
    const loser: Side = f.taker === 'ten' ? 'hundred' : 'ten';
    const own = TOWNS.filter(t => ownerAt(t, f.year) === f.taker && !t.center);
    const cands = TOWNS.filter(t => ownerAt(t, f.year) === loser && !t.center && (north ? t.z < 0 : t.z >= 0));
    let best: Town | null = null, bd = Infinity;
    for (const c of cands) for (const o of own) { const d = Math.hypot(c.x - o.x, c.z - o.z); if (d < bd) { bd = d; best = c; } }
    if (best) best.owners.push({ year: f.year, side: f.taker });
    north = !north;
  }
}

// ---------- civil wars: a contiguous block of towns breaks away, then rejoins ----------
{
  CIVIL_WARS.forEach((cw, k) => {
    const mine = TOWNS.filter(t => ownerAt(t, cw.start) === cw.side && existsAt(t, cw.start) && !t.center);
    const cap = capital(cw.side);
    // seed: a town far from the capital, alternating north/south
    const seed = mine.filter(t => (k % 2 === 0 ? t.z < 0 : t.z >= 0)).sort((a, b) =>
      Math.hypot(b.x - cap.x, b.z - cap.z) - Math.hypot(a.x - cap.x, a.z - cap.z))[Math.floor(mine.length * 0.12)] || mine[0];
    mine.sort((a, b) => Math.hypot(a.x - seed.x, a.z - seed.z) - Math.hypot(b.x - seed.x, b.z - seed.z));
    mine.slice(0, cw.towns).forEach(t => t.rebel.push({ start: cw.start, end: cw.end }));
  });
}

// ---------- sizes ----------
export function townCounts(year: number): Record<Side, number> {
  const c = { ten: 0, hundred: 0 };
  for (const t of TOWNS) if (existsAt(t, year)) c[ownerAt(t, year)]++;
  return c;
}

/** Population of every town at a given year (side population split by town weight and age). */
export function townPops(year: number): Float32Array {
  const pops = new Float32Array(TOWNS.length);
  for (const side of ['ten', 'hundred'] as Side[]) {
    let sum = 0;
    const w = new Float32Array(TOWNS.length);
    for (const t of TOWNS) if (existsAt(t, year) && ownerAt(t, year) === side) {
      const age = year - t.founded;
      // the Ten's towns even out into cities; the Hundred keep many small towns
      const evenness = side === 'ten' ? Math.min(1, year / 700) : 0;
      w[t.id] = (t.weight * (1 - evenness) + evenness) * (0.25 + Math.min(1, age / 120)); sum += w[t.id];
    }
    const P = popAt(side, year);
    if (sum > 0) for (const t of TOWNS) if (w[t.id] > 0) pops[t.id] = P * w[t.id] / sum;
  }
  return pops;
}

/** Centre of the frontier between the two sides, north (z<0) or south (z>=0). */
export function frontPoint(year: number, north: boolean): { x: number; z: number } {
  let best: [Town, Town] | null = null, bd = Infinity;
  const half = TOWNS.filter(t => existsAt(t, year) && !t.center && (north ? t.z < 0 : t.z >= 0));
  const ten = half.filter(t => ownerAt(t, year) === 'ten'), hun = half.filter(t => ownerAt(t, year) === 'hundred');
  for (const a of ten) for (const b of hun) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < bd) { bd = d; best = [a, b]; } }
  if (best) return { x: (best[0].x + best[1].x) / 2, z: (best[0].z + best[1].z) / 2 };
  // before the borders meet: the gap between the two sides' most advanced towns
  const ang = north ? -1.1 : 1.1;
  return { x: Math.cos(ang) * R0, z: Math.sin(ang) * R0 };
}

/** The civil war closest in time to `year`, and the centroid of its rebel towns. */
export function rebelsPoint(year: number): { x: number; z: number } {
  let best = CIVIL_WARS[0]; for (const c of CIVIL_WARS) if (Math.abs(c.start - year) < Math.abs(best.start - year)) best = c;
  const rebels = TOWNS.filter(t => t.rebel.some(r => r.start === best.start));
  const n = rebels.length || 1;
  return { x: rebels.reduce((a, t) => a + t.x, 0) / n, z: rebels.reduce((a, t) => a + t.z, 0) / n };
}
