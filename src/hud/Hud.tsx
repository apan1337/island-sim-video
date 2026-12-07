import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { keys, factionPops, type Card, type Episode } from '../world/data';

const shadow = '0 2px 14px rgba(0,0,0,0.75), 0 0 3px rgba(0,0,0,0.5)';
const sans = '"DejaVu Sans", "Helvetica Neue", Arial, sans-serif';
const serif = 'Georgia, "DejaVu Serif", serif';

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(10,8,20,0.55) 100%)' }} />
);

export const YearCounter: React.FC<{ ep: Episode }> = ({ ep }) => {
  const { fps, width } = useVideoConfig(); const t = useCurrentFrame() / fps;
  const year = keys(ep.timeline.year, t);
  const total = factionPops(ep, year).reduce((a, b) => a + b, 0);
  const u = width / 100; // 1vw
  return (
    <div style={{ position: 'absolute', left: 3.2 * u, top: 0.04 * (width * 9 / 16), color: '#fff8ec', textShadow: shadow }}>
      <div style={{ fontFamily: sans, fontSize: 1.25 * u, letterSpacing: '0.35em', opacity: 0.85 }}>YEAR</div>
      <div style={{ fontFamily: serif, fontSize: 4.2 * u, lineHeight: 1, fontWeight: 'bold' }}>{Math.round(year).toLocaleString('en-US')}</div>
      <div style={{ fontFamily: sans, fontSize: 1.1 * u, letterSpacing: '0.2em', marginTop: 6, opacity: 0.9 }}>
        POPULATION {(Math.round(total / 10) * 10 || 100).toLocaleString('en-US')}</div>
    </div>
  );
};

export const ShareBar: React.FC<{ ep: Episode }> = ({ ep }) => {
  const { fps, width } = useVideoConfig(); const t = useCurrentFrame() / fps;
  const year = keys(ep.timeline.year, t);
  const pops = factionPops(ep, year), total = pops.reduce((a, b) => a + b, 0) || 1;
  const u = width / 100;
  return (
    <div style={{ position: 'absolute', right: 3.2 * u, top: 0.04 * (width * 9 / 16), width: 22 * u, fontFamily: sans,
      color: '#fff8ec', textShadow: shadow, opacity: keys(ep.timeline.shareBar, t, true) }}>
      <div style={{ fontSize: 0.95 * u, letterSpacing: '0.3em', marginBottom: 8 }}>SHARE OF EVERYONE ALIVE</div>
      <div style={{ display: 'flex', height: 0.8 * u, borderRadius: 0.4 * u, overflow: 'hidden', boxShadow: '0 0 12px rgba(0,0,0,0.4)' }}>
        {ep.factions.map((f, i) => <div key={i} style={{ width: `${(100 * pops[i]) / total}%`, background: f.color }} />)}
      </div>
      {ep.factions.map((f, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', fontSize: 0.95 * u, marginTop: 0.55 * u }}>
          <span style={{ width: 0.8 * u, height: 0.8 * u, borderRadius: '50%', background: f.color, marginRight: 0.6 * u }} />
          <span>{f.name}</span><span style={{ marginLeft: 'auto' }}>{Math.round((100 * pops[i]) / total)}%</span>
        </div>))}
    </div>
  );
};

const TitleCard: React.FC<{ card: Card; frames: number }> = ({ card, frames }) => {
  const f = useCurrentFrame(); const { fps, width } = useVideoConfig(); const u = width / 100;
  const inn = spring({ frame: f, fps, config: { damping: 200 } });
  const out = interpolate(f, [frames - 15, frames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '11%', opacity: inn * out }}>
      <div style={{ transform: `translateY(${(1 - inn) * 14}px)`, textAlign: 'center', color: '#fff8ec', textShadow: shadow }}>
        <div style={{ fontFamily: sans, fontSize: 1.1 * u, letterSpacing: '0.5em', color: '#ffd98a' }}>{card.kicker}</div>
        <div style={{ width: 6 * u, height: 2, background: '#ffd98a', margin: '10px auto' }} />
        <div style={{ fontFamily: serif, fontStyle: 'italic', fontSize: 3.4 * u }}>{card.title}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Each card in episode.json becomes a <Sequence>: a clip on Remotion's timeline. */
export const TitleCards: React.FC<{ ep: Episode }> = ({ ep }) => (
  <>{ep.timeline.cards.map((c, i) => {
    const from = Math.round(c.t0 * ep.fps), frames = Math.max(1, Math.round((c.t1 - c.t0) * ep.fps));
    return <Sequence key={i} from={from} durationInFrames={frames} name={`Card: ${c.title}`}><TitleCard card={c} frames={frames} /></Sequence>;
  })}</>
);
