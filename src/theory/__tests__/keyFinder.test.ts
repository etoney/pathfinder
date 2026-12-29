import { SCALES, findKeys, keyTheory, noteName, usesFlats, DICT, type KeyFinderChord } from '..';

const ROOTS: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
/** 'Am7' or 'C/Bb' as the app would store it. */
function chord(name: string): KeyFinderChord {
  const [, root, suf] = /^([A-G][#b]?)([^/]*|6\/9)(?:\/[A-G][#b]?)?$/.exec(name)!;
  const entry = DICT.flatMap((f) => f[1]).find((e) => e[0] === suf)!;
  return { name, root: ROOTS[root], ints: entry[2] };
}
const find = (names: string) => findKeys(names.split(' ').map(chord));
const label = (m: { root: number; scale: number }) => `${noteName(m.root, usesFlats(m.root, m.scale))} ${SCALES[m.scale].name}`;
const full = (names: string) => find(names).filter((m) => !m.outside.length).map(label);

describe('key finder', () => {
  it('lists the relative major and minor, the one that sounds like home first', () => {
    expect(full('C G Am F')).toEqual(['C Major (Ionian)', 'A Minor (Aeolian)']);
    expect(full('Am F C G')).toEqual(['A Minor (Aeolian)', 'C Major (Ionian)']);
    expect(full('Dm7 G7 Cmaj7')[0]).toBe('C Major (Ionian)');
    expect(full('Dm7 G7')[0]).toBe('C Major (Ionian)');
    expect(full('Eb Ab Bb7')[0]).toBe('Eb Major (Ionian)');
  });

  it('knows that minor keys borrow their V from harmonic minor', () => {
    const [first, ...rest] = find('Am G F E');
    expect(first).toEqual({ root: 9, scale: 5, outside: [], raised: ['E'], total: 4 });
    expect(rest.every((m) => m.outside.length)).toBe(true);
    expect(full('Am Dm E7')).toEqual(['A Harmonic minor', 'A Minor (Aeolian)']);
  });

  it('lists a mode only when the chords have its own note', () => {
    expect(full('D C G D')[0]).toBe('D Mixolydian');
    expect(full('D C G')[0]).toBe('G Major (Ionian)');
    expect(full('C F C')).not.toContain('C Mixolydian');
  });

  it('recognises a blues', () => {
    expect(full('A7 D7 E7')).toEqual(['A Blues']);
    expect(full('D7 G')).not.toContain('G Blues');
  });

  it('falls back to the closest keys and names what is outside', () => {
    const [first] = find('C F Fm G');
    expect(first).toMatchObject({ root: 0, scale: 0, outside: ['Fm'], total: 4 });
    expect(find('C F#').every((m) => m.outside.length === 1)).toBe(true);
  });

  it('counts repeats once and hears a slash bass, but not the 9 of a 6/9', () => {
    expect(find('C G C F C')[0].total).toBe(3);
    expect(full('C/Bb')).not.toContain('C Major (Ionian)');
    expect(full('C6/9')).toContain('C Major (Ionian)');
  });

  it('copes with no chords and with single notes', () => {
    expect(findKeys([])).toEqual([]);
    expect(findKeys([{ name: 'C', root: 0, ints: [] }]).length).toBeGreaterThan(0);
  });

  it('finds every major and minor key from its own seventh chords', () => {
    for (let root = 0; root < 12; root++) for (const scale of [0, 5]) {
      const own = keyTheory(root, scale).sevenths.map((c) => ({ name: c.name, root: c.pc, ints: c.ints }));
      expect(findKeys([...own, own[0]])[0]).toMatchObject({ root, scale, outside: [] });
    }
  });
});
