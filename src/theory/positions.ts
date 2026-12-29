/** Scale positions: the five CAGED shapes and the 3-notes-per-string (or pentatonic box) patterns. The player's own shapes have the same form. */
import { FRETS, SCALES, type InstrumentId } from './instruments';
import { mod12 } from './notes';

/** A direction of a scale that goes up and comes down in different notes. */
export type Way = 'up' | 'down';

export interface ScalePosition {
  id: string;
  /** Shape letter (CAGED), pattern number (the scale degree the pattern starts on) or the player's own name for it. */
  name: string;
  kind: 'caged' | 'nps' | 'custom';
  lo: number;
  hi: number;
  /** Shape colour; 'nps' patterns have none. */
  color?: string;
  /** Notes on each string, for 'nps' patterns: 3, or 2 for five-note scales. */
  perString?: number;
  /** For 3nps / box patterns and custom shapes: the exact "string:fret" cells in the pattern. */
  keys?: Set<string>;
  /** Custom shapes: the cells that count for one direction only, though the scale may have the note in both. */
  ways?: Record<string, Way>;
}

const SHAPES: [string, number, number, string][] = [
  /* Neon palette (cyan, electric blue, violet, magenta, silver) so the shapes fit the Castle Danger look. */
  ['C', 4, 7, '#22d3ee'], ['A', 6, 10, '#3b82f6'], ['G', 9, 12, '#a855f7'], ['E', -1, 2, '#e879f9'], ['D', 1, 5, '#cbd5e1'],
];

/**
 * Every CAGED shape and 3nps/box pattern sits at its LOWEST playable spot (open position included),
 * then they are sorted up the neck. CAGED is only offered on 6-string guitar in standard or half-step-down tuning.
 */
export function scalePositions(root: number, scale: number, tun: number[], inst: InstrumentId, tuningIndex: number): ScalePosition[] {
  const sc = SCALES[scale];
  let out: ScalePosition[] = [];
  const n = tun.length;
  if (inst === 'g6' && (tuningIndex === 0 || tuningIndex === 4)) {
    const parent = mod12(root + sc.parentOffset);
    const r = mod12(parent - tun[0]);
    SHAPES.forEach((sh, i) => {
      let lo = mod12(r + sh[1]);
      let hi = lo + (sh[2] - sh[1]);
      if (lo === 11) { lo -= 12; hi -= 12; } /* a window starting at fret -1 is the open shape */
      while (hi > FRETS) { lo -= 12; hi -= 12; }
      if (lo < 0) lo = 0;
      out.push({ id: 'c' + i, name: sh[0], color: sh[3], lo, hi, kind: 'caged' });
    });
    out.sort((x, y) => x.lo - y.lo);
  }
  const len = sc.steps.length;
  const nps = len === 7 ? 3 : len === 5 ? 2 : 0;
  if (nps) {
    const npsSet = (p: number, start: number): [number, number][] | null => {
      const pitches: number[] = [];
      for (let k = 0; k < 60; k++) {
        const oct = Math.floor((p + k) / len), deg = (p + k) % len;
        pitches.push(start - sc.steps[p] + sc.steps[deg] + oct * 12);
      }
      let set: [number, number][] = [];
      let idx = 0, ok = true;
      for (let s = 0; s < n; s++) {
        for (let j = 0; j < nps; j++) {
          const f = pitches[idx++] - tun[s];
          if (f < 0) ok = false;
          set.push([s, f]);
        }
      }
      if (!ok) return null;
      let mn = Math.min(...set.map((x) => x[1]));
      while (mn >= 12) { set = set.map((x) => [x[0], x[1] - 12]); mn -= 12; }
      const mx = Math.max(...set.map((x) => x[1]));
      return mx > FRETS ? null : set;
    };
    const npsOut: ScalePosition[] = [];
    for (let p = 0; p < len; p++) {
      const pc = mod12(root + sc.steps[p]);
      const f0 = mod12(pc - tun[0]);
      let set: [number, number][] | null = null;
      for (let off = 0; off <= 12 && !set; off += 12) set = npsSet(p, tun[0] + f0 + off);
      if (!set) continue;
      if (sc.down !== undefined) set = withWayDown(set, p, nps, sc.steps, SCALES[sc.down].steps);
      const keys = new Set(set.map((x) => x[0] + ':' + x[1]));
      const fs = set.map((x) => x[1]);
      npsOut.push({ id: 'n' + p, name: String(p + 1), perString: nps, keys, lo: Math.min(...fs), hi: Math.max(...fs), kind: 'nps' });
    }
    npsOut.sort((x, y) => x.lo - y.lo || x.hi - y.hi);
    out = out.concat(npsOut);
  }
  return out;
}

/** Adds the notes a scale has on the way down to a 3nps pattern, each on the string of the note it stands in for. */
function withWayDown(set: [number, number][], from: number, perString: number, up: number[], down: number[]): [number, number][] {
  const lower = set.flatMap(([s, f], i): [number, number][] => {
    const deg = (from + s * perString + (i % perString)) % up.length;
    return up[deg] === down[deg] ? [] : [[s, f - up[deg] + down[deg]]];
  });
  const all = [...set, ...lower];
  /* A note that would be below the open string: the whole pattern goes up an octave, or that note is left out where it can't. */
  if (all.every(([, f]) => f >= 0)) return all;
  return all.every(([, f]) => f + 12 <= FRETS) ? all.map(([s, f]) => [s, f + 12]) : all.filter(([, f]) => f >= 0);
}

/** True when a scale note at string/fret belongs to the chosen position. */
export function inPosition(pos: ScalePosition | null, string: number, fret: number): boolean {
  if (!pos) return true;
  if (pos.keys) return pos.keys.has(string + ':' + fret);
  return fret >= pos.lo && fret <= pos.hi;
}

/** The scale notes of a position from its lowest to its highest pitch, for playing it. A pitch found on two strings counts once. */
export function positionNotes(pos: ScalePosition, root: number, steps: number[], tun: number[], way: Way = 'up'): number[] {
  const notes = new Set<number>();
  tun.forEach((open, s) => {
    for (let f = pos.lo; f <= pos.hi; f++) if (steps.includes(mod12(open + f - root)) && inPosition(pos, s, f) && (pos.ways?.[`${s}:${f}`] ?? way) === way) notes.add(open + f);
  });
  return [...notes].sort((a, b) => a - b);
}
