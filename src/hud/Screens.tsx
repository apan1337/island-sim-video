import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SIDE_INFO, type Side } from '../story/history';
import { NARRATION_END, TIMED, type TimedBeat, type TimedSection } from '../story/timeline';
import type { RulesPanel, RunsStat } from '../story/storyboard';
import { Dot, Glass, GOLD, INK, SANS, SERIF, SHADOW, clamp01, ease, sideColor, useU, window01 } from './ui';

const sec = (screen: string) => TIMED.find(s => s.screen === screen)!;
const curBeat = (s: TimedSection, t: number): TimedBeat => { let b = s.timed[0]; for (const x of s.timed) if (t >= x.t0) b = x; return b; };
const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) =>
  <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', color: INK, textShadow: SHADOW, ...style }}>{children}</AbsoluteFill>;

// ---------- cold open: big callouts over the year-1,000 island ----------
export const ColdOpen: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('coldopen');
  return <AbsoluteFill>{s.timed.filter(b => b.callout).map(b => {
    const c = b.callout!, a = window01(t, b.t0 + 0.3, b.t1 + 0.2, 0.5, 0.5), left = c.side === 'hundred';
    return <div key={b.bi} style={{ position: 'absolute', top: '34%', [left ? 'left' : 'right']: 5 * u, opacity: a, color: INK, textShadow: SHADOW,
      textAlign: left ? 'left' : 'right', transform: `translateX(${(left ? -1 : 1) * (1 - ease(a)) * 2 * u}px)` }}>
      <div style={{ fontFamily: SANS, fontSize: 1.2 * u, letterSpacing: '0.4em', color: sideColor(c.side), fontWeight: 700 }}>{left ? 'WEST' : 'EAST'}</div>
      <div style={{ fontFamily: SERIF, fontSize: 6 * u, fontWeight: 'bold', lineHeight: 1.05 }}>{c.big}</div>
      <div style={{ fontFamily: SANS, fontSize: 1.5 * u, opacity: 0.92, maxWidth: 34 * u }}>{c.small}</div>
    </div>; })}</AbsoluteFill>;
};

// ---------- title ----------
export const TitleScreen: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('title'), main = s.timed[0], sub = s.timed[1];
  const a = window01(t, main.t0 + 0.2, sub.t1 + 0.3, 0.6, 0.6), b = window01(t, sub.t0 + 0.2, sub.t1 + 0.3, 0.5, 0.6);
  const side = (s: Side, n: string, label: string, d: number) => {
    const k = ease(clamp01((t - main.t0 - d) / 0.6));
    return <div style={{ textAlign: 'center', opacity: k, transform: `translateY(${(1 - k) * 1.5 * u}px)` }}>
      <div style={{ fontFamily: SERIF, fontSize: 11 * u, fontWeight: 'bold', lineHeight: 1, color: sideColor(s) }}>{n}</div>
      <div style={{ fontFamily: SANS, fontSize: 1.8 * u, letterSpacing: '0.35em', marginTop: 0.6 * u }}>{label}</div>
    </div>;
  };
  return <Center style={{ opacity: a, background: `rgba(8,12,20,${0.35 * a})` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 * u }}>
      {side('ten', '10', 'GENIUSES', 0.3)}
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 3.5 * u, opacity: ease(clamp01((t - main.t0 - 1) / 0.5)) }}>vs</div>
      {side('hundred', '100', 'ORDINARY PEOPLE', 0.9)}
    </div>
    <div style={{ fontFamily: SANS, fontSize: 1.6 * u, letterSpacing: '0.5em', marginTop: 3 * u, color: GOLD, opacity: ease(clamp01((t - main.t0 - 2) / 0.6)) }}>ONE ISLAND · 1,000 YEARS</div>
    <div style={{ fontFamily: SANS, fontSize: 1.3 * u, letterSpacing: '0.4em', marginTop: 1 * u, opacity: b }}>YEAR 0 TO YEAR 1,000 · THEN 100 MORE RUNS</div>
  </Center>;
};

