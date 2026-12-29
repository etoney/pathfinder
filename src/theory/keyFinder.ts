/** Which keys fit the chords of a progression. */
import { SCALES } from './instruments';
import { mod12 } from './notes';

const MAJOR = 0, MIXOLYDIAN = 4, MINOR = 5, HARMONIC_MINOR = 7, BLUES = 11;
/** Modes on offer, each with the plain key it is a variant of. */
const MODES = [[1, MINOR], [2, MINOR], [3, MAJOR], [MIXOLYDIAN, MAJOR]];
/** How many near misses to list, all of them missing equally few chords. */
const CLOSEST = 3;

/** What the finder needs to know of a chord; the chords of a progression have it. */
export interface KeyFinderChord {
  name: string;
  /** Root pitch class. */
  root: number;
  /** Intervals from the root; none for a single note. */
  ints: number[];
}

export interface KeyMatch {
  /** Root pitch class and index into SCALES. */
  root: number;
  scale: number;
  /** Names of the chords that are not in the key. */
  outside: string[];
  /** Names of the chords in a minor key that need its raised 7th, like E7 in A minor. */
  raised: string[];
  /** How many different chords were looked at. */
  total: number;
}

interface Tones { name: string; root: number; ints: number[]; pcs: number[] }

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The chord's notes. A slash bass is only in the name (the 9 of a 6/9 chord is not one). */
function tonesOf({ name, root, ints }: KeyFinderChord): Tones {
  const own = ints.length ? ints.map(mod12) : [0];
  const pcs = own.map((x) => mod12(root + x));
  const bass = /\/([A-G])([#b]*)$/.exec(name);
  if (bass) pcs.push(mod12(LETTER_PC[bass[1]] + [...bass[2]].reduce((n, a) => n + (a === '#' ? 1 : -1), 0)));
  return { name, root: mod12(root), ints: own, pcs };
}

const inScale = (c: Tones, root: number, scale: number) => c.pcs.every((p) => SCALES[scale].steps.includes(mod12(p - root)));
/** Minor keys normally borrow their V and vii° from the harmonic minor. */
const isRaised = (c: Tones, root: number) =>
  !inScale(c, root, MINOR) && [7, 11].includes(mod12(c.root - root)) && inScale(c, root, HARMONIC_MINOR);
const isDominant = (c: Tones) => c.ints.includes(4) && c.ints.includes(10);

/** I, IV and V, any of them as a 7th, 9th or 13th chord. A 7th on V alone is just a major key. */
function isBlues(chords: Tones[], root: number): boolean {
  const degree = (c: Tones) => mod12(c.root - root);
  return new Set(chords.map((c) => c.root)).size > 1
    && chords.some((c) => degree(c) === 0)
    && chords.some((c) => isDominant(c) && degree(c) !== 7)
    && chords.every((c) => [0, 5, 7].includes(degree(c)) && c.pcs.every((p) => [0, 2, 4, 7, 9, 10].includes(mod12(p - c.root))));
}

/** How much the progression sounds at home in a key: where the home chord is, and whether the V leads there. */
function homeScore(chords: Tones[], root: number, scale: number): number {
  const isHome = (c: Tones) => c.root === root && (scale === BLUES || inScale(c, root, scale));
  const isFive = (c: Tones) => c.root === mod12(root + 7) && c.ints.includes(4);
  let score = 0;
  if (chords.some(isHome)) score += 1;
  if (isHome(chords[0])) score += 2;
  if (isHome(chords[chords.length - 1])) score += 3;
  /* The player loops, so the last chord leads to the first. */
  if (chords.some((c, i) => isFive(c) && isHome(chords[(i + 1) % chords.length]))) score += 1;
  if (chords.some((c) => isFive(c) && isDominant(c))) score += 3;
  return scale === MAJOR || scale === MINOR || scale === HARMONIC_MINOR ? score : score - 2;
}

/**
 * The keys that hold every chord, the likeliest first. When none does without borrowing a note, the closest keys follow.
 * A mode or harmonic minor is only listed when the chords have the note that sets it apart, and a mode also has to
 * start on its home chord.
 */
export function findKeys(progression: KeyFinderChord[]): KeyMatch[] {
  if (!progression.length) return [];
  const all = progression.map(tonesOf);
  const seen = new Set<string>();
  const chords = all.filter((c) => {
    const id = `${c.root}:${[...new Set(c.pcs)].sort((a, b) => a - b).join()}`;
    return !seen.has(id) && !!seen.add(id);
  });
  const total = chords.length;
  const holds = (root: number, scale: number) => chords.every((c) => inScale(c, root, scale));

  const full: (KeyMatch & { score: number })[] = [];
  const near: typeof full = [];
  const add = (root: number, scale: number, outside: Tones[] = [], raised: Tones[] = []) => {
    const names = (list: Tones[]) => list.map((c) => c.name);
    const score = homeScore(all, root, scale) - (raised.length ? 1 : 0);
    (outside.length ? near : full).push({ root, scale, outside: names(outside), raised: names(raised), total, score });
  };
  for (let root = 0; root < 12; root++) {
    add(root, MAJOR, chords.filter((c) => !inScale(c, root, MAJOR)));
    const raised = chords.filter((c) => isRaised(c, root));
    add(root, MINOR, chords.filter((c) => !inScale(c, root, MINOR) && !raised.includes(c)), raised);
    if (raised.length && holds(root, HARMONIC_MINOR)) add(root, HARMONIC_MINOR);
    for (const [mode, plain] of MODES) {
      if (all[0].root === root && holds(root, mode) && !holds(root, plain)) add(root, mode);
    }
    if (isBlues(chords, root)) add(root, BLUES);
  }

  const strip = (list: typeof full): KeyMatch[] => list
    .sort((a, b) => a.outside.length - b.outside.length || b.score - a.score || a.scale - b.scale)
    .map(({ root, scale, outside, raised }) => ({ root, scale, outside, raised, total }));
  const matches = strip(full);
  if (matches.some((m) => !m.raised.length)) return matches;
  const fewest = Math.min(...near.map((m) => m.outside.length));
  return [...matches, ...strip(near.filter((m) => m.outside.length === fewest && fewest * 2 <= total)).slice(0, CLOSEST)];
}
