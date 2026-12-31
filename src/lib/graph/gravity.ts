// Gravity on Esplora's floor (spec RV31F). Pure functions, no DOM.
//
// Each cube is a body with a mass. The floor is drawn as the Newtonian potential of all of them, a depth: a picture, in
// which nothing falls and no cube moves (RV31F-D4). Lengths are in lattice cells (a cube on cell (cx, cy) has its
// centre at cx + 0.5, cy + 0.5), G = 1; only `gravityFloor` speaks the scene's world units.
//
// The law of one body, at distance r (EPS = softening, CUT = reach), with s(r) = 1 / sqrt(r² + EPS²):
//   well(r) = s(r) - s(CUT) - (CUT² - r²) · s(CUT)³ / 2      for r < CUT, 0 beyond
//   pull(r) = r · (s(r)³ - s(CUT)³) = -well'(r)
// Newton's has no end; here both the depth and the pull reach zero at CUT. Cutting only the depth would leave a crease
// in the floor at CUT, where the pull drops at once; keeping Newton's pull would point arrows along a flat floor.
import { CELL, MARGIN, XGRID } from './stage.ts';

/** Softening, cells: the depth stays finite under a cube. Chosen from the measurements in the spec's findings. */
export const EPS = 0.5;
/** Reach, cells: beyond it a body neither bends the floor nor pulls. */
export const CUT = 3.5;
/** World units of depth per unit of potential, chosen from screenshots at 30, 45, 60 and 75 (RV31F-4): at 45 the floor
 *  still looks flat, at 75 the bottom of a dent shows under the heavy cubes. */
export const DEPTH = 60;

/** A body: the centre of its cube, in cells, and its mass (0 = switched off). */
export interface Body { x: number; y: number; m: number }
export interface Law { eps: number; cut: number }
const LAW: Law = { eps: EPS, cut: CUT };

/** RV31F-D1: mass from the measure shown by the heights (0..1), times the reader's slider; a cube switched off has none,
 *  and neither has one the measure says nothing about (null; author 2026-12-31). */
export function massOf(measure: number | null, slider = 1, on = true): number {
  return on && measure !== null ? (0.4 + 0.6 * measure) * slider : 0;
}

export function bodyAt(cell: [number, number], m: number): Body {
  return { x: cell[0] + 0.5, y: cell[1] + 0.5, m };
}

/** Depth made by a unit mass at distance r: positive, falling to 0 at the cut. */
export function well(r: number, { eps, cut }: Law = LAW): number {
  if (r >= cut) return 0;
  const sc = 1 / Math.hypot(cut, eps);
  return 1 / Math.hypot(r, eps) - sc - ((cut * cut - r * r) * sc ** 3) / 2;
}

/** Attraction between two unit masses at distance r, exactly -d well / dr: 0 at the centre and from the cut on. */
export function pull(r: number, { eps, cut }: Law = LAW): number {
  return r >= cut ? 0 : r * (Math.hypot(r, eps) ** -3 - Math.hypot(cut, eps) ** -3);
}

/** Potential of all the bodies at (x, y), cells: zero or negative. */
export function potential(bodies: Body[], x: number, y: number, law: Law = LAW): number {
  let t = 0;
  for (const b of bodies) if (b.m) t -= b.m * well(Math.hypot(x - b.x, y - b.y), law);
  return t;
}

/** The pull each body receives from all the others, as [fx, fy], in the order given. */
export function forces(bodies: Body[], law: Law = LAW): [number, number][] {
  const out = bodies.map(() => [0, 0] as [number, number]);
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy);
    if (!r) continue;
    const k = (a.m * b.m * pull(r, law)) / r;
    out[i][0] += k * dx; out[i][1] += k * dy;
    out[j][0] -= k * dx; out[j][1] -= k * dy;
  }
  return out;
}

/**
 * 1 over the whole lattice, then a smooth fall to 0 at the edge of the drawn floor (MARGIN cells beyond it). A cube in an
 * outer column is only MARGIN + 0.5 cells from that edge, less than the reach. Being 1 wherever a cube can stand, it
 * leaves the slope under every cube equal to the force on it.
 */
export function edgeFade(x: number, y: number, grid = XGRID): number {
  const f = (a: number) => {
    const t = Math.min(1, Math.max(0, 1 + Math.min(a, grid - a) / MARGIN));
    return t * t * (3 - 2 * t);
  };
  return f(x) * f(y);
}

/** How much the bodies lower the floor at world (x, y), in world units: zero or negative, 0 at the floor's edge. */
export function gravityFloor(bodies: Body[], grid = XGRID, depth = DEPTH, law: Law = LAW): (x: number, y: number) => number {
  return (x, y) => {
    const cx = x / CELL, cy = y / CELL, w = edgeFade(cx, cy, grid);
    return w ? depth * w * potential(bodies, cx, cy, law) : 0;
  };
}
