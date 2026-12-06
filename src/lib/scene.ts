// Home 3D scene geometry (spec F4c-b, canvas board C3). Pure functions, unit-tested.
// The scene is a square lattice of SIDE x SIDE article slots plus one decorative ring around it.
// Seen from the exact isometric angle the lattice reads as the 2D tessellation of the logo.

/** Article slots per side (author decision 2026-12-06: 7 x 7 = 49 slots). */
export const SIDE = 7;
export const SLOTS = SIDE * SIDE;
/** Cells per side including the decorative ring. */
export const CELLS = SIDE + 2;

/**
 * Slot cells in fill order: the centre first, then a square spiral outwards.
 * Coordinates are in the CELLS x CELLS lattice (the ring occupies row/column 0 and CELLS-1).
 */
export function spiral(side = SIDE): [number, number][] {
  const lo = 1, hi = side, c = (side + 1) / 2;
  if (!Number.isInteger(c)) throw new Error('spiral: side must be odd');
  const out: [number, number][] = [[c, c]];
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let x = c, y = c, len = 1, d = 0;
  while (out.length < side * side) {
    for (let turn = 0; turn < 2; turn++) {
      for (let s = 0; s < len; s++) {
        x += dirs[d][0]; y += dirs[d][1];
        if (x >= lo && x <= hi && y >= lo && y <= hi) out.push([x, y]);
      }
      d = (d + 1) % 4;
    }
    len++;
  }
  return out;
}

/** Ring cells around the slots, with a lower weight on the four corners (fade-out decoration). */
export function ring(cells = CELLS): { x: number; y: number; corner: boolean }[] {
  const out: { x: number; y: number; corner: boolean }[] = [];
  const last = cells - 1;
  for (let y = 0; y < cells; y++)
    for (let x = 0; x < cells; x++)
      if (x === 0 || y === 0 || x === last || y === last)
        out.push({ x, y, corner: (x === 0 || x === last) && (y === 0 || y === last) });
  return out;
}

/** Slots for `published` posts (oldest first) and the remaining watermark slots (F4c-21). */
export function layout(published: number) {
  if (published > SLOTS)
    throw new Error(`home scene: ${published} posts exceed the ${SLOTS} slots; the author must decide how the lattice grows`);
  const cells = spiral();
  return { posts: cells.slice(0, published), ghosts: cells.slice(published) };
}

/** Column height in article view: proportional to reading minutes, clamped (px). */
export const columnHeight = (minutes: number) => Math.round(Math.min(110, 16 + minutes * 2.4));
