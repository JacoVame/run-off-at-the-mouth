// Candidate 3D forms of the timeline (spec docs/spec/CHI-chi-sono.md, CHI3D; examples brought forward by the author on
// 2026-12-12, CHI3D-E). Each form is a TimelineShape (ADR-CHI-2): a pure mapping from the model to world points, in the
// engine's units (src/lib/graph/stage.ts: the floor spans SPAN × SPAN, z up). Honesty rule (CHI3D): a geometric property
// encodes only time, duration or concurrency (lane). Plain TypeScript, no DOM: tested in tests/chi.test.ts.
import { GRID, CELL, SPAN, relief } from '../graph/stage.ts';
import type { EraBand, P3, Segment, TimelineModel, TimelineShape } from './timeline';

const C = SPAN / 2;

/** A smooth deterministic swell in about [-0.1, 0.1] (three incommensurate sines); `k` shifts the phase. Decorative. */
export function swell(t: number, k = 0): number {
  return 0.055 * Math.sin(2 * Math.PI * 1.7 * t + 0.4 + k) + 0.03 * Math.sin(2 * Math.PI * 4.3 * t + 1.1 + 2 * k) + 0.015 * Math.sin(2 * Math.PI * 8.9 * t + 2.3 + 3 * k);
}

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
export function elicoide(m: TimelineModel, o = { height: 520, r0: 60, gr: 150, w0: 10, gw: 16, slant: 0.5, minSpan: 0.006, perTurn: 8, samples: 48, thick: 9 }) {
  const turns = Math.max(1, m.eras.length);
  const lanes = Math.max(1, m.lanes);
  // Organic swell (author 2026-12-13: «superfici sempre morbide, anche non lineari, la vita non è così ordinata»):
  // smooth, deterministic and DECORATIVE. It bends radius, width, slant and height a little, never the order of time:
  // the height's swell has a slope below the linear rise, so z stays strictly increasing in t (tested).
  const width = (t: number) => (o.w0 + o.gw * t) * (1 + 0.5 * swell(t, 1.3));
  /** World point at time t and position u across the ribbon (0 = inner edge, `lanes` = outer edge). */
  const at = (t: number, u: number): P3 => {
    const a = 2 * Math.PI * turns * t - Math.PI / 2 + 0.18 * swell(t, 2.1);
    const w = width(t);
    const across = u * w;
    const r = (o.r0 + o.gr * t) * (1 + swell(t, 0)) + across;
    const slant = o.slant * (1 + 0.5 * swell(t, 3.7));
    // The cross-section is a soft curve, not a straight ramp: it rises faster towards the outer edge.
    const lift = across * slant + (0.35 * across * across) / Math.max(1, lanes * w);
    return [C + r * Math.cos(a), C + r * Math.sin(a), t * o.height + o.height * 0.012 * Math.sin(2 * Math.PI * 5.3 * t + 0.6) + lift];
  };
  const eraAt = (t: number) => m.eras.find((e) => t >= e.t0 && t < e.t1)?.id ?? null;
  // A segment shorter than minSpan (a one-month publication) is widened to minSpan so that it can be seen and pointed
  // at, but never into the next segment of its lane.
  const spans = new Map<string, [number, number]>();
  const pieces: HelixPiece[] = [], rims: HelixPiece[] = [];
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
      // Body: a wall under the outer and inner edges, `thick` deep, so the ribbon reads as a solid band.
      if (lane === lanes - 1 || lane === 0) {
        const edge = lane === lanes - 1 ? lanes : 0;
        const top = Array.from({ length: n + 1 }, (_, k) => at(ta + ((tb - ta) * k) / n, edge));
        rims.push({ lane, ta, tb, owner, era: eraAt(mid), pts: [...top, ...top.slice().reverse().map((q) => [q[0], q[1], q[2] - o.thick] as P3)] });
      }
    }
  }
  // Year marks: a short groove across the ribbon at every January (the only «detail», never text).
  const years: P3[][] = [];
  const first = m.first, span = Math.max(1, m.last + 1 - m.first);
  for (let mo = Math.ceil(first / 12) * 12; mo <= m.last; mo += 12) {
    const t = (mo - first) / span;
    if (t <= 0 || t >= 1) continue;
    years.push(Array.from({ length: 7 }, (_, k) => { const q = at(t, (lanes * k) / 6); return [q[0], q[1], q[2] + 0.6] as P3; }));
  }
  return { id: 'elicoide', turns, lanes, at, spans, pieces, rims, years, spine: (t: number) => at(t, 0), place: (s: Segment) => { const [a, b] = spans.get(s.id) ?? [s.t0, s.t1]; return at((a + b) / 2, s.lane + 0.5); } };
}

