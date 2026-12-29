/** Scale shapes the player makes by tapping notes on the neck: the data, and where a shape sits in each key. */
import { FRETS, mod12, type InstrumentId, type ScalePosition, type Way } from '../theory';
import { newId } from './songs';

/** What a shape belongs to: its scale and the strings it was made on. */
export interface ShapeHome {
  /** Index into SCALES. */
  scale: number;
  inst: InstrumentId;
  tuning: number;
}

export interface CustomShape extends ShapeHome {
  id: string;
  name: string;
  /** Root pitch class it was made in; in other keys the shape moves along the neck. */
  root: number;
  /** Its notes as "string:fret", string 0 = lowest. */
  cells: string[];
  /** On a scale with two forms: the cells picked for one direction only, of notes that are in both. */
  ways?: Record<string, Way>;
}

export const SHAPE_COLOR = '#f59e0b';

export const cell = (string: number, fret: number) => `${string}:${fret}`;
const parse = (c: string) => c.split(':').map(Number) as [number, number];

export const newShape = (home: ShapeHome, root: number): CustomShape => ({
  id: newId(), name: '', root, scale: home.scale, inst: home.inst, tuning: home.tuning, cells: [],
});

/**
 * Taps a note on a scale with two forms. forms: the forms the note is in. pick: what the tap is for; a note that isn't
 * in that form counts for the one it is in. Adds what is missing, or takes it out when it is all there.
 */
export function tapWays(shape: CustomShape, c: string, forms: Way[], pick: Way | 'both'): CustomShape {
  const wanted = pick !== 'both' && forms.includes(pick) ? [pick] : forms;
  const only = shape.ways?.[c];
  const had = !shape.cells.includes(c) ? [] : only ? [only] : forms;
  const adding = !wanted.every((w) => had.includes(w));
  const has = forms.filter((w) => (wanted.includes(w) ? adding : had.includes(w)));
  const { [c]: _, ...ways } = shape.ways ?? {};
  const rest = shape.cells.filter((x) => x !== c);
  return {
    ...shape,
    /* An added note goes last, as the next one is counted from it. */
    cells: adding ? [...rest, c] : has.length ? shape.cells : rest,
    ways: has.length === 1 && forms.length > 1 ? { ...ways, [c]: has[0] } : ways,
  };
}

export const toggleCell = (shape: CustomShape, c: string): CustomShape => ({
  ...shape, cells: shape.cells.includes(c) ? shape.cells.filter((x) => x !== c) : [...shape.cells, c],
});

export const sameHome = (a: ShapeHome, b: ShapeHome) => a.scale === b.scale && a.inst === b.inst && a.tuning === b.tuning;

/**
 * The scale note to play after the last one tapped: the next pitch up (or down) that the shape doesn't have yet.
 * Null before the first tap and at the end of the neck. Cells are kept in the order they were tapped.
 */
export function nextPitch(shape: CustomShape, steps: number[], tun: number[], down = false): number | null {
  const pitch = (c: string) => { const [s, f] = parse(c); return tun[s] + f; };
  if (!shape.cells.length) return null;
  const last = pitch(shape.cells[shape.cells.length - 1]);
  /* A note picked for the other direction only is still to come in this one. */
  const other: Way = down ? 'up' : 'down';
  const has = shape.cells.filter((c) => shape.ways?.[c] !== other).map(pitch);
  const low = Math.min(...tun);
  const top = Math.max(...tun) + FRETS;
  const by = down ? -1 : 1;
  for (let m = last + by; m >= low && m <= top; m += by) if (steps.includes(mod12(m - shape.root)) && !has.includes(m)) return m;
  return null;
}

/** True when the last two notes tapped go down in pitch. */
export function headingDown(shape: CustomShape, tun: number[]): boolean {
  const [before, last] = shape.cells.slice(-2).map(parse).map(([s, f]) => tun[s] + f);
  return last < before;
}

/** The shape's cells in a key: moved up or down, whichever is nearer, so all of it is on the neck. Null when it is too wide to fit. */
export function cellsInKey(shape: CustomShape, root: number): string[] | null {
  return shapeInKey(shape, root)?.cells ?? null;
}

/** The shape itself moved to a key, in the same way. */
export function shapeInKey(shape: CustomShape, root: number): CustomShape | null {
  const up = (root - shape.root + 12) % 12;
  const at = shape.cells.map(parse);
  const moves = [up, up - 12].sort((a, b) => Math.abs(a) - Math.abs(b));
  const move = moves.find((m) => at.every(([, f]) => f + m >= 0 && f + m <= FRETS));
  if (move === undefined) return null;
  const to = (c: string) => { const [s, f] = parse(c); return cell(s, f + move); };
  const ways = shape.ways && Object.fromEntries(Object.entries(shape.ways).map(([c, w]) => [to(c), w]));
  return { ...shape, root, cells: shape.cells.map(to), ways };
}

/** A shape as a position on the neck, like the CAGED ones. Null when it doesn't fit in this key. */
export function shapePosition(shape: CustomShape, root: number): ScalePosition | null {
  const moved = shapeInKey(shape, root);
  if (!moved?.cells.length) return null;
  const { cells, ways } = moved;
  const frets = cells.map((c) => parse(c)[1]);
  return { id: shape.id, name: shape.name, kind: 'custom', color: SHAPE_COLOR, keys: new Set(cells), ways, lo: Math.min(...frets), hi: Math.max(...frets) };
}

/** The first of "Shape 1", "Shape 2"... that the scale doesn't have yet. */
export function freeName(shapes: CustomShape[], shape: CustomShape): string {
  const taken = new Set(shapes.filter((x) => x.id !== shape.id && sameHome(x, shape)).map((x) => x.name));
  let n = 1;
  while (taken.has(`Shape ${n}`)) n++;
  return `Shape ${n}`;
}

/** Adds the shape, or replaces the one with its id. */
export const putShape = (shapes: CustomShape[], shape: CustomShape): CustomShape[] =>
  shapes.some((x) => x.id === shape.id) ? shapes.map((x) => (x.id === shape.id ? shape : x)) : [...shapes, shape];
