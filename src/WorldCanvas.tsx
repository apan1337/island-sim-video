import React, { useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { createWorld, type World } from './world/World';
import type { Episode } from './world/data';

// Hosts the imperative three.js world on a canvas and redraws it whenever Remotion's frame changes.
export const WorldCanvas: React.FC<{ ep: Episode }> = ({ ep }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender('Building the 3D world'));
  const released = useRef(false);

  useLayoutEffect(() => {
    world.current = createWorld(canvas.current!, ep, width, height);
    return () => { world.current?.dispose(); world.current = null; };
  }, [ep, width, height]);

  useLayoutEffect(() => {
    world.current?.renderAt(frame / fps); // synchronous draw, so the frame is ready before Remotion captures it
    if (!released.current) { released.current = true; continueRender(handle); }
  }, [frame, fps, ep, width, height, handle]);

  return <canvas ref={canvas} width={width} height={height} style={{ position: 'absolute', inset: 0, width, height }} />;
};