/**
 * B · Stratigrafia, second version (author 2026-12-13: «mesh spesse quanto l'era come adesso, ma più morbide ed in
 * linea con il sentiero rimanendo su più livelli»). Each era is a soft layer: its top and bottom are relief surfaces
 * (decorative waves, like the home's floor), its mean thickness the era's duration on the depth axis, so time still
 * reads as depth. The waves are bounded by a quarter of the layer's thickness so two layers never cross.
 */
export function strataMorbidi(m: TimelineModel, o = { depth: 460, w: 820, d: 600, nx: 18, ny: 13, core: [440, 260] as [number, number] }) {
  const base = strati(m, { depth: o.depth, width: 360 });
  const x0 = C - o.w / 2, y0 = C - o.d / 2;
  const wave = (x: number, y: number, k: number) => Math.sin(x / 61 + k) * Math.cos(y / 47 - 0.7 * k) + 0.5 * Math.sin((x + y) / 37 + 2 * k);
  const layers = m.eras.map((e, i) => {
    const zb = base.z(e.t0), zt = base.z(e.t1);
    const amp = Math.min(9, 0.25 * (zt - zb));
    // wave() is within [-1.5, 1.5], so 0.5 + wave / 3 is within [0, 1]: the top stays at or under the era's end and
    // the bottom at or over its start, which keeps a hairline of air between layers and never lets them cross.
    const top = (x: number, y: number): P3 => [x, y, zt - amp * (0.5 + wave(x, y, i) / 3)];
    const bottom = (x: number, y: number): P3 => [x, y, zb + amp * (0.5 + wave(x, y, i + 0.5) / 3)];
    return { era: e.id, i, zb, zt, top, bottom };
  });
  const grid = (f: (x: number, y: number) => P3) => {
    const out: P3[][] = [];
    for (let j = 0; j <= o.ny; j++) out.push(Array.from({ length: o.nx + 1 }, (_, i) => f(x0 + (o.w * i) / o.nx, y0 + (o.d * j) / o.ny)));
    return out;
  };
  /**
   * No edges (author 2026-12-13: «lasciale indefinite in larghezza e lunghezza, non confinate in un parallelepipedo»):
   * the layers fade out towards their border like the home's floor. Opacity bucket of a point: 0 = full, 3 = gone.
   */
  const fade = (x: number, y: number) => {
    const dx = Math.abs(x - C) / (o.w / 2), dy = Math.abs(y - C) / (o.d / 2);
    const r = Math.pow(dx ** 4 + dy ** 4, 0.25);
    return r < 0.55 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3;
  };
  return { ...base, x0, y0, w: o.w, d: o.d, nx: o.nx, ny: o.ny, core: o.core, layers, grid, fade };
}

/**
 * C · Sentiero, second version (author 2026-12-13: «la mesh più grande, i cubi meglio distribuiti; una distribuzione non
 * lineare; mancano le zone, come gruppi di cubi lungo un sentiero»). A winding trail (a Catmull-Rom curve through fixed
 * waypoints) over a floor larger than the home's; time = arc length along the trail (linear, the honest axis);
 * concurrent segments stand side by side across the trail by lane; height = duration. Zones: the floor near the trail is
 * tinted by the era of the nearest trail point, so each era reads as a group of cubes along its stretch.
 */
