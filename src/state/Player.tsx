/** Plays the open progression. Shared by every page, so the music keeps going while you look around. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadRecordings } from '../audio/samples';
import { playLoop, type Loop } from '../audio/sound';
import { useApp } from './AppState';

interface PlayerValue {
  playing: boolean;
  /** Index of the chord playing now; -1 when stopped or counting in. */
  index: number;
  toggle: () => void;
  stop: () => void;
}

const Ctx = createContext<PlayerValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { progression, songId, tun, bpm, bass, timeSig, click, countIn, tap } = useApp();
  const [on, setOn] = useState(false);
  const playing = on && progression.length > 0;
  const [index, setIndex] = useState(-1);
  const loop = useRef<Loop | null>(null);
  /** Count in before the next loop: set by pressing Play, so edits while playing don't count in again. */
  const lead = useRef(false);

  useEffect(() => { loadRecordings(bass ? 'bass' : 'guitar'); }, [bass]);

  const chords = useMemo(
    () => progression.map((p) => ({ midis: p.pos.filter((x) => x[0] < tun.length).map(([s, f]) => tun[s] + f), bars: p.bars ?? 1 })),
    [progression, tun],
  );
  const stop = useCallback(() => setOn(false), []);

  /* A different song stops the music. */
  useEffect(() => stop, [songId, stop]);

  /* Start, and start over when the chords, tempo or metronome change; an empty song switches off. Quick changes (holding +) are bundled. */
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => {
      loop.current?.stop();
      loop.current = playLoop(chords, bpm, { bass, timeSig, click, countIn: lead.current });
      lead.current = false;
      if (!loop.current) setOn(false);
    }, loop.current ? 250 : 0);
    return () => clearTimeout(id);
  }, [on, chords, bpm, bass, timeSig, click]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setIndex(loop.current ? loop.current.index() : -1), 80);
    return () => {
      clearInterval(id);
      loop.current?.stop();
      loop.current = null;
      setIndex(-1);
    };
  }, [playing]);

  const toggle = useCallback(() => {
    tap();
    lead.current = countIn;
    setOn((p) => !p);
  }, [tap, countIn]);

  const value = useMemo(() => ({ playing, index, toggle, stop }), [playing, index, toggle, stop]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlayer(): PlayerValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlayer must be used inside PlayerProvider');
  return v;
}
