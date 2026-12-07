import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { WorldCanvas } from './WorldCanvas';
import { CheckInPanel, ChapterTitle, EventCard, LiveStats, StatusChips, TechTracker, YearCounter } from './hud/StoryHud';
import { ColdOpen, Ledger, Question, RulesOverlay, Runs, TimelapseTitle, TitleScreen, Verdict } from './hud/Screens';
import { NARRATION_END, TIMED, FPS, screenAt, yearAt } from './story/timeline';
import { window01 } from './hud/ui';

export interface EpisodeProps { narration?: string; music?: string; musicVolume?: number }

const Hud: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps, screen = screenAt(t), year = yearAt(t);
  const story = TIMED.filter(s => s.screen === 'story'), storyA = window01(t, story[0].t0, story.at(-1)!.t1, 0.6, 0.6);
  const lapseA = window01(t, NARRATION_END, Infinity, 0.6, 1);
  return <AbsoluteFill>
    {screen === 'coldopen' && <><YearCounter year={1000} /><ColdOpen t={t} /></>}
    {screen === 'title' && <TitleScreen t={t} />}
    {screen === 'rules' && <RulesOverlay t={t} />}
    {(screen === 'story' || screen === 'timelapse') && <>
      <YearCounter year={year} alpha={Math.max(storyA, lapseA)} />
      <TechTracker year={year} alpha={Math.max(storyA, lapseA)} />
      <LiveStats year={year} alpha={Math.max(storyA, lapseA)} />
      <StatusChips year={year} alpha={storyA} />
    </>}
    {screen === 'story' && <><ChapterTitle t={t} /><CheckInPanel t={t} /></>}
    {screen === 'ledger' && <><Ledger t={t} /><Verdict t={t} /></>}
    {screen === 'runs' && <Runs t={t} />}
    {screen === 'question' && <Question t={t} />}
    {screen === 'timelapse' && <TimelapseTitle t={t} />}
    <EventCard t={t} />
  </AbsoluteFill>;
};

export const Episode: React.FC<EpisodeProps> = ({ narration, music, musicVolume = 0.22 }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence name="3D world"><WorldCanvas /></Sequence>
    <Sequence name="Vignette"><AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(10,8,20,0.55) 100%)' }} /></Sequence>
    <Sequence name="HUD"><Hud /></Sequence>
    {TIMED.map(s => <Sequence key={s.si} name={`${s.at} ${s.name}`} from={Math.round(s.t0 * FPS)} durationInFrames={Math.max(1, Math.round((s.t1 - s.t0) * FPS))} layout="none"><></></Sequence>)}
    {/* Audio files go in public/ and are passed as props (see README). */}
    {narration && <Audio src={staticFile(narration)} />}
    {music && <Audio src={staticFile(music)} volume={musicVolume} />}
  </AbsoluteFill>
);
