import React from 'react';
import { useVideoConfig } from 'remotion';
import { SIDE_INFO, type Side } from '../story/history';
import type { Tone } from '../story/storyboard';

export const SANS = '"DejaVu Sans", "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "DejaVu Serif", serif';
export const SHADOW = '0 2px 14px rgba(0,0,0,0.75), 0 0 3px rgba(0,0,0,0.5)';
export const INK = '#fff8ec', GOLD = '#ffd98a';
export const TONE: Record<Tone, string> = {
  neutral: '#e6eef5', tech: '#ffd166', plague: '#9be15d', war: '#ff5a4a', peace: '#8fd6a8', 'reform-ok': '#6ee7a8',
  'reform-fail': '#ff7a59', death: '#ff6b6b', civil: '#c39bff', money: '#ffcf5a', milestone: GOLD,
};
export const sideColor = (s: Side) => SIDE_INFO[s].color;
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
/** 1% of the video width: all sizes scale with resolution. */
export const useU = () => useVideoConfig().width / 100;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** Opacity for something visible from a to b (seconds), with fades. */
export const window01 = (t: number, a: number, b: number, fin = 0.4, fout = 0.4) => clamp01(Math.min((t - a) / fin, (b - t) / fout));

export const Glass: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => {
  const u = useU();
  return <div style={{ background: 'rgba(12,18,28,0.62)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 0.8 * u,
    boxShadow: '0 8px 30px rgba(0,0,0,0.35)', backdropFilter: 'blur(6px)', color: INK, fontFamily: SANS, ...style }}>{children}</div>;
};
export const Dot: React.FC<{ color: string; size: number }> = ({ color, size }) =>
  <span style={{ display: 'inline-block', width: size, height: size, borderRadius: '50%', background: color, flexShrink: 0 }} />;