// ---------- rules ----------
const RULES: Record<Exclude<RulesPanel, 'map' | 'cost'>, { title: string; color: string; items: string[] }> = {
  shared: { title: 'SAME RULES OF LIFE FOR BOTH', color: GOLD, items: ['People farm, have kids, get sick', 'Crowded towns split and found new ones along the ring',
    'Leaders are elected', 'Wars only once the borders touch', 'People can move to whichever side is doing better'] },
  ten: { title: 'THE TEN · EAST · BET: EXPERTISE', color: SIDE_INFO.ten.color, items: ['Taxes 45%: schools, hospitals, transit', 'Invent fast',
    'Reform constantly, and sometimes it blows up', 'Small families, little religion', 'Question everything, including each other'] },
  hundred: { title: 'THE HUNDRED · WEST · BET: NUMBERS', color: SIDE_INFO.hundred.color, items: ['Ten times the founders, big families', 'Taxes 25%: keep what you earn',
    "Trust what's proven: slower ideas, rare reforms", 'Strong communities, full churches, neighbours who share', 'When someone pushes, they stand their ground'] },
};
export const RulesOverlay: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('rules'), b = curBeat(s, t);
  if (b.rules === 'map') {
    const a = window01(t, b.t0 + 0.5, b.t1 + 0.2, 0.6, 0.4);
    return <div style={{ position: 'absolute', bottom: 6 * u, left: 0, right: 0, textAlign: 'center', opacity: a, color: INK, textShadow: SHADOW }}>
      <div style={{ fontFamily: SANS, fontSize: 1.1 * u, letterSpacing: '0.45em', color: GOLD }}>THE ISLAND</div>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 2.8 * u }}>A ring of land, a lagoon, and the Center Isle</div></div>;
  }
  if (b.rules === 'cost') {
    const a = window01(t, b.t0 + 0.2, s.t1, 0.5, 0.4);
    return <Center style={{ opacity: a }}><div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 4 * u }}>Every rule has a cost.</div>
      <div style={{ fontFamily: SANS, fontSize: 1.6 * u, letterSpacing: '0.4em', color: GOLD, marginTop: u, opacity: clamp01((t - b.t0 - 1.5) / 0.5) }}>WHO PAYS FIRST?</div></Center>;
  }
  const r = RULES[b.rules as 'shared' | 'ten' | 'hundred'], a = window01(t, b.t0 + 0.2, b.t1 + 0.1, 0.5, 0.4);
  const align = b.rules === 'ten' ? 'flex-end' : b.rules === 'hundred' ? 'flex-start' : 'center';
  const n = r.items.length, dur = b.t1 - b.t0;
  return <AbsoluteFill style={{ justifyContent: 'center', alignItems: align, padding: `0 ${4 * u}px`, opacity: a }}>
    <Glass style={{ padding: `${1.6 * u}px ${2.2 * u}px`, width: 40 * u }}>
      <div style={{ fontSize: 1.15 * u, letterSpacing: '0.3em', fontWeight: 700, color: r.color, marginBottom: 1 * u }}>{r.title}</div>
      {r.items.map((it, i) => { const k = ease(clamp01((t - b.t0 - 0.6 - i * (dur * 0.8 / n)) / 0.4));
        return <div key={i} style={{ display: 'flex', alignItems: 'center', fontSize: 1.55 * u, padding: `${0.55 * u}px 0`, borderTop: i ? '1px solid rgba(255,255,255,0.1)' : 'none',
          opacity: k, transform: `translateX(${(1 - k) * u}px)` }}><Dot color={r.color} size={0.7 * u} /><span style={{ marginLeft: 0.9 * u }}>{it}</span></div>; })}
    </Glass></AbsoluteFill>;
};
export const mapLabelsAlpha = (t: number) => { const s = sec('rules'), b = s.timed[0]; return window01(t, b.t0 + 0.4, b.t1 + 0.3, 0.6, 0.5); };

