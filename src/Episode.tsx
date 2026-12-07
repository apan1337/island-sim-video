import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { WorldCanvas } from './WorldCanvas';
import { ShareBar, TitleCards, Vignette, YearCounter } from './hud/Hud';
import type { Episode as EpisodeData } from './world/data';

export const Episode: React.FC<{ ep: EpisodeData }> = ({ ep }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence name="3D world"><WorldCanvas ep={ep} /></Sequence>
    <Sequence name="Vignette"><Vignette /></Sequence>
    <Sequence name="Year counter"><YearCounter ep={ep} /></Sequence>
    <Sequence name="Share bar"><ShareBar ep={ep} /></Sequence>
    <TitleCards ep={ep} />
    {/* Audio files go in public/ and are named in episode.json under "audio". */}
    {ep.audio?.narration && <Audio src={staticFile(ep.audio.narration)} />}
    {ep.audio?.music && <Audio src={staticFile(ep.audio.music)} volume={ep.audio.musicVolume ?? 0.25} />}
  </AbsoluteFill>
);
