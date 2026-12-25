/** The complete chord dictionary, the step-by-step chord builder and dictionary chord spelling. */
import {
  chordIntervalName, mod12, FLATS, SHARPS, ROOT_MAJOR_SPELLING, ROOT_MINOR_SPELLING, spellTone,
} from './notes';
import type { Chord } from './types';

/** [suffix, full name, stacked intervals] */
export type DictEntry = [string, string, number[]];
export type DictFamily = [string, DictEntry[]];

export const DICT: DictFamily[] = [
  ['Major', [['', 'Major', [0, 4, 7]], ['6', 'Major 6th', [0, 4, 7, 9]], ['6/9', 'Six-nine', [0, 4, 7, 9, 14]], ['add9', 'Add 9', [0, 4, 7, 14]], ['add11', 'Add 11', [0, 4, 7, 17]], ['maj7', 'Major 7th', [0, 4, 7, 11]], ['maj9', 'Major 9th', [0, 4, 7, 11, 14]], ['maj7#11', 'Major 7th sharp 11', [0, 4, 7, 11, 18]], ['maj9#11', 'Major 9th sharp 11', [0, 4, 7, 11, 14, 18]], ['maj13', 'Major 13th', [0, 4, 7, 11, 14, 21]], ['maj7b5', 'Major 7th flat 5', [0, 4, 6, 11]]]],
  ['Minor', [['m', 'Minor', [0, 3, 7]], ['m6', 'Minor 6th', [0, 3, 7, 9]], ['m6/9', 'Minor six-nine', [0, 3, 7, 9, 14]], ['m(add9)', 'Minor add 9', [0, 3, 7, 14]], ['m(add11)', 'Minor add 11', [0, 3, 7, 17]], ['m7', 'Minor 7th', [0, 3, 7, 10]], ['m9', 'Minor 9th', [0, 3, 7, 10, 14]], ['m11', 'Minor 11th', [0, 3, 7, 10, 14, 17]], ['m13', 'Minor 13th', [0, 3, 7, 10, 14, 17, 21]], ['m7b9', 'Minor 7th flat 9', [0, 3, 7, 10, 13]], ['m7#5', 'Minor 7th sharp 5', [0, 3, 8, 10]], ['m(maj7)', 'Minor-major 7th', [0, 3, 7, 11]], ['m(maj9)', 'Minor-major 9th', [0, 3, 7, 11, 14]]]],
  ['Dominant', [['7', 'Dominant 7th', [0, 4, 7, 10]], ['9', 'Dominant 9th', [0, 4, 7, 10, 14]], ['11', 'Dominant 11th', [0, 4, 7, 10, 14, 17]], ['13', 'Dominant 13th', [0, 4, 7, 10, 14, 21]], ['7b9', '7th flat 9', [0, 4, 7, 10, 13]], ['7#9', '7th sharp 9', [0, 4, 7, 10, 15]], ['7b5', '7th flat 5', [0, 4, 6, 10]], ['7#5', '7th sharp 5', [0, 4, 8, 10]], ['7#11', '7th sharp 11', [0, 4, 7, 10, 18]], ['7b13', '7th flat 13', [0, 4, 7, 10, 20]], ['9#11', '9th sharp 11', [0, 4, 7, 10, 14, 18]], ['9b5', '9th flat 5', [0, 4, 6, 10, 14]], ['9#5', '9th sharp 5', [0, 4, 8, 10, 14]], ['13b9', '13th flat 9', [0, 4, 7, 10, 13, 21]], ['13#9', '13th sharp 9', [0, 4, 7, 10, 15, 21]], ['13#11', '13th sharp 11', [0, 4, 7, 10, 14, 18, 21]], ['7b9b13', '7th flat 9 flat 13', [0, 4, 7, 10, 13, 20]], ['7#9b13', '7th sharp 9 flat 13', [0, 4, 7, 10, 15, 20]], ['7b9#5', '7th flat 9 sharp 5', [0, 4, 8, 10, 13]], ['7#9#5', '7th sharp 9 sharp 5', [0, 4, 8, 10, 15]], ['7alt', 'Altered (b9 #9 b13)', [0, 4, 10, 13, 15, 20]]]],
  ['Sus', [['sus2', 'Suspended 2nd', [0, 2, 7]], ['sus4', 'Suspended 4th', [0, 5, 7]], ['7sus2', '7th sus 2', [0, 2, 7, 10]], ['7sus4', '7th sus 4', [0, 5, 7, 10]], ['9sus4', '9th sus 4', [0, 5, 7, 10, 14]], ['13sus4', '13th sus 4', [0, 5, 7, 10, 14, 21]], ['sus4(add9)', 'Sus 4 add 9', [0, 5, 7, 14]], ['maj7sus4', 'Major 7th sus 4', [0, 5, 7, 11]], ['7sus4b9', '7th sus 4 flat 9', [0, 5, 7, 10, 13]]]],
  ['Dim', [['dim', 'Diminished', [0, 3, 6]], ['dim7', 'Diminished 7th', [0, 3, 6, 9]], ['m7b5', 'Half-diminished (m7b5)', [0, 3, 6, 10]], ['m9b5', 'Half-diminished 9th', [0, 3, 6, 10, 14]], ['m11b5', 'Half-diminished 11th', [0, 3, 6, 10, 17]], ['dim(maj7)', 'Diminished major 7th', [0, 3, 6, 11]]]],
  ['Aug', [['aug', 'Augmented', [0, 4, 8]], ['aug7', 'Augmented 7th', [0, 4, 8, 10]], ['maj7#5', 'Augmented major 7th', [0, 4, 8, 11]], ['aug9', 'Augmented 9th', [0, 4, 8, 10, 14]], ['maj9#5', 'Augmented major 9th', [0, 4, 8, 11, 14]]]],
  ['Power', [['5', 'Power chord (root and 5th)', [0, 7]], ['5(add9)', 'Power chord add 9', [0, 7, 14]], ['(no3)7', '7th without 3rd', [0, 7, 10]]]],
];

