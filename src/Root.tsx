import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Episode';
import episode from './episode.json';
import type { Episode as EpisodeData } from './world/data';

const ep = episode as unknown as EpisodeData;

// One <Composition> per video. Size, length and frame rate come from episode.json.
export const RemotionRoot: React.FC = () => (
  <Composition id="Episode" component={Episode} defaultProps={{ ep }}
    durationInFrames={Math.round(ep.duration * ep.fps)} fps={ep.fps} width={ep.width} height={ep.height} />
);
