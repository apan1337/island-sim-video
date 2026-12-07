// Pure data helpers shared by the 3D world and the React HUD.
export type Keys = [number, number][];
export interface Settlement { id: string; faction: number; x: number; z: number; founded: number; growth: number;
  maxHuts: number; maxPop: number; startPop?: number; farming?: number; wall?: number; }
export interface Card { t0: number; t1: number; kicker: string; title: string; }
export interface Episode {
  title: string; seed: number; fps: number; duration: number; width: number; height: number;
  factions: { name: string; color: string }[];
  settlements: Settlement[];
  audio?: { narration?: string; music?: string; musicVolume?: number };
  timeline: { year: Keys; overlay: Keys; tiltShift: Keys; shareBar: Keys; cards: Card[];
    camera: { t: number; pos: number[]; target: number[]; rel?: string }[] };
}

export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Piecewise keyframes [[seconds, value], ...]; ease = smoothstep between keys. */
export function keys(k: Keys, t: number, ease = false): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, v0] = k[i], [t1, v1] = k[i + 1];
    if (t <= t1) { let u = (t - t0) / (t1 - t0); if (ease) u = u * u * (3 - 2 * u); return v0 + (v1 - v0) * u; }
  }
  return k[k.length - 1][1];
}
export const grow = (s: Settlement, year: number) => year < s.founded ? 0 : sstep(0, 1, (year - s.founded) / s.growth);
export const popOf = (s: Settlement, year: number) => year < s.founded ? 0 : (s.startPop || 25) + (s.maxPop - (s.startPop || 25)) * grow(s, year);
export const factionPops = (ep: Episode, year: number) =>
  ep.factions.map((_, i) => ep.settlements.filter(s => s.faction === i).reduce((a, s) => a + popOf(s, year), 0));
