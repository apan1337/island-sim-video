// Render the episode in resumable chunks, then join them.
//   node scripts/render-chunks.mjs 0 2      -> render chunks 0..2 (skips chunks already done)
//   node scripts/render-chunks.mjs join     -> join all chunks, add the soundtrack -> out/episode.mp4
// Set REMOTION_BROWSER to a Chrome/Chromium headless shell if Remotion can't download its own.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'out/chunks'); fs.mkdirSync(dir, { recursive: true });
const CHUNK = 3000;
const browserExecutable = process.env.REMOTION_BROWSER || undefined; // also needed for "join" (it reads the composition length)
const chromiumOptions = { gl: process.env.REMOTION_GL || 'swiftshader' };
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts') });
const props = process.env.EPISODE_PROPS ? JSON.parse(fs.readFileSync(process.env.EPISODE_PROPS, 'utf8')) : {};
const comp = await selectComposition({ serveUrl, id: 'Episode', inputProps: props, browserExecutable, chromiumOptions });
const n = Math.ceil(comp.durationInFrames / CHUNK);
const file = i => path.join(dir, `chunk-${String(i).padStart(2, '0')}.mp4`);

if (process.argv[2] === 'join') {
  const missing = [...Array(n).keys()].filter(i => !fs.existsSync(file(i)));
  if (missing.length) { console.error('missing chunks:', missing.join(', ')); process.exit(1); }
  // Chunks are silent; the soundtrack is mixed once for the whole episode (scripts/soundtrack.mjs), so there
  // are no gaps or clicks at chunk boundaries, then loudness-normalised to YouTube's -14 LUFS and muxed in.
  const audio = path.join(root, 'out/soundtrack.wav');
  execFileSync('node', [path.join(root, 'scripts/soundtrack.mjs')], { stdio: 'inherit' });
  fs.writeFileSync(path.join(dir, 'list.txt'), [...Array(n).keys()].map(i => `file '${file(i)}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-i', audio,
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart', path.join(root, 'out/episode.mp4')], { stdio: 'inherit' });
  console.log('joined', n, 'chunks + soundtrack -> out/episode.mp4');
  process.exit(0);
}
const from = Number(process.argv[2] ?? 0), to = Math.min(n - 1, Number(process.argv[3] ?? n - 1));
console.log(`${comp.durationInFrames} frames, ${n} chunks; rendering ${from}..${to}`);
for (let i = from; i <= to; i++) {
  if (fs.existsSync(file(i))) { console.log('chunk', i, 'already done'); continue; }
  const a = i * CHUNK, b = Math.min(comp.durationInFrames - 1, a + CHUNK - 1), t0 = Date.now();
  await renderMedia({ composition: comp, serveUrl, codec: 'h264', muted: true, outputLocation: file(i) + '.partial.mp4', frameRange: [a, b], inputProps: props,
    browserExecutable, chromiumOptions, concurrency: Number(process.env.CONCURRENCY || 4), imageFormat: 'jpeg', jpegQuality: 92, crf: 18,
    timeoutInMilliseconds: 120000,
    onProgress: ({ renderedFrames }) => { if (renderedFrames % 500 === 0 && renderedFrames) console.log(`  chunk ${i}: ${renderedFrames}/${b - a + 1}`); } });
  fs.renameSync(file(i) + '.partial.mp4', file(i));
  console.log(`chunk ${i} done (frames ${a}-${b}) in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
