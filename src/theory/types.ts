/** A chord as the engine sees it. Optional fields are filled by the dictionary or the key. */
export interface Chord {
  /** Root pitch class. */
  pc: number;
  /** Stacked intervals from the root (may go past 12 for 9ths, 11ths, 13ths). */
  ints: number[];
  /** Pitch classes a voicing may use. */
  tones: number[];
  suf: string;
  name: string;
  /** Pitch classes a voicing must contain (dictionary chords). */
  need?: number[];
  /** Bass pitch class for slash chords. */
  bassPc?: number | null;
  ints7: number[];
  tones7: number[];
  /** Roman numeral in the current key. */
  num?: string;
  /** Scale degree 0-6 for diatonic chords. */
  deg?: number;
  borrowed?: boolean;
  fullName?: string;
  spelled?: string[];
  bassName?: string;
  flats?: boolean;
  formula?: string;
  omitted?: string[];
}

/** A fretted note: [string index (0 = lowest), fret (0 = open)]. */
export type FretPos = [number, number];

export interface Voicing {
  pos: FretPos[];
  info: string;
}
