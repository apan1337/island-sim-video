import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SIDES, SIDE_INFO, TECHS, TECH_YEAR, popAt, lifeAt, activeWar, CIVIL_WARS, PLAGUES, type Side } from '../story/history';
import { ALL_BEATS, TIMED, type TimedBeat } from '../story/timeline';
import { townCounts } from '../world/towns';
import { Dot, Glass, INK, GOLD, SANS, SERIF, SHADOW, TONE, clamp01, ease, fmt, sideColor, useU, window01 } from './ui';

/** Big year counter, top left. */
export const YearCounter: React.FC<{ year: number; alpha?: number }> = ({ year, alpha = 1 }) => {
  const u = useU();
  return (
    <div style={{ position: 'absolute', left: 3 * u, top: 2.4 * u, color: INK, textShadow: SHADOW, opacity: alpha }}>
      <div style={{ fontFamily: SANS, fontSize: 1.15 * u, letterSpacing: '0.35em', opacity: 0.85 }}>YEAR</div>
      <div style={{ fontFamily: SERIF, fontSize: 4.6 * u, lineHeight: 1, fontWeight: 'bold', fontVariantNumeric: 'tabular-nums' }}>{fmt(Math.floor(year))}</div>
    </div>
  );
};

/** Live comparison, top right: people, towns, lifespan for both sides. */
export const LiveStats: React.FC<{ year: number; alpha?: number }> = ({ year, alpha = 1 }) => {
  const u = useU(); const towns = townCounts(year);
  const pops = { ten: popAt('ten', year), hundred: popAt('hundred', year) };
  const total = pops.ten + pops.hundred;
  const cell: React.CSSProperties = { width: 7 * u, textAlign: 'right', fontVariantNumeric: 'tabular-nums' };
  return (
    <Glass style={{ position: 'absolute', right: 2.6 * u, top: 2.4 * u, padding: `${0.9 * u}px ${1.2 * u}px`, width: 32 * u, opacity: alpha }}>
      <div style={{ display: 'flex', fontSize: 0.78 * u, letterSpacing: '0.2em', opacity: 0.7, marginBottom: 0.5 * u }}>
        <span style={{ flex: 1 }} /><span style={cell}>PEOPLE</span><span style={{ ...cell, width: 5.5 * u }}>TOWNS</span><span style={{ ...cell, width: 6 * u }}>LIFESPAN</span>
      </div>
      {SIDES.map(s => (
        <div key={s} style={{ display: 'flex', alignItems: 'center', fontSize: 1.15 * u, marginTop: 0.35 * u }}>
          <Dot color={sideColor(s)} size={0.9 * u} /><span style={{ marginLeft: 0.6 * u, flex: 1, fontWeight: 600, whiteSpace: 'nowrap' }}>{SIDE_INFO[s].name}</span>
          <span style={cell}>{fmt(pops[s])}</span><span style={{ ...cell, width: 5.5 * u }}>{towns[s]}</span><span style={{ ...cell, width: 6 * u }}>{Math.round(lifeAt(s, year))}</span>
        </div>
      ))}
      <div style={{ display: 'flex', height: 0.55 * u, borderRadius: 0.3 * u, overflow: 'hidden', marginTop: 0.8 * u }}>
        {SIDES.map(s => <div key={s} style={{ width: `${100 * pops[s] / total}%`, background: sideColor(s) }} />)}
      </div>
    </Glass>
  );
};

