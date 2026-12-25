import { copySong, deleteSong, moveItem, newSong, openSong, readLibrary, keepKey, restoreSong, savedSongs, startSong, takeKey, type Library } from '../state/songs';

const chord = (id: string) => ({ id, name: id, num: '', root: 0, ints: [0, 4, 7], pos: [[1, 3]] as [number, number][] });
const song = (title: string) => newSong({ title, progression: [chord(title)] });
const lib = (...titles: string[]): Library => {
  const songs = titles.map(song);
  return { songs, current: songs[0].id };
};

describe('saved progressions', () => {
  it('keeps the progression people made in builds up to 13', () => {
    const got = openSong(readLibrary({ settings: { title: 'Old song', bpm: 120, progKey: 'A minor', timeSig: '6/8' }, progression: [chord('Am')] }));
    expect(got).toMatchObject({ title: 'Old song', bpm: 120, key: { root: 9, scale: 5 }, timeSig: '6/8' });
    expect(got.progression.map((p) => p.name)).toEqual(['Am']);
  });
  it('starts with one empty song when nothing was saved', () => {
    expect(readLibrary({}).songs).toHaveLength(1);
    expect(openSong(readLibrary({}))).toMatchObject({ title: '', bpm: 92, progression: [] });
  });
  it('starting a new song keeps the others and never piles up blanks', () => {
    const one = startSong(lib('A'));
    expect(one.songs).toHaveLength(2);
    expect(openSong(one).progression).toHaveLength(0);
    expect(startSong(one)).toEqual(one);
  });
  it('copies, deletes and restores', () => {
    const l = lib('A', 'B');
    const copied = copySong(l, l.songs[1].id);
    expect(openSong(copied).title).toBe('B copy');
    expect(copied.songs).toHaveLength(3);
    const gone = l.songs[0];
    const left = deleteSong(l, gone.id);
    expect(savedSongs(left).map((x) => x.title)).toEqual(['B']);
    expect(openSong(left)).toMatchObject({ title: '', progression: [] });
    expect(deleteSong(l, l.songs[1].id).current).toBe(gone.id);
    expect(openSong(restoreSong(left, gone)).title).toBe('A');
    const only = lib('A');
    const none = deleteSong(only, only.current);
    expect(savedSongs(none)).toHaveLength(0);
    expect(savedSongs(readLibrary({ library: none }))).toHaveLength(0);
    expect(restoreSong(none, only.songs[0]).songs).toEqual(only.songs);
  });
  it('remembers the key of each song and gives it back when it is opened', () => {
    const l = lib('A', 'B');
    const [a, b] = l.songs;
    const inG = { root: 7, scale: 0 };
    const inE = { root: 4, scale: 12 };
    /* B has never been open, so the app's key stays. */
    const onB = takeKey({ ...keepKey(l, inG), current: b.id }, inG);
    expect(onB.key).toEqual(inG);
    const backOnA = takeKey({ ...keepKey(onB.library, inE), current: a.id }, inE);
    expect(backOnA.key).toEqual(inG);
    expect(openSong(backOnA.library).key).toBeUndefined();
    expect(backOnA.library.songs[1].key).toEqual(inE);
    expect(openSong(startSong(keepKey(l, inG))).key).toBeUndefined();
  });
  it('reads the keys set by name in earlier builds', () => {
    const old = { songs: [{ ...song('A'), progKey: 'C♯/D♭ major' }, { ...song('B'), progKey: 'None' }], current: '' };
    expect(readLibrary({ library: old }).songs.map((x) => x.key)).toEqual([{ root: 1, scale: 0 }, undefined]);
  });
  it('moves a chord to any place', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(moveItem(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });
});
