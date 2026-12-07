// Esplora 3D stage (spec F4c-d: X1–X7, criteria F4c-14…18, 24, 27…30).
// The server renders the full page (map, tables, relations, method) for readers without JS; this script turns it
// into a stage: a curved relief mesh with the articles as cubes standing on its quads, curved links along the
// floor, a camera that rotates (buttons only) and zooms (buttons, wheel), panels that turn with the reader's curl, and a movable levers
// panel. Everything is drawn in one SVG by a small projection (no WebGL, no dependency).
import { dijkstra, pathTo, spreadActivation, type Adj } from '../lib/graph/algo';
import { CELL, GRID, MARGIN, SPAN, floorAlpha, linkCurve, prism, project, projector, relief, snapToLattice, displayActivation, facesViewer, type Camera } from '../lib/graph/stage';
import { curlEndNow, curlOpen, curlRun, dragFollow, dragRelease, type Curl, type CurlDrag, type Dir } from './curl';

interface N { id: string; kind: 'post' | 'concept'; href: string; title: string; label: string; minutes: number | null; readOrder: number | null; publishedAt: number | null; postCount: number; pagerank: number; betweenness: number; community: number; x: number; y: number }
interface E { a: string; b: string; type: string; distance: number; derived: boolean }
interface Data { nodes: N[]; edges: E[]; spread: { decay: number; steps: number; threshold: number }; view: { w: number; h: number; pad: number }; meaningful: boolean }

const SVGNS = 'http://www.w3.org/2000/svg';
const GROUP = ['var(--face1)', 'var(--face2)', 'var(--face3)', 'var(--link)', 'var(--hi)', 'var(--struct)'];
const ISO = 54.7356;
const ZMIN = 0.55, ZMAX = 2.8;

const app = document.querySelector<HTMLElement>('[data-x3d]');
const raw = document.getElementById('map-data');
if (app && raw && matchMedia('(min-width: 20em) and (min-height: 26em)').matches) init(app, JSON.parse(raw.textContent || '{}') as Data);

