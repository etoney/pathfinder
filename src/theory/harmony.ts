/** Chords of a key: diatonic triads/7ths/9ths, roman numerals, borrowed chords, and the neck chord namer. */
import { DICT, findDictEntry } from './dictionary';
import { SCALES, usesFlats } from './instruments';
import { EXT_INTERVAL_NAMES, MAJOR_STEPS, ROMAN, mod12, noteName } from './notes';
import type { Chord } from './types';

const SUF: Record<string, string> = {
  '0,4,7': '', '0,3,7': 'm', '0,3,6': 'dim', '0,4,8': 'aug', '0,4,7,11': 'maj7', '0,4,7,10': '7', '0,3,7,10': 'm7',
  '0,3,7,11': 'm(maj7)', '0,3,6,10': 'm7b5', '0,3,6,9': 'dim7', '0,4,8,11': 'maj7#5', '0,4,8,10': '7#5',
  /* Stacks that only exotic scales produce. */
  '0,4,6': '(b5)', '0,2,6': 'sus2(b5)', '0,3,8': 'm(#5)', '0,5,8': 'sus4(#5)',
  '0,2,6,9': '6sus2(b5)', '0,2,6,10': '7sus2(b5)', '0,2,7,9': '6sus2', '0,3,8,11': 'm(maj7)#5', '0,5,8,11': 'maj7sus4#5',
};

function dictSuffix(ints: number[]): string {
  const key = ints.join(',');
  const hit = findDictEntry(ints);
  if (hit) return hit[0];
  const X: Record<string, string> = {
    '0,3,6,10,13': 'm7b5(b9)', '0,3,6,9,13': 'dim7(b9)', '0,4,7,11,15': 'maj7#9', '0,4,8,11,15': 'maj7#5#9',
    '0,3,6,11,13': 'dim(maj7)b9', '0,4,6,10,14': '9b5', '0,4,8,10,13': '7b9#5',
    '0,3,7,9,13': 'm6(b9)', '0,4,6,10,13': '7b5(b9)', '0,2,6,9,13': '6sus2(b5,b9)', '0,3,6,11,14': 'dim(maj9)',
    '0,3,8,11,14': 'm(maj9)#5', '0,5,8,11,14': 'maj9sus4#5', '0,2,6,10,13': '7sus2(b5,b9)', '0,4,6,11,13': 'maj7b5(b9)',
    '0,2,7,9,13': '6sus2(b9)', '0,5,7,11,14': 'maj9sus4',
  };
  if (X[key]) return X[key];
  const b = SUF[ints.slice(0, 4).join(',')];
  return b !== undefined ? b + '(' + (EXT_INTERVAL_NAMES[ints[4]] || '') + ')' : '?';
}

export function makeChord(pc: number, ints: number[], flats: boolean): Chord {
  const key = ints.join(',');
  const suf = SUF[key] !== undefined ? SUF[key] : dictSuffix(ints);
  const tones = ints.map((x) => mod12(pc + x));
  return { pc: mod12(pc), ints, tones, suf, name: noteName(pc, flats) + suf, ints7: ints, tones7: tones };
}

export function numeral(i: number, r: number, ints: number[]): string {
  if (ints.length === 5) {
    const n7 = numeral(i, r, ints.slice(0, 4));
    const x = ints[4];
    if (x === 14) {
      const at = n7.lastIndexOf('7');
      return at >= 0 ? n7.slice(0, at) + '9' + n7.slice(at + 1) : n7;
    }
    return n7 + '(' + (x === 13 ? 'b9' : x === 15 ? '#9' : '9') + ')';
  }
  const acc = r - MAJOR_STEPS[i];
  const pre = acc === -1 ? 'b' : acc === 1 ? '#' : acc === -2 ? 'bb' : '';
  const minor = ints[1] === 3;
  const dim = minor && ints[2] === 6;
  const aug = !minor && ints[2] === 8;
  const base = minor ? ROMAN[i].toLowerCase() : ROMAN[i];
  let tail = '';
  if (ints.length === 3) tail = dim ? '°' : aug ? '+' : '';
  else {
    const k = ints.join(',');
    tail = k === '0,4,7,11' ? 'maj7' : k === '0,3,6,10' ? 'ø7' : k === '0,3,6,9' ? '°7' : k === '0,3,7,11' ? '(maj7)' : k === '0,4,8,11' ? '+maj7' : aug ? '+7' : '7';
  }
  return pre + base + tail;
}

/** Chord level: 0 = triads, 1 = 7ths, 2 = 9ths. */
export type ChordLevel = 0 | 1 | 2;

export function buildChords(steps: number[], root: number, level: ChordLevel, flats: boolean): Chord[] {
  const out: Chord[] = [];
  for (let i = 0; i < 7; i++) {
    const d = (k: number) => steps[(i + k) % 7] + Math.floor((i + k) / 7) * 12;
    const r = d(0);
    const ints = [0, d(2) - r, d(4) - r];
    const ints7 = ints.concat([d(6) - r]);
    const use = level === 2 ? ints7.concat([d(8) - r]) : level ? ints7 : ints;
    const c = makeChord(root + r, use, flats);
    c.num = numeral(i, r, use);
    c.deg = i;
    c.ints7 = ints7;
    c.tones7 = ints7.map((x) => mod12(root + r + x));
    out.push(c);
  }
  return out;
}

