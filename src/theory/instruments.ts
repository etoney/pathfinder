/** Scales, instruments and tunings (guitar and bass only). */
import { mod12 } from './notes';

export interface Scale {
  name: string;
  steps: number[];
  /** Offset from the root to the parent major key, used for sharps/flats and CAGED. */
  parentOffset: number;
  /** Index of the 7-note scale whose chords harmonise this scale. */
  harmony: number;
}

export const SCALES: Scale[] = [
  { name: 'Major (Ionian)', steps: [0, 2, 4, 5, 7, 9, 11], parentOffset: 0, harmony: 0 },
  { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10], parentOffset: 10, harmony: 1 },
  { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10], parentOffset: 8, harmony: 2 },
  { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11], parentOffset: 7, harmony: 3 },
  { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10], parentOffset: 5, harmony: 4 },
  { name: 'Minor (Aeolian)', steps: [0, 2, 3, 5, 7, 8, 10], parentOffset: 3, harmony: 5 },
  { name: 'Locrian', steps: [0, 1, 3, 5, 6, 8, 10], parentOffset: 1, harmony: 6 },
  { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11], parentOffset: 3, harmony: 7 },
  { name: 'Melodic minor', steps: [0, 2, 3, 5, 7, 9, 11], parentOffset: 3, harmony: 8 },
  { name: 'Major pentatonic', steps: [0, 2, 4, 7, 9], parentOffset: 0, harmony: 0 },
  { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10], parentOffset: 3, harmony: 5 },
  { name: 'Blues', steps: [0, 3, 5, 6, 7, 10], parentOffset: 3, harmony: 5 },
  /* Exotic scales (Emil, 2026-12-21). 7-note ones harmonise themselves; 5-note ones use the mode that holds them. */
  { name: 'Phrygian dominant (Spanish)', steps: [0, 1, 4, 5, 7, 8, 10], parentOffset: 8, harmony: 12 },
  { name: 'Double harmonic (Arabic)', steps: [0, 1, 4, 5, 7, 8, 11], parentOffset: 0, harmony: 13 },
  { name: 'Hungarian minor (Gypsy)', steps: [0, 2, 3, 6, 7, 8, 11], parentOffset: 3, harmony: 14 },
  { name: 'Hungarian major', steps: [0, 3, 4, 6, 7, 9, 10], parentOffset: 0, harmony: 15 },
  { name: 'Neapolitan minor', steps: [0, 1, 3, 5, 7, 8, 11], parentOffset: 8, harmony: 16 },
  { name: 'Neapolitan major', steps: [0, 1, 3, 5, 7, 9, 11], parentOffset: 8, harmony: 17 },
  { name: 'Persian', steps: [0, 1, 4, 5, 6, 8, 11], parentOffset: 8, harmony: 18 },
  { name: 'Lydian dominant', steps: [0, 2, 4, 6, 7, 9, 10], parentOffset: 10, harmony: 19 },
  { name: 'Altered (Super Locrian)', steps: [0, 1, 3, 4, 6, 8, 10], parentOffset: 1, harmony: 20 },
  { name: 'Harmonic major', steps: [0, 2, 4, 5, 7, 8, 11], parentOffset: 0, harmony: 21 },
  { name: 'Hirajoshi (Japanese)', steps: [0, 2, 3, 7, 8], parentOffset: 3, harmony: 5 },
  { name: 'In Sen (Japanese)', steps: [0, 1, 5, 7, 10], parentOffset: 8, harmony: 2 },
  { name: 'Iwato (Japanese)', steps: [0, 1, 5, 6, 10], parentOffset: 1, harmony: 6 },
  { name: 'Egyptian (Suspended)', steps: [0, 2, 5, 7, 10], parentOffset: 5, harmony: 4 },
  { name: 'Locrian ♮6', steps: [0, 1, 3, 5, 6, 9, 10], parentOffset: 1, harmony: 26 },
  /* Ethiopian qenet (pentatonic; traditionally tuned by ear, shown here in equal temperament). */
  { name: 'Ethiopian Tizita major', steps: [0, 2, 4, 7, 9], parentOffset: 0, harmony: 0 },
  { name: 'Ethiopian Tizita minor', steps: [0, 2, 3, 7, 8], parentOffset: 3, harmony: 5 },
  { name: 'Ethiopian Bati major', steps: [0, 4, 5, 7, 11], parentOffset: 0, harmony: 0 },
  { name: 'Ethiopian Bati minor', steps: [0, 3, 5, 7, 10], parentOffset: 3, harmony: 5 },
  { name: 'Ethiopian Ambassel', steps: [0, 1, 5, 7, 8], parentOffset: 8, harmony: 2 },
  { name: 'Ethiopian Anchihoye', steps: [0, 1, 5, 6, 9], parentOffset: 1, harmony: 26 },
];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** How the scale picker groups the list. */
export const SCALE_GROUPS: { title: string; ids: number[] }[] = [
  { title: 'Modes', ids: range(0, 6) },
  { title: 'Minor, pentatonic & blues', ids: range(7, 11) },
  { title: 'Exotic', ids: [...range(12, 21), 26] },
  { title: 'Japanese & Egyptian', ids: range(22, 25) },
  { title: 'Ethiopian (qenet)', ids: range(27, 32) },
];
export const MODE_NAMES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];

