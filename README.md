# island-sim-video

"100 people, one island, 1,000 years" style simulation episodes, rendered as video with
**three.js** (the 3D world) and **Remotion** (timeline, title cards, audio, MP4 export).

## Run it

```bash
npm install
npm run studio          # live preview with a timeline in the browser
npm run render          # out/episode.mp4
npm run still -- --frame=240
```

On a machine without a GPU, rendering uses SwiftShader (set in `remotion.config.ts`);
switch it to `angle` on a machine with a GPU for much faster renders.

## How it fits together

| File | Role |
|---|---|
| `src/episode.json` | Everything about one episode: tribes, settlements, years, camera shots, title cards, audio |
| `src/world/World.ts` | three.js world: procedural island, water, trees, huts, fields, walls, people, territory borders, camera path, bloom + tilt-shift |
| `src/world/data.ts` | Pure helpers shared by world and HUD (keyframes, population per tribe) |
| `src/WorldCanvas.tsx` | Hosts the three.js world and redraws it on every Remotion frame |
| `src/hud/Hud.tsx` | Year counter, share-of-population bar, title cards (each card is a `<Sequence>`) |
| `src/Episode.tsx` | Puts the layers together and adds narration/music |
| `src/Root.tsx` | Registers the composition (size, fps, length from `episode.json`) |

## episode.json

- `factions`: name and color of each tribe
- `settlements`: position, founding year, growth time, huts, population, farming year, wall year
- `timeline.year`: `[seconds, year]` keyframes
- `timeline.camera`: camera keyframes; `rel` makes a shot relative to a settlement
- `timeline.cards`: title cards with start/end times in seconds
- `timeline.overlay`, `tiltShift`, `shareBar`: fades
- `audio` (optional): `{ "narration": "narration.mp3", "music": "music.mp3", "musicVolume": 0.25 }`, files in `public/`

## Not built yet

A real simulation that writes `episode.json`; timing shots to narration; battle, fire and plague effects;
terrain-aware territory borders and rivers.

## License note

Remotion is free for individuals and companies of up to 3 people; larger companies need a company license
(see remotion.dev/license).