export interface KeyTheory {
  root: number;
  scale: number;
  flats: boolean;
  /** Chords at the chosen level. */
  chords: Chord[];
  triads: Chord[];
  sevenths: Chord[];
  /** Chords borrowed from the parallel major/minor that are not already in the key. */
  borrowed: Chord[];
  isMajor: boolean;
  parallelName: string;
  /** Pitch classes of the scale itself (pentatonics keep their 5 notes). */
  scaleNotes: number[];
}

export function keyTheory(root: number, scale: number, level: ChordLevel = 0): KeyTheory {
  const sc = SCALES[scale];
  const flats = usesFlats(root, scale);
  const hs = SCALES[sc.harmony].steps;
  const chords = buildChords(hs, root, level, flats);
  const isMajor = hs[2] === 4;
  const par = isMajor ? SCALES[5].steps : SCALES[0].steps;
  const pch = buildChords(par, root, level, usesFlats(root, isMajor ? 5 : 0));
  const names = chords.map((c) => c.name);
  const borrowed = pch.filter((c) => !names.includes(c.name));
  borrowed.forEach((c) => { c.borrowed = true; });
  return {
    root, scale, flats, chords, borrowed, isMajor,
    triads: buildChords(hs, root, 0, flats),
    sevenths: buildChords(hs, root, 1, flats),
    parallelName: noteName(root, flats) + (isMajor ? ' minor' : ' major'),
    scaleNotes: sc.steps.map((s) => mod12(root + s)),
  };
}

const CNUM = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];
/** Roman numeral for a chord found on the neck that is not diatonic. */
export function customNumeral(iv: number, ints: number[]): string {
  let r = CNUM[iv];
  if (ints[1] === 3) r = r.replace(/[IV]+/, (m) => m.toLowerCase());
  if (ints.join(',') === '0,3,6') r += '°';
  return r;
}

/** Which mode fits over a chord, for the "scale for this chord" link. */
export function modeForChord(scale: number, c: Chord): number {
  if (c.deg !== undefined && SCALES[scale].harmony <= 6 && !c.borrowed) return (SCALES[scale].harmony + c.deg) % 7;
  const q = c.ints.join(',');
  if (q.indexOf('0,3,6') === 0) return 6;
  if (c.ints[1] === 3) return 1;
  if (c.ints[3] === 10) return 4;
  return 0;
}

/* ---------- chord namer for notes tapped on the neck ---------- */

const sortNum = (a: number, b: number) => a - b;

/** [suffix, pitch-class set from the root]. Common shapes first, then every dictionary chord with and without its 5th. */
export const FIND: [string, number[]][] = (() => {
  const base: [string, number[]][] = [
    ['', [0, 4, 7]], ['m', [0, 3, 7]], ['dim', [0, 3, 6]], ['aug', [0, 4, 8]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]], ['5', [0, 7]],
    ['7', [0, 4, 7, 10]], ['maj7', [0, 4, 7, 11]], ['m7', [0, 3, 7, 10]], ['m7b5', [0, 3, 6, 10]], ['dim7', [0, 3, 6, 9]], ['6', [0, 4, 7, 9]],
    ['m6', [0, 3, 7, 9]], ['add9', [0, 2, 4, 7]], ['m(add9)', [0, 2, 3, 7]], ['7sus4', [0, 5, 7, 10]], ['m(maj7)', [0, 3, 7, 11]],
    ['9', [0, 2, 4, 7, 10]], ['maj9', [0, 2, 4, 7, 11]], ['m9', [0, 2, 3, 7, 10]], ['7', [0, 4, 10]], ['maj7', [0, 4, 11]], ['m7', [0, 3, 10]],
  ];
  const list = base.map(([s, set]) => [s, set.slice().sort(sortNum)] as [string, number[]]);
  const have = new Set(list.map((f) => f[1].map(mod12).sort(sortNum).join(',')));
  DICT.forEach((fam) => fam[1].forEach((e) => {
    const full = e[2].map(mod12).filter((x, i, a) => a.indexOf(x) === i);
    const push = (set: number[]) => {
      const sorted = set.slice().sort(sortNum);
      const k = sorted.join(',');
      if (!have.has(k) && set.length >= 2) { list.push([e[0], sorted]); have.add(k); }
    };
    push(full);
    if (full.length >= 4 && full.includes(7)) push(full.filter((x) => x !== 7));
  }));
  return list;
})();

export interface NamedChord {
  name: string;
  root: number;
  single?: boolean;
  base?: string;
  suf?: string;
  ints?: number[];
  bass?: number;
}

/** Name the chord made by pitch classes listed from lowest to highest pitch. */
export function nameChord(pcsByPitch: number[], flats: boolean): NamedChord | null {
  if (!pcsByPitch.length) return null;
  const pcs: number[] = [];
  pcsByPitch.forEach((p) => { if (!pcs.includes(p)) pcs.push(p); });
  const bassPc = pcsByPitch[0];
  if (pcs.length === 1) return { name: noteName(bassPc, flats), root: bassPc, single: true };
  const cands = [bassPc].concat(pcs.filter((p) => p !== bassPc));
  for (const r of cands) {
    const rel = pcs.map((p) => mod12(p - r)).sort(sortNum).join(',');
    for (const [suf, set] of FIND) {
      if (set.join(',') === rel) {
        let nm = noteName(r, flats) + suf;
        if (r !== bassPc) nm += '/' + noteName(bassPc, flats);
        return { name: nm, root: r, base: noteName(r, flats) + suf, suf, ints: set.slice(), bass: bassPc };
      }
    }
  }
  return { name: '?', root: bassPc };
}
