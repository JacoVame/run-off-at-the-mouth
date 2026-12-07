// Esplora 3D stage (spec F4c-d: X1–X7, criteria F4c-14…18, 24, 27…30).
// The server renders the full page (map, tables, relations, method) for readers without JS; this script turns it
// into a stage: a curved relief mesh with the articles as cubes standing on its quads, curved links along the
// floor, a camera that rotates (buttons only) and zooms (buttons, wheel), panels that turn with the reader's curl, and
// a movable levers panel. Floor, cubes and camera come from the shared engine (engine3d.ts, F4c-47).
import { dijkstra, pathTo, spreadActivation, type Adj } from '../lib/graph/algo';
import { CELL, SPAN, linkCurve, relief, snapToLattice, displayActivation, type Camera } from '../lib/graph/stage';
import { createEngine, ISO } from './engine3d';
import { curlEndNow, curlOpen, curlRun, dragFollow, dragRelease, type Curl, type CurlDrag, type Dir } from './curl';

interface N { id: string; kind: 'post' | 'concept'; href: string; title: string; label: string; minutes: number | null; readOrder: number | null; publishedAt: number | null; postCount: number; pagerank: number; betweenness: number; community: number; x: number; y: number }
interface E { a: string; b: string; type: string; distance: number; derived: boolean }
interface Data { nodes: N[]; edges: E[]; spread: { decay: number; steps: number; threshold: number }; view: { w: number; h: number; pad: number }; meaningful: boolean }