export function sentieroCurvo(m: TimelineModel, o = { size: 900, maxH: 170, minH: 12, cube: 32, lane: 38, samples: 600 }) {
  const S = o.size, X0 = C - S / 2, Y0 = C - S / 2;
  const way: [number, number][] = [[0.1, 0.88], [0.24, 0.66], [0.14, 0.44], [0.3, 0.24], [0.52, 0.16], [0.6, 0.38], [0.46, 0.56], [0.62, 0.74], [0.82, 0.66], [0.86, 0.4], [0.9, 0.14]];
  const P = way.map(([u, v]) => [X0 + u * S, Y0 + v * S] as [number, number]);
  const cr = (i: number, f: number): [number, number] => {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[Math.min(P.length - 1, i + 1)], p3 = P[Math.min(P.length - 1, i + 2)];
    const f2 = f * f, f3 = f2 * f;
    const c = (a: number, b: number, c2: number, d: number) => 0.5 * (2 * b + (-a + c2) * f + (2 * a - 5 * b + 4 * c2 - d) * f2 + (-a + 3 * b - 3 * c2 + d) * f3);
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
  };
  // Dense samples, then reparametrise by arc length so equal times are equal distances.
  const raw: [number, number][] = [];
  for (let k = 0; k <= o.samples; k++) { const g = (k / o.samples) * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(g)); raw.push(cr(i, g - i)); }
  const acc = [0];
  for (let k = 1; k < raw.length; k++) acc.push(acc[k - 1] + Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1]));
  const L = acc[acc.length - 1];
  const plan = (t: number): { x: number; y: number; nx: number; ny: number } => {
    const s = Math.min(1, Math.max(0, t)) * L;
    let k = acc.findIndex((a) => a >= s); if (k <= 0) k = 1;
    const f = (s - acc[k - 1]) / Math.max(1e-9, acc[k] - acc[k - 1]);
    const x = raw[k - 1][0] + f * (raw[k][0] - raw[k - 1][0]), y = raw[k - 1][1] + f * (raw[k][1] - raw[k - 1][1]);
    const dx = raw[k][0] - raw[k - 1][0], dy = raw[k][1] - raw[k - 1][1], dl = Math.hypot(dx, dy) || 1;
    return { x, y, nx: -dy / dl, ny: dx / dl };
  };
  const ground = (x: number, y: number) => 0.9 * relief(((x - X0) / S) * SPAN, ((y - Y0) / S) * SPAN);
  const spine = (t: number): P3 => { const p = plan(t); return [p.x, p.y, ground(p.x, p.y)]; };
  const longest = Math.max(1, ...m.segments.map((s) => s.m1 - s.m0 + 1));
  const height = (s: Segment) => o.minH + ((s.m1 - s.m0 + 1) / longest) * (o.maxH - o.minH);
  const off = (lane: number) => (lane - (m.lanes - 1) / 2) * o.lane;
  /** Base centre of a segment's cube: on the trail at its start, moved across the trail by its lane. */
  const place = (s: Segment): P3 => { const p = plan(s.t0); const x = p.x + p.nx * off(s.lane), y = p.y + p.ny * off(s.lane); return [x, y, ground(x, y)]; };
  /** Nearest trail time to a floor point (for the zones). */
  const nearest = (x: number, y: number) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < raw.length; k += 3) { const d = (raw[k][0] - x) ** 2 + (raw[k][1] - y) ** 2; if (d < bd) { bd = d; best = acc[k] / L; } }
    return { t: best, d: Math.sqrt(bd) };
  };
  const eraAt = (t: number) => m.eras.find((e) => t >= e.t0 && t < e.t1)?.id ?? null;
  return { id: 'sentiero-curvo', size: S, x0: X0, y0: Y0, cube: o.cube, plan, ground, spine, place, height, nearest, eraAt };
}

/** One stretch of an entry's trail: the era whose orbit it lies on, its orbit's index and its points, oldest first. */
export interface TrailPiece { era: string; k: number; lane: number; f0: number; f1: number; pts: P3[] }
export interface Orbit { era: string; k: number; at(f: number, lane: number): P3; lanes: P3[][] }
/** Shape and tilt of one orbit. a: half major axis, e: eccentricity, i: inclination, O: ascending node, w: periapsis
 *  (degrees), p: where on the ellipse the era begins (0–1 of its length). DECORATIVE, all but the order of the orbits. */
export interface OrbitShape { a: number; e: number; i: number; O: number; w: number; p: number }

/** CHI8 (author 2026-12-30: «molto vicine tra loro e si confondono», then «aumenta il tilt tra loro rispetto i due soli»):
 *  seven ellipses on seven planes, 18–37° from the plane of the suns, 24–56° from its neighbours'.
 *  All shapes were searched so that in the opening view no two planets touch, none lies under a text no orbit is
 *  seen on edge (its parallel trails would merge) and orbits cross rather than run along each other. */
