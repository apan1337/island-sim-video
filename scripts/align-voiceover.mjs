// Times each beat inside its section's narration clip (public/vo/NN.mp3) and writes
// src/story/voiceover.json, which timeline.ts uses in place of the estimated timestamps.
//   node --experimental-strip-types scripts/align-voiceover.mjs
// Each beat starts just before its first spoken word, from voiceover/words/NN.json (a transcript with
// word timings). Without one, a beat's start is estimated from its share of the section's text and
// moved to the nearest pause in the audio (ffmpeg silencedetect).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { SECTIONS } from '../src/story/storyboard.ts';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SNAP = 3.0; // seconds either side of the estimate to look for a pause

// Preferred: word timings from a transcript of the clip (voiceover/words/NN.json, ElevenLabs Scribe).
// The script's words are matched to the transcript's in order, and each beat starts just before its first word.
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
function fromWords(si, s) {
  const f = path.join(root, 'voiceover/words', `${String(si).padStart(2, '0')}.json`);
  if (!fs.existsSync(f)) return null;
  const heard = JSON.parse(fs.readFileSync(f, 'utf8')).words.filter(w => w.type === 'word').map(w => ({ k: norm(w.text), start: w.start }));
  const beats = [0];
  let j = 0;
  s.beats.forEach((b, bi) => {
    const mine = b.say.split(/\s+/).map(norm).filter(Boolean);
    if (bi > 0) {
      // find the beat's first two words in the transcript, searching forward from where the last beat was found
      let at = -1;
      for (let k = j; k < heard.length && at < 0; k++) if (heard[k].k === mine[0] && (!mine[1] || heard[k + 1]?.k === mine[1])) at = k;
      if (at < 0) throw new Error(`section ${si} beat ${bi}: "${b.say.slice(0, 30)}" not found in transcript`);
      beats.push(+Math.max(0, heard[at].start - 0.15).toFixed(3));
      j = at;
    }
    j += mine.length - 1;
  });
  return beats;
}

const out = { sections: [] };
function fromPauses(s, pauses, speechStart, speechEnd) {
  // spoken length: numbers take longer to say than to write ("1,157" = "one thousand one hundred fifty-seven")
  const spoken = t => t.replace(/\d[\d,.]*/g, n => 'x'.repeat(Math.min(40, 7 * n.replace(/[^\d]/g, '').length + 4))).length + 6;
  const L = s.beats.map(b => spoken(b.say)), total = L.reduce((a, b) => a + b, 0);
  const est = []; { let acc = 0; for (let bi = 1; bi < L.length; bi++) { acc += L[bi - 1]; est.push(speechStart + (speechEnd - speechStart) * acc / total); } }
  // choose one pause per boundary, in order, minimising the total distance to the estimates (dynamic programming)
  const P = pauses.filter(p => p.b - p.a >= 0.28), n = est.length, m = P.length, INF = 1e9;
  const cost = (k, j) => Math.abs(P[j].mid - est[k]) > SNAP ? INF : (P[j].mid - est[k]) ** 2;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF)), C = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let j = 0; j <= m; j++) D[0][j] = 0;
  for (let k = 1; k <= n; k++) for (let j = 1; j <= m; j++) {
    const take = D[k - 1][j - 1] + cost(k - 1, j - 1), skip = D[k][j - 1];
    if (take < skip) { D[k][j] = take; C[k][j] = 1; } else D[k][j] = skip;
  }
  const pick = new Array(n).fill(null);
  if (n && D[n][m] < INF) { let k = n, j = m; while (k > 0 && j > 0) { if (C[k][j]) { pick[k - 1] = P[j - 1]; k--; } j--; } }
  const beats = [0];
  est.forEach((e, k) => beats.push(+Math.max(beats.at(-1) + 0.6, pick[k] ? pick[k].b - 0.12 : e).toFixed(3)));
  return beats;
}

SECTIONS.forEach((s, si) => {
  const file = `vo/${String(si).padStart(2, '0')}.mp3`;
  const abs = path.join(root, 'public', file);
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', abs]).toString());
  // silencedetect reports on stderr
  const err = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${abs}" -af silencedetect=noise=-38dB:d=0.22 -f null - 2>&1`]).toString();
  const starts = [...err.matchAll(/silence_start: ([\d.]+)/g)].map(m => +m[1]);
  const ends = [...err.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  const pauses = starts.map((a, i) => ({ a, b: ends[i] ?? dur, mid: (a + (ends[i] ?? dur)) / 2 })).filter(p => p.a > 0.3 && p.b < dur - 0.3);
  // speech runs from the end of any leading silence to the start of trailing silence
  const speechStart = starts[0] != null && starts[0] < 0.05 ? (ends[0] ?? 0) : 0;
  const speechEnd = starts.length && (ends[starts.length - 1] == null || ends[starts.length - 1] >= dur - 0.05) ? starts[starts.length - 1] : dur;
  const beats = fromWords(si, s) ?? fromPauses(s, pauses, speechStart, speechEnd);
  out.sections.push({ file, dur: +dur.toFixed(3), beats });
  console.log(String(si).padStart(2), s.name.padEnd(42), dur.toFixed(1) + 's', s.beats.length, 'beats,', pauses.length, 'pauses');
});
fs.writeFileSync(path.join(root, 'src/story/voiceover.json'), JSON.stringify(out, null, 1) + '\n');
console.log('wrote src/story/voiceover.json');
