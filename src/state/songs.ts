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
  /** The progression's own key on Progressions ('None' or e.g. 'A minor'); separate from the app key. */
  progKey: string;
  /** Time signature, e.g. '4/4'. */
  timeSig: string;
  progression: ProgressionChord[];
}

export type SongInfo = Pick<Song, 'title' | 'bpm' | 'progKey' | 'timeSig'>;

export interface Library {
  songs: Song[];
  /** Id of the open song; always one of songs. */
  current: string;
}

export const BAR_LENGTHS = [0.5, 1, 2, 4];
export const barsLabel = (bars: number) => (bars === 0.5 ? '½ bar' : bars === 1 ? '1 bar' : `${bars} bars`);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const newSong = (info: Partial<Song> = {}): Song => ({
  title: '', bpm: 92, progKey: 'None', timeSig: '4/4', progression: [], ...info, id: newId(),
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

/** Reads the library from saved state. Builds up to 13 kept a single progression, with its title and tempo in settings. */
export function readLibrary(saved: { library?: Library; settings?: Partial<SongInfo>; progression?: ProgressionChord[] }): Library {
  if (saved.library?.songs?.length) {
    const { songs, current } = saved.library;
    return { songs, current: songs.some((x) => x.id === current) ? current : songs[0].id };
  }
  const old = saved.settings ?? {};
  const info: Partial<Song> = { progression: saved.progression ?? [] };
  if (old.title) info.title = old.title;
  if (old.bpm) info.bpm = old.bpm;
  if (old.progKey) info.progKey = old.progKey;
  if (old.timeSig) info.timeSig = old.timeSig;
  const song = newSong(info);
  return { songs: [song], current: song.id };
}

export const editSong = (lib: Library, id: string, edit: (song: Song) => Song): Library => ({
  ...lib, songs: lib.songs.map((x) => (x.id === id ? edit(x) : x)),
});

/** Opens a new empty song. A song that is still blank is reused, so blanks never pile up. */
export function startSong(lib: Library): Library {
  const blank = lib.songs.find(isBlank);
  if (blank) return { ...lib, current: blank.id };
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
