// Leggi sphere geometry (spec F4c, F4c-54b). Pure functions, no DOM: shared by the page script and the tests.
//
// One point per published article inside the unit ball, seeded random but evenly spread: rejection sampling with a
// minimum distance between points. Points are drawn in a fixed order (oldest article first) from a fixed generator,
// so the same posts always give the same positions, and a new article adds a point without moving the others (as
// long as the minimum distance did not have to be relaxed).

/** Park–Miller minimal standard generator: deterministic in every JS engine. */
export function lcg(seed: number) {
  let s = Math.max(1, Math.floor(seed) % 2147483647);
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export interface BallOptions { seed?: number; rMax?: number; minDist?: number; tries?: number }
export type V3 = [number, number, number];

/**
 * n points in the ball of radius rMax (unit-ball coordinates), at least minDist apart. If a point finds no place in
 * `tries` draws, the minimum distance for the remaining points shrinks by 10% (dense spheres stay possible).
 */
export function ballPoints(n: number, { seed = 7, rMax = 0.72, minDist = 0.62, tries = 4000 }: BallOptions = {}): { pts: V3[]; minDist: number } {
  const rnd = lcg(seed), pts: V3[] = [];
  let d = minDist;
  while (pts.length < n) {
    let placed = false;
    for (let t = 0; t < tries && !placed; t++) {
      const p: V3 = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1];
      if (Math.hypot(p[0], p[1], p[2]) > rMax) continue;
      if (pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < d)) continue;
      pts.push(p); placed = true;
    }
    if (!placed) d *= 0.9;
  }
  return { pts, minDist: d };
}
