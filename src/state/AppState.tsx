import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { INSTRUMENTS, keyTheory, type ChordLevel, type FretPos, type InstrumentId, type KeyTheory } from '../theory';

export type ScaleDisplay = 'notes' | 'intervals' | 'degrees';
export type ChordDisplay = 'fingers' | 'intervals' | 'notes';

export interface ProgressionChord {
  id: string;
  name: string;
  num: string;
  /** Root pitch class (or bass for a single note). */
  root: number;
  /** Intervals of the chord, for re-spelling and the "out of key" check. */
  ints: number[];
  /** The exact shape that was added. */
  pos: FretPos[];
}

export interface Settings {
  root: number;
  scale: number;
  inst: InstrumentId;
  tuning: number;
  lefty: boolean;
  haptics: boolean;
  scaleDisplay: ScaleDisplay;
  chordDisplay: ChordDisplay;
  chordLevel: ChordLevel;
  bpm: number;
  title: string;
  /** The progression's own key on Dictionary ('None' or e.g. 'A minor'); separate from the app key. */
  progKey: string;
  /** Time signature of the progression, e.g. '4/4'. */
  timeSig: string;
}

const DEFAULTS: Settings = {
  root: 9, // A
  scale: 5, // natural minor
  inst: 'g6',
  tuning: 0,
  lefty: false,
  haptics: true,
  scaleDisplay: 'notes',
  chordDisplay: 'fingers',
  chordLevel: 0,
  bpm: 92,
  title: '',
  progKey: 'None',
  timeSig: '4/4',
};

interface AppStateValue extends Settings {
  set: (patch: Partial<Settings>) => void;
  theory: KeyTheory;
  tun: number[];
  bass: boolean;
  progression: ProgressionChord[];
  addToProgression: (c: Omit<ProgressionChord, 'id'>, at?: number) => void;
  removeFromProgression: (id: string) => void;
  moveInProgression: (id: string, delta: number) => void;
  clearProgression: () => void;
  /** Chord opened on the Chords page (index into the key chords), set from other pages. */
  focusChord: number;
  setFocusChord: (i: number) => void;
  tap: () => void;
}

const Ctx = createContext<AppStateValue | null>(null);
const KEY = 'pathfinder.state.v1';

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [progression, setProgression] = useState<ProgressionChord[]>([]);
  const [focusChord, setFocusChord] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as { settings?: Partial<Settings>; progression?: ProgressionChord[] };
        if (saved.settings) setSettings((s) => ({ ...s, ...saved.settings }));
        if (saved.progression) setProgression(saved.progression);
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ settings, progression })).catch(() => {});
  }, [settings, progression]);

  const set = useCallback((patch: Partial<Settings>) => setSettings((s) => {
    const next = { ...s, ...patch };
    if (patch.inst && patch.inst !== s.inst && patch.tuning === undefined) next.tuning = 0;
    return next;
  }), []);

  const tap = useCallback(() => {
    if (settings.haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  }, [settings.haptics]);

  const value = useMemo<AppStateValue>(() => {
    const inst = INSTRUMENTS[settings.inst];
    const tun = (inst.tunings[settings.tuning] ?? inst.tunings[0]).midi;
    return {
      ...settings,
      set,
      theory: keyTheory(settings.root, settings.scale, settings.chordLevel),
      tun,
      bass: inst.bass,
      progression,
      addToProgression: (c, at) => setProgression((p) => {
        const item = { ...c, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
        const i = at == null ? p.length : Math.max(0, Math.min(p.length, at));
        return [...p.slice(0, i), item, ...p.slice(i)];
      }),
      removeFromProgression: (id) => setProgression((p) => p.filter((x) => x.id !== id)),
      moveInProgression: (id, delta) => setProgression((p) => {
        const i = p.findIndex((x) => x.id === id);
        const j = i + delta;
        if (i < 0 || j < 0 || j >= p.length) return p;
        const q = p.slice();
        [q[i], q[j]] = [q[j], q[i]];
        return q;
      }),
      clearProgression: () => setProgression([]),
      focusChord,
      setFocusChord,
      tap,
    };
  }, [settings, set, progression, focusChord, tap]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppStateValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppStateProvider');
  return v;
}