const GROUP = ['var(--face1)', 'var(--face2)', 'var(--face3)', 'var(--link)', 'var(--hi)', 'var(--struct)'];
const ZMIN = 0.55, ZMAX = 2.8;
// Tilt bounds (F4c-48): the floor is always seen from above, never edge-on or from below. Degrees from top-down.
const TMIN = 25, TMAX = 75;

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
  const pad = $('.x3d-pad');
  const hint = $('.x3d-hint'), resetBtn = $<HTMLButtonElement>('[data-act="reset"]'), pathBtn = $<HTMLButtonElement>('[data-act="path"]');
  const moving = () => root.dataset.motion !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 61.24em)');

  // ---- Scene: the shared engine (F4c-47) draws the floor, the cubes and the camera; this page adds the links (drawn
  // between floor and cubes), its state and its gestures.
  const eng = createEngine(svg, {
    moving,
    view: () => { const { w, h } = fit(); return { vw: w, vh: box!.h, ox: w / 2 + panX, oy: h / 2 + panY }; },
    overlay: (_P, d) => { for (const l of links) { const s = d(l.pts); l.path.setAttribute('d', s); l.run.setAttribute('d', s); if (l.halo) l.halo.setAttribute('d', s); } },
  });
  const { mk, gLinks, gCubes } = eng;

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
    return Object.assign(eng.addCube(g, cells.get(n.id)!, n === bridge), { n, o: 1 });
  });
  const cubeOf = new Map(cubes.map((c) => [c.n.id, c]));

  // ---- State -----------------------------------------------------------------------------------------------------
  let rot = 0, tiltOff = 0, userZoom = 1, panX = 0, panY = 0;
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
  const tiltOf = (base: number) => Math.min(TMAX, Math.max(TMIN, base + tiltOff));
  function camTarget(): Camera {
    const k = fit().k * userZoom;
    if (selected && !pathMode) {
      const c = cubeOf.get(selected)!, [cx, cy] = c.cell, x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL;
      return { az: 45 + rot - 18, tilt: tiltOf(60), zoom: k * 1.35, fx: x, fy: y, fz: relief(x, y) + c.to / 2, focal: 1500 };
    }
    return { az: 45 + rot, tilt: tiltOf(ISO), zoom: k, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  }
  function retarget(heights = true) {
    targets();
    eng.fly(camTarget(), heights);
    camData();
  }
  function camData() {
    stage.dataset.zoom = userZoom.toFixed(3);
    stage.dataset.az = String(+(45 + rot).toFixed(2));
    stage.dataset.tilt = tiltOf(ISO).toFixed(2);
    stage.dataset.pan = panX.toFixed(1) + ' ' + panY.toFixed(1);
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
    resetBtn.hidden = !selected && !pa && userZoom === 1 && !panX && !panY && !tiltOff;
    pathBtn.setAttribute('aria-pressed', String(pathMode));
    pathBtn.textContent = 'Cammino: ' + (pathMode ? 'sì' : 'no');
    hint.textContent = pathMode ? (!pa ? 'scegli il cubo di partenza' : !pb ? 'ora il cubo di arrivo' : '') : selected ? '' : 'tocca un cubo';

    // The legend steps aside while a cube or a path is chosen (author 2026-12-07): it overlaps cubes once the camera
    // closes in. Faded, not removed, so it stays in the accessibility tree.
    legendEl?.classList.toggle('away', !!selected || !!pa || !pad.classList.contains('closed'));
    const src = pathMode ? null : selected ?? start;
    lsrc.textContent = src ? byId.get(src)!.title + (src === start && !selected ? ' (il più recente)' : '') : '—';
  }
  cubes.forEach((c) => {
    c.g.addEventListener('click', () => { if (!gestured) pick(c.n.id); });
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
    else if (a === 'reset') { selected = null; pa = pb = null; path = []; userZoom = 1; panX = panY = 0; tiltOff = 0; litPath(); showPanel(0, true); }
    else if (a === 'path') { pathMode = !pathMode; selected = null; pa = pb = null; path = []; litPath(); showPanel(0, true); }
    else if (a === 'pprev') return showPanel(pane - 1, false, -1);
    else if (a === 'pnext') return showPanel(pane + 1);
    else if (a === 'sheet') return sheet(true);
    else if (a === 'sheet-close') return sheet(false);
    else if (a === 'levers') return toggleLevers();
    else if (a === 'pad') return togglePad();
    else return;
    retarget(a === 'reset' || a === 'path');
    ui();
  });
  // ---- Single-pointer and keyboard alternatives to the gestures (F4c-49; WCAG 2.2 SC 2.5.7 Dragging Movements and
  // 2.5.1 Pointer Gestures, retrieved 2026-12-07: a tap or click, not keys alone, must reach what a drag or a pinch
  // does). Steps: pan 60 px, rotate 15°, tilt 5°; zoom keeps the ×1.25 buttons. The camera tweens like the buttons.
  const PAN_STEP = 60, ROT_STEP = 15, TILT_STEP = 5;
  function togglePad(force?: boolean) {
    const open = force ?? pad.classList.contains('closed');
    pad.classList.toggle('closed', !open);
    const t = $<HTMLButtonElement>('.x3d-pad-toggle');
    t.setAttribute('aria-expanded', String(open));
    ui();
    (open ? pad.querySelector<HTMLButtonElement>('[data-cam="up"]')! : t).focus({ preventScroll: true });
  }
  function camStep(k: string) {
    if (k === 'left') panX -= PAN_STEP; else if (k === 'right') panX += PAN_STEP;
    else if (k === 'up') panY -= PAN_STEP; else if (k === 'down') panY += PAN_STEP;
    else if (k === 'rot-') rot -= ROT_STEP; else if (k === 'rot+') rot += ROT_STEP;
    else if (k === 'tilt-') tiltOff = Math.max(TMIN - ISO, tiltOff - TILT_STEP);
    else if (k === 'tilt+') tiltOff = Math.min(TMAX - ISO, tiltOff + TILT_STEP);
    else if (k === 'zin') userZoom = Math.min(ZMAX, userZoom * 1.25);
    else if (k === 'zout') userZoom = Math.max(ZMIN, userZoom / 1.25);
    else return false;
    eng.fly(camTarget(), false); camData(); ui();
    return true;
  }
  pad.addEventListener('click', (ev) => { const b = (ev.target as Element).closest<HTMLElement>('[data-cam]'); if (b) camStep(b.dataset.cam!); });
  // Keys on the map (the stage or a focused cube): Shift+arrows pan (plain arrows move between cubes, X5), Q/E rotate,
  // R/F tilt, +/- zoom.
  svg.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const arrows: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const keys: Record<string, string> = { q: 'rot-', e: 'rot+', r: 'tilt-', f: 'tilt+', '+': 'zin', '=': 'zin', '-': 'zout' };
    const k = ev.shiftKey && arrows[ev.key] ? arrows[ev.key] : keys[ev.key.toLowerCase()];
    if (k && camStep(k)) { ev.preventDefault(); ev.stopPropagation(); }
  }, true);
  // Continuous zoom towards a stage point (wheel, pinch): the point under the cursor or fingers stays put.
  function zoomAt(z: number, clientX: number, clientY: number) {
    const z0 = userZoom, z1 = Math.min(ZMAX, Math.max(ZMIN, z));
    if (z1 === z0) return;
    const r = stage.getBoundingClientRect(), { w, h } = fit();
    const px = clientX - r.left - w / 2, py = clientY - r.top - h / 2;
    panX = px - (px - panX) * (z1 / z0); panY = py - (py - panY) * (z1 / z0);
    userZoom = z1;
    follow();
  }
  // Continuous input (wheel, gestures): the camera follows at once, no tween, one draw per frame.
  function follow() { eng.jump(camTarget()); camData(); ui(); }
  // Wheel zoom (desktop).
  stage.addEventListener('wheel', (ev) => {
    if ((ev.target as Element).closest('.x3d-levers, .x3d-pad')) return;
    ev.preventDefault();
    zoomAt(userZoom * Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0015)), ev.clientX, ev.clientY);
  }, { passive: false });
  // Gestures (F4c-48, author 2026-12-07; supersedes F4c-28 «rotation only by buttons» and F4c-36 «a pinch never
  // rotates»). Mouse: left drag pans, middle drag rotates (horizontal) and tilts (vertical). Touch: one finger pans;
  // two fingers pinch = zoom towards their midpoint, twist = rotate, move up/down together = tilt. No roll. Past
  // DRAG px a gesture is a drag: the click that follows it does not select a cube; a tap or a click still does.
  const DRAG = 6, ROT_PX = 0.35, TILT_PX = 0.25;
  const ptrs = new Map<number, { x: number; y: number; x0: number; y0: number }>();
  let gmode: 'pan' | 'orbit' | null = null, two: { d: number; a: number; my: number; z: number } | null = null, gestured = false;
  const pair = () => { const [p, q] = [...ptrs.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y), a: Math.atan2(q.y - p.y, q.x - p.x), mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2 }; };
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 1) return;
    if (ev.button === 1) ev.preventDefault(); // no autoscroll
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY });
    gmode = ev.pointerType === 'mouse' && ev.button === 1 ? 'orbit' : 'pan';
    if (ptrs.size === 2) { const f = pair(); two = { d: f.d, a: f.a, my: f.my, z: userZoom }; gestured = true; }
  });
  svg.addEventListener('pointermove', (ev) => {
    const p = ptrs.get(ev.pointerId);
    if (!p) return;
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX; p.y = ev.clientY;
    if (ptrs.size === 2 && two) {
      const f = pair();
      let da = ((f.a - two.a) * 180) / Math.PI;
      if (da > 180) da -= 360; if (da < -180) da += 360;
      rot -= da; two.a = f.a;
      tiltOff = Math.min(TMAX - ISO, Math.max(TMIN - ISO, tiltOff + (f.my - two.my) * TILT_PX)); two.my = f.my;
      const z = two.d > 0 ? Math.min(ZMAX, Math.max(ZMIN, two.z * (f.d / two.d))) : userZoom;
      if (z !== userZoom) zoomAt(z, f.mx, f.my); else follow();
      return;
    }
    if (ptrs.size !== 1) return;
    if (!gestured && Math.hypot(ev.clientX - p.x0, ev.clientY - p.y0) < DRAG) return;
    if (!gestured) { gestured = true; stage.classList.add('dragging'); }
    if (gmode === 'orbit') { rot -= dx * ROT_PX; tiltOff = Math.min(TMAX - ISO, Math.max(TMIN - ISO, tiltOff + dy * TILT_PX)); }
    else { panX += dx; panY += dy; }
    follow();
  });
  const lift = (ev: PointerEvent) => {
    if (!ptrs.delete(ev.pointerId)) return;
    if (ptrs.size < 2) two = null;
    if (!ptrs.size) { gmode = null; stage.classList.remove('dragging'); setTimeout(() => { gestured = false; }, 0); } // the click after a drag is not a tap
  };
  svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', lift);
  svg.addEventListener('auxclick', (ev) => { if (ev.button === 1) ev.preventDefault(); });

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
    const x0 = ev.clientX, y0 = ev.clientY;
    let dragged = false;
    const move = (e: PointerEvent) => {
      if (!dragged && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return;
      dragged = moved = true; const s = stage.getBoundingClientRect(); placeLevers(e.clientX - s.left - dx, e.clientY - s.top - dy);
    };
    const up = (e: PointerEvent) => {
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      if (dragged) { savedL = null; saveLevers(); } else if (e.type === 'pointerup') nextCorner();
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  // Single-pointer alternative to dragging the panel (F4c-49, SC 2.5.7): a tap or click on the handle moves it to the
  // next corner of the stage, clockwise from the top left.
  function nextCorner() {
    const s = stage.getBoundingClientRect(), b = levers.getBoundingClientRect(), W = s.width - b.width, H = s.height - b.height;
    const corners = [[8, 8], [W - 8, 8], [W - 8, H - 8], [8, H - 8]];
    const here = corners.reduce((best, c, i) => (Math.hypot(c[0] - lx, c[1] - ly) < Math.hypot(corners[best][0] - lx, corners[best][1] - ly) ? i : best), 0);
    const [x, y] = corners[(here + 1) % 4];
    moved = true; placeLevers(x, y); savedL = null; saveLevers();
  }
  grip.addEventListener('click', (ev) => { if (ev.detail === 0) nextCorner(); }); // Enter or Space on the handle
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
