// Esplora 3D stage geometry (spec F4c-d: X1, X1b). Pure functions, no DOM: shared by the page script and the tests.
//
// World units: one lattice cell = CELL. The default 9 x 9 lattice spans [0, GRID * CELL] on x (right) and y (forward);
// z is up. A scene may use a larger lattice of the same cell size (Esplora: XGRID = 13, author 2026-12-28): the
// functions that depend on the lattice size take it as an optional argument, defaulting to GRID.
// The floor is a smooth relief (hills and valleys) that is DECORATIVE: it carries no measure, and the
// page says so. Cubes stand on one quad of the mesh and extrude upward from that quad's corners.

export const GRID = 9;
/** Esplora's lattice per side (author 2026-12-28, «La griglia dei cubi deve diventare 13x13»). */
export const XGRID = 13;
export const CELL = 60;
export const SPAN = GRID * CELL;
/** Mesh cells drawn beyond the lattice on each side; they fade out, so the floor has no visible border. */
export const MARGIN = 2;
const RELIEF = 26;

/** Floor height at world (x, y): a fixed sum of waves, deterministic, peak-to-peak about 2 x RELIEF. */
export function relief(x: number, y: number): number {
  const u = x / SPAN, v = y / SPAN;
  return RELIEF * (0.55 * Math.sin(6.1 * u + 0.7) * Math.cos(5.3 * v - 0.4) + 0.3 * Math.sin(4.2 * (u + v) + 1.9) + 0.15 * Math.cos(9.7 * u - 7.3 * v));
}

/** Height of the floor at world (x, y). `relief` everywhere, unless a scene bends its own floor (Esplora's gravity, RV31F). */
export type Height = (x: number, y: number) => number;

/**
 * Opacity of the floor at world (x, y): 1 around the centre, smooth fade to 0 just beyond the lattice (borderless).
 * The distance is a rounded square (4-norm), so the fade follows the lattice rather than a circle. The fade band is
 * fixed in cells (from 0.9 cells inside the lattice's edge to 1.8 cells beyond it, as on the 9 x 9 floor), so a larger
 * lattice keeps the same border and does not draw a wider ring of almost invisible quads (finding EX-F1).
 */
export function floorAlpha(x: number, y: number, grid = GRID): number {
  const span = grid * CELL, band = GRID * CELL;
  const dx = Math.abs(x - span / 2), dy = Math.abs(y - span / 2);
  const r = Math.pow(dx ** 4 + dy ** 4, 0.25);
  const t = Math.min(1, Math.max(0, (r - (span / 2 - 0.1 * band)) / (0.3 * band)));
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Snap layout positions (view box w x h with padding) to distinct lattice cells: each node takes the nearest free
 * cell to its own position, nodes placed in a fixed order (by id) so the result is deterministic.
 */
export function snapToLattice(nodes: { id: string; x: number; y: number }[], view: { w: number; h: number; pad: number }, grid = GRID): Map<string, [number, number]> {
  const taken = new Set<string>();
  const out = new Map<string, [number, number]>();
  const order = nodes.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (order.length > grid * grid) throw new Error(`Esplora: ${order.length} nodes do not fit a ${grid}x${grid} lattice`);
  for (const n of order) {
    const fx = ((n.x - view.pad) / Math.max(1, view.w - 2 * view.pad)) * (grid - 1);
    const fy = ((n.y - view.pad) / Math.max(1, view.h - 2 * view.pad)) * (grid - 1);
    let best: [number, number] = [0, 0], bd = Infinity;
    for (let cy = 0; cy < grid; cy++) for (let cx = 0; cx < grid; cx++) {
      if (taken.has(cx + ',' + cy)) continue;
      const d = (cx - fx) ** 2 + (cy - fy) ** 2;
      if (d < bd - 1e-9) { bd = d; best = [cx, cy]; }
    }
    taken.add(best[0] + ',' + best[1]);
    out.set(n.id, best);
  }
  return out;
}

/** Corners of lattice cell (cx, cy) on the floor, counter-clockwise from the near-left one: [x, y, z]. */
export function quad(cx: number, cy: number, height: Height = relief): [number, number, number][] {
  const x0 = cx * CELL, y0 = cy * CELL, x1 = x0 + CELL, y1 = y0 + CELL;
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, height(x, y)] as [number, number, number]);
}