const ABBR = ['POT', 'BOAT', 'WRIT', 'MED', 'WALL', 'SCH', 'PRNT', 'GUN', 'SAN', 'STM', 'ELEC', 'RAIL', 'VAC'];
/** Tech tree progress, under the year counter. */
export const TechTracker: React.FC<{ year: number; alpha?: number }> = ({ year, alpha = 1 }) => {
  const u = useU(), pip = 2.05 * u;
  return (
    <Glass style={{ position: 'absolute', left: 2.6 * u, top: 10.2 * u, padding: `${0.6 * u}px ${0.9 * u}px`, opacity: alpha }}>
      <div style={{ display: 'flex', marginLeft: 5.4 * u }}>
        {ABBR.map(a => <div key={a} style={{ width: pip, fontSize: 0.5 * u, letterSpacing: '0.05em', textAlign: 'center', opacity: 0.7 }}>{a}</div>)}
      </div>
      {SIDES.map(s => (
        <div key={s} style={{ display: 'flex', alignItems: 'center', marginTop: 0.3 * u }}>
          <div style={{ width: 5.4 * u, fontSize: 0.72 * u, letterSpacing: '0.12em', fontWeight: 600, color: sideColor(s) }}>{SIDE_INFO[s].short}</div>
          {TECHS.map(tch => {
            const y = TECH_YEAR[s][tch], got = y != null && y <= year, fresh = got && year - (y as number) < 12;
            return <div key={tch} style={{ width: pip, display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 1.3 * u, height: 1.3 * u, borderRadius: 0.3 * u, background: got ? sideColor(s) : 'rgba(255,255,255,0.12)',
                boxShadow: fresh ? `0 0 ${0.9 * u}px ${sideColor(s)}` : 'none', transform: fresh ? 'scale(1.18)' : 'none' }} /></div>;
          })}
        </div>
      ))}
    </Glass>
  );
};

/** Small chips under the stats for whatever is happening right now. */
export const StatusChips: React.FC<{ year: number; alpha?: number }> = ({ year, alpha = 1 }) => {
  const u = useU(); const chips: { text: string; color: string }[] = [];
  const war = activeWar(year);
  if (war) chips.push({ text: `WAR ${war.n} · YEAR ${Math.floor(year - war.start) + 1} OF ${war.end - war.start}`, color: TONE.war });
  for (const c of CIVIL_WARS) if (year >= c.start && year < c.end) chips.push({ text: `${SIDE_INFO[c.side].short} CIVIL WAR`, color: TONE.civil });
  for (const p of PLAGUES) if (year >= p.year && year < p.year + 4) chips.push({ text: `PLAGUE · ${SIDE_INFO[p.side].short}`, color: TONE.plague });
  return (
    <div style={{ position: 'absolute', right: 2.6 * u, top: 12.6 * u, display: 'flex', gap: 0.6 * u, justifyContent: 'flex-end', width: 40 * u, opacity: alpha }}>
      {chips.map((c, i) => <div key={i} style={{ fontFamily: SANS, fontSize: 0.85 * u, letterSpacing: '0.15em', fontWeight: 700, color: '#111',
        background: c.color, padding: `${0.3 * u}px ${0.7 * u}px`, borderRadius: 0.4 * u, boxShadow: `0 0 ${u}px ${c.color}88` }}>{c.text}</div>)}
    </div>
  );
};

/** Lower-third event card for the beat being narrated. */
export const EventCard: React.FC<{ t: number }> = ({ t }) => {
  const u = useU();
  let beat: TimedBeat | null = null, end = 0;
  const withCards = ALL_BEATS.filter(b => b.card);
  for (let i = 0; i < withCards.length; i++) { const b = withCards[i], next = withCards[i + 1];
    const e = Math.min(b.t1 + 1.2, next ? next.t0 : Infinity); if (t >= b.t0 && t < e) { beat = b; end = e; } }
  if (!beat?.card) return null;
  const c = beat.card, a = window01(t, beat.t0 + 0.15, end, 0.35, 0.35), col = TONE[c.tone || 'neutral'];
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 6.5 * u, opacity: a,
      background: 'linear-gradient(to top, rgba(6,10,18,0.55) 0%, rgba(6,10,18,0.25) 22%, rgba(6,10,18,0) 36%)' }}>
      <div style={{ transform: `translateY(${(1 - ease(a)) * 1.2 * u}px)`, textAlign: 'center', color: INK, textShadow: SHADOW }}>
        <div style={{ fontFamily: SANS, fontSize: 1.05 * u, letterSpacing: '0.42em', color: col, fontWeight: 700 }}>
          {c.side && <Dot color={sideColor(c.side)} size={0.85 * u} />}<span style={{ marginLeft: c.side ? 0.6 * u : 0 }}>{c.kicker}</span></div>
        <div style={{ width: 5 * u, height: 2, background: col, margin: `${0.7 * u}px auto` }} />
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 3.1 * u, maxWidth: 80 * u }}>{c.title}</div>
      </div>
    </AbsoluteFill>
  );
};