/** Short scale names for compact UI ("A min", "C maj"). */
export function shortScaleName(scale: number): string {
  const n = SCALES[scale].name;
  if (scale === 0) return 'maj';
  if (scale === 5) return 'min';
  if (n === 'Locrian ♮6') return 'loc♮6';
  return n.replace(/^Ethiopian /, '').split(' ')[0].slice(0, 4).toLowerCase();
}

/** Keys whose parent major key is F, Bb, Eb, Ab, Db or Gb are written with flats. */
export function usesFlats(root: number, scale: number): boolean {
  return [5, 10, 3, 8, 1, 6].includes(mod12(root + SCALES[scale].parentOffset));
}

export type InstrumentId = 'g6' | 'g7' | 'g8' | 'b4' | 'b5' | 'b6';
export interface Tuning {
  name: string;
  /** MIDI note of each open string, lowest string first. */
  midi: number[];
}
export interface Instrument {
  id: InstrumentId;
  name: string;
  short: string;
  bass: boolean;
  tunings: Tuning[];
}

const t = (name: string, midi: number[]): Tuning => ({ name, midi });

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  g6: { id: 'g6', name: 'Guitar 6', short: 'GTR 6', bass: false, tunings: [t('Standard', [40, 45, 50, 55, 59, 64]), t('Drop D', [38, 45, 50, 55, 59, 64]), t('DADGAD', [38, 45, 50, 55, 57, 62]), t('Open G', [38, 43, 50, 55, 59, 62]), t('Half step down', [39, 44, 49, 54, 58, 63])] },
  g7: { id: 'g7', name: 'Guitar 7', short: 'GTR 7', bass: false, tunings: [t('Standard', [35, 40, 45, 50, 55, 59, 64]), t('Drop A', [33, 40, 45, 50, 55, 59, 64])] },
  g8: { id: 'g8', name: 'Guitar 8', short: 'GTR 8', bass: false, tunings: [t('Standard', [30, 35, 40, 45, 50, 55, 59, 64]), t('Drop E', [28, 35, 40, 45, 50, 55, 59, 64])] },
  b4: { id: 'b4', name: 'Bass 4', short: 'BASS 4', bass: true, tunings: [t('Standard', [28, 33, 38, 43]), t('Drop D', [26, 33, 38, 43])] },
  b5: { id: 'b5', name: 'Bass 5', short: 'BASS 5', bass: true, tunings: [t('Standard', [23, 28, 33, 38, 43])] },
  b6: { id: 'b6', name: 'Bass 6', short: 'BASS 6', bass: true, tunings: [t('Standard', [23, 28, 33, 38, 43, 48])] },
};
export const INSTRUMENT_ORDER: InstrumentId[] = ['g6', 'g7', 'g8', 'b4', 'b5', 'b6'];
export const STANDARD_GUITAR = INSTRUMENTS.g6.tunings[0].midi;

/** Highest fret drawn and searched. */
export const FRETS = 17;
