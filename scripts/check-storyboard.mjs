// Verifies that the storyboard narration matches script.md exactly, section by section.
// Run: node --experimental-strip-types scripts/check-storyboard.mjs
import fs from 'node:fs';
const { SECTIONS } = await import('../src/story/storyboard.ts');
const md = fs.readFileSync(new URL('../src/story/script.md', import.meta.url), 'utf8');
const norm = s => s.replace(/\s+/g, ' ').trim();
const parts = md.split(/^\[(\d+:\d\d)\][^\n]*\n/m).slice(1);
const script = {};
for (let i = 0; i < parts.length; i += 2) script[parts[i]] = norm(parts[i + 1].replace(/\(20-second timelapse[^)]*\)/, ''));
let ok = true;
for (const s of SECTIONS) {
  const ours = norm(s.beats.map(b => b.say).join(' '));
  if (ours !== script[s.at]) {
    ok = false;
    let i = 0; while (i < ours.length && ours[i] === script[s.at]?.[i]) i++;
    console.log(`MISMATCH in [${s.at}] ${s.name} at char ${i}:\n  storyboard: ...${ours.slice(Math.max(0, i - 40), i + 60)}\n  script:     ...${(script[s.at] || '').slice(Math.max(0, i - 40), i + 60)}`);
  }
}
const missing = Object.keys(script).filter(k => !SECTIONS.some(s => s.at === k));
if (missing.length) { ok = false; console.log('Sections missing from storyboard:', missing); }
console.log(ok ? `OK: ${SECTIONS.length} sections, ${SECTIONS.reduce((a, s) => a + s.beats.length, 0)} beats match script.md word for word` : 'FAILED');
process.exit(ok ? 0 : 1);