/** "Let's check in" panel: the script's exact numbers for that century. */
export const CheckInPanel: React.FC<{ t: number }> = ({ t }) => {
  const u = useU();
  const beats = ALL_BEATS.filter(b => b.panel);
  const cur = beats.find(b => t >= b.t0 && t < b.t1 + 0.6); if (!cur?.panel) return null;
  const first = beats.find(b => b.panel!.id === cur.panel!.id)!, last = [...beats].reverse().find(b => b.panel!.id === cur.panel!.id)!;
  const a = window01(t, first.t0 + 0.2, last.t1 + 0.6, 0.5, 0.5), p = cur.panel;
  const rows: [string, keyof typeof p.ten][] = [['People', 'pop'], ['Towns', 'towns'], ['Lifespan', 'life']];
  const shown = rows.filter(([, k]) => p.ten[k] || p.hundred[k]);
  // compact table in the bottom-left corner: on the map shots that corner is open sea
  const cols = shown.map(([label]) => label);
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Glass style={{ position: 'absolute', left: 2.6 * u, bottom: 2.6 * u, padding: `${0.9 * u}px ${1.3 * u}px`, width: 29 * u,
        transform: `translateY(${(1 - ease(a)) * 1.5 * u}px)` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 0.5 * u }}>
          <span style={{ fontSize: 0.9 * u, letterSpacing: '0.4em', color: GOLD }}>CHECK-IN</span>
          <span style={{ marginLeft: 'auto', fontFamily: SERIF, fontSize: 2.2 * u, fontWeight: 'bold' }}>Year {fmt(p.year)}</span>
        </div>
        <div style={{ display: 'flex', fontSize: 0.75 * u, letterSpacing: '0.2em', opacity: 0.7, paddingBottom: 0.3 * u }}>
          <span style={{ flex: 1 }} />{cols.map(c => <span key={c} style={{ width: 6.6 * u, textAlign: 'right' }}>{c.toUpperCase()}</span>)}
        </div>
        {(['ten', 'hundred'] as Side[]).map((sd, i) => {
          const ra = clamp01((t - first.t0 - 0.4 - i * 0.5) / 0.4);
          return <div key={sd} style={{ display: 'flex', alignItems: 'baseline', borderTop: '1px solid rgba(255,255,255,0.12)', padding: `${0.35 * u}px 0`, opacity: ra }}>
            <span style={{ flex: 1, fontSize: 1.1 * u, fontWeight: 700, color: sideColor(sd), whiteSpace: 'nowrap' }}>{SIDE_INFO[sd].name}</span>
            {shown.map(([, k]) => <span key={k} style={{ width: 6.6 * u, textAlign: 'right', fontFamily: SERIF, fontSize: 1.75 * u, fontVariantNumeric: 'tabular-nums' }}>{p[sd][k] ?? '·'}</span>)}
          </div>;
        })}
        {p.note && <div style={{ marginTop: 0.5 * u, fontSize: 1.1 * u, color: GOLD, opacity: clamp01((t - first.t0 - 2) / 0.5) }}>{p.note}</div>}
      </Glass>
    </AbsoluteFill>
  );
};

/** Chapter name at the top for the first seconds of each story section. */
export const ChapterTitle: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(); const s = TIMED.find(x => x.screen === 'story' && t >= x.t0 && t < x.t0 + 4.5);
  if (!s) return null;
  const a = window01(t, s.t0 + 0.2, s.t0 + 4.5, 0.5, 0.6);
  return <div style={{ position: 'absolute', top: 2.2 * u, left: 0, right: 0, textAlign: 'center', opacity: a, color: INK, textShadow: SHADOW }}>
    <div style={{ fontFamily: SANS, fontSize: 1.05 * u, letterSpacing: '0.5em', color: GOLD }}>CHAPTER {TIMED.filter(x => x.screen === 'story').indexOf(s) + 1}</div>
    <div style={{ fontFamily: SERIF, fontSize: 2.2 * u, marginTop: 0.3 * u }}>{s.name}</div>
  </div>;
};