/** A cube on cell (cx, cy) of height h: its base is the mesh quad, its top the same corners raised by h. */
export function prism(cx: number, cy: number, h: number, height: Height = relief) {
  const base = quad(cx, cy, height);
  const top = base.map(([x, y, z]) => [x, y, z + h] as [number, number, number]);
  const sides = [0, 1, 2, 3].map((i) => [base[i], base[(i + 1) % 4], top[(i + 1) % 4], top[i]]);
  return { base, top, sides };
}

/** A free-standing cube (F4c-54: cubes inside the Leggi sphere): base square of side s centred on (x, y) at height z,
 *  top raised by h. Same corner order and face winding as `prism`. */
export function box(x: number, y: number, z: number, s: number, h: number) {
  const r = s / 2;
  const base = [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]].map(([a, b]) => [a, b, z] as [number, number, number]);
  const top = base.map(([a, b, c]) => [a, b, c + h] as [number, number, number]);
  const sides = [0, 1, 2, 3].map((i) => [base[i], base[(i + 1) % 4], top[(i + 1) % 4], top[i]]);
  return { base, top, sides };
}

/**
 * A link between two cells as a curve that lies on the floor: a quadratic Bezier in plan, bowed sideways by an
 * amount that depends on the pair (deterministic), sampled and lifted onto the relief. Returns world points.
 */
export function linkCurve(a: [number, number], b: [number, number], key: string, samples = 24, height: Height = relief): [number, number, number][] {
  const ax = (a[0] + 0.5) * CELL, ay = (a[1] + 0.5) * CELL, bx = (b[0] + 0.5) * CELL, by = (b[1] + 0.5) * CELL;
  let hsh = 0;
  for (let i = 0; i < key.length; i++) hsh = (hsh * 31 + key.charCodeAt(i)) | 0;
  const side = hsh & 1 ? 1 : -1, bow = 0.18 + ((hsh >>> 1) % 7) / 50; // 0.18..0.30 of the chord
  const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay;
  const cxp = mx - dy * bow * side, cyp = my + dx * bow * side;
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples, u = 1 - t;
    const x = u * u * ax + 2 * u * t * cxp + t * t * bx, y = u * u * ay + 2 * u * t * cyp + t * t * by;
    pts.push([x, y, height(x, y) + 1.5]);
  }
  return pts;
}

export interface Camera {
  /** Rotation around the vertical axis, degrees (45 = the logo's isometric angle). */
  az: number;
  /** Tilt from the top view, degrees (54.7356 = isometric). */
  tilt: number;
  /** Zoom factor applied on screen. */
  zoom: number;
  /** World point drawn at the stage centre. */
  fx: number; fy: number; fz: number;
  /** Perspective focal length in world units (larger = flatter). */
  focal: number;
}

/** Project a world point: returns screen offset from the stage centre (before zoom) and depth (larger = nearer). */
export function project(c: Camera, p: [number, number, number]): [number, number, number] {
  return projector(c)(p[0], p[1], p[2]);
}

/** `project` with the camera's trigonometry computed once: for per-frame loops over many points. */
export function projector(c: Camera): (x: number, y: number, z: number) => [number, number, number] {
  const a = (c.az * Math.PI) / 180, t = (c.tilt * Math.PI) / 180;
  const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
  return (px, py, pz) => {
    const x = px - c.fx, y = py - c.fy, z = pz - c.fz;
    const x1 = x * ca - y * sa, y1 = x * sa + y * ca;
    const sy = y1 * ct - z * st, depth = y1 * st + z * ct;
    const s = c.focal / Math.max(1, c.focal - depth);
    return [x1 * s * c.zoom, sy * s * c.zoom, depth];
  };
}

/**
 * Is a projected face turned towards the viewer? Screen y grows downwards, so a face whose world corners run
 * counter-clockwise seen from outside has a positive shoelace area on screen. (Found on 2026-12-07: the sign was
 * inverted, and every cube showed its two back walls, like an open box seen from inside.)
 */
export function facesViewer(f: number[][]): boolean {
  let a = 0;
  for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a > 0;
}

/** Activation as a share of the source's own (RV31D-D2). Not rescaled to the strongest neighbour, as it was until
 *  2026-12-31: that divided away most of what the levers do. A hub next to the source can end above it (more than 1). */
export function shareOfSource(act: Map<string, number>, source: string): Map<string, number> {
  const own = act.get(source) || 1;
  return new Map([...act].map(([k, v]) => [k, v / own]));
}
/** Height of a cube for a share: the root keeps small shares visible. RISE is set by RV31D-1: from one end of a lever to
 *  the other, at least three cubes move by 15 px or more on a 1280 x 800 screen. */
