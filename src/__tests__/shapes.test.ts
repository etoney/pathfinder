import { cellsInKey, freeName, newShape, nextPitch, putShape, shapePosition, tapWays, toggleCell, type CustomShape } from '../state/shapes';

const home = { scale: 5, inst: 'g6' as const, tuning: 0 };
const shape = (cells: string[], root = 9): CustomShape => ({ ...newShape(home, root), name: 'Shape 1', cells });

it('stays where it was made in its own key', () => {
  expect(cellsInKey(shape(['0:12', '1:15']), 9)).toEqual(['0:12', '1:15']);
});

it('moves with the key to the nearest place where all of it fits', () => {
  const s = shape(['0:5', '0:8', '1:7']); // A
  expect(cellsInKey(s, 11)).toEqual(['0:7', '0:10', '1:9']); // B
  expect(cellsInKey(s, 7)).toEqual(['0:3', '0:6', '1:5']); // G
  expect(cellsInKey(s, 3)).toEqual(['0:11', '0:14', '1:13']); // Eb: down would leave the neck
});

it('knows the next scale note after the last one tapped', () => {
  const tun = [40, 45, 50, 55, 59, 64];
  const minor = [0, 2, 3, 5, 7, 8, 10];
  expect(nextPitch(shape([]), minor, tun)).toBeNull();
  expect(nextPitch(shape(['0:5']), minor, tun)).toBe(47); // A, then B
  expect(nextPitch(shape(['0:7', '0:5']), minor, tun)).toBe(48); // B is in the shape already, so C
  expect(nextPitch(shape(['5:17']), minor, tun)).toBeNull(); // the top of the neck
});

it('is not offered in a key where it is too wide for the neck', () => {
  expect(shapePosition(shape(['0:0', '5:17']), 9)).toMatchObject({ kind: 'custom', lo: 0, hi: 17 });
  expect(shapePosition(shape(['0:0', '5:17']), 10)).toBeNull();
});

it('adds and takes out notes, and names, adds and replaces shapes', () => {
  const s = toggleCell(toggleCell(toggleCell(newShape(home, 9), '0:5'), '0:7'), '0:5');
  expect(s.cells).toEqual(['0:7']);
  const saved = [shape(['0:5'])];
  expect(freeName(saved, s)).toBe('Shape 2');
  expect(freeName(saved, { ...s, scale: 0 })).toBe('Shape 1');
  const both = putShape(saved, s);
  expect(both).toHaveLength(2);
  expect(putShape(both, { ...s, name: 'New name' }).map((x) => x.name)).toEqual(['Shape 1', 'New name']);
});

it('keeps the direction a note was picked for, in every key', () => {
  const both = ['up', 'down'] as const;
  const s = tapWays(tapWays(shape([]), '0:5', [...both], 'up'), '0:7', [...both], 'both');
  expect(s).toMatchObject({ cells: ['0:5', '0:7'], ways: { '0:5': 'up' } });
  expect(shapePosition(s, 11)).toMatchObject({ ways: { '0:7': 'up' } });
  /* The other direction adds to it, and both at once takes it out. */
  const full = tapWays(s, '0:5', [...both], 'down');
  expect(full).toMatchObject({ cells: ['0:7', '0:5'], ways: {} });
  expect(tapWays(full, '0:5', [...both], 'both').cells).toEqual(['0:7']);
  /* A note of one form counts for that one, whatever is being picked. */
  expect(tapWays(shape([]), '0:3', ['down'], 'up')).toMatchObject({ cells: ['0:3'], ways: {} });
  /* Going down, a note picked for going up is still to come. */
  const tun = [40, 45, 50, 55, 59, 64];
  const down = [0, 2, 3, 5, 7, 8, 10];
  expect(nextPitch({ ...shape(['0:3', '0:5']), ways: { '0:3': 'up' } }, down, tun, true)).toBe(43);
});