function init(app: HTMLElement, data: Data) {
  const root = document.documentElement;
  root.classList.add('x3d');
  const { nodes, edges, spread, meaningful: M } = data;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const adj: Adj = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) { adj.get(e.a)!.push({ to: e.b, w: e.distance }); adj.get(e.b)!.push({ to: e.a, w: e.distance }); }
  const cells = snapToLattice(nodes, data.view);
  // X3: the bridge is the node with the highest betweenness, only when the metrics mean something and one exists.
  const top = nodes.reduce((b, n) => (n.betweenness > b.betweenness ? n : b), nodes[0]);
  const bridge = M && top.betweenness > 0 ? top : null;
  const $ = <T extends Element = HTMLElement>(s: string) => app.querySelector(s) as T;
  const stage = $('.x3d-stage'), svg = $<SVGSVGElement>('.x3d-svg');
  const leafEl = $('.x3d-leaf'), pnavLabel = $('.x3d-pnav-label');
  const decay = $<HTMLInputElement>('#x-decay'), steps = $<HTMLInputElement>('#x-steps');
  const hint = $('.x3d-hint'), resetBtn = $<HTMLButtonElement>('[data-act="reset"]'), pathBtn = $<HTMLButtonElement>('[data-act="path"]');
  const moving = () => root.dataset.motion !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 61.24em)');

  // ---- SVG scaffolding -------------------------------------------------------------------------------------------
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
  const gCubes = mk('g', { class: 'x-cubes' }, svg);

  // Floor: quads and lines from -MARGIN to GRID+MARGIN cells; the lines are subdivided so they bend with the relief.
  const SUB = 3, lo = -MARGIN, hi = GRID + MARGIN;
  // Floor pieces of the same opacity (rounded to 0.02, an invisible step) share one <path>: ~30 elements to update per
  // frame instead of ~420, which is what keeps the camera flight above the F4c-41 frame rate on a slow phone.
  // Each floor vertex is stored once and projected once per frame; shapes are lists of vertex indices (a corner is
  // shared by up to four quads and two lines).
  type Shape = number[];
  const vx: number[] = [], vIndex = new Map<string, number>();
  const vert = (x: number, y: number) => {
    const k = x.toFixed(3) + ',' + y.toFixed(3);
    let i = vIndex.get(k);
    if (i === undefined) { i = vx.length / 3; vIndex.set(k, i); vx.push(x, y, relief(x, y)); }
    return i;
  };
  const fQuads = new Map<string, { el: SVGPathElement; shapes: Shape[] }>();
  const fLines = new Map<string, { el: SVGPathElement; shapes: Shape[] }>();
  const bucket = (m: typeof fQuads, cls: string, attr: string, op: number, shape: Shape) => {
    const key = (Math.round(op * 50) / 50).toFixed(2);
    let g = m.get(key);
    if (!g) { g = { el: mk('path', { class: cls, [attr]: key }, gFloor), shapes: [] }; m.set(key, g); }
    g.shapes.push(shape);
  };
  const L: [number, number, number] = (() => { const v = [-0.45, -0.6, 0.66], l = Math.hypot(...v); return v.map((x) => x / l) as [number, number, number]; })();
  for (let j = lo; j < hi; j++) for (let i = lo; i < hi; i++) {
    const cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL, a = floorAlpha(cx, cy);
    if (a <= 0.01) continue;
    const pts = ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as [number, number][]).map(([x, y]) => [x * CELL, y * CELL, relief(x * CELL, y * CELL)] as [number, number, number]);
    // Shade by the slope: the normal of the quad against a fixed light, so hills and valleys read as relief.
    const ux = pts[2][0] - pts[0][0], uy = pts[2][1] - pts[0][1], uz = pts[2][2] - pts[0][2];
    const vx = pts[3][0] - pts[1][0], vy = pts[3][1] - pts[1][1], vz = pts[3][2] - pts[1][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    bucket(fQuads, 'x-quad', 'fill-opacity', a * (0.05 + 0.5 * Math.max(0, lit - 0.6)), pts.map((q) => vert(q[0], q[1])));
  }
  const line = (pts: [number, number][]) => {
    const mid = pts[Math.floor(pts.length / 2)], a = floorAlpha(mid[0], mid[1]);
    if (a <= 0.02) return;
    bucket(fLines, 'x-line', 'stroke-opacity', 0.45 * a, pts.map(([x, y]) => vert(x, y)));
  };
  for (let k = lo; k <= hi; k++) for (let s = lo; s < hi; s++) {
    const h: [number, number][] = [], v: [number, number][] = [];
    for (let t = 0; t <= SUB; t++) { h.push([(s + t / SUB) * CELL, k * CELL]); v.push([k * CELL, (s + t / SUB) * CELL]); }
    line(h); line(v);
  }

  // Links: curves on the floor. Written by the author = lit (glow), from shared tags = faint.
  const links = edges.map((e) => {
    const pts = linkCurve(cells.get(e.a)!, cells.get(e.b)!, e.a + '|' + e.b);
    const g = mk('g', { class: 'x-link ' + (e.derived ? 'tag' : 'authored'), 'data-a': e.a, 'data-b': e.b }, gLinks);
    const halo = e.derived ? null : mk('path', { class: 'x-halo', filter: 'url(#x-glow)' }, g);
    const path = mk('path', { class: 'x-stroke' }, g);
    const run = mk('path', { class: 'x-run', pathLength: 1 }, g);
    return { e, pts, g, halo, path, run };
  });

  // Cubes: one <g> per node with five faces (four sides and the top), focusable, with an accessible name.
  const cubes = nodes.map((n) => {
    const g = mk('g', { class: 'x-cube', tabindex: 0, role: 'button', 'aria-pressed': 'false', 'data-id': n.id,
      'aria-label': n.kind === 'post' ? `${n.title}, ${n.label}, ${n.minutes} minuti` : `${n.title}, ${n.label}` }, gCubes);
    const sides = [0, 1, 2, 3].map(() => mk('path', { class: 'x-side' }, g));
    const top = mk('path', { class: 'x-top' }, g);
    const ring = n === bridge ? mk('path', { class: 'x-bridge', pathLength: 1 }, g) : null;
    return { n, g, sides, top, ring, cell: cells.get(n.id)!, h: 0, from: 0, to: 0, o: 1 };
  });
  const cubeOf = new Map(cubes.map((c) => [c.n.id, c]));

  // ---- State -----------------------------------------------------------------------------------------------------
  let rot = 0, userZoom = 1, panX = 0, panY = 0;
  let selected: string | null = null;
  let pathMode = false, pa: string | null = null, pb: string | null = null, path: string[] = [];
  let act: Map<string, number> | null = null;

  const baseH = (n: N) => (M ? 30 + n.pagerank * 110 : 60);
  // With no selection the levers still act, from the start cube: the most recent article (author 2026-12-07, F4c-44).
  const start = nodes.filter((n) => n.publishedAt != null).sort((a, b) => b.publishedAt! - a.publishedAt! || (a.id < b.id ? -1 : 1))[0]?.id ?? null;
  function targets() {
    act = null;
    const src = pathMode ? null : selected ?? start;
    if (src) act = displayActivation(spreadActivation(adj, [src], { decay: +decay.value, steps: +steps.value, threshold: spread.threshold }), src);
    // Links carry the activation too: width and brightness follow the weaker end (F4c-44).
    for (const l of links) {
      if (act) l.g.style.setProperty('--la', Math.min(act.get(l.e.a) ?? 0, act.get(l.e.b) ?? 0).toFixed(3));
      else l.g.style.removeProperty('--la');
    }
    for (const c of cubes) {
      const onPath = path.includes(c.n.id);
      // At rest from 6 nodes up the heights keep showing PageRank; the levers then act on links and transparency only
      // (author 2026-12-07). With a selection, or below 6 nodes, the heights follow the activation.
      const byAct = act && (selected || !M);
      c.to = pathMode ? baseH(c.n) + (onPath ? 40 : 0) : byAct ? 18 + (act!.get(c.n.id) ?? 0) * 160 : baseH(c.n);
      c.o = pathMode ? (path.length && !onPath ? 0.35 : 1) : act ? ((act.get(c.n.id) ?? 0) > 0 ? 1 : selected ? 0.3 : 0.55) : 1;
      c.g.dataset.h = c.to.toFixed(2);
      c.g.dataset.act = act ? (act.get(c.n.id) ?? 0).toFixed(4) : '';
      c.g.setAttribute('aria-pressed', String(selected === c.n.id || (pathMode && (pa === c.n.id || pb === c.n.id))));
      c.g.classList.toggle('hot', (!pathMode && selected === c.n.id) || onPath || (pathMode && pa === c.n.id));
      c.g.classList.toggle('origin', !pathMode && !selected && start === c.n.id);
      c.g.style.setProperty('--top', M ? GROUP[c.n.community % GROUP.length] : 'var(--face2)');
      c.g.style.opacity = String(c.o);
    }
  }

  // Camera: overview = the logo's isometric angle turned by the buttons; a selection flies to its cube.
  const cam: Camera = { az: 45, tilt: ISO, zoom: 1, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  let camFrom = { ...cam }, camTo = { ...cam }, camT0 = 0, hT0 = 0;
  const CAM_MS = 1200, H_MS = 900;
  // Stage and sheet sizes are read once per size change, not in every frame: a read after the previous frame's writes
  // forces a layout. `box = null` (resize, sheet toggle) makes the next fit() measure again.
  let box: { w: number; h: number; sheet: number } | null = null;
  function fit() {
    if (!box) {
      const r = stage.getBoundingClientRect(), pn = app.querySelector<HTMLElement>('.x3d-panels')!;
      box = { w: r.width, h: r.height, sheet: narrow.matches && !pn.hidden ? pn.getBoundingClientRect().height : 0 };
    }
    const r = { width: box.w, height: box.h }, sheet = box.sheet;
    return { w: r.width, h: r.height - sheet, k: Math.min(r.width / (SPAN * (narrow.matches ? 1.3 : 1.5)), (r.height - sheet) / (SPAN * 1.02)) };
  }
  function camTarget(): Camera {
    const k = fit().k * userZoom;
    if (selected && !pathMode) {
      const c = cubeOf.get(selected)!, [cx, cy] = c.cell, x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL;
      return { az: 45 + rot - 18, tilt: 60, zoom: k * 1.35, fx: x, fy: y, fz: relief(x, y) + c.to / 2, focal: 1500 };
    }
    return { az: 45 + rot, tilt: ISO, zoom: k, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  }
  const ease = (t: number) => 1 - Math.pow(1 - t, 3); // close to cubic-bezier(.25,.8,.25,1)
  function retarget(heights = true) {
    targets();
    camFrom = { ...cam }; camTo = camTarget(); camT0 = performance.now();
    if (heights) { cubes.forEach((c) => { c.from = c.h; }); hT0 = camT0; }
    if (!moving()) { Object.assign(cam, camTo); cubes.forEach((c) => { c.h = c.to; }); }
    stage.dataset.zoom = (userZoom).toFixed(3);
    stage.dataset.az = String(45 + rot);
    kick();
  }

  // ---- Drawing ---------------------------------------------------------------------------------------------------
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now: number) {
    raf = 0;
    let busy = false;
    const tc = Math.min(1, (now - camT0) / CAM_MS), th = Math.min(1, (now - hT0) / H_MS);
    if (tc < 1 && moving()) { busy = true; const k = ease(tc); for (const key of Object.keys(cam) as (keyof Camera)[]) cam[key] = camFrom[key] + (camTo[key] - camFrom[key]) * k; }
    else Object.assign(cam, camTo);
    for (const c of cubes) c.h = th < 1 && moving() ? c.from + (c.to - c.from) * ease(th) : c.to;
    if (th < 1 && moving()) busy = true;
    draw();
    if (busy) kick();
  }
  const f1 = (v: number) => (Math.round(v * 10) / 10).toString();
  function draw() {
    const { w, h } = fit();
    const ox = w / 2 + panX, oy = h / 2 + panY;
    svg.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(box!.h)}`);
    const pj = projector(cam);
    const P = (p: [number, number, number]) => { const q = pj(p[0], p[1], p[2]); return [ox + q[0], oy + q[1], q[2]]; };
    const d = (pts: [number, number, number][], close = false) => pts.map((p, i) => { const q = P(p); return (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1]); }).join('') + (close ? 'Z' : '');
    // Floor: every vertex projected and formatted once, then the paths are joined from the strings.
    const vs: string[] = new Array(vx.length / 3);
    for (let i = 0, k = 0; k < vx.length; i++, k += 3) { const q = pj(vx[k], vx[k + 1], vx[k + 2]); vs[i] = f1(ox + q[0]) + ' ' + f1(oy + q[1]); }
    const sd = (sh: Shape, close: boolean) => { let o = 'M' + vs[sh[0]]; for (let i = 1; i < sh.length; i++) o += 'L' + vs[sh[i]]; return close ? o + 'Z' : o; };
    for (const g of fQuads.values()) { let o = ''; for (const q of g.shapes) o += sd(q, true); g.el.setAttribute('d', o); }
    for (const g of fLines.values()) { let o = ''; for (const l of g.shapes) o += sd(l, false); g.el.setAttribute('d', o); }
    for (const l of links) { const s = d(l.pts); l.path.setAttribute('d', s); l.run.setAttribute('d', s); if (l.halo) l.halo.setAttribute('d', s); }
    // Cubes: back faces culled by winding; cubes painted far to near.
    const order = cubes.map((c) => {
      const pr = prism(c.cell[0], c.cell[1], Math.max(1, c.h));
      const top = pr.top.map(P), sides = pr.sides.map((f) => f.map(P));
      const cxs = top.reduce((s, p) => s + p[0], 0) / 4;
      c.sides.forEach((el, i) => {
        const f = sides[i], vis = facesViewer(f);
        el.style.display = vis ? '' : 'none';
        if (!vis) return;
        el.setAttribute('d', 'M' + f.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z');
        const mx = f.reduce((s, p) => s + p[0], 0) / 4;
        el.setAttribute('class', 'x-side ' + (mx < cxs ? 's-l' : 's-r'));
      });
      const td = 'M' + top.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
      c.top.setAttribute('d', td);
      if (c.ring) c.ring.setAttribute('d', td);
      const ctr = P([(c.cell[0] + 0.5) * CELL, (c.cell[1] + 0.5) * CELL, relief((c.cell[0] + 0.5) * CELL, (c.cell[1] + 0.5) * CELL)]);
      c.g.dataset.sx = f1(ctr[0]); c.g.dataset.sy = f1(ctr[1]);
      return { c, depth: ctr[2] };
    }).sort((a, b) => a.depth - b.depth);
    order.forEach(({ c }, i) => { if (gCubes.children[i] !== c.g) gCubes.insertBefore(c.g, gCubes.children[i] ?? null); });
  }

  // ---- Interaction -----------------------------------------------------------------------------------------------
  function pick(id: string) {
    if (pathMode) {
      if (!pa || pb) { pa = id; pb = null; path = []; }
      else { pb = id; const sp = dijkstra(adj, pa, pb); path = pathTo(sp, pa, pb) ?? []; }
      litPath();
    } else selected = selected === id ? null : id;
    retarget();
    ui();
    // Below 980 px the details open in the sheet; above, the cube panel is always in view.
    showPanel(0, !narrow.matches);
  }
  // The path lights up segment after segment, in walking order (X2).
  function litPath() {
    links.forEach((l) => { l.g.classList.remove('lit'); l.g.style.removeProperty('--delay'); });
    for (let i = 0; i < path.length - 1; i++) {
      const l = links.find((x) => (x.e.a === path[i] && x.e.b === path[i + 1]) || (x.e.b === path[i] && x.e.a === path[i + 1]));
      if (!l) continue;
      // Draw from the walking direction: reverse the dash when the edge is stored the other way round.
      l.g.classList.add('lit');
      l.g.classList.toggle('rev', l.e.a !== path[i]);
      l.g.style.setProperty('--delay', (0.25 + i * 0.5).toFixed(2) + 's');
      l.g.dataset.step = String(i + 1);
    }
    links.forEach((l) => { if (!l.g.classList.contains('lit')) delete l.g.dataset.step; });
    gLinks.classList.toggle('dim', pathMode && path.length > 0);
  }
  const legendEl = app.querySelector<HTMLElement>('.x3d-legend');
  const lsrc = $('[data-lsrc]');
  function ui() {
    resetBtn.hidden = !selected && !pa && userZoom === 1 && !panX && !panY;
    pathBtn.setAttribute('aria-pressed', String(pathMode));
    pathBtn.textContent = 'Cammino: ' + (pathMode ? 'sì' : 'no');
    hint.textContent = pathMode ? (!pa ? 'scegli il cubo di partenza' : !pb ? 'ora il cubo di arrivo' : '') : selected ? '' : 'tocca un cubo';

    // The legend steps aside while a cube or a path is chosen (author 2026-12-07): it overlaps cubes once the camera
    // closes in. Faded, not removed, so it stays in the accessibility tree.
    legendEl?.classList.toggle('away', !!selected || !!pa);
    const src = pathMode ? null : selected ?? start;
    lsrc.textContent = src ? byId.get(src)!.title + (src === start && !selected ? ' (il più recente)' : '') : '—';
  }
  cubes.forEach((c) => {
    c.g.addEventListener('click', () => { if (!pinched) pick(c.n.id); });
    c.g.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(c.n.id); return; }
      const dir = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, number[]>)[ev.key];
      if (!dir) return;
      ev.preventDefault();
      const next = neighbourTowards(c, dir);
      if (next) next.g.focus();
    });
  });
  // Arrow keys (X5): to the linked neighbour that lies most in that screen direction; with none, the nearest cube there.
  function neighbourTowards(c: (typeof cubes)[number], [dx, dy]: number[]) {
    const sx = +c.g.dataset.sx!, sy = +c.g.dataset.sy!;
    const score = (o: (typeof cubes)[number]) => { const vx = +o.g.dataset.sx! - sx, vy = +o.g.dataset.sy! - sy, len = Math.hypot(vx, vy) || 1, cos = (vx * dx + vy * dy) / len; return cos > 0.35 ? len / cos : Infinity; };
    const linked = new Set((adj.get(c.n.id) ?? []).map((x) => x.to));
    const best = (list: (typeof cubes)[number][]) => list.reduce<[(typeof cubes)[number] | null, number]>((b, o) => { const s = score(o); return s < b[1] ? [o, s] : b; }, [null, Infinity])[0];
    return best(cubes.filter((o) => linked.has(o.n.id))) ?? best(cubes.filter((o) => o !== c));
  }

  app.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'rotl') rot -= 90;
    else if (a === 'rotr') rot += 90;
    else if (a === 'zin') userZoom = Math.min(ZMAX, userZoom * 1.25);
    else if (a === 'zout') userZoom = Math.max(ZMIN, userZoom / 1.25);
    else if (a === 'reset') { selected = null; pa = pb = null; path = []; userZoom = 1; panX = panY = 0; litPath(); showPanel(0, true); }
    else if (a === 'path') { pathMode = !pathMode; selected = null; pa = pb = null; path = []; litPath(); showPanel(0, true); }
    else if (a === 'pprev') return showPanel(pane - 1, false, -1);
    else if (a === 'pnext') return showPanel(pane + 1);
    else if (a === 'sheet') return sheet(true);
    else if (a === 'sheet-close') return sheet(false);
    else if (a === 'levers') return toggleLevers();
    else return;
    retarget(a === 'reset' || a === 'path');
    ui();
  });
  // Continuous zoom towards a stage point (wheel, pinch): the point under the cursor or fingers stays put.
  function zoomAt(z: number, clientX: number, clientY: number) {
    const z0 = userZoom, z1 = Math.min(ZMAX, Math.max(ZMIN, z));
    if (z1 === z0) return;
    const r = stage.getBoundingClientRect(), { w, h } = fit();
    const px = clientX - r.left - w / 2, py = clientY - r.top - h / 2;
    panX = px - (px - panX) * (z1 / z0); panY = py - (py - panY) * (z1 / z0);
    userZoom = z1;
    // Continuous input: follow it without the camera tween.
    targets(); Object.assign(cam, camTarget()); camTo = { ...cam };
    stage.dataset.zoom = userZoom.toFixed(3);
    ui(); kick();
  }
  // Wheel zoom (desktop).
  stage.addEventListener('wheel', (ev) => {
    if ((ev.target as Element).closest('.x3d-levers')) return;
    ev.preventDefault();
    zoomAt(userZoom * Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0015)), ev.clientX, ev.clientY);
  }, { passive: false });
  // Pinch zoom (touch, author 2026-12-07): two fingers on the map zoom towards their midpoint, same limits as the
  // buttons. One finger still taps cubes; a pinch never rotates (rotation stays on the buttons, F4c-28).
  const touches = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; z: number } | null = null, pinched = false;
  const fingers = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch') return;
    touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (touches.size === 2) { pinch = { d: fingers().d, z: userZoom }; pinched = true; }
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!touches.has(ev.pointerId)) return;
    touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (!pinch || touches.size !== 2) return;
    const s2 = fingers();
    if (pinch.d > 0) zoomAt(pinch.z * (s2.d / pinch.d), s2.mx, s2.my);
  });
  const lift = (ev: PointerEvent) => {
    touches.delete(ev.pointerId);
    if (touches.size < 2) pinch = null;
    if (!touches.size) setTimeout(() => { pinched = false; }, 0); // the click that may follow a pinch is not a tap
  };
  svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', lift);
  // F4c-43: a lever refreshes the panel in place; it never opens the sheet, turns a page or selects a cube.
  const lever = (inp: HTMLInputElement, out: string) => inp.addEventListener('input', () => { $(out).textContent = inp.value; retarget(); showPanel(pane, true); });
  lever(decay, '#o-x-decay'); lever(steps, '#o-x-steps');

  // ---- Movable levers panel (F4c-29): drag by its handle with mouse or touch, arrows on the handle; kept in the stage.
  const levers = $('.x3d-levers'), grip = $<HTMLButtonElement>('.x3d-grip');
  let lx = NaN, ly = NaN, moved = false;
  function placeLevers(x: number, y: number) {
    const s = stage.getBoundingClientRect(), b = levers.getBoundingClientRect();
    lx = Math.max(0, Math.min(s.width - b.width, x)); ly = Math.max(0, Math.min(s.height - b.height, y));
    levers.style.left = lx + 'px'; levers.style.top = ly + 'px'; levers.style.bottom = 'auto';
  }
  // Home: top-left of the stage, where the isometric floor leaves empty space (bottom-left covered a real cube).
  function homeLevers() { placeLevers(8, 8); }
  // The moved position is remembered in this browser (author 2026-12-07), as a fraction of the free space in the stage,
  // so it maps onto another window size. No tracking: localStorage only.
  const LKEY = 'x3d-levers';
  function saveLevers() {
    const s = stage.getBoundingClientRect(), b = levers.getBoundingClientRect();
    const fx = s.width > b.width ? lx / (s.width - b.width) : 0, fy = s.height > b.height ? ly / (s.height - b.height) : 0;
    try { localStorage.setItem(LKEY, JSON.stringify({ fx: +fx.toFixed(4), fy: +fy.toFixed(4) })); } catch { /* storage unavailable */ }
  }
  let savedL: { fx: number; fy: number } | null = null;
  try {
    const v = JSON.parse(localStorage.getItem(LKEY) || 'null');
    if (v && Number.isFinite(v.fx) && Number.isFinite(v.fy)) savedL = { fx: Math.min(1, Math.max(0, v.fx)), fy: Math.min(1, Math.max(0, v.fy)) };
  } catch { /* none */ }
  function restoreLevers() {
    if (!savedL) return false;
    const s = stage.getBoundingClientRect(), b = levers.getBoundingClientRect();
    placeLevers(savedL.fx * (s.width - b.width), savedL.fy * (s.height - b.height));
    return true;
  }
  function placeHome() { if (!restoreLevers()) homeLevers(); }
  grip.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    grip.setPointerCapture(ev.pointerId);
    const b = levers.getBoundingClientRect(), dx = ev.clientX - b.left, dy = ev.clientY - b.top;
    const move = (e: PointerEvent) => { moved = true; const s = stage.getBoundingClientRect(); placeLevers(e.clientX - s.left - dx, e.clientY - s.top - dy); };
    const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); if (moved) { savedL = null; saveLevers(); } };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('keydown', (ev) => {
    const d = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, number[]>)[ev.key];
    if (!d) return;
    ev.preventDefault();
    const k = ev.shiftKey ? 64 : 16;
    moved = true;
    placeLevers(lx + d[0] * k, ly + d[1] * k);
    savedL = null;
    saveLevers();
  });
  function toggleLevers(force?: boolean) {
    const open = force ?? levers.classList.contains('closed');
    levers.classList.toggle('closed', !open);
    const fold = $('[data-act="levers"]');
    fold.setAttribute('aria-expanded', String(open));
    fold.setAttribute('aria-label', open ? "Chiudi i cursori della propagazione dell'attenzione" : "Propagazione dell'attenzione: apri i cursori");
  }
  // Size changes (fonts, folding, resize): the home (or remembered) position is re-applied; a moved panel stays in the stage.
  new ResizeObserver(() => { if (moved) placeLevers(lx, ly); else placeHome(); }).observe(levers);
  // Below 980 px the sheet covers at most the lower half of the stage, never less than 12rem (author 2026-12-07). Its
  // containing block is the whole app (toolbar included), so the height comes from the stage, not from a percentage.
  function sheetSize() {
    const st = stage.getBoundingClientRect(), ap = app.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    app.style.setProperty('--sheet-h', `${Math.round(Math.max(12 * rem, st.height / 2 + (ap.bottom - st.bottom)))}px`);
  }
  new ResizeObserver(() => { box = null; sheetSize(); if (moved) placeLevers(lx, ly); else placeHome(); retarget(false); }).observe(stage);

  // ---- Panels (X4): they turn like the reader's pages. Below 980 px they open on request as a sheet over the map.
  const panes = [...app.querySelectorAll<HTMLElement>('.x3d-pane')];
  let pane = 0;
  function cubePane(box: HTMLElement) {
    box.textContent = '';
    const add = (tag: string, text: string, cls?: string) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; box.append(e); return e; };
    if (pathMode) {
      add('p', 'Cammino', 'x3d-kicker');
      add('h2', path.length ? `${path.length - 1} ${path.length === 2 ? 'passo' : 'passi'}` : 'Scegli due cubi');
      if (path.length) {
        const sp = dijkstra(adj, path[0], path[path.length - 1]);
        add('p', `Distanza ${Math.round(sp.dist.get(path[path.length - 1])! * 100) / 100}.`);
        const ol = document.createElement('ol');
        path.forEach((id) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = byId.get(id)!.href; a.textContent = byId.get(id)!.title; li.append(a); ol.append(li); });
        box.append(ol);
      } else if (pa && pb) add('p', 'Nessun cammino: i due articoli non sono collegati, nemmeno indirettamente.');
      else add('p', 'Primo cubo: partenza. Secondo cubo: arrivo. Il cammino più breve (Dijkstra sulle distanze) si accende tratto dopo tratto.');
      return;
    }
    add('p', 'Cubo', 'x3d-kicker');
    if (!selected) {
      add('h2', 'Scegli un cubo');
      add('p', 'La vista vola sul cubo; i vicini si alzano in proporzione all’attenzione che ricevono, gli altri si abbassano e sbiadiscono.');
      add('p', 'Con «Cammino» scegli due cubi: una luce percorre il cammino più breve, cubo dopo cubo.');
      add('p', 'Tastiera: Tab fino a un cubo, Invio per sceglierlo, frecce per passare ai vicini.');
      return;
    }
    const n = byId.get(selected)!;
    add('h2', n.title);
    add('p', n.kind === 'post' ? `${n.label} · ${n.minutes} min · ordine di lettura ${n.readOrder}` : `${n.label} · ${n.postCount} ${n.postCount === 1 ? 'articolo' : 'articoli'}`);
    const open = document.createElement('a'); open.href = n.href; open.className = 'x3d-open'; open.textContent = n.kind === 'post' ? 'Apri l’articolo →' : 'Apri il concetto →';
    box.append(open);
    const near = act ? [...act].filter(([k, v]) => k !== selected && v > 0).sort((x, y) => y[1] - x[1]).slice(0, 5) : [];
    add('p', near.length ? 'Più attivati (attivazione a diffusione):' : 'Nessun vicino: questo articolo non è collegato a nulla.', 'hint');
    if (near.length) {
      const ol = document.createElement('ol');
      near.forEach(([k, v]) => { const li = document.createElement('li'); li.textContent = `${byId.get(k)!.title} (${(v / 0.85).toFixed(2)})`; ol.append(li); });
      box.append(ol);
    }
  }
  function render(i: number) {
    pane = i;
    cubePane(panes[0]);
    panes.forEach((p, k) => { p.hidden = k !== pane; });
    pnavLabel.textContent = `${panes[pane].dataset.title} · ${pane + 1}/${panes.length}`;
  }
  // F4c-46: a panel change turns the page with the reader's curl (src/scripts/curl.ts): same geometry, timing and
  // drag-follow. Quiet refreshes (levers, hover) redraw in place; Movimento off or a closed sheet → no animation.
  let curl: Curl | null = null;
  function curlTo(to: number, dir: Dir, lead = 1) {
    if (curl) curlEndNow(curl);
    const from = pane, top = leafEl.scrollTop;
    const c: Curl = curlOpen({
      box: leafEl,
      moving,
      leaf: (d) => {
        if (d < 0) render(to);
        const l = leafEl.cloneNode(true) as HTMLElement;
        if (d < 0) render(from);
        [l, ...l.querySelectorAll('[id]')].forEach((e) => e.removeAttribute('id'));
        l.removeAttribute('aria-live');
        return l;
      },
      placed: (l, d) => { l.scrollTop = d > 0 ? top : 0; },
      show: (w) => { render(w === 'to' ? to : from); leafEl.scrollTop = w === 'to' ? 0 : top; },
      ended: () => { if (curl === c) curl = null; },
    }, dir, lead);
    curl = c;
    return c;
  }
  function showPanel(i: number, quiet = false, dir: Dir = 1) {
    const to = (i + panes.length) % panes.length;
    const r = leafEl.getBoundingClientRect();
    if ((to !== pane || !quiet) && moving() && r.width > 0 && r.height > 0) curlRun(curlTo(to, dir), 1);
    else render(to);
    if (narrow.matches && !quiet) sheet(true);
  }
  // Drag-follow, as in the reader: a sideways drag on the panel takes the page; a mouse takes it by the outer fifth
  // (elsewhere it selects text); vertical moves scroll the panel.
  let drag: { x: number; y: number; id: number; lead: number; d: CurlDrag | null; dead?: boolean } | null = null;
  const edge = (x: number) => { const r = leafEl.getBoundingClientRect(); return x > r.right - r.width * 0.2 || x < r.left + r.width * 0.2; };
  const noTake = (t: EventTarget | null) => !!(t as Element).closest?.('a, button, input, select, summary, table, pre');
  leafEl.addEventListener('pointerdown', (ev) => {
    if (curl || !moving() || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0) || noTake(ev.target)) return;
    if (ev.pointerType === 'mouse') { if (!edge(ev.clientX)) return; ev.preventDefault(); }
    const r = leafEl.getBoundingClientRect();
    drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, lead: ev.clientY > r.top + r.height / 2 ? 1 : -1, d: null };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id || drag.dead) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.d) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) >= 10) drag.dead = true; return; }
      if (!moving()) { drag.dead = true; return; }
      const dir: Dir = dx < 0 ? 1 : -1;
      drag.d = { c: curlTo((pane + dir + panes.length) % panes.length, dir, drag.lead), samples: [] };
    }
    ev.preventDefault();
    dragFollow(drag.d, dx);
  });
  const release = (ev: PointerEvent) => { if (!drag || ev.pointerId !== drag.id) return; const d = drag.d; drag = null; if (d) dragRelease(d); };
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  leafEl.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && !drag) leafEl.classList.toggle('grab', moving() && edge(ev.clientX) && !noTake(ev.target)); });
  const panels = $('.x3d-panels');
  function sheet(open: boolean) {
    if (!narrow.matches) { panels.hidden = false; return; }
    panels.hidden = !open;
    box = null;
    $('[data-act="sheet"]').setAttribute('aria-expanded', String(open));
    if (open) panels.querySelector<HTMLElement>('.x3d-close')?.focus({ preventScroll: true });
    retarget(false);
  }
  function mode() {
    panels.hidden = narrow.matches;
    box = null;
    $('[data-act="sheet"]').setAttribute('aria-expanded', 'false');
    toggleLevers(!narrow.matches);
    requestAnimationFrame(() => { if (!moved) placeHome(); retarget(false); });
  }
  narrow.addEventListener('change', mode);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && narrow.matches && !panels.hidden) { sheet(false); $<HTMLButtonElement>('[data-act="sheet"]').focus(); } });

  // Move the server-rendered sections into their panels: the same DOM, no duplicates.
  app.querySelectorAll<HTMLElement>('[data-pane-src]').forEach((p) => {
    document.querySelectorAll(`[data-pane="${p.dataset.paneSrc}"]`).forEach((el) => p.append(el));
    p.querySelectorAll('details').forEach((d) => { d.open = true; });
  });
  // The movement control finishes every animation at once; follow it.
  new MutationObserver(() => { if (!moving() && curl) { drag = null; curlEndNow(curl); } retarget(); }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });

  showPanel(0, true);
  ui();
  mode();
  retarget();
  app.dataset.ready = 'true';
}
