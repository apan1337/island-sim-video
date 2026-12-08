# island-sim-video

**"I Gave 10 Geniuses and 100 Ordinary People an Island for 1,000 Years"**: a narrated
simulation episode rendered as video with **three.js** (the 3D world) and **Remotion**
(timeline, on-screen graphics, audio, MP4 export).

## Run it

```bash
npm install
npm run studio                      # live preview with a timeline
npm run render                      # out/episode.mp4 in one go
node scripts/render-chunks.mjs      # or: resumable chunks...
node scripts/render-chunks.mjs join # ...joined, with the soundtrack, into out/episode.mp4
node scripts/stills.mjs 3 195 470   # stills at these seconds, in out/stills/
node --experimental-strip-types scripts/check-storyboard.mjs   # narration matches script.md
```

`remotion.config.ts` picks the WebGL backend for `npm run render` and the studio: `angle` on a
machine with a GPU, `swiftshader` on one without. The two scripts read `REMOTION_GL`
(default `swiftshader`) and `REMOTION_BROWSER` (path to a Chrome headless shell, if Remotion
can't download its own).

## Where things live

| File | What it holds |
|---|---|
| `src/story/script.md` | The narration, verbatim, with section timestamps |
| `src/story/storyboard.ts` | The narration split into beats: year, camera shot, title card, check-in panel, ledger row, chart |
| `src/story/history.ts` | Every number from the script: populations, towns, lifespans, techs, plagues, wars, civil wars, reforms |
| `src/story/timeline.ts` | Turns the storyboard into times: when each beat starts, the world year, the camera shot |
| `src/world/terrain.ts` | The ring island, lagoon and Center Isle |
| `src/world/towns.ts` | 300 town sites, founding order, towns changing hands in wars, civil-war breakaways, town sizes |
| `src/world/World.ts` | three.js: buildings (huts to towers), walls, fields, trees, territory map, plague/war/riot effects, boats, camera, post-processing |
| `src/hud/` | Year counter, live stats, tech tracker, event cards, check-in panels, title/rules/ledger/verdict/100-runs screens |
| `src/Episode.tsx` | Puts the layers together and adds narration and music |

## Voiceover and music

The narration is in `public/vo/NN.mp3`, one clip per section, made with ElevenLabs (voice "Adam -
Narration, Storytelling, Business", model eleven_v4) from the text in `voiceover/NN.txt`. The music is
`public/music.mp3`, a 3-minute ElevenLabs Music track, looped with crossfades into `public/music-bed.mp3`.

Each section lasts as long as its clip, and each beat (camera move, card, panel, ledger row) starts on its
first spoken word. The word times come from transcripts of the clips (`voiceover/words/NN.json`, ElevenLabs
Scribe); `scripts/align-voiceover.mjs` turns them into `src/story/voiceover.json`, which `timeline.ts` reads.

To re-record a section: replace `public/vo/NN.mp3` (and its words file, or delete it to fall back to
pause detection), then run `node --experimental-strip-types scripts/align-voiceover.mjs`. Without
`voiceover.json`, sections fall back to the timestamps in `script.md`.

In the studio and `npm run render`, Remotion plays the clips and the music itself. The chunked render
makes silent chunks; `join` mixes the soundtrack with ffmpeg (`scripts/soundtrack.mjs`, same timing and
levels), normalises it to -14 LUFS and muxes it in.

## What is interpolated

The script gives numbers at checkpoints (every 100 years, plus events). Between them, populations
grow smoothly (with dips after plagues), town counts rise linearly to each checkpoint, and the
Ten's lifespan for years 700 and 800, which the script doesn't give, is interpolated between 600 and 900.
Which towns flip in each war, and which break away in each civil war, is chosen by the renderer
so the totals match the script.

## License note

Remotion is free for individuals and companies of up to 3 people; larger companies need a company
license (see remotion.dev/license).