export const ALL_DICT_ENTRIES: DictEntry[] = DICT.flatMap((f) => f[1]);

export function findDictEntry(ints: number[]): DictEntry | null {
  const key = ints.join(',');
  return ALL_DICT_ENTRIES.find((e) => e[2].join(',') === key) ?? null;
}

/**
 * A dictionary chord with the notes a playable voicing must keep: drop the 5th (unless altered)
 * from 4+ note chords, the 9th and 11th from 13ths, the 3rd and 9th from an 11th.
 * `minorSpelling` picks C#/G# roots instead of Db/Ab.
 */
export function dictChord(pc: number, ent: DictEntry, bassPc: number | null = null, minorSpelling = false): Chord {
  const ints = ent[2];
  const has = (x: number) => ints.includes(x);
  const nt = ints.length;
  let allow = ints.slice();
  let req = ints.slice();
  const drop = (x: number) => { req = req.filter((y) => y !== x); };
  if (nt >= 4 && has(7)) drop(7);
  if (has(21)) { drop(14); if (has(4)) allow = allow.filter((y) => y !== 17); drop(17); }
  if (has(17) && has(4) && has(10)) { drop(4); drop(14); allow = allow.filter((y) => y !== 4); }
  if (has(17) && has(3)) drop(14);
  if (ent[0] === '6/9' || ent[0] === 'm6/9') drop(7);
  if (ent[0] === '7alt') drop(13);

  const root = mod12(pc);
  const rn = (minorSpelling ? ROOT_MINOR_SPELLING : ROOT_MAJOR_SPELLING)[root];
  const spelled = ints.map((x) => spellTone(rn, x, ints));
  const bass = bassPc == null ? root : mod12(bassPc);
  const bi = ints.map(mod12).indexOf(mod12(bass - root));
  const bassName = bi >= 0 ? spelled[bi] : (rn.indexOf('#') > 0 ? SHARPS : FLATS)[bass];
  return {
    pc: root,
    ints,
    suf: ent[0],
    fullName: ent[1],
    spelled,
    tones: allow.map((x) => mod12(pc + x)),
    need: req.map((x) => mod12(pc + x)),
    bassPc: bass,
    ints7: ints,
    tones7: (req.length >= 4 ? req : allow).slice(0, 4).map((x) => mod12(pc + x)),
    bassName,
    name: rn + ent[0] + (bass !== root ? '/' + bassName : ''),
    flats: rn.indexOf('#') < 0,
    formula: ints.map((x) => chordIntervalName(x, ints)).join('  '),
    omitted: ints.filter((x) => !req.includes(x)).map((x) => chordIntervalName(x, ints)),
  };
}

