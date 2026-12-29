/** Scale shapes the player makes by tapping notes on the neck: the data, and where a shape sits in each key. */
import { FRETS, mod12, type InstrumentId, type ScalePosition } from '../theory';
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
}

export const SHAPE_COLOR = '#f59e0b';

export const cell = (string: number, fret: number) => `${string}:${fret}`;
const parse = (c: string) => c.split(':').map(Number) as [number, number];

export const newShape = (home: ShapeHome, root: number): CustomShape => ({
  id: newId(), name: '', root, scale: home.scale, inst: home.inst, tuning: home.tuning, cells: [],
});

export const toggleCell = (shape: CustomShape, c: string): CustomShape => ({
  ...shape, cells: shape.cells.includes(c) ? shape.cells.filter((x) => x !== c) : [...shape.cells, c],
});

export const sameHome = (a: ShapeHome, b: ShapeHome) => a.scale === b.scale && a.inst === b.inst && a.tuning === b.tuning;

/**
 * The scale note to play after the last one tapped: the next pitch up (or down) that the shape doesn't have yet.
 * Null before the first tap and at the end of the neck. Cells are kept in the order they were tapped.
 */
export function nextPitch(shape: CustomShape, steps: number[], tun: number[], down = false): number | null {
  const has = shape.cells.map(parse).map(([s, f]) => tun[s] + f);
  if (!has.length) return null;
  const low = Math.min(...tun);
  const top = Math.max(...tun) + FRETS;
  const by = down ? -1 : 1;
  for (let m = has[has.length - 1] + by; m >= low && m <= top; m += by) if (steps.includes(mod12(m - shape.root)) && !has.includes(m)) return m;
  return null;
}

/** True when the last two notes tapped go down in pitch. */
export function headingDown(shape: CustomShape, tun: number[]): boolean {
  const [before, last] = shape.cells.slice(-2).map(parse).map(([s, f]) => tun[s] + f);
  return last < before;
}

/** The shape's cells in a key: moved up or down, whichever is nearer, so all of it is on the neck. Null when it is too wide to fit. */
export function cellsInKey(shape: CustomShape, root: number): string[] | null {
  const up = (root - shape.root + 12) % 12;
  const at = shape.cells.map(parse);
  const moves = [up, up - 12].sort((a, b) => Math.abs(a) - Math.abs(b));
  const move = moves.find((m) => at.every(([, f]) => f + m >= 0 && f + m <= FRETS));
  return move === undefined ? null : at.map(([s, f]) => cell(s, f + move));
}

/** A shape as a position on the neck, like the CAGED ones. Null when it doesn't fit in this key. */
export function shapePosition(shape: CustomShape, root: number): ScalePosition | null {
  const cells = cellsInKey(shape, root);
  if (!cells?.length) return null;
  const frets = cells.map((c) => parse(c)[1]);
  return { id: shape.id, name: shape.name, kind: 'custom', color: SHAPE_COLOR, keys: new Set(cells), lo: Math.min(...frets), hi: Math.max(...frets) };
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
