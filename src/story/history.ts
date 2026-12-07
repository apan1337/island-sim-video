// Every number in this file is taken from the episode script (src/story/script.md).
// Values between the script's checkpoints are interpolated for the animation.

export type Side = 'ten' | 'hundred';
export const SIDES: Side[] = ['ten', 'hundred'];

export const SIDE_INFO: Record<Side, { name: string; short: string; color: string; rebel: string }> = {
  ten:     { name: 'The Ten',     short: 'TEN',     color: '#4f9dff', rebel: '#a77bff' },
  hundred: { name: 'The Hundred', short: 'HUNDRED', color: '#f2a541', rebel: '#c4574a' },
};

type K = [number, number][];

/** Population checkpoints (people). */
export const POP: Record<Side, K> = {
  ten:     [[0, 10], [100, 66], [200, 355], [300, 2437], [400, 7548], [500, 13488], [600, 18921], [700, 35206], [800, 73983], [900, 110067], [1000, 139486]],
  hundred: [[0, 100], [100, 989], [200, 5689], [300, 12033], [400, 16556], [500, 24077], [600, 30745], [700, 42917], [800, 72686], [900, 124859], [1000, 161980]],
};

/** Towns founded per side until the island is full (year 621). After that, ownership changes only in wars. */
export const TOWNS_FOUNDED: Record<Side, K> = {
  ten:     [[0, 1], [96, 1], [97, 2], [100, 2], [200, 6], [300, 27], [400, 56], [500, 86], [600, 115], [621, 123]],
  hundred: [[0, 1], [1, 2], [100, 13], [200, 47], [300, 78], [400, 108], [500, 136], [600, 169], [621, 177]],
};
export const ISLAND_FULL = 621;

/** Life expectancy. Script gives 0-600, 900 and 1000 for the Ten; 700/800 are interpolated. */
export const LIFE: Record<Side, K> = {
  ten:     [[0, 38], [100, 39], [200, 43], [300, 54], [400, 57], [500, 61], [600, 61], [900, 79], [1000, 79]],
  hundred: [[0, 38], [100, 38], [200, 39], [300, 40], [400, 41], [500, 42], [542, 42], [600, 49], [911, 49], [1000, 60]],
};

export const TECHS = ['Pottery', 'Boats', 'Writing', 'Medicine', 'Walls', 'Schools', 'Printing', 'Gunpowder',
  'Sanitation', 'Steam power', 'Electricity', 'Railways', 'Vaccine'] as const;
export type Tech = typeof TECHS[number];

/** Year each side gets each tech; null = never. */
export const TECH_YEAR: Record<Side, Record<Tech, number | null>> = {
  ten: { Pottery: 104, Boats: 245, Writing: 175, Medicine: 222, Walls: 249, Schools: 327, Printing: 445, Gunpowder: 476,
    Sanitation: 672, 'Steam power': 671, Electricity: 740, Railways: 791, Vaccine: 899 },
  hundred: { Pottery: 61, Boats: 86, Writing: 183, Medicine: null, Walls: 299, Schools: 487, Printing: 444, Gunpowder: 486,
    Sanitation: 542, 'Steam power': null, Electricity: 824, Railways: 770, Vaccine: 911 },
};

export interface Plague { year: number; side: Side; deaths: number }
export const PLAGUES: Plague[] = [
  { year: 178, side: 'ten', deaths: 17 },
  { year: 400, side: 'hundred', deaths: 1770 },
  { year: 510, side: 'hundred', deaths: 2156 },
  { year: 596, side: 'ten', deaths: 1087 },
  { year: 623, side: 'hundred', deaths: 1878 },
  { year: 746, side: 'hundred', deaths: 1157 },
  { year: 760, side: 'ten', deaths: 1941 },
  { year: 826, side: 'ten', deaths: 1209 },
  { year: 883, side: 'hundred', deaths: 10516 },
  { year: 897, side: 'ten', deaths: 5130 },
  { year: 929, side: 'ten', deaths: 2389 },
  { year: 931, side: 'hundred', deaths: 2943 },
];