// ---------- the final ledger ----------
export const Ledger: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('ledger'), rows = s.timed.filter(b => b.ledger), verdictStart = s.timed.find(b => b.verdict)!.t0;
  const a = window01(t, s.t0 + 0.3, verdictStart + 0.3, 0.6, 0.6), rowH = 2.08 * u;
  return <AbsoluteFill style={{ background: `rgba(6,10,18,${0.55 * a})`, justifyContent: 'center', alignItems: 'center', opacity: a }}>
    <div style={{ width: 66 * u, color: INK, fontFamily: SANS, background: 'rgba(8,12,20,0.72)', padding: `${1.4 * u}px ${2 * u}px`, borderRadius: 0.8 * u, border: '1px solid rgba(255,255,255,0.12)' }}>
      <div style={{ textAlign: 'center', fontSize: 1.1 * u, letterSpacing: '0.5em', color: GOLD }}>YEAR 1,000</div>
      <div style={{ textAlign: 'center', fontFamily: SERIF, fontSize: 3.2 * u, marginBottom: 1 * u }}>The final ledger</div>
      <div style={{ display: 'flex', fontSize: 1 * u, letterSpacing: '0.25em', fontWeight: 700, paddingBottom: 0.4 * u, borderBottom: '1px solid rgba(255,255,255,0.3)' }}>
        <span style={{ flex: 1.6 }} />{(['ten', 'hundred'] as Side[]).map(x => <span key={x} style={{ flex: 1, textAlign: 'right', color: sideColor(x) }}>{SIDE_INFO[x].name.toUpperCase()}</span>)}</div>
      {rows.map(b => { const l = b.ledger!, k = ease(clamp01((t - b.t0 - 0.1) / 0.35)), now = t >= b.t0 && t < b.t1 + 0.2;
        return <div key={b.bi} style={{ display: 'flex', alignItems: 'center', height: rowH, borderBottom: '1px solid rgba(255,255,255,0.08)', opacity: 0.15 + 0.85 * k,
          background: now ? 'rgba(255,217,138,0.12)' : 'transparent' }}>
          <span style={{ flex: 1.6, fontSize: 1.2 * u, paddingLeft: 0.5 * u }}>{l.label}{l.note && <span style={{ opacity: 0.6, fontSize: 0.95 * u }}>  · {l.note}</span>}</span>
          {(['ten', 'hundred'] as Side[]).map(x => <span key={x} style={{ flex: 1, textAlign: 'right', paddingRight: 0.5 * u, fontFamily: SERIF, fontSize: 1.55 * u, fontVariantNumeric: 'tabular-nums', opacity: k }}>{l[x]}</span>)}
        </div>; })}
    </div></AbsoluteFill>;
};

export const Verdict: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('ledger'), vb = s.timed.filter(b => b.verdict), start = vb[0].t0;
  const a = window01(t, start + 0.2, s.t1 + 0.1, 0.6, 0.5), get = (v: string) => vb.find(b => b.verdict === v)!;
  const col = (side: Side, items: string[]) => { const b = get(side), k = ease(clamp01((t - b.t0 - 0.3) / 0.5));
    return <Glass style={{ width: 34 * u, padding: `${1.4 * u}px ${1.8 * u}px`, opacity: k, transform: `translateY(${(1 - k) * u}px)` }}>
      <div style={{ fontSize: 1.1 * u, letterSpacing: '0.3em', fontWeight: 700, color: sideColor(side), marginBottom: 0.8 * u }}>WENT TO {SIDE_INFO[side].name.toUpperCase()}</div>
      {items.map(i => <div key={i} style={{ fontSize: 1.5 * u, padding: `${0.35 * u}px 0` }}>{i}</div>)}</Glass>; };
  const cost = get('cost'), ck = ease(clamp01((t - cost.t0 - 0.2) / 0.5));
  return <Center style={{ opacity: a, background: `rgba(6,10,18,${0.62 * a})` }}>
    <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 4.2 * u, marginBottom: 2 * u }}>So who won?</div>
    <div style={{ display: 'flex', gap: 3 * u }}>
      {col('hundred', ['More people', 'More towns', 'More land', 'Communities that almost never broke apart'])}
      {col('ten', ['Longer lives', 'Bigger cities', 'Every invention', 'Fewer deaths', 'More people choosing to move in'])}
    </div>
    <div style={{ fontFamily: SANS, fontSize: 1.5 * u, marginTop: 2.2 * u, opacity: ck, textAlign: 'center' }}>
      <span style={{ color: sideColor('ten') }}>The Ten</span> paid in riots and civil wars. <span style={{ color: sideColor('hundred') }}>The Hundred</span> paid in plague.</div>
  </Center>;
};

