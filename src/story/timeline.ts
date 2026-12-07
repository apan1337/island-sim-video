// Turns the storyboard into absolute times (seconds) and answers "what is on screen at time t".
import { SECTIONS, TIMELAPSE_SECONDS, type Beat, type Section, type Shot } from './storyboard';

export const FPS = 30;
const WORDS_PER_SECOND = 2.6;   // used only for the last section, which has no next timestamp
const BEAT_PAUSE_WORDS = 3;     // every beat gets a little breathing room

export interface TimedBeat extends Beat { t0: number; t1: number; si: number; bi: number }
export interface TimedSection extends Section { t0: number; t1: number; si: number; timed: TimedBeat[] }

const secs = (at: string) => { const [m, s] = at.split(':').map(Number); return m * 60 + s; };
const words = (s: string) => s.trim().split(/\s+/).length;

export const TIMED: TimedSection[] = SECTIONS.map((s, si) => {
  const t0 = secs(s.at);
  const w = s.beats.map(b => words(b.say) + BEAT_PAUSE_WORDS);
  const total = w.reduce((a, b) => a + b, 0);
  const t1 = si + 1 < SECTIONS.length ? secs(SECTIONS[si + 1].at) : t0 + total / WORDS_PER_SECOND + 1.5;
  let acc = t0;
  const timed = s.beats.map((b, bi) => { const d = (t1 - t0) * w[bi] / total; const tb = { ...b, t0: acc, t1: acc + d, si, bi }; acc += d; return tb; });
  return { ...s, t0, t1, si, timed };
});

// "front" shots alternate between the northern and southern border so wars are seen from both sides.
{ let n = 0; for (const s of TIMED) for (const b of s.timed) if (b.shot === 'front') b.shot = (n++ % 2 === 0 ? 'north' : 'south') as Shot; }

export const NARRATION_END = TIMED[TIMED.length - 1].t1;
export const DURATION = NARRATION_END + TIMELAPSE_SECONDS;
export const DURATION_FRAMES = Math.ceil(DURATION * FPS);
export const ALL_BEATS: TimedBeat[] = TIMED.flatMap(s => s.timed);

export function sectionAt(t: number): TimedSection | null {
  if (t >= NARRATION_END) return null; // timelapse
  for (let i = TIMED.length - 1; i >= 0; i--) if (t >= TIMED[i].t0) return TIMED[i];
  return TIMED[0];
}
export function beatAt(t: number): TimedBeat | null {
  const s = sectionAt(t); if (!s) return null;
  for (let i = s.timed.length - 1; i >= 0; i--) if (t >= s.timed[i].t0) return s.timed[i];
  return s.timed[0];
}
export const screenAt = (t: number) => sectionAt(t)?.screen ?? 'timelapse';

// ---------- world year ----------
const storyKeys: [number, number][] = [];
{ let last = -1;
  for (const s of TIMED) if (s.screen === 'story') for (const b of s.timed) {
    if (b.year != null && b.year > last) { storyKeys.push([b.t0 + 0.15, b.year]); last = b.year; }
    if (b.panel) storyKeys.push([b.t1, last]); // hold the year while a check-in panel is up
  } }
const STORY_END = TIMED.filter(s => s.screen === 'story').at(-1)!.t1;
storyKeys.push([STORY_END, 1000]);

function lerpKeys(k: [number, number][], t: number) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) {
    const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); return k[i][1] + (k[i + 1][1] - k[i][1]) * u; }
  return k[k.length - 1][1];
}
export function yearAt(t: number): number {
  const s = sectionAt(t);
  if (!s) { const u = Math.min(1, (t - NARRATION_END) / (TIMELAPSE_SECONDS - 2)); return 1000 * (u * u * (3 - 2 * u)); }
  if (s.holdYear != null) return s.holdYear;
  return lerpKeys(storyKeys, t);
}

// ---------- camera shots ----------
export interface ShotState { prev: Shot; cur: Shot; mix: number; tPrev: number; tCur: number }
const TRANSITION = 2.4;
interface ShotKey { t: number; shot: Shot; cut: boolean }
const shotKeys: ShotKey[] = [];
for (const s of TIMED) {
  let first = true;
  const def: Shot = s.screen === 'ledger' || s.screen === 'runs' ? 'top' : 'overview';
  if (!s.timed[0].shot) shotKeys.push({ t: s.t0, shot: def, cut: true });
  for (const b of s.timed) if (b.shot) {
    const last = shotKeys.at(-1);
    if (!last || last.shot !== b.shot || first) shotKeys.push({ t: b.t0, shot: b.shot, cut: first });
    first = false;
  }
}
shotKeys.push({ t: NARRATION_END, shot: 'top', cut: true });

export function shotAt(t: number): ShotState {
  let i = 0; while (i + 1 < shotKeys.length && shotKeys[i + 1].t <= t) i++;
  const cur = shotKeys[i], prev = shotKeys[Math.max(0, i - 1)];
  const u = cur.cut || i === 0 ? 1 : Math.min(1, (t - cur.t) / TRANSITION);
  const mix = u * u * u * (u * (u * 6 - 15) + 10);
  return { prev: prev.shot, cur: cur.shot, mix, tPrev: prev.t, tCur: cur.t };
}

/** Town names to label at time t (the beat that mentions them, plus a little either side). */
export function labelsAt(t: number): { name: string; alpha: number }[] {
  const out: { name: string; alpha: number }[] = [];
  for (const b of ALL_BEATS) if (b.label && t > b.t0 - 0.5 && t < b.t1 + 2) {
    const a = Math.min(1, (t - b.t0 + 0.5) / 0.6, (b.t1 + 2 - t) / 0.8); out.push({ name: b.label, alpha: Math.max(0, a) });
  }
  return out;
}
