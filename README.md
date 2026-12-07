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
node scripts/render-chunks.mjs join # ...joined into out/episode.mp4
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

## Timing and the voiceover

Without a recording, each section starts at the timestamp in `script.md` and its beats share the
section's time by word count. To use a real voiceover:

1. Put the audio in `public/`, e.g. `public/narration.mp3` and `public/music.mp3`.
2. Pass them as props: `{ "narration": "narration.mp3", "music": "music.mp3", "musicVolume": 0.22 }`
   (studio: props panel; render: `--props=props.json`; chunks: `EPISODE_PROPS=props.json`).
3. Update the section timestamps in `script.md` and `storyboard.ts` to match the recording.

## What is interpolated

The script gives numbers at checkpoints (every 100 years, plus events). Between them, populations
grow smoothly (with dips after plagues), town counts rise linearly to each checkpoint, and the
Ten's lifespan for years 700 and 800, which the script doesn't give, is interpolated between 600 and 900.
Which towns flip in each war, and which break away in each civil war, is chosen by the renderer
so the totals match the script.

## License note

Remotion is free for individuals and companies of up to 3 people; larger companies need a company
license (see remotion.dev/license).
