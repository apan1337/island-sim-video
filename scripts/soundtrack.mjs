// Mixes the episode soundtrack with ffmpeg: each narration clip at its section's start, and the
// music bed under it (low under the voice, up for the outro timelapse, faded in and out).
// Same timing as src/story/timeline.ts and the same music levels as src/Episode.tsx.
//   node scripts/soundtrack.mjs  -> out/soundtrack.wav
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const VO_LEAD = 0.5, VO_TAIL = 1.3, TIMELAPSE = 20, BASE = 0.16, LAPSE = Math.min(1, BASE * 3.5);
const { sections } = JSON.parse(fs.readFileSync(path.join(root, 'src/story/voiceover.json'), 'utf8'));

let t = 0; const at = [];
for (const s of sections) { at.push(t + VO_LEAD); t += VO_LEAD + s.dur + VO_TAIL; }
const narrationEnd = t, end = t + TIMELAPSE;

const inputs = [], parts = [];
sections.forEach((s, i) => {
  inputs.push('-i', path.join(root, 'public', s.file));
  const ms = Math.round(at[i] * 1000);
  parts.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${i}]`);
});
const m = sections.length;
inputs.push('-i', path.join(root, 'public/music-bed.mp3'));
const lapse = `min(1,max(0,(t-${narrationEnd - 0.5})/2.5))`;
const fade = `min(min(1,t/2),max(0,(${end}-t)/3))`;
parts.push(`[${m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${end},volume='${fade}*(${BASE}+${LAPSE - BASE}*${lapse})':eval=frame[mus]`);
parts.push(`${sections.map((_, i) => `[v${i}]`).join('')}amix=inputs=${m}:normalize=0[vo]`);
parts.push(`[vo][mus]amix=inputs=2:normalize=0:duration=longest,atrim=0:${end}[out]`);

const out = path.join(root, 'out/soundtrack.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', parts.join(';'), '-map', '[out]', '-ar', '48000', out], { stdio: 'inherit' });
console.log(`soundtrack: ${end.toFixed(1)} s -> out/soundtrack.wav`);