// ---------- 100 more runs ----------
type Fill = { n: number; color: string; label: string }[];
const N = '#9aa4b1';
const STATS: Record<Exclude<RunsStat, 'intro' | 'quote'>, { title: string; fills: Fill; detail?: (u: number) => React.ReactNode }> = {
  grid: { title: '100 more runs · sides swapped in half of them', fills: [{ n: 100, color: '#d8dde5', label: '' }] },
  pop: { title: 'More people at year 1,000', fills: [{ n: 80, color: sideColor('hundred'), label: 'The Hundred: 80' }, { n: 20, color: sideColor('ten'), label: 'The Ten: 20' }] },
  life: { title: 'Longer lives', fills: [{ n: 100, color: sideColor('ten'), label: 'The Ten: all 100' }] },
  deaths: { title: 'Fewer total deaths', fills: [{ n: 81, color: sideColor('ten'), label: 'The Ten: 81' }, { n: 19, color: N, label: 'The other 19 runs' }] },
  wars: { title: 'Started more wars', fills: [{ n: 66, color: sideColor('hundred'), label: 'The Hundred: 66' }, { n: 23, color: sideColor('ten'), label: 'The Ten: 23' }, { n: 11, color: N, label: 'Equal: 11' }] },
  side: { title: 'Which side of the island won', fills: [{ n: 50, color: '#5ec4b6', label: 'West: 50' }, { n: 50, color: '#c98be0', label: 'East: 50' }] },
};
const AVG: Partial<Record<RunsStat, { label: string; ten: number; hundred: number; fmt: (n: number) => string }>> = {
  pop: { label: 'Average population', ten: 114000, hundred: 141000, fmt: n => `about ${Math.round(n / 1000)},000` },
  life: { label: 'Average lifespan', ten: 77, hundred: 62, fmt: n => `${n} years` },
};
export const Runs: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('runs'), b = curBeat(s, t), a = window01(t, s.t0 + 0.2, s.t1 + 0.2, 0.5, 0.6);
  if (b.runs === 'intro') return <Center style={{ background: `rgba(6,10,18,${0.5 * a})`, opacity: a }}>
    <div style={{ fontFamily: SANS, fontSize: 1.2 * u, letterSpacing: '0.5em', color: GOLD }}>THAT WAS</div>
    <div style={{ fontFamily: SERIF, fontSize: 9 * u, fontWeight: 'bold' }}>1 run</div>
    <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 2.4 * u, opacity: clamp01((t - b.t0 - 1.2) / 0.5) }}>Maybe it was a fluke.</div></Center>;
  if (b.runs === 'quote') { const k = window01(t, b.t0 + 0.2, s.t1 + 0.2, 0.6, 0.6);
    return <Center style={{ background: `rgba(6,10,18,${0.5 * a})`, opacity: a }}><div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 3.4 * u, textAlign: 'center', maxWidth: 70 * u, opacity: k }}>
      Ten clever people can't out-breed a hundred.<br /><span style={{ color: GOLD }}>But they can out-live them.</span></div></Center>; }
  const st = STATS[b.runs as keyof typeof STATS], fill = ease(clamp01((t - b.t0 - 0.4) / 1.6)), dots: string[] = [];
  for (const f of st.fills) for (let i = 0; i < f.n; i++) dots.push(f.color);
  const avg = AVG[b.runs!], dot = 2.3 * u;
  return <AbsoluteFill style={{ background: `rgba(6,10,18,${0.6 * a})`, opacity: a, color: INK, fontFamily: SANS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 * u }}>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(10, ${dot}px)`, gap: 0.7 * u }}>
      {dots.map((c, i) => { const on = i < fill * 100; const swapped = b.runs === 'grid' && i % 2 === 1;
        return <div key={i} style={{ width: dot, height: dot, borderRadius: '50%', background: on ? c : 'rgba(255,255,255,0.08)',
          boxShadow: swapped && on ? `inset 0 0 0 ${0.3 * u}px #6b7a8c` : 'none', transition: 'none' }} />; })}
    </div>
    <div style={{ width: 36 * u, textShadow: SHADOW }}>
      <div style={{ fontSize: 1.1 * u, letterSpacing: '0.45em', color: GOLD }}>100 MORE RUNS</div>
      <div style={{ fontFamily: SERIF, fontSize: 3 * u, margin: `${0.6 * u}px 0 ${1.4 * u}px` }}>{st.title}</div>
      {st.fills.filter(f => f.label).map(f => <div key={f.label} style={{ display: 'flex', alignItems: 'center', fontSize: 1.7 * u, margin: `${0.5 * u}px 0` }}>
        <Dot color={f.color} size={1.1 * u} /><span style={{ marginLeft: 0.8 * u }}>{f.label}</span></div>)}
      {b.runs === 'grid' && <div style={{ fontSize: 1.3 * u, opacity: 0.8, marginTop: u }}>Ringed dots: the two groups swapped sides of the island.</div>}
      {avg && <div style={{ marginTop: 1.6 * u, opacity: clamp01((t - b.t0 - 2.5) / 0.5) }}>
        <div style={{ fontSize: 1 * u, letterSpacing: '0.3em', opacity: 0.75, marginBottom: 0.5 * u }}>{avg.label.toUpperCase()}</div>
        {(['hundred', 'ten'] as Side[]).map(x => <div key={x} style={{ display: 'flex', alignItems: 'center', margin: `${0.4 * u}px 0` }}>
          <div style={{ height: 1.3 * u, width: `${(avg[x] / Math.max(avg.ten, avg.hundred)) * 20 * u}px`, background: sideColor(x), borderRadius: 0.3 * u }} />
          <span style={{ marginLeft: 0.8 * u, fontSize: 1.35 * u }}>{avg.fmt(avg[x])}</span></div>)}
      </div>}
      {b.runs === 'wars' && <div style={{ marginTop: 1.6 * u, opacity: clamp01((t - b.t0 - 4) / 0.5) }}>
        <div style={{ fontSize: 1 * u, letterSpacing: '0.3em', opacity: 0.75, marginBottom: 0.6 * u }}>WARS PER 1,000 YEARS</div>
        <div style={{ position: 'relative', height: 1 * u, background: 'rgba(255,255,255,0.15)', borderRadius: 0.5 * u, width: 30 * u }}>
          <div style={{ position: 'absolute', left: `${(2 / 12) * 100}%`, width: `${(8 / 12) * 100}%`, height: '100%', background: '#ff8a7a', borderRadius: 0.5 * u }} />
          <div style={{ position: 'absolute', left: `${(6 / 12) * 100}%`, top: -0.5 * u, width: 0.35 * u, height: 2 * u, background: INK }} /></div>
        <div style={{ position: 'relative', width: 30 * u, height: 2 * u, fontSize: 1.1 * u }}>
          <span style={{ position: 'absolute', left: `${(2 / 12) * 100}%`, transform: 'translateX(-50%)' }}>2</span>
          <span style={{ position: 'absolute', left: `${(6 / 12) * 100}%`, transform: 'translateX(-50%)', color: GOLD }}>avg 6</span>
          <span style={{ position: 'absolute', left: `${(10 / 12) * 100}%`, transform: 'translateX(-50%)' }}>10</span></div>
      </div>}
    </div>
  </AbsoluteFill>;
};

// ---------- question + timelapse ----------
export const Question: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), s = sec('question'), b = curBeat(s, t), a = window01(t, b.t0 + 0.3, b.t1 + 0.1, 0.5, 0.4);
  return <Center style={{ opacity: a }}><div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 5 * u, textAlign: 'center' }}>{b.question}</div>
    {b.bi === 1 && <div style={{ fontFamily: SANS, fontSize: 1.5 * u, letterSpacing: '0.45em', color: GOLD, marginTop: 1.2 * u }}>TELL ME IN THE COMMENTS</div>}</Center>;
};
export const TimelapseTitle: React.FC<{ t: number }> = ({ t }) => {
  const u = useU(), a = window01(t, NARRATION_END + 0.3, NARRATION_END + 4, 0.6, 0.8);
  return <div style={{ position: 'absolute', bottom: 6 * u, left: 0, right: 0, textAlign: 'center', opacity: a, color: INK, textShadow: SHADOW }}>
    <div style={{ fontFamily: SANS, fontSize: 1.3 * u, letterSpacing: '0.5em', color: GOLD }}>1,000 YEARS IN 20 SECONDS</div></div>;
};
