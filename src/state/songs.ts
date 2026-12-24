/** Saved progressions ("songs"): the data, and the pure edits the app state applies to them. */
import type { FretPos } from '../theory';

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
  /** Length in bars; progressions saved before build 14 have none, which means 1. */
  bars?: number;
}

export interface Song {
  id: string;
  title: string;
  bpm: number;
  /** The key it was last used in. The open song has none: it is always in the app's selected key. */
  key?: SongKey;
  /** Time signature, e.g. '4/4'. */
  timeSig: string;
  progression: ProgressionChord[];
}

export type SongInfo = Pick<Song, 'title' | 'bpm' | 'timeSig'>;

/** Root pitch class and index into SCALES. */
export interface SongKey {
  root: number;
  scale: number;
}

export interface Library {
  songs: Song[];
  /** Id of the open song; always one of songs. */
  current: string;
}

export const MIN_BPM = 40;
export const MAX_BPM = 240;
/** The tempo for what was typed: the nearest playable one, or the old one when nothing was typed. */
export const typedTempo = (text: string, old: number) => (Number(text) ? Math.min(MAX_BPM, Math.max(MIN_BPM, Number(text))) : old);

export const BAR_LENGTHS = [0.5, 1, 2, 4];
export const barsLabel = (bars: number) => (bars === 0.5 ? '½ bar' : bars === 1 ? '1 bar' : `${bars} bars`);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const newSong = (info: Partial<Song> = {}): Song => ({
  title: '', bpm: 92, timeSig: '4/4', progression: [], ...info, id: newId(),
});

export const newLibrary = (): Library => {
  const song = newSong();
  return { songs: [song], current: song.id };
};

export const openSong = (lib: Library): Song => lib.songs.find((x) => x.id === lib.current) ?? lib.songs[0];

export const songTitle = (song: SongInfo) => song.title.trim() || 'My progression';

const isBlank = (song: Song) => !song.progression.length && !song.title.trim();

/** What the saved list shows. A blank page is always there to write on, but it is not a saved progression. */
export const savedSongs = (lib: Library): Song[] => lib.songs.filter((x) => !isBlank(x));

/** Builds 12 to 24 had a key per progression, by name: 'None', 'A minor', 'C♯/D♭ major'. */
const OLD_KEYS = ['C', 'C♯/D♭', 'D', 'E♭', 'E', 'F', 'F♯/G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
function oldKey(name?: string): SongKey | undefined {
  const [root, mode] = (name ?? '').split(' ');
  const at = OLD_KEYS.indexOf(root);
  return at < 0 ? undefined : { root: at, scale: mode === 'minor' ? 5 : 0 };
}
type SavedSong = Song & { progKey?: string };
const fromSaved = ({ progKey, ...song }: SavedSong): Song => {
  const key = song.key ?? oldKey(progKey);
  return key ? { ...song, key } : song;
};

/** Reads the library from saved state. Builds up to 13 kept a single progression, with its title and tempo in settings. */
export function readLibrary(saved: { library?: Library; settings?: Partial<SongInfo> & { progKey?: string }; progression?: ProgressionChord[] }): Library {
  if (saved.library?.songs?.length) {
    const { current } = saved.library;
    const songs = saved.library.songs.map(fromSaved);
    return { songs, current: songs.some((x) => x.id === current) ? current : songs[0].id };
  }
  const old = saved.settings ?? {};
  const info: Partial<Song> = { progression: saved.progression ?? [] };
  if (old.title) info.title = old.title;
  if (old.bpm) info.bpm = old.bpm;
  const key = oldKey(old.progKey);
  if (key) info.key = key;
  if (old.timeSig) info.timeSig = old.timeSig;
  const song = newSong(info);
  return { songs: [song], current: song.id };
}

export const editSong = (lib: Library, id: string, edit: (song: Song) => Song): Library => ({
  ...lib, songs: lib.songs.map((x) => (x.id === id ? edit(x) : x)),
});

const withoutKey = (song: Song): Song => {
  const rest = { ...song };
  delete rest.key;
  return rest;
};

/** Notes the app's key on the open song, for when another one is opened. */
export const keepKey = (lib: Library, key: SongKey): Library => editSong(lib, openSong(lib).id, (x) => ({ ...x, key }));

/** Hands the open song's key over to the app; without one the app keeps its key. */
export function takeKey(lib: Library, appKey: SongKey): { library: Library; key: SongKey } {
  const song = openSong(lib);
  return { library: editSong(lib, song.id, withoutKey), key: song.key ?? appKey };
}

/** Opens a new empty song. A song that is still blank is reused, so blanks never pile up. */
export function startSong(lib: Library): Library {
  const blank = lib.songs.find(isBlank);
  if (blank) return { ...editSong(lib, blank.id, withoutKey), current: blank.id };
  const song = newSong();
  return { songs: [song, ...lib.songs], current: song.id };
}

export function copySong(lib: Library, id: string): Library {
  const from = lib.songs.find((x) => x.id === id);
  if (!from) return lib;
  const song = newSong({ ...from, title: songTitle(from) + ' copy' });
  return { songs: [song, ...lib.songs], current: song.id };
}

/** Deleting the open song leaves a blank page, so it is clear that it is gone. */
export function deleteSong(lib: Library, id: string): Library {
  const left = { ...lib, songs: lib.songs.filter((x) => x.id !== id) };
  return lib.current === id ? startSong(left) : left;
}

/** Puts a deleted song back and opens it. */
export const restoreSong = (lib: Library, song: Song): Library => ({
  songs: [song, ...lib.songs.filter((x) => x.id !== song.id && !isBlank(x))], current: song.id,
});

/** Moves the item at one index to another. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const out = list.slice();
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
}