/* ---------- chord builder: quality, then 7th/6th, then extension, then alteration ---------- */

export const BUILDER_QUALITIES: [string, number[]][] = [
  ['Major', [0, 4, 7]], ['Minor', [0, 3, 7]], ['Dim', [0, 3, 6]], ['Aug', [0, 4, 8]],
  ['Sus2', [0, 2, 7]], ['Sus4', [0, 5, 7]], ['Power', [0, 7]],
];

export interface BuilderOptions { s7: string[]; ext: string[]; alt: string[] }

/** Each list only offers options valid for the choices before it. */
export function builderOptions(q: number, s7In: string, ex?: string): BuilderOptions {
  const o: BuilderOptions = { s7: ['None', '7', 'maj7'], ext: ['None'], alt: ['None'] };
  if (q === 0) o.s7 = ['None', '7', 'maj7', '6'];
  if (q === 1) o.s7 = ['None', '7', 'maj7', '6'];
  if (q === 2) o.s7 = ['None', '7', 'dim7', 'maj7'];
  if (q === 6) o.s7 = ['None', '7'];
  const S = o.s7.includes(s7In) ? s7In : 'None';
  const Q = q;
  if (S === 'None') o.ext = Q === 6 ? ['None', 'add9'] : Q === 5 ? ['None', 'add9'] : Q === 4 ? ['None', 'add11'] : Q >= 2 ? ['None'] : ['None', 'add9', 'add11'];
  else if (S === '6') o.ext = ['None', '9'];
  else if (S === '7') o.ext = Q === 6 ? ['None'] : Q === 2 ? ['None', '9', '11'] : Q === 3 ? ['None', '9'] : Q === 4 ? ['None', '9'] : Q === 5 ? ['None', '9', '13'] : ['None', '9', '11', '13'];
  else if (S === 'maj7') o.ext = Q === 0 ? ['None', '9', '13'] : Q === 1 ? ['None', '9'] : Q === 3 ? ['None', '9'] : ['None'];
  else if (S === 'dim7') o.ext = ['None'];
  if (Q === 0 && S === 'None') o.alt = ['None', 'b5'];
  if (Q === 0 && S === '7') o.alt = ['None', 'b5', '#5', 'b9', '#9', '#11', 'b13', 'b9 b13', '#9 b13', 'b9 #5', '#9 #5', 'alt'];
  if (Q === 0 && S === 'maj7') o.alt = ['None', 'b5', '#11'];
  if (Q === 1 && S === '7') o.alt = ['None', 'b9', '#5'];
  if (ex && ex !== 'None') {
    o.alt = o.alt.filter((a) => a !== 'alt' && !(ex === '13' && (a.includes('13') || a.includes('#5'))) && !(ex === '11' && a.includes('#5')));
  }
  if (Q === 5 && S === '7') o.alt = ['None', 'b9'];
  return o;
}

