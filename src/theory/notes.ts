/** Pitch classes, note names and interval names. Ported from the clickable prototype. */

export const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Labels for a root picker. */
export const ROOT_PICK = ['C', 'C#/Db', 'D', 'Eb', 'E', 'F', 'F#/Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const INTERVAL_NAMES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
/** Names for stacked intervals above the octave (9ths, 11ths, 13ths). */
export const EXT_INTERVAL_NAMES: Record<number, string> = {
  0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4', 6: 'b5', 7: '5', 8: '#5', 9: '6', 10: 'b7', 11: '7',
  13: 'b9', 14: '9', 15: '#9', 17: '11', 18: '#11', 20: 'b13', 21: '13',
};
export const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export function mod12(a: number): number {
  return ((a % 12) + 12) % 12;
}

export function noteName(pc: number, flats: boolean): string {
  return (flats ? FLATS : SHARPS)[mod12(pc)];
}

/** Name of an interval inside a chord; a diminished 7th's 6th is spelled bb7. */
export function chordIntervalName(x: number, ints: number[]): string {
  if (x === 9 && ints.join(',') === '0,3,6,9') return 'bb7';
  return EXT_INTERVAL_NAMES[x] ?? INTERVAL_NAMES[mod12(x)];
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
/** Root spellings used when the chord is major-ish vs. minor-ish. */
export const ROOT_MAJOR_SPELLING = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const ROOT_MINOR_SPELLING = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

/** Spell a chord tone from its degree, so Cm shows Eb (not D#) and Cdim7 shows Bbb. */
export function spellTone(rootName: string, x: number, ints: number[]): string {
  const li = LETTERS.indexOf(rootName[0]);
  const acc = (rootName.match(/#/g) || []).length - (rootName.match(/b/g) || []).length;
  const deg = parseInt(chordIntervalName(x, ints).replace(/[^0-9]/g, ''), 10);
  const L = (li + deg - 1) % 7;
  let d = mod12(LETTER_PC[li] + acc + x - LETTER_PC[L]);
  if (d > 6) d -= 12;
  return LETTERS[L] + (d > 0 ? (d === 2 ? 'x' : '#') : d < 0 ? (d === -2 ? 'bb' : 'b') : '');
}

/** Interval label for a scale degree; the Lydian 4th reads #4 rather than b5. */
export function scaleIntervalLabel(iv: number, steps: number[]): string {
  if (iv === 6 && steps.includes(6) && !steps.includes(5) && steps.includes(7)) return '#4';
  return INTERVAL_NAMES[iv];
}

/** Label for an interval inside a chord, using 9/11/13 names when the chord has extensions. */
export function extLabel(iv: number, ints?: number[]): string {
  if (ints) for (const x of ints) if (x > 12 && mod12(x) === iv) return EXT_INTERVAL_NAMES[x] ?? INTERVAL_NAMES[iv];
  return INTERVAL_NAMES[iv];
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