export const ORBITS: OrbitShape[] = [
  { a: 94, e: 0.12, i: 19, O: 341, w: 205, p: 0.097 }, { a: 146, e: 0.13, i: 37, O: 167, w: 24, p: 0.333 }, { a: 168, e: 0.12, i: 27, O: 248, w: 233, p: 0.728 },
  { a: 226, e: 0.14, i: 18, O: 141, w: 37, p: 0.734 }, { a: 314, e: 0.12, i: 35, O: 96, w: 10, p: 0.546 }, { a: 334, e: 0.19, i: 31, O: 51, w: 233, p: 0.659 },
  { a: 387, e: 0.17, i: 33, O: 359, w: 10, p: 0.315 },
];
export const SISTEMA = { gap: 12.6, ring: 96, step: 1 / 90, minF: 0.004, apart: 47, suns: 62, sunShare: 0.38, sunTurn: 115, open: 13, orbits: ORBITS };

/**
 * A · Orbite, the solar system (CHI7-8, author 2026-12-28; CHI8, 2026-12-30: two suns). One elliptical orbit per era
 * around a double star, the oldest nearest, the pair's middle at a focus. A full orbit is the whole era and equal times
 * cover equal lengths along it (so not Kepler's second law: here length is duration). An entry is a planet at its end,
 * with a trail as long as its duration; an entry that runs on into the next eras goes on along their orbits, so its trail
 * is never cut. Entries that overlap in time ride on parallel ellipses (`gap` apart): concurrency. Planets that would
 * touch are moved apart ACROSS the lanes (`off`, in lanes, with a stem from the trail's end), never along: the place
 * along the orbit is time. `opened`: that orbit's lanes are wider and the outer orbits make room.
 */