export const RISE = 260;
export const shareHeight = (share: number) => 18 + Math.sqrt(share) * RISE;
/** A change of height smaller than this (world units, about 2 px on a wide screen) gets no outline (RV31D-D4). */
export const MOVED = 3;

/** One floor path: every piece of the same opacity (rounded to 0.02, an invisible step), as lists of vertex indices. */
export interface FloorBucket { op: string; shapes: number[][] }
export interface Floor {
  /** Vertex table, x y z per vertex: each floor vertex once (a corner is shared by up to four quads and two lines). */
  v: number[];
  quads: FloorBucket[];
  lines: FloorBucket[];
}

/**
 * The relief mesh from -MARGIN to grid+MARGIN cells (F4c-14/27, F4c-41): quads shaded by their slope against a fixed
 * light, and grid lines subdivided so they bend with the relief. Pieces of equal opacity share one bucket, so the
 * page updates ~60 paths per frame instead of ~420. Bucket order = creation order (it is the paint order).
 * `tile` = side of a shaded quad, in cells: a floor bent within a cell needs less than 1 (RV31F).
 */
export function buildFloor(sub = 3, grid = GRID, height: Height = relief, tile = grid > GRID ? 2 : 1): Floor {
  const lo = -MARGIN, hi = grid + MARGIN;
  const alpha = (x: number, y: number) => floorAlpha(x, y, grid);
  const v: number[] = [], index = new Map<string, number>();
  const vert = (x: number, y: number) => {
    const k = x.toFixed(3) + ',' + y.toFixed(3);
    let i = index.get(k);
    if (i === undefined) { i = v.length / 3; index.set(k, i); v.push(x, y, height(x, y)); }
    return i;
  };
  const bucketer = () => {
    const m = new Map<string, FloorBucket>();
    return { m, add: (op: number, shape: number[]) => {
      const key = (Math.round(op * 50) / 50).toFixed(2);
      let b = m.get(key);
      if (!b) { b = { op: key, shapes: [] }; m.set(key, b); }
      b.shapes.push(shape);
    } };
  };
  const Q = bucketer(), Ln = bucketer();
  const L = (() => { const w = [-0.45, -0.6, 0.66], l = Math.hypot(...w); return w.map((x) => x / l); })();
  // A lattice larger than the default is shaded in 2 x 2 cell blocks (the grid lines stay one per cell, and the cubes
  // still stand on the exact cell quads, `prism`): on the 13 x 13 floor one quad per cell doubled the painted area's
  // edges, and the flight fell under F4c-41's 45 fps on an emulated phone (finding EX-F1).
  const qs = tile, n = Math.ceil((hi - lo) / qs - 1e-9);
  for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
    const j = lo + b * qs, i = lo + c * qs;
    const a = alpha((i + qs / 2) * CELL, (j + qs / 2) * CELL);
    if (a <= 0.01) continue;
    const pts = ([[i, j], [i + qs, j], [i + qs, j + qs], [i, j + qs]] as const).map(([x, y]) => [x * CELL, y * CELL, height(x * CELL, y * CELL)]);
    // Shade by the slope: the normal of the quad against the light, so hills and valleys read as relief.
    const ux = pts[2][0] - pts[0][0], uy = pts[2][1] - pts[0][1], uz = pts[2][2] - pts[0][2];
    const vx = pts[3][0] - pts[1][0], vy = pts[3][1] - pts[1][1], vz = pts[3][2] - pts[1][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    Q.add(a * (0.05 + 0.5 * Math.max(0, lit - 0.6)), pts.map((q) => vert(q[0], q[1])));
  }
  const line = (pts: [number, number][]) => {
    const mid = pts[Math.floor(pts.length / 2)], a = alpha(mid[0], mid[1]);
    if (a > 0.02) Ln.add(0.45 * a, pts.map(([x, y]) => vert(x, y)));
  };
  for (let k = lo; k <= hi; k++) for (let s = lo; s < hi; s++) {
    const h: [number, number][] = [], w: [number, number][] = [];
    for (let t = 0; t <= sub; t++) { h.push([(s + t / sub) * CELL, k * CELL]); w.push([k * CELL, (s + t / sub) * CELL]); }
    line(h); line(w);
  }
  return { v, quads: [...Q.m.values()], lines: [...Ln.m.values()] };
}
