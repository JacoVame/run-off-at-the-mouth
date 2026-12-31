// The 3D engine shared by the scenes (spec F4c, second revision, F4c-47): one SVG with the relief floor, cubes standing
// on its quads, a camera that flies between targets and cube heights that tween with it. No WebGL, no dependency.
// The page owns its data, links, state and gestures; it tells the engine where the view is (`view`) and draws its own
// overlays (links) through the `overlay` hook, between the floor and the cubes.
import { CELL, GRID, SPAN, box, buildFloor, facesViewer, prism, projector, relief, type Camera, type Floor, type Height } from '../lib/graph/stage';

const SVGNS = 'http://www.w3.org/2000/svg';
/** The logo's isometric tilt (degrees): the overview camera. */
export const ISO = 54.7356;
const CAM_MS = 1200, H_MS = 900;
/** A bent floor (RV31F): pieces of a line per cell while something moves (its shading stays in the usual wide blocks: finer
 *  ones cost 8 frames a second at CPU x6) and at rest (lines and shading); the pause that means rest, ms. */
const BENT_MOVING = 2, BENT_REST = 3, REST_MS = 160;
/** How long the floor takes to bend: with the fine floor drawn after it, well inside the second of RV31F-3. */
const BEND_MS = 700;

export type P3 = [number, number, number];
/** Screen point of a world point: [x, y, depth]. */
export type Project = (p: P3) => [number, number, number];
/** Path data of a polyline of world points. */
export type PathOf = (pts: P3[], close?: boolean) => string;

export interface CubeView {
  g: SVGGElement; sides: SVGPathElement[]; top: SVGPathElement; ring: SVGPathElement | null;
  cell: [number, number]; h: number; from: number; to: number;
  /** Free-standing cube (no floor): base centre and side, in world units. */
  at?: { x: number; y: number; z: number; s: number };
}
/** Where the scene is on screen: viewBox size, and the screen point the camera focus projects to. */
export interface View { vw: number; vh: number; ox: number; oy: number }
export interface EngineOptions {
  moving(): boolean;
  view(): View;
  /** `flying` is true on the frames of a camera or height tween (never on the last one): an overlay may draw a coarser
   *  level of detail there and the full one at rest (CHI3D-9). */
  overlay?(P: Project, d: PathOf, flying: boolean): void;
  /** During a tween draw only the cubes' tops (the sides are emptied, and rewritten on the first frame at rest). */
  sketchCubes?: boolean;
  /** Draw the relief floor (default true; the Leggi sphere has none). */
  floor?: boolean;
  /** Lattice cells per side of the floor (default GRID = 9; Esplora uses XGRID = 13). */
  grid?: number;
  /** Drawn after the cubes (in front of them), e.g. the near half of a wireframe. */
  front?(P: Project, d: PathOf): void;
}

export { f1 } from '../lib/fmt';
import { f1 } from '../lib/fmt';

