import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { INSTRUMENTS, keyTheory, type BuiltChord, type InstrumentId, type KeyTheory } from '../theory';
import {
  copySong, deleteSong, editSong, keepKey, moveItem, newId, newLibrary, openSong, readLibrary, restoreSong, savedSongs, songTitle, startSong, takeKey,
  type Library, type ProgressionChord, type Song, type SongInfo,
} from './songs';
import { putShape, type CustomShape } from './shapes';

export type ScaleDisplay = 'notes' | 'intervals' | 'degrees';
export type ChordDisplay = 'fingers' | 'intervals' | 'notes';

export interface Settings {
  root: number;
  scale: number;
  inst: InstrumentId;
  tuning: number;
  lefty: boolean;
  haptics: boolean;
  scaleDisplay: ScaleDisplay;
  chordDisplay: ChordDisplay;
  /** Metronome click while a progression plays. */
  click: boolean;
  /** One bar of clicks before a progression starts. */
  countIn: boolean;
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
  click: false,
  countIn: false,
};

/** A short message above the tab bar, with a way to take the change back. */
export interface Toast {
  id: string;
  text: string;
  undo?: () => void;
  /** Offers "View", which opens the progression. */
  view?: boolean;
}

interface AppStateValue extends Settings, SongInfo {
  set: (patch: Partial<Settings>) => void;
  theory: KeyTheory;
  tun: number[];
  bass: boolean;
  /** The open progression. Its title, tempo, key and time signature are on this object too. */
  progression: ProgressionChord[];
  songId: string;
  /** The saved progressions; a blank one is not listed. */
  songs: Song[];
  setSong: (patch: Partial<SongInfo>) => void;
  startSong: () => void;
  openSong: (id: string) => void;
  copySong: (id: string) => void;
  deleteSong: (id: string) => void;
  /** Adds after the selected chord, or at the end when none is selected. */
  addToProgression: (c: Omit<ProgressionChord, 'id'>) => void;
  removeFromProgression: (id: string) => void;
  /** Moves a chord to another place in the list. */
  moveInProgression: (from: number, to: number) => void;
  /** Id of the chord selected on Charts. */
  selectedChord: string | null;
  selectChord: (id: string | null) => void;
  setBars: (id: string, bars: number) => void;
  clearProgression: () => void;
  /** The chord on show on Chords: an index into the key chords, or a chord made in the builder. */
  shownChord: number | BuiltChord;
  showChord: (c: number | BuiltChord) => void;
  /** The player's own scale shapes, for every scale and instrument. */
  shapes: CustomShape[];
  /** Adds a shape, or replaces the one with its id. */
  saveShape: (shape: CustomShape) => void;
  deleteShape: (id: string) => void;
  toast: Toast | null;
  say: (toast: Omit<Toast, 'id'>) => void;
  hideToast: () => void;
  tap: () => void;
}

