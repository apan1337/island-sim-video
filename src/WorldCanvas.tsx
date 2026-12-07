import React, { useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { createWorld, type World } from './world/World';
import { labelsAt, shotAt, yearAt } from './story/timeline';
import { mapLabelsAlpha } from './hud/Screens';

// Hosts the imperative three.js world on a canvas and redraws it whenever Remotion's frame changes.
export const WorldCanvas: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender('Building the 3D world'));
  const released = useRef(false);

  useLayoutEffect(() => {
    world.current = createWorld(canvas.current!, width, height);
    return () => { world.current?.dispose(); world.current = null; };
  }, [width, height]);

  useLayoutEffect(() => {
    const t = frame / fps;
    world.current?.render({ t, year: yearAt(t), shot: shotAt(t), labels: labelsAt(t), mapLabels: mapLabelsAlpha(t) });
    if (!released.current) { released.current = true; continueRender(handle); }
  }, [frame, fps, width, height, handle]);

  return <canvas ref={canvas} width={width} height={height} style={{ position: 'absolute', inset: 0, width, height }} />;
};