export function sistema(m: TimelineModel, opened = -1, o = SISTEMA) {
  const rad = (d: number) => (d * Math.PI) / 180, M = 720;
  // The eras an entry lies in; one that falls in none (a gap between eras) goes to the nearest.
  const erasOf = (s: Segment): number[] => {
    const hit = m.eras.map((e, k) => k).filter((k) => s.t0 < m.eras[k].t1 - 1e-9 && s.t1 > m.eras[k].t0 + 1e-9);
    return hit.length ? hit : m.eras.length ? [eraPosition(m.eras, s.t0).i] : [];
  };
  const inEra = m.eras.map((_, k) => [...new Set(m.segments.filter((s) => erasOf(s).includes(k)).map((s) => s.lane))].sort((a, b) => a - b));
  const phase = m.eras.map(() => 0); // how far each orbit has turned, in orbits (`turn`)
  const size = m.eras.map((_, k) => o.orbits[k % o.orbits.length].a + Math.floor(k / o.orbits.length) * 340);
  const orbits: Orbit[] = m.eras.map((era, k) => {
    const n = o.orbits.length, b = o.orbits[k % n], gap = o.gap + (k === opened ? o.open : 0);
    const grow = Math.floor(k / n) * 340 + (opened >= 0 && k > opened ? (inEra[opened].length - 1) * o.open : 0);
    const [cw, sw, ci, si, cO, sO] = [Math.cos(rad(b.w)), Math.sin(rad(b.w)), Math.cos(rad(b.i)), Math.sin(rad(b.i)), Math.cos(rad(b.O)), Math.sin(rad(b.O))];
    const flat = new Map<number, { raw: [number, number][]; len: number[] }>();
    const ellipse = (lane: number) => {
      let r = flat.get(lane);
      if (!r) {
        const a = b.a + grow + lane * gap, q = a * Math.sqrt(1 - b.e * b.e), raw: [number, number][] = [], len = [0];
        for (let j = 0; j <= M; j++) {
          const u = 2 * Math.PI * (j / M + b.p);
          raw.push([a * Math.cos(u) - a * b.e, q * Math.sin(u)]);
          if (j) len.push(len[j - 1] + Math.hypot(raw[j][0] - raw[j - 1][0], raw[j][1] - raw[j - 1][1]));
        }
        flat.set(lane, r = { raw, len });
      }
      return r;
    };
    const at = (f: number, lane: number): P3 => {
      const { raw, len } = ellipse(lane), g0 = Math.min(1, Math.max(0, f)) + phase[k], L = (g0 > 1 ? g0 - 1 : g0) * len[M];
      let lo = 0, hi = M;
      while (hi - lo > 1) { const c = (lo + hi) >> 1; if (len[c] <= L) lo = c; else hi = c; }
      const g = (L - len[lo]) / (len[hi] - len[lo]);
      const x = raw[lo][0] + (raw[hi][0] - raw[lo][0]) * g, y = raw[lo][1] + (raw[hi][1] - raw[lo][1]) * g;
      const X = x * cw - y * sw, Y = x * sw + y * cw;
      return [C + X * cO - Y * ci * sO, C + X * sO + Y * ci * cO, Y * si];
    };
    const lanes = Math.max(1, inEra[k].length);
    return { era: era.id, k, at, lanes: Array.from({ length: lanes }, (_, l) => Array.from({ length: o.ring + 1 }, (_, j) => at(j / o.ring, l))) };
  });
  const trails = new Map<string, TrailPiece[]>();
  for (const s of m.segments) {
    trails.set(s.id, erasOf(s).map((k) => {
      const e = m.eras[k], frac = (t: number) => Math.min(1, Math.max(0, (t - e.t0) / (e.t1 - e.t0)));
      const lane = inEra[k].indexOf(s.lane), f1 = Math.max(frac(s.t1), o.minF), f0 = Math.min(frac(s.t0), f1 - o.minF);
      const n = Math.max(2, Math.ceil((f1 - f0) / o.step));
      return { era: e.id, k, lane, f0, f1, pts: Array.from({ length: n + 1 }, (_, j) => orbits[k].at(f0 + ((f1 - f0) * j) / n, lane)) };
    }));
  }
  // The planets, outermost lane last: one that would come closer than `apart` to another moves outwards in half lanes,
  // five at most (farther it would stand on the next orbit): enough for two that end together. The real entries: CHI8-3.
  const planets = new Map<string, { k: number; f: number; lane: number; off: number; p: P3 }>();
  const ends = m.segments.map((s) => ({ id: s.id, e: trails.get(s.id)!.at(-1) })).filter((x) => x.e).sort((a, b) => a.e!.k - b.e!.k || a.e!.lane - b.e!.lane || a.e!.f1 - b.e!.f1);
  for (const { id, e } of ends) {
    const { k, f1: f, lane } = e!, near = [...planets.values()].filter((q) => q.k === k);
    let off = 0, p = orbits[k].at(f, lane);
    while (off < 5 && near.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]) < o.apart)) { off += 0.5; p = orbits[k].at(f, lane + off); }
    planets.set(id, { k, f, lane, off, p });
  }
  const place = (s: Segment): P3 => planets.get(s.id)?.p ?? [C, C, 0];
  const spine = (t: number): P3 => { const { i, f } = eraPosition(m.eras, t); return orbits[i]?.at(f, 0) ?? [C, C, 0]; };
  // CHI8 (author 2026-12-30: «far muovere gli eventi lungo le proprie Orbite»): an orbit turns as one, its trails, notches
  // and planets together, so durations and order never change; only the point where the era begins moves, which was free.
  // `rate`: orbits per orbit of the innermost, by Kepler's third law, period² ∝ (half major axis)³: the farther, the slower.
  const rate = size.map((a) => (size[0] / a) ** 1.5);
  const turn = (by: readonly number[]) => {
    by.forEach((f, k) => { phase[k] = ((f % 1) + 1) % 1; });
    for (const parts of trails.values()) for (const p of parts) p.pts = p.pts.map((_, j, all) => orbits[p.k].at(p.f0 + ((p.f1 - p.f0) * j) / (all.length - 1), p.lane));
    for (const q of planets.values()) q.p = orbits[q.k].at(q.f, q.lane + q.off);
  };
  // The two suns, as a real double star: the larger one stays nearer to the middle of the pair.
  const [ux, uy] = [Math.cos(rad(o.sunTurn)) * o.suns, Math.sin(rad(o.sunTurn)) * o.suns], far = 1 - o.sunShare;
  return { id: 'sistema', centre: [C, C, 0] as P3, suns: [[C - ux * o.sunShare, C - uy * o.sunShare, 0], [C + ux * far, C + uy * far, 0]] as P3[], rate, turn, orbits, trails, planets, place, spine };
}