export interface War { n: number; start: number; end: number; declaredBy: Side; deaths: number; tenTake: number; hundredTake: number; battles?: number }
export const WARS: War[] = [
  { n: 1, start: 621, end: 668, declaredBy: 'hundred', deaths: 247, tenTake: 5, hundredTake: 5, battles: 42 },
  { n: 2, start: 698, end: 710, declaredBy: 'hundred', deaths: 211, tenTake: 3, hundredTake: 2 },
  { n: 3, start: 828, end: 831, declaredBy: 'hundred', deaths: 133, tenTake: 0, hundredTake: 0 },
  { n: 4, start: 850, end: 875, declaredBy: 'hundred', deaths: 1729, tenTake: 7, hundredTake: 2 },
  { n: 5, start: 884, end: 903, declaredBy: 'ten', deaths: 1455, tenTake: 5, hundredTake: 6 },
];

export interface CivilWar { side: Side; start: number; end: number; towns: number }
export const CIVIL_WARS: CivilWar[] = [
  { side: 'hundred', start: 447, end: 457, towns: 5 },
  { side: 'ten', start: 615, end: 627, towns: 5 },
  { side: 'ten', start: 882, end: 886, towns: 10 },
];

export interface Reform { year: number; side: Side; ok: boolean; deaths: number }
export const REFORMS: Reform[] = [
  { year: 289, side: 'ten', ok: true, deaths: 0 },
  { year: 342, side: 'ten', ok: true, deaths: 0 },
  { year: 366, side: 'ten', ok: false, deaths: 12 },
  { year: 374, side: 'ten', ok: false, deaths: 34 },
  { year: 471, side: 'hundred', ok: false, deaths: 89 },
  { year: 543, side: 'ten', ok: true, deaths: 0 },
  { year: 555, side: 'ten', ok: false, deaths: 89 },
  { year: 673, side: 'ten', ok: false, deaths: 141 },
  { year: 712, side: 'ten', ok: true, deaths: 0 },
  { year: 892, side: 'ten', ok: true, deaths: 0 },
];

export const FIRST_WALLED: Record<Side, { year: number; town: string }> = {
  hundred: { year: 336, town: 'Oakwick' },
  ten: { year: 366, town: 'Quantahold' },
};

/** The Hundred land on the Center Isle. */
export const CENTER_ISLE_CLAIM = 86;

// ---------- interpolation helpers ----------
export function lin(k: K, x: number): number {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [x0, y0] = k[i], [x1, y1] = k[i + 1];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return k[k.length - 1][1];
}
/** Geometric interpolation: populations grow exponentially between checkpoints. */
export function geo(k: K, x: number): number {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [x0, y0] = k[i], [x1, y1] = k[i + 1];
    if (x <= x1) return y0 * Math.pow(y1 / y0, (x - x0) / (x1 - x0));
  }
  return k[k.length - 1][1];
}

/** Population with visible dips right after each plague. */
export function popAt(side: Side, year: number): number {
  let p = geo(POP[side], year);
  for (const pl of PLAGUES) if (pl.side === side && year >= pl.year) {
    const age = year - pl.year;
    p -= pl.deaths * Math.min(1, age / 1.5) * Math.exp(-age / 14);
  }
  return Math.max(0, p);
}
export const lifeAt = (side: Side, year: number) => lin(LIFE[side], year);
export const townsFoundedAt = (side: Side, year: number) => Math.floor(lin(TOWNS_FOUNDED[side], year) + 1e-6);
export const techCount = (side: Side, year: number) => TECHS.filter(t => { const y = TECH_YEAR[side][t]; return y != null && y <= year; }).length;
export const latestTech = (side: Side, year: number): Tech | null => {
  let best: Tech | null = null, by = -1;
  for (const t of TECHS) { const y = TECH_YEAR[side][t]; if (y != null && y <= year && y > by) { best = t; by = y; } }
  return best;
};
export const hasTech = (side: Side, t: Tech, year: number) => { const y = TECH_YEAR[side][t]; return y != null && y <= year; };
export const activeWar = (year: number) => WARS.find(w => year >= w.start && year < w.end) || null;