const Ctx = createContext<AppStateValue | null>(null);
const KEY = 'pathfinder.state.v1';

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [library, setLibrary] = useState<Library>(newLibrary);
  const [shapes, setShapes] = useState<CustomShape[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [shownChord, showChord] = useState<number | BuiltChord>(0);
  const [selectedChord, selectChord] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Parameters<typeof readLibrary>[0] & { settings?: Partial<Settings>; shapes?: CustomShape[] };
        const settingKeys = Object.keys(DEFAULTS) as (keyof Settings)[];
        const kept = Object.fromEntries(settingKeys.filter((k) => saved.settings?.[k] !== undefined).map((k) => [k, saved.settings![k]]));
        const from = { ...DEFAULTS, ...kept };
        const { library: lib, key } = takeKey(readLibrary(saved), { root: from.root, scale: from.scale });
        setSettings({ ...from, ...key });
        setLibrary(lib);
        if (saved.shapes) setShapes(saved.shapes);
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ settings, library, shapes })).catch(() => {});
  }, [settings, library, shapes]);

  const set = useCallback((patch: Partial<Settings>) => setSettings((s) => {
    const next = { ...s, ...patch };
    if (patch.inst && patch.inst !== s.inst && patch.tuning === undefined) next.tuning = 0;
    return next;
  }), []);

  const tap = useCallback(() => {
    if (settings.haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  }, [settings.haptics]);

  const say = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: newId() }), []);
  const hideToast = useCallback(() => setToast(null), []);

  /** Opens another song, and with it the key it was in. Reads the latest state, as Undo can come later. */
  const latest = useRef({ settings, library });
  useEffect(() => { latest.current = { settings, library }; }, [settings, library]);
  const switchSong = useCallback((to: (l: Library) => Library) => {
    const { root, scale } = latest.current.settings;
    const { library: lib, key } = takeKey(to(keepKey(latest.current.library, { root, scale })), { root, scale });
    setLibrary(lib);
    set(key);
  }, [set]);

  const theory = useMemo(() => keyTheory(settings.root, settings.scale), [settings.root, settings.scale]);

  const value = useMemo<AppStateValue>(() => {
    const inst = INSTRUMENTS[settings.inst];
    const { id: songId, progression, title, bpm, timeSig } = openSong(library);
    const info = { progression, title, bpm, timeSig };
    const edit = (change: (p: ProgressionChord[]) => ProgressionChord[]) =>
      setLibrary((l) => editSong(l, songId, (x) => ({ ...x, progression: change(x.progression) })));
    const tun = (inst.tunings[settings.tuning] ?? inst.tunings[0]).midi;
    return {
      ...settings,
      set,
      theory,
      tun,
      bass: inst.bass,
      ...info,
      songId,
      songs: savedSongs(library),
      setSong: (patch) => setLibrary((l) => editSong(l, songId, (x) => ({ ...x, ...patch }))),
      startSong: () => { setToast(null); switchSong(startSong); },
      openSong: (id) => { setToast(null); switchSong((l) => ({ ...l, current: id })); },
      copySong: (id) => { setToast(null); switchSong((l) => copySong(l, id)); },
      deleteSong: (id) => {
        const gone = keepKey(library, { root: settings.root, scale: settings.scale }).songs.find((x) => x.id === id);
        if (!gone) return;
        switchSong((l) => deleteSong(l, id));
        say({ text: `${songTitle(gone)} deleted`, undo: () => switchSong((l) => restoreSong(l, gone)) });
      },
      addToProgression: (c) => {
        const item = { ...c, id: newId() };
        const after = progression.find((x) => x.id === selectedChord);
        edit((p) => {
          const i = after ? p.findIndex((x) => x.id === after.id) + 1 : p.length;
          return [...p.slice(0, i), item, ...p.slice(i)];
        });
        /* The next chord goes in after this one, so several adds stay in order. */
        if (after) selectChord(item.id);
        say({
          text: `${c.name} added${after ? ` after ${after.name}` : ''}`,
          view: true,
          undo: () => {
            edit((p) => p.filter((x) => x.id !== item.id));
            if (after) selectChord(after.id);
          },
        });
      },
      removeFromProgression: (id) => {
        const gone = progression.find((x) => x.id === id);
        edit((p) => p.filter((x) => x.id !== id));
        if (gone) say({ text: `${gone.name} removed`, undo: () => edit(() => progression) });
      },
      moveInProgression: (from, to) => { setToast(null); edit((p) => moveItem(p, from, to)); },
      setBars: (id, bars) => { setToast(null); edit((p) => p.map((x) => (x.id === id ? { ...x, bars } : x))); },
      clearProgression: () => {
        if (!progression.length) return;
        edit(() => []);
        say({ text: 'Chart cleared', undo: () => edit(() => progression) });
      },
      shownChord,
      showChord,
      selectedChord,
      selectChord,
      shapes,
      saveShape: (shape) => { setToast(null); setShapes((all) => putShape(all, shape)); },
      deleteShape: (id) => {
        const at = shapes.findIndex((x) => x.id === id);
        if (at < 0) return;
        setShapes((all) => all.filter((x) => x.id !== id));
        say({ text: `${shapes[at].name} deleted`, undo: () => setShapes((all) => [...all.slice(0, at), shapes[at], ...all.slice(at)]) });
      },
      toast,
      say,
      hideToast,
      tap,
    };
  }, [settings, set, switchSong, theory, library, shownChord, selectedChord, shapes, toast, say, hideToast, tap]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppStateValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppStateProvider');
  return v;
}
