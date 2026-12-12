// Candidate 3D forms of the timeline (spec docs/spec/CHI-chi-sono.md, CHI3D; examples brought forward by the author on
// 2026-12-12, CHI3D-E). Each form is a TimelineShape (ADR-CHI-2): a pure mapping from the model to world points, in the
// engine's units (src/lib/graph/stage.ts: the floor spans SPAN × SPAN, z up). Honesty rule (CHI3D): a geometric property
// encodes only time, duration or concurrency (lane). Plain TypeScript, no DOM: tested in tests/chi.test.ts.
import { GRID, CELL, SPAN, relief } from '../graph/stage.ts';
import type { EraBand, P3, Segment, TimelineModel, TimelineShape } from './timeline';

const C = SPAN / 2;

/** Where a time t falls among the eras: index of the era and fraction inside it. Time outside every era → nearest. */
export function eraPosition(eras: EraBand[], t: number): { i: number; f: number } {
  if (!eras.length) return { i: 0, f: t };
  for (let i = 0; i < eras.length; i++) {
    const e = eras[i];
    if (t <= e.t1 || i === eras.length - 1) {
      if (t < e.t0) return { i, f: 0 };
      return { i, f: e.t1 > e.t0 ? Math.min(1, (t - e.t0) / (e.t1 - e.t0)) : 0 };
    }
  }
  return { i: eras.length - 1, f: 1 };
}

/**
 * A · Elica. Height = time (linear, the honest axis); one turn per era, so the angle says «where in this era»;
 * radius = lane (concurrency). Oldest at the bottom.
 */
export function elica(m: TimelineModel, o = { height: 520, r0: 120, dr: 38 }): TimelineShape {
  const at = (t: number, lane: number): P3 => {
    const { i, f } = eraPosition(m.eras, t);
    const a = 2 * Math.PI * (i + f) - Math.PI / 2;
    const r = o.r0 + lane * o.dr;
    return [C + r * Math.cos(a), C + r * Math.sin(a), t * o.height];
  };
  return { id: 'elica', spine: (t) => at(t, -1.2), place: (s) => at(s.t0, s.lane) };
}

/**
 * B · Stratigrafia. Depth = time: the oldest stratum at the bottom, «oggi» at the surface (z = 0). One stratum per era,
 * its thickness proportional to the era's duration. A segment is a vertical core from its start to its end (length =
 * duration), placed by lane along x.
 */
export function strati(m: TimelineModel, o = { depth: 460, width: 360 }): TimelineShape & { z(t: number): number; x(lane: number): number } {
  const z = (t: number) => -(1 - t) * o.depth;
  const x = (lane: number) => C - o.width / 2 + (m.lanes > 1 ? (lane / (m.lanes - 1)) * o.width : o.width / 2);
  return { id: 'strati', z, x, spine: (t) => [C - o.width / 2 - 60, C, z(t)], place: (s) => [x(s.lane), C, z(s.t0)] };
}

/** The floor cells in a serpentine order, row by row, alternating direction: the path of form C. */
export function serpentine(grid = GRID): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < grid; r++) for (let k = 0; k < grid; k++) out.push([r % 2 ? grid - 1 - k : k, r]);
  return out;
}

/**
 * C · Sentiero. Time = position along a serpentine path over the home's floor; each segment is a cube on the path cell
 * of its start, height = duration. Concurrent segments that would share a cell take the next free cell along the path,
 * so the order along the path stays chronological.
 */
export function sentiero(m: TimelineModel, o = { maxH: 160, minH: 10 }): TimelineShape & { cells: Map<string, [number, number]>; height(s: Segment): number; path: [number, number][] } {
  const path = serpentine();
  const n = path.length;
  const used = new Set<number>();
  const cells = new Map<string, [number, number]>();
  let last = -1;
  for (const s of m.segments) {
    let k = Math.max(last + 1, Math.round(s.t0 * (n - 1)));
    while (used.has(k) && k < n - 1) k++;
    used.add(k); last = k;
    cells.set(s.id, path[Math.min(k, n - 1)]);
  }
  const longest = Math.max(1, ...m.segments.map((s) => s.m1 - s.m0 + 1));
  const height = (s: Segment) => o.minH + ((s.m1 - s.m0 + 1) / longest) * (o.maxH - o.minH);
  const centre = ([cx, cy]: [number, number]): P3 => { const x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL; return [x, y, relief(x, y)]; };
  return {
    id: 'sentiero', cells, height, path,
    spine: (t) => centre(path[Math.round(Math.min(1, Math.max(0, t)) * (n - 1))]),
    place: (s) => centre(cells.get(s.id)!),
  };
}