export function createEngine(svg: SVGSVGElement, o: EngineOptions) {
  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.append(e);
    return e;
  };
  const defs = mk('defs', {}, svg);
  const glow = mk('filter', { id: 'x-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  mk('feGaussianBlur', { stdDeviation: 3.2 }, glow);
  const gFloor = mk('g', { class: 'x-floor', 'aria-hidden': 'true' }, svg);
  const gLinks = mk('g', { class: 'x-links', 'aria-hidden': 'true' }, svg);
  const gTiles = mk('g', { class: 'x-tiles', 'aria-hidden': 'true' }, svg);
  const gCubes = mk('g', { class: 'x-cubes' }, svg);
  const gFront = mk('g', { class: 'x-front', 'aria-hidden': 'true' }, svg);

  // Floor: one <path> per opacity bucket; each vertex projected and formatted once per frame (F4c-41).
  // A larger lattice is drawn smaller on screen: its grid lines go straight from corner to corner (no subdivision) and
  // its quads are shaded in 2 x 2 blocks (buildFloor), so the frame keeps its budget. With the 9 x 9 settings the
  // 13 x 13 floor projected 1456 vertices a frame against 720, and Esplora's flight fell from ~50 to ~36 fps at CPU x6
  // on an emulated phone (finding EX-F1).
  const grid = o.grid ?? GRID;
  const floorOf = (f: Floor) => ({
    v: f.v,
    fq: f.quads.map((b) => ({ el: mk('path', { class: 'x-quad', 'fill-opacity': b.op }), shapes: b.shapes })),
    fl: f.lines.map((b) => ({ el: mk('path', { class: 'x-line', 'stroke-opacity': b.op }), shapes: b.shapes })),
  });
  type Drawn = ReturnType<typeof floorOf>;
  let shown: Drawn | null = null;
  function show(f: Drawn) { if (shown !== f) { shown = f; gFloor.replaceChildren(...[...f.fq, ...f.fl].map((b) => b.el)); } }
  const plain = floorOf(o.floor === false ? { v: [], quads: [], lines: [] } : buildFloor(grid > GRID ? 1 : 3, grid));
  show(plain);

  // The height of the floor (RV31F). It is the relief, and nothing below runs, until a scene calls `bend`: then the
  // floor goes from one height to the other, started by the same `fly` as the cubes' heights, and floor, cubes and links all ask `ground`.
  let gFrom: Height = relief, gTo: Height = relief, gk = 1, quick: Drawn | null = null, full: Drawn | null = null;
  let restAt = 0, restTimer = 0, trip = false, settling = false;
  const bent = () => gTo !== relief || gk < 1;
  /** Height of the floor now at world (x, y). */
  const ground: Height = (x, y) => { const z = gTo(x, y); return gk < 1 ? gFrom(x, y) + (z - gFrom(x, y)) * gk : z; };
  /** Height a cube stands at. On a bent floor the centre of its cell is the bottom of a dent, hidden under the cube: it
   *  stands on its four corners. `end` = where the floor is going, for a camera's target. */
  function stand(cx: number, cy: number, end = false): number {
    const at = end ? gTo : ground;
    if (!(end ? gTo !== relief : bent())) return at((cx + 0.5) * CELL, (cy + 0.5) * CELL);
    return (at(cx * CELL, cy * CELL) + at((cx + 1) * CELL, cy * CELL) + at((cx + 1) * CELL, (cy + 1) * CELL) + at(cx * CELL, (cy + 1) * CELL)) / 4;
  }
  /** The same points are asked in every frame: each is computed once. */
  const once = (h: Height): Height => {
    if (h === relief) return h;
    const seen = new Map<number, number>();
    return (x, y) => { const k = x * 1e6 + y; let z = seen.get(k); if (z === undefined) { z = h(x, y); seen.set(k, z); } return z; };
  };
  /** Bend the floor to `to` (`relief` = back to the usual one), starting from `from`: what `ground` is now, as a plain
   *  function, since a change can arrive in the middle of another. The next `fly` with heights runs the change. */
  function bend(to: Height, from: Height) {
    gFrom = once(from); gTo = once(to); gk = 0; full = null;
    quick = to === relief ? null : floorOf(buildFloor(BENT_MOVING, grid, gTo));
  }

  // Cubes: the page makes the <g> (role, name, data) and the engine adds four sides and the top.
  const cubes: CubeView[] = [];
  // Tiles: low, inert boxes on floor cells (the home's watermark ghosts), all drawn into two paths under the cubes. One
  // element per face would be ~5 paths per tile re-sorted every frame: 220 of the home's 274 paths, and the reason its
  // flight fell under 45 fps at CPU x6 on CI (F4c-51 profile, 2026-12-07). Tiles are not depth-sorted with the cubes:
  // they are a few px high and translucent.
  const tiles: { cell: [number, number]; h: number; from: number; to: number }[] = [];
  let tileSides: SVGPathElement | null = null, tileTops: SVGPathElement | null = null;
  function addTiles(cells: [number, number][], cls: string, h: number) {
    const g = mk('g', { class: cls, 'data-count': cells.length }, gTiles);
    tileSides = mk('path', { class: 'x-side' }, g);
    tileTops = mk('path', { class: 'x-top' }, g);
    const made = cells.map((cell) => ({ cell, h, from: h, to: h }));
    tiles.push(...made);
    return made;
  }
  function addCube(g: SVGGElement, cell: [number, number], ring = false, at?: CubeView['at']): CubeView {
    const sides = [0, 1, 2, 3].map(() => mk('path', { class: 'x-side' }, g));
    const top = mk('path', { class: 'x-top' }, g);
    const c: CubeView = { g, sides, top, ring: ring ? mk('path', { class: 'x-bridge', pathLength: 1 }, g) : null, cell, h: 0, from: 0, to: 0, at };
    cubes.push(c);
    return c;
  }

  // Camera and heights: `fly` sets new targets; the frame loop eases towards them (both are skipped with motion off).
  const cam: Camera = { az: 45, tilt: ISO, zoom: 1, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  let camFrom = { ...cam }, camTo = { ...cam }, camT0 = 0, hT0 = 0;
  // RV28A-10: the pages keep their pan in the projection origin (`view().ox/oy`), not in the camera, so a pan step
  // used to be drawn in one frame while rotation, tilt and zoom tweened. The origin now rides the camera tween: `fly`
  // remembers the origin last drawn and each tween frame draws at the eased mix of it and the page's current origin.
  let org: { ox: number; oy: number } | null = null, orgFrom: { ox: number; oy: number } | null = null, orgTo: { ox: number; oy: number } | null = null, orgK = 1;
  const ease = (t: number) => 1 - Math.pow(1 - t, 3); // close to cubic-bezier(.25,.8,.25,1)
  function fly(target: Camera, heights = true) {
    camFrom = { ...cam }; camTo = target; camT0 = performance.now();
    orgFrom = org && o.moving() ? { ...org } : null;
    trip = (Object.keys(cam) as (keyof Camera)[]).some((k) => Math.abs(cam[k] - camTo[k]) > 1e-3); // less than a pixel is the tail of the tween before
    if (orgFrom) { orgK = 0; const vt = o.view(); orgTo = { ox: vt.ox, oy: vt.oy }; trip ||= Math.hypot(orgFrom.ox - vt.ox, orgFrom.oy - vt.oy) > 0.1; }
    if (heights) { cubes.forEach((c) => { c.from = c.h; }); tiles.forEach((t) => { t.from = t.h; }); hT0 = camT0; }
    if (!o.moving()) { Object.assign(cam, camTo); cubes.forEach((c) => { c.h = c.to; }); tiles.forEach((t) => { t.h = t.to; }); gk = 1; }
    kick();
  }
  /** Continuous input (wheel, pinch): place the camera at once, no tween. */
  function jump(target: Camera) {
    Object.assign(cam, target); camTo = { ...cam };
    if (bent()) { restAt = performance.now() + REST_MS; clearTimeout(restTimer); restTimer = window.setTimeout(kick, REST_MS + 20); }
    // A continuous input (drag, pinch, wheel) during an origin tween moves the picture 1:1: the same shift goes to the
    // tween's start, so the mix moves by exactly that much and the rest of the tween carries on (review on PR 59).
    if (orgFrom && orgTo) { const vt = o.view(); orgFrom.ox += vt.ox - orgTo.ox; orgFrom.oy += vt.oy - orgTo.oy; orgTo = { ox: vt.ox, oy: vt.oy }; }
    kick();
  }
  let raf = 0, flying = false, lastViewBox = '', sideless = false;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now: number) {
    raf = 0;
    let busy = false;
    const mv = o.moving(); // once per frame, not once per cube (F4c-51 profile)
    const tc = Math.min(1, (now - camT0) / CAM_MS), th = Math.min(1, (now - hT0) / H_MS);
    if (tc < 1 && mv) { busy = true; const k = ease(tc); orgK = k; for (const key of Object.keys(cam) as (keyof Camera)[]) cam[key] = camFrom[key] + (camTo[key] - camFrom[key]) * k; }
    else { Object.assign(cam, camTo); orgK = 1; orgFrom = null; }
    const eh = th < 1 && mv ? ease(th) : 1;
    for (const c of cubes) c.h = eh < 1 ? c.from + (c.to - c.from) * eh : c.to;
    for (const t of tiles) t.h = eh < 1 ? t.from + (t.to - t.from) * eh : t.to;
    if (gk < 1) { const tg = (now - hT0) / BEND_MS; gk = tg < 1 && mv ? ease(tg) : 1; }
    if (tc >= 1) trip = false;
    settling = th < 1 && mv && cubes.some((c) => c.from !== c.to);
    if (th < 1 && mv) busy = true;
    flying = busy;
    draw();
    flying = false;
    if (busy) kick();
  }

  function draw() {
    const vt = o.view(), { vw, vh } = vt;
    orgTo = { ox: vt.ox, oy: vt.oy };
    const ox = orgFrom && orgK < 1 ? orgFrom.ox + (vt.ox - orgFrom.ox) * orgK : vt.ox;
    const oy = orgFrom && orgK < 1 ? orgFrom.oy + (vt.oy - orgFrom.oy) * orgK : vt.oy;
    org = { ox, oy };
    // Written only when it changes: even an identical value invalidates the whole SVG's layout (CHI3D-9).
    const vb = `0 0 ${f1(vw)} ${f1(vh)}`;
    if (vb !== lastViewBox) { svg.setAttribute('viewBox', vb); lastViewBox = vb; }
    const pj = projector(cam);
    const P: Project = (p) => { const q = pj(p[0], p[1], p[2]); return [ox + q[0], oy + q[1], q[2]]; };
    const d: PathOf = (pts, close = false) => pts.map((p, i) => { const q = P(p); return (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1]); }).join('') + (close ? 'Z' : '');
    const low = bent();
    // Bent: fine at rest, coarser while the camera or the floor moves (a drag included: `jump`). A camera sent to where it
    // already is keeps `flying` for its whole tween, but nothing moves: the fine floor does not wait for it.
    if (low && quick) { if ((flying && (trip || settling)) || gk < 1 || performance.now() < restAt) show(quick); else show(full ??= floorOf(buildFloor(BENT_REST, grid, gTo, 1 / BENT_REST))); } else show(plain);
    const { v, fq, fl } = shown!, vs: string[] = new Array(v.length / 3);
    for (let i = 0, k = 0; k < v.length; i++, k += 3) { const q = pj(v[k], v[k + 1], gk < 1 ? ground(v[k], v[k + 1]) : v[k + 2]); vs[i] = f1(ox + q[0]) + ' ' + f1(oy + q[1]); }
    const sd = (sh: number[], close: boolean) => { let s = 'M' + vs[sh[0]]; for (let i = 1; i < sh.length; i++) s += 'L' + vs[sh[i]]; return close ? s + 'Z' : s; };
    for (const b of fq) { let s = ''; for (const q of b.shapes) s += sd(q, true); b.el.setAttribute('d', s); }
    for (const b of fl) { let s = ''; for (const l of b.shapes) s += sd(l, false); b.el.setAttribute('d', s); }
    o.overlay?.(P, d, flying);
    if (tileTops && tileSides) {
      let ts = '', ss = '';
      const poly = (f: [number, number, number][]) => { let r = 'M' + f1(f[0][0]) + ' ' + f1(f[0][1]); for (let i = 1; i < f.length; i++) r += 'L' + f1(f[i][0]) + ' ' + f1(f[i][1]); return r + 'Z'; };
      for (const t of tiles) {
        const pr = prism(t.cell[0], t.cell[1], Math.max(1, t.h), ground);
        for (const f of pr.sides) { const q = f.map(P); if (facesViewer(q)) ss += poly(q); }
        ts += poly(pr.top.map(P));
      }
      tileSides.setAttribute('d', ss); tileTops.setAttribute('d', ts);
    }
    // Cubes: back faces culled by winding; cubes painted far to near.
    const sketchy = flying && !!o.sketchCubes;
    if (sketchy && !sideless) for (const c of cubes) for (const el of c.sides) el.setAttribute('d', '');
    sideless = sketchy;
    const order = cubes.map((c) => {
      const pr = c.at ? box(c.at.x, c.at.y, c.at.z, c.at.s, Math.max(1, c.h)) : prism(c.cell[0], c.cell[1], Math.max(1, c.h), ground);
      // On a bent floor the middle of a side is lower than its corners: the side goes down to it, or the cube would float.
      if (low && !c.at) pr.sides.forEach((f) => { const x = (f[0][0] + f[1][0]) / 2, y = (f[0][1] + f[1][1]) / 2; f.splice(1, 0, [x, y, ground(x, y)]); });
      const top = pr.top.map(P), sides = sketchy ? [] : pr.sides.map((f) => f.map(P));
      const cxs = top.reduce((s, p) => s + p[0], 0) / 4;
      if (!sketchy) c.sides.forEach((el, i) => {
        const f = sides[i], vis = facesViewer(f.length > 4 ? [f[0], ...f.slice(2)] : f); // by its corners
        // Write state only when it changes: every class or style write invalidates style, and with ~50 cubes that is
        // most of a frame at CPU x6 (F4c-51 profile, 2026-12-07).
        const disp = vis ? '' : 'none';
        if (el.style.display !== disp) el.style.display = disp;
        if (!vis) return;
        el.setAttribute('d', 'M' + f.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z');
        const mx = f.reduce((s, p) => s + p[0], 0) / f.length, cls = 'x-side ' + (mx < cxs ? 's-l' : 's-r');
        if (el.getAttribute('class') !== cls) el.setAttribute('class', cls);
      });
      const td = 'M' + top.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
      c.top.setAttribute('d', td);
      if (c.ring) c.ring.setAttribute('d', td);
      const x = c.at ? c.at.x : (c.cell[0] + 0.5) * CELL, y = c.at ? c.at.y : (c.cell[1] + 0.5) * CELL;
      const ctr = P([x, y, c.at ? c.at.z + c.h / 2 : stand(c.cell[0], c.cell[1])]);
      const sx = f1(ctr[0]), sy = f1(ctr[1]); // data-* writes invalidate style too (attribute selectors)
      if (c.g.dataset.sx !== sx) c.g.dataset.sx = sx;
      if (c.g.dataset.sy !== sy) c.g.dataset.sy = sy;
      return { c, depth: ctr[2] };
    }).sort((a, b) => a.depth - b.depth);
    order.forEach(({ c }, i) => { if (gCubes.children[i] !== c.g) gCubes.insertBefore(c.g, gCubes.children[i] ?? null); });
    o.front?.(P, d);
  }

  return { mk, defs, gFloor, gLinks, gCubes, gFront, cam, cubes, addCube, addTiles, fly, jump, kick, draw, ground, stand, bend, get mix() { return gk; } };
}
export type Engine = ReturnType<typeof createEngine>;
