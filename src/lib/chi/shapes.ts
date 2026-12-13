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

/** One piece of the helicoid surface: a lane band between two times, owned by a segment or by the bare surface. */
export interface HelixPiece { lane: number; ta: number; tb: number; owner: string | null; era: string | null; pts: P3[] }

/**
 * A · Elica, second version (author 2026-12-13: «superfici elicoidali che crescono in ampiezza e altezza in base al
 * tempo; le sovrapposizioni parallele fanno parte della superficie»). A ribbon wound as a helicoid: angle and height are
 * linear in time (constant pitch: equal angles are equal durations, so no flat or kinked stretch at era gaps), the
 * radius and the ribbon's width grow with time. Across the ribbon sit the lanes (concurrency): a segment is the patch of
 * its lane between its start and its end, so its arc length along the surface is its duration. The outer edge is raised
 * by `slant` × width, which tilts the ribbon like a bowl and lets the shading show the turns.
 * Pieces are cut at segment and era boundaries and at least every 1/`perTurn` of a turn, so that painting them far to
 * near is correct enough for a surface that never folds over itself.
 */
export function elicoide(m: TimelineModel, o = { height: 520, r0: 60, gr: 150, w0: 10, gw: 16, slant: 0.5, minSpan: 0.006, perTurn: 8, samples: 48 }) {
  const turns = Math.max(1, m.eras.length);
  const lanes = Math.max(1, m.lanes);
  const width = (t: number) => o.w0 + o.gw * t;
  /** World point at time t and position u across the ribbon (0 = inner edge, `lanes` = outer edge). */
  const at = (t: number, u: number): P3 => {
    const a = 2 * Math.PI * turns * t - Math.PI / 2;
    const w = width(t);
    const r = o.r0 + o.gr * t + u * w;
    return [C + r * Math.cos(a), C + r * Math.sin(a), t * o.height + u * w * o.slant];
  };
  const eraAt = (t: number) => m.eras.find((e) => t >= e.t0 && t < e.t1)?.id ?? null;
  // A segment shorter than minSpan (a one-month publication) is widened to minSpan so that it can be seen and pointed
  // at, but never into the next segment of its lane.
  const spans = new Map<string, [number, number]>();
  const pieces: HelixPiece[] = [];
  for (let lane = 0; lane < lanes; lane++) {
    const own = m.segments.filter((s) => s.lane === lane).sort((a, b) => a.t0 - b.t0);
    own.forEach((s, i) => {
      const next = own[i + 1]?.t0 ?? 1;
      spans.set(s.id, [s.t0, Math.min(next, 1, Math.max(s.t1, s.t0 + o.minSpan))]);
    });
    const cuts = new Set<number>([0, 1]);
    for (let k = 1; k < turns * o.perTurn; k++) cuts.add(k / (turns * o.perTurn));
    for (const e of m.eras) { cuts.add(e.t0); cuts.add(e.t1); }
    for (const s of own) { const [a, b] = spans.get(s.id)!; cuts.add(a); cuts.add(b); }
    const ts = [...cuts].filter((t) => t >= 0 && t <= 1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < ts.length; i++) {
      const ta = ts[i], tb = ts[i + 1];
      if (tb - ta < 1e-6) continue;
      const mid = (ta + tb) / 2;
      const owner = own.find((s) => { const [a, b] = spans.get(s.id)!; return mid >= a && mid < b; })?.id ?? null;
      const n = Math.max(1, Math.ceil((tb - ta) * o.samples * turns));
      const inner = Array.from({ length: n + 1 }, (_, k) => at(ta + ((tb - ta) * k) / n, lane));
      const outer = Array.from({ length: n + 1 }, (_, k) => at(tb - ((tb - ta) * k) / n, lane + 1));
      pieces.push({ lane, ta, tb, owner, era: eraAt(mid), pts: [...inner, ...outer] });
    }
  }
  return { id: 'elicoide', turns, lanes, at, spans, pieces, spine: (t: number) => at(t, 0), place: (s: Segment) => { const [a, b] = spans.get(s.id) ?? [s.t0, s.t1]; return at((a + b) / 2, s.lane + 0.5); } };
}