/** Build a chord from the builder choices. The name comes from the dictionary when it matches. */
export function buildEntry(q: number, s7In: string, exIn: string, alIn: string): DictEntry {
  let s7 = s7In, ex = exIn, al = alIn;
  let o = builderOptions(q, s7);
  if (!o.s7.includes(s7)) s7 = 'None';
  o = builderOptions(q, s7);
  if (!o.ext.includes(ex)) ex = 'None';
  o = builderOptions(q, s7, ex);
  if (!o.alt.includes(al)) al = 'None';
  let set = BUILDER_QUALITIES[q][1].slice();
  const hasX = (x: number) => set.includes(x);
  const put = (x: number) => { if (!hasX(x)) set.push(x); };
  const del = (x: number) => { set = set.filter((y) => y !== x); };
  if (s7 === '7') put(10);
  if (s7 === 'maj7') put(11);
  if (s7 === '6' || s7 === 'dim7') put(9);
  if (ex === '9' || ex === '11' || ex === '13') put(14);
  if (ex === '11') put(17);
  if (ex === '13') { put(21); if (q === 1) put(17); }
  if (ex === 'add9') put(14);
  if (ex === 'add11') put(17);
  al.split(' ').forEach((a) => {
    if (a === 'b5') { del(7); put(6); }
    if (a === '#5') { del(7); put(8); }
    if (a === 'b9') { del(14); put(13); }
    if (a === '#9') { del(14); put(15); }
    if (a === '#11') { del(17); put(18); }
    if (a === 'b13') { del(21); put(20); }
    if (a === 'alt') { del(7); del(14); del(21); put(13); put(15); put(20); }
  });
  set.sort((a, b) => a - b);
  const hit = findDictEntry(set);
  if (hit) return hit;
  const N = ex === '9' || ex === '11' || ex === '13' ? ex : '7';
  const qs = ['', 'm', 'dim', 'aug', 'sus2', 'sus4', '5'][q];
  let body: string;
  if (s7 === '7') body = q === 0 ? N : q === 1 ? 'm' + N : q === 2 ? 'm' + N + 'b5' : q === 3 ? 'aug' + N : N + qs;
  else if (s7 === 'maj7') body = q === 0 ? 'maj' + N : q === 1 ? 'm(maj' + N + ')' : q === 3 ? 'maj' + N + '#5' : 'maj' + N + qs;
  else body = qs + (ex.indexOf('add') === 0 ? (q === 1 ? '(' + ex + ')' : ex) : '');
  if (al !== 'None') body += al.replace(/ /g, '');
  return [body, 'Built chord', set];
}

/** A chord as chosen in the builder. */
export interface BuiltChord {
  root: number;
  /** Index into BUILDER_QUALITIES. */
  q: number;
  s7: string;
  ex: string;
  al: string;
  /** 'Root' or a note name from FLATS. */
  bass: string;
}

export function builtChord({ root, q, s7, ex, al, bass }: BuiltChord): Chord {
  return dictChord(root, buildEntry(q, s7, ex, al), bass === 'Root' ? null : FLATS.indexOf(bass), q === 1 || q === 2);
}

type ChordParts = Pick<BuiltChord, 'q' | 's7' | 'ex' | 'al'>;
let partsByInts: Map<string, ChordParts> | null = null;

/** The builder choices that make these intervals, with as few alterations as possible. Null for chords only odd scales have. */
export function chordParts(ints: number[]): ChordParts | null {
  if (!partsByInts) {
    const all: ChordParts[] = BUILDER_QUALITIES.flatMap((_, q) => builderOptions(q, 'None').s7.flatMap((s7) =>
      builderOptions(q, s7).ext.flatMap((ex) => builderOptions(q, s7, ex).alt.map((al) => ({ q, s7, ex, al })))));
    partsByInts = new Map();
    for (const p of [...all.filter((x) => x.al === 'None'), ...all.filter((x) => x.al !== 'None')]) {
      const key = buildEntry(p.q, p.s7, p.ex, p.al)[2].join();
      if (!partsByInts.has(key)) partsByInts.set(key, p);
    }
  }
  return partsByInts.get(ints.join()) ?? null;
}
