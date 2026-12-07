// Render stills at given times (seconds) with one bundle: node scripts/stills.mjs 3 30 62 ...
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts') });
const comp = await selectComposition({ serveUrl, id: 'Episode', browserExecutable, chromiumOptions: { gl: 'swiftshader' } });
for (const s of process.argv.slice(2).map(Number)) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(s * comp.fps));
  await renderStill({ composition: comp, serveUrl, frame, output: path.join(root, `out/stills/t${String(s).padStart(4, '0')}.png`),
    browserExecutable, chromiumOptions: { gl: 'swiftshader' }, timeoutInMilliseconds: 120000,
    onBrowserLog: l => l.type === 'error' && console.error('[browser]', l.text) });
  console.log('still', s);
}
