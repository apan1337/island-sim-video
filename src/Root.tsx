import React from 'react';
import { Composition } from 'remotion';
import { Episode, type EpisodeProps } from './Episode';
import { DURATION_FRAMES, FPS } from './story/timeline';

// One <Composition> per video. Length comes from the storyboard timing.
export const RemotionRoot: React.FC = () => (
  <Composition id="Episode" component={Episode} defaultProps={{} as EpisodeProps}
    durationInFrames={DURATION_FRAMES} fps={FPS} width={1280} height={720} />
);
