// Esplora 3D stage (spec F4c-d: X1–X7, criteria F4c-14…18, 24, 27…30).
// The server renders the full page (map, tables, relations, method) for readers without JS; this script turns it
// into a stage: a curved relief mesh with the articles as cubes standing on its quads, curved links along the
// floor, a camera that rotates and zooms (view pad, keys, gestures, wheel), panels that turn with the reader's curl, and
// a movable levers panel. Author 2026-12-28: a 13 x 13 lattice; a cube opens the panels, a click on the empty scene
// hides them (no «Pannelli» button); rotation and zoom only in the view pad; a «wide» toggle widens the panels. Floor, cubes and camera come from the shared engine (engine3d.ts, F4c-47).
import { dragHandle } from './movable';
import { spreadActivation, type Adj } from '../lib/graph/algo';
import { CELL, XGRID, linkCurve, shareHeight, shareOfSource, snapToLattice, type Camera } from '../lib/graph/stage';
import { attachGravity } from './exploreGravity';
import { attachLab, type LabWords } from './exploreLab';
import { attachMatrix } from './exploreMatrix';
import { attachMoved } from './exploreMoved';
import { attachPaths } from './explorePaths';
import { createEngine, ISO, type EngineOptions } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { attachPanelWheel } from './panelWheel';
import { nextCorner, panelWindow } from './panelWindow';
import { curlEndNow, curlOpen, curlRun, dragFollow, dragRelease, type Curl, type CurlDrag, type Dir } from './curl';

interface N { id: string; kind: 'post' | 'concept'; href: string; title: string; label: string; minutes: number | null; readOrder: number | null; publishedAt: number | null; postCount: number; pagerank: number; betweenness: number; community: number; x: number; y: number }
interface E { a: string; b: string; type: string; distance: number; derived: boolean; alt?: string[] }
interface Data { nodes: N[]; edges: E[]; spread: { decay: number; steps: number; threshold: number }; view: { w: number; h: number; pad: number }; words: LabWords; meaningful: boolean }

const ZMIN = 0.55, ZMAX = 2.8;
// Tilt bounds (F4c-48): the floor is always seen from above, never edge-on or from below. Degrees from top-down.
const TMIN = 25, TMAX = 75;
/** Esplora's floor side in world units: XGRID cells (author 2026-12-28: 13 x 13, the cubes looked crowded on 9 x 9). */
const SPAN = XGRID * CELL;

const app = document.querySelector<HTMLElement>('[data-x3d]');
const raw = document.getElementById('map-data');
if (app && raw && matchMedia('(min-width: 20em) and (min-height: 26em)').matches) init(app, JSON.parse(raw.textContent || '{}') as Data);

function init(app: HTMLElement, data: Data) {
  const root = document.documentElement;
  root.classList.add('x3d');
  const { nodes, edges, spread, meaningful: M } = data;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  // The experiments (EX2a): the state in the address, the measures under it, and the links that still count.
  const labPane = app.querySelector<HTMLElement>('[data-lab-pane]');
  const lab = labPane && attachLab(labPane, app.querySelector<HTMLElement>('.x3d-legend'), nodes, edges, data.words, () => relab());
  const adj: Adj = new Map();
  function relink() {
    adj.clear();
    for (const n of nodes) adj.set(n.id, []);
    for (const e of lab ? lab.res.edges : edges) { adj.get(e.a)!.push({ to: e.b, w: e.distance }); adj.get(e.b)!.push({ to: e.a, w: e.distance }); }
  }
  relink();
  /** On the map at the chosen date (M7). An essay taken away (M5) is still there, lying flat. */
  const here = (id: string) => !lab || lab.state.without === id || lab.res.value.has(id);
  const cells = snapToLattice(nodes, data.view, XGRID);
  // X3: the bridge is the node with the highest betweenness, only when the metrics mean something and one exists.
  const bridge = M && lab?.res.bridge ? byId.get(lab.res.bridge)! : null;
  const $ = <T extends Element = HTMLElement>(s: string) => app.querySelector(s) as T;
  const stage = $('.x3d-stage'), svg = $<SVGSVGElement>('.x3d-svg');
  const leafEl = $('.x3d-leaf'), pnavLabel = $('.x3d-pnav-label');
  const decay = $<HTMLInputElement>('#x-decay'), steps = $<HTMLInputElement>('#x-steps');
  const pad = $('.x3d-pad');
  const hint = $('.x3d-hint'), resetBtn = $<HTMLButtonElement>('[data-act="reset"]'), pathBtn = $<HTMLButtonElement>('[data-act="path"]'), labBtn = app.querySelector<HTMLButtonElement>('[data-act="lab"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // one live query, read per frame
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const narrow = matchMedia('(max-width: 61.24em)');

  // ---- Scene: the shared engine (F4c-47) draws the floor, the cubes and the camera; this page adds the links (drawn
  // between floor and cubes), its state and its gestures.
  // What a pane draws over the cubes: it pushes its own function here (a new pane does the same).
  const fronts: NonNullable<EngineOptions['front']>[] = [];
  const eng = createEngine(svg, {
    moving,
    front: (P, d) => { for (const f of fronts) f(P, d); },
    grid: XGRID,
    view: () => { const { w, h } = fit(); return { vw: w, vh: box!.h, ox: w / 2 + v.panX, oy: h / 2 + v.panY }; },
    // Only what can be seen is written: a link an experiment switched off is skipped, and the path's light (`run`, one
    // per link) is drawn only while lit. Turning either on is always followed by a new draw (retarget).
    overlay: (_P, d) => {
      lieDown();
      for (const l of links) { if (l.off) continue; const s = d(l.pts); l.path.setAttribute('d', s); if (l.lit) l.run.setAttribute('d', s); if (l.halo) l.halo.setAttribute('d', s); }
    },
  });
  const { mk, gLinks, gCubes } = eng;

  // Links: curves on the floor. Written by the author = lit (glow), from shared tags = faint.
  // The glow is one blur over all the halos, under the lines: a blur per link was a quarter of a flight's frame at CPU x6
  // and grew with every link (F1f-F8). A halo repeats the state of its link: `--la`, `lit`, hidden.
  const gHalos = mk('g', { class: 'x-halos', filter: 'url(#x-glow)' }, gLinks);
  const links = edges.map((e) => {
    const pts = linkCurve(cells.get(e.a)!, cells.get(e.b)!, e.a + '|' + e.b);
    const g = mk('g', { class: 'x-link ' + (e.derived ? 'tag' : 'authored'), 'data-a': e.a, 'data-b': e.b }, gLinks);
    const halo = e.derived ? null : mk('path', { class: 'x-halo' }, gHalos);
    const path = mk('path', { class: 'x-stroke' }, g);
    const run = mk('path', { class: 'x-run', pathLength: 1 }, g);
    return { e, pts, g, halo, path, run, lit: false, off: false };
  });
  // The links lie on the floor: while it changes height, and once more when it stops, they follow it (RV31F).
  let lying = 1;
  function lieDown() {
    if (eng.mix === 1 && lying === 1) return;
    for (const l of links) for (const p of l.pts) p[2] = eng.ground(p[0], p[1]) + 1.5;
    lying = eng.mix;
  }

  // Cubes: one <g> per node with five faces (four sides and the top). The engine paints them far to near by reordering
  // them in the SVG, so a painted cube cannot carry focus: the Tab order would change with the camera (WCAG 2.4.3).
  // As on the home and on Leggi (F4c-55, author 2026-12-07), visually hidden buttons in a fixed order carry name, state
  // and focus: articles newest first, then concepts by title. The painted cube answers the pointer and shows the focus.
  const keys = document.createElement('div');
  keys.className = 'x-keys sr-only';
  stage.append(keys);
  const tabOrder = [...nodes].sort((a, b) => (b.publishedAt ?? -Infinity) - (a.publishedAt ?? -Infinity) || a.title.localeCompare(b.title, 'it') || (a.id < b.id ? -1 : 1));
  const keyOf = new Map(tabOrder.map((n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'x-key'; b.dataset.id = n.id;
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', n.kind === 'post' ? `${n.title}, ${n.label}, ${n.minutes} minuti` : `${n.title}, ${n.label}`);
    keys.append(b);
    return [n.id, b];
  }));
  const cubes = nodes.map((n) => {
    const g = mk('g', { class: 'x-cube', 'aria-hidden': 'true', 'data-id': n.id }, gCubes);
    const b = keyOf.get(n.id)!;
    b.addEventListener('focus', () => g.classList.add('kfocus'));
    b.addEventListener('blur', () => g.classList.remove('kfocus'));
    return Object.assign(eng.addCube(g, cells.get(n.id)!, n === bridge), { n, o: 1, b });
  });
  const cubeOf = new Map(cubes.map((c) => [c.n.id, c]));

  // ---- State -----------------------------------------------------------------------------------------------------
  const v: ViewState = { rot: 0, tiltOff: 0, zoom: 1, panX: 0, panY: 0 };
  let selected: string | null = null;
  /** A lever was moved and the reader has not gone back to the measures yet (RV31D-D1). */
  let levered = false;
  /** What each cube receives, as a share of the source's own activation. */
  let act: Map<string, number> | null = null;
  const pathsPane = $('[data-paths-pane]');
  const paths = attachPaths({ pane: pathsPane, eng, nodes, adj, here, cube: (id) => cubeOf.get(id)!, onChange: () => { selected = null; matrix?.clear(); litPath(); retarget(); ui(); } });
  // «Matrice» (RV31E): a pair or an eigenvector takes the map, so «Cammino» and the chosen cube step aside.
  const matrixPane = app.querySelector<HTMLElement>('[data-matrix-pane]');
  const matrix = matrixPane && lab && attachMatrix({ pane: matrixPane, nodes, now: () => lab.res, onChange: () => { selected = null; marks.clear(); if (paths.on) paths.toggle(null); litPath(); retarget(); ui(); } });
  // «Gravità» (RV31F): it bends the floor under whatever the other panes show, and takes nothing from them.
  const gravityPane = app.querySelector<HTMLElement>('[data-gravity-pane]');
  const gravity = gravityPane && lab ? attachGravity({ pane: gravityPane, eng, nodes, cell: (id) => cells.get(id)!, measure: (id) => lab.tall(id), here: (id) => here(id) && lab.state.without !== id, onChange: () => retarget() }) : null;
  const marks = attachMoved(eng, cubes, $('[data-moved-say]'));
  if (gravity) fronts.push(gravity.front);
  fronts.push(paths.front, marks.front);

  // The chosen measure (PageRank until the reader says otherwise). Flat: the measure says nothing about this node, or the
  // reader took it away.
  const baseH = (n: N) => { if (!lab) return 60; const t = lab.tall(n.id); return t === null ? 6 : 30 + t * 110; };
  // With no selection the levers still act, from the start cube: the most recent article (author 2026-12-07, F4c-44).
  const latest = () => nodes.filter((n) => n.publishedAt != null && here(n.id)).sort((a, b) => b.publishedAt! - a.publishedAt! || (a.id < b.id ? -1 : 1))[0]?.id ?? null;
  let start = latest();
  function targets() {
    act = null;
    const mx = matrix?.view() ?? null, pair = mx && 'way' in mx ? mx.way : null, vec = mx && 'of' in mx ? mx : null;
    const src = paths.on || mx ? null : selected ?? start, path = pair ?? paths.path, air = paths.air();
    const near = new Set(selected && !paths.on ? (adj.get(selected) ?? []).map((x) => x.to) : []);
    if (src) act = shareOfSource(spreadActivation(adj, [src], { decay: +decay.value, steps: +steps.value, threshold: spread.threshold }), src);
    // Links carry the activation too: width and brightness follow the weaker end (F4c-44).
    for (const l of links) {
      for (const el of [l.g, l.halo]) {
        if (act) el?.style.setProperty('--la', Math.min(1, Math.sqrt(Math.min(act.get(l.e.a) ?? 0, act.get(l.e.b) ?? 0))).toFixed(3));
        else el?.style.removeProperty('--la');
      }
    }
    for (const c of cubes) {
      const onPath = path.includes(c.n.id), close = air ? paths.near(c.n.id) : null;
      // At rest the heights show the chosen measure (PageRank). From the first move of a lever they follow the
      // propagation, also with no cube chosen, until «Vista d'insieme» or an experiment (author 2026-12-31, RV31D-D1:
      // it replaces the decision of 2026-12-07). With a selection, or below 6 nodes, they always follow it.
      const byAct = act && (selected || levered || !M);
      // With the tree on: the root is the tallest and each cube is as high as it is close to it (RV31D-D5).
      c.to = air ? (close === null ? 6 : 30 + close * 170) : paths.on ? baseH(c.n) + (onPath ? 40 : 0) : vec ? 6 + Math.abs(vec.of(c.n.id)) * 134 : pair ? baseH(c.n) + (onPath ? 40 : 0) : byAct ? shareHeight(act!.get(c.n.id) ?? 0) : baseH(c.n);
      c.o = air ? (close === null ? 0.3 : path.length && !onPath ? 0.6 : 1) : paths.on || pair ? (path.length && !onPath ? 0.35 : 1) : act ? ((act.get(c.n.id) ?? 0) > 0 ? 1 : selected ? 0.3 : 0.55) : 1;
      c.g.dataset.h = c.to.toFixed(2);
      c.g.dataset.act = act ? (act.get(c.n.id) ?? 0).toFixed(4) : '';
      c.b.setAttribute('aria-pressed', String(selected === c.n.id || (paths.on && (paths.start === c.n.id || paths.end === c.n.id))));
      // One look for each part a cube can play (RV31D-3): start, end, path; chosen, near.
      const at = pair ? pair.indexOf(c.n.id) : -1;
      const role = at === 0 ? 'start' : at > 0 ? (at === pair!.length - 1 ? 'end' : 'path') : paths.role(c.n.id) ?? (selected === c.n.id ? 'chosen' : near.has(c.n.id) ? 'near' : '');
      if (c.g.dataset.role !== role) c.g.dataset.role = role;
      c.g.classList.toggle('ringed', !!c.ring); // a class, not :has(): the cubes are reordered in every frame
      c.g.classList.toggle('origin', !paths.on && !mx && !selected && start === c.n.id);
      if (lab?.state.without === c.n.id) { c.to = 6; c.o = 0.25; c.g.dataset.h = '6.00'; }
      const x = vec?.of(c.n.id);
      c.g.style.setProperty('--top', x !== undefined ? (x > 0 ? 'var(--mk-up)' : x < 0 ? 'var(--mk-down)' : 'var(--muted)') : lab ? lab.colour(c.n.id) : 'var(--face2)');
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
      box = { w: r.width, h: r.height, sheet: narrow.matches && !pn.matches('[hidden], .pw-float, .pw-on') ? pn.getBoundingClientRect().height : 0 };
    }
    const r = { width: box.w, height: box.h }, sheet = box.sheet;
    return { w: r.width, h: r.height - sheet, k: Math.min(r.width / (SPAN * (narrow.matches ? 1.3 : 1.5)), (r.height - sheet) / (SPAN * 1.02)) };
  }
  const tiltOf = (base: number) => Math.min(TMAX, Math.max(TMIN, base + v.tiltOff));
  function camTarget(): Camera {
    const k = fit().k * v.zoom;
    if (selected && !paths.on) {
      const c = cubeOf.get(selected)!, [cx, cy] = c.cell, z = eng.stand(cx, cy, true), x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL;
      return { az: 45 + v.rot - 18, tilt: tiltOf(60), zoom: k * 1.35, fx: x, fy: y, fz: z + c.to / 2, focal: 1500 };
    }
    return { az: 45 + v.rot, tilt: tiltOf(ISO), zoom: k, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  }
  // An experiment changed: links, bridge and path follow it, and the view goes back to the whole map.
  function relab() {
    relink(); scene();
    selected = null; levered = false; start = latest();
    paths.relab(); matrix?.relab(); gravity?.relab(); litPath();
    marks.around(retarget); ui();
  }
  function scene() {
    if (!lab) return;
    const kept = new Set(lab.res.edges.map((e) => e.a + '|' + e.b));
    for (const l of links) { l.off = !kept.has(l.e.a + '|' + l.e.b); for (const el of [l.g, l.halo]) if (el) el.style.display = l.off ? 'none' : ''; }
    const now = lab.res.bridge ? cubeOf.get(lab.res.bridge)! : null, ring = cubes.find((c) => c.ring)?.ring ?? (now && mk('path', { class: 'x-bridge', pathLength: 1 }, now.g));
    for (const c of cubes) { c.ring = null; const on = here(c.n.id); c.g.style.visibility = on ? '' : 'hidden'; c.b.hidden = !on; }
    if (now) { now.ring = ring; now.g.append(ring!); } else ring?.remove();
    labBtn?.classList.toggle('on', lab.changed());
    if (labBtn) labBtn.textContent = lab.changed() ? 'Prova: attiva' : 'Prova';
  }
  function retarget(heights = true) {
    targets();
    eng.fly(camTarget(), heights);
    camData();
  }
  function camData() {
    stage.dataset.zoom = v.zoom.toFixed(3);
    stage.dataset.az = String(+(45 + v.rot).toFixed(2));
    stage.dataset.tilt = tiltOf(ISO).toFixed(2);
    stage.dataset.pan = v.panX.toFixed(1) + ' ' + v.panY.toFixed(1);
  }

  // ---- Interaction -----------------------------------------------------------------------------------------------
  function pick(id: string) {
    const other = !!matrix?.view(); matrix?.clear();
    if (paths.on) paths.pick(id);
    else selected = id; // a cube always selects and opens (author 2026-12-28); «Vista d'insieme» deselects
    if (paths.on || other) litPath();
    retarget();
    ui();
    // Choosing a cube opens the panels at every width (author 2026-12-28): a side column on wide screens, a sheet below 980 px.
    // With gravity on and its pane open, that pane stays, and its slider takes the cube.
    const weigh = !paths.on && gravity?.on && !panels.hidden && panes[pane] === gravityPane;
    if (weigh) gravity.pick(id);
    showPanel(paths.on ? panes.indexOf(pathsPane) : weigh ? pane : 0, !!weigh);
  }
  // The path lights up segment after segment, in walking order (X2).
  // While the tree is on, the light runs in the air, along its branches: on the floor the links are only marked.
  function litPath() {
    const mx = matrix?.view(), pair = mx && 'way' in mx ? mx.way : null, path = pair ?? paths.path, air = paths.air();
    links.forEach((l) => { l.lit = false; l.halo?.classList.remove('lit'); l.g.classList.remove('lit'); l.g.style.removeProperty('--delay'); });
    for (let i = 0; i < path.length - 1; i++) {
      const l = links.find((x) => (x.e.a === path[i] && x.e.b === path[i + 1]) || (x.e.b === path[i] && x.e.a === path[i + 1]));
      if (!l) continue;
      // Draw from the walking direction: reverse the dash when the edge is stored the other way round.
      l.lit = !air; l.halo?.classList.add('lit'); l.g.classList.add('lit');
      l.g.classList.toggle('rev', l.e.a !== path[i]);
      l.g.style.setProperty('--delay', (0.25 + i * 0.5).toFixed(2) + 's');
      l.g.dataset.step = String(i + 1);
    }
    links.forEach((l) => { if (!l.g.classList.contains('lit')) delete l.g.dataset.step; });
    gLinks.classList.toggle('dim', !!pair || (paths.on && (air || path.length > 0)));
    gLinks.classList.toggle('air', air);
  }
  const legendEl = app.querySelector<HTMLElement>('.x3d-legend');
  const lsrc = $('[data-lsrc]'), lnote = $('[data-lnote]');
  function ui() {
    const mx = matrix?.view() ?? null;
    resetBtn.hidden = !mx && !selected && !levered && !paths.start && v.zoom === 1 && !v.panX && !v.panY && !v.tiltOff;
    pathBtn.setAttribute('aria-pressed', String(paths.on));
    pathBtn.textContent = 'Cammino: ' + (paths.on ? 'sì' : 'no');
    hint.textContent = paths.on ? (!paths.start ? 'scegli il cubo di partenza' : !paths.end ? 'ora il cubo di arrivo' : '') : selected ? '' : 'tocca un cubo';

    // The legend steps aside while a cube or a path is chosen (author 2026-12-07): it overlaps cubes once the camera
    // closes in. Faded, not removed, so it stays in the accessibility tree.
    legendEl?.classList.toggle('away', !!selected || !!paths.start || (!!mx && 'way' in mx) || !pad.classList.contains('closed'));
    const src = paths.on || mx ? null : selected ?? start, spreads = !!src && (!!selected || levered || !M);
    lab?.lent(mx && 'of' in mx ? mx.legend : null);
    lab?.follows(spreads ? byId.get(src!)!.title : null);
    lnote.textContent = paths.on ? 'Con «Cammino» acceso le leve non cambiano le altezze.'
      : !spreads ? ''
      : 'Altezza = propagazione.' + (levered && !selected && M ? ' «Vista d\'insieme» la annulla.' : '');
    lnote.hidden = !lnote.textContent; // no empty line: closed in on itself the panel covers less of the map
    lsrc.textContent = src ? byId.get(src)!.title + (src === start && !selected ? ' (il più recente)' : '') : '—';
  }
  cubes.forEach((c) => {
    c.g.addEventListener('click', () => { if (!input.gestured()) pick(c.n.id); });
    c.b.addEventListener('click', () => pick(c.n.id)); // Enter, Space, assistive tech
    c.b.addEventListener('keydown', (ev) => {
      const dir = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, number[]>)[ev.key];
      if (!dir || ev.shiftKey) return; // Shift+arrows pan (gestures3d)
      ev.preventDefault();
      const next = neighbourTowards(c, dir);
      if (next) next.b.focus();
    });
  });
  // Arrow keys (X5): to the linked neighbour that lies most in that screen direction; with none, the nearest cube there.
  function neighbourTowards(c: (typeof cubes)[number], [dx, dy]: number[]) {
    const sx = +c.g.dataset.sx!, sy = +c.g.dataset.sy!;
    const score = (o: (typeof cubes)[number]) => { const vx = +o.g.dataset.sx! - sx, vy = +o.g.dataset.sy! - sy, len = Math.hypot(vx, vy) || 1, cos = (vx * dx + vy * dy) / len; return cos > 0.35 ? len / cos : Infinity; };
    const linked = new Set((adj.get(c.n.id) ?? []).map((x) => x.to));
    const best = (list: (typeof cubes)[number][]) => list.reduce<[(typeof cubes)[number] | null, number]>((b, o) => { const s = score(o); return s < b[1] ? [o, s] : b; }, [null, Infinity])[0];
    const seen = cubes.filter((o) => o !== c && here(o.n.id));
    return best(seen.filter((o) => linked.has(o.n.id))) ?? best(seen);
  }

  app.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'reset') { selected = null; levered = false; marks.clear(); paths.clear(); matrix?.clear(); v.zoom = 1; v.panX = v.panY = 0; v.tiltOff = 0; litPath(); showPanel(paths.on ? panes.indexOf(pathsPane) : 0, true); }
    // «Cammino»: the cube already chosen is the start (RV31D).
    else if (a === 'path') { marks.clear(); matrix?.clear(); paths.toggle(selected); selected = null; litPath(); showPanel(paths.on ? panes.indexOf(pathsPane) : 0, true); }
    else if (a === 'pprev') return showPanel(pane - 1, false, -1);
    else if (a === 'pnext') return showPanel(pane + 1);
    else if (a === 'sheet-close') { sheet(false); return backToMap(); }
    else if (a === 'wide') return widen(!app.classList.contains('wide'));
    else if (a === 'levers') return toggleLevers();
    else if (a === 'lab') return showPanel(panes.indexOf(labPane!));
    else if (a === 'pad') return; // the view pad handles its own toggle
    else return;
    retarget(a === 'reset' || a === 'path');
    ui();
  });
  // Gestures, view pad and keys (F4c-48/49): the shared module changes `v` and asks for the camera.
  const input = attachViewInput({
    stage, svg, pad, v, lim: { zmin: ZMIN, zmax: ZMAX, tmin: TMIN, tmax: TMAX },
    centre: () => { const r = stage.getBoundingClientRect(), { w, h } = fit(); return { x: r.left + w / 2, y: r.top + h / 2 }; },
    follow, step: () => { eng.fly(camTarget(), false); camData(); ui(); },
    touch: 'one', wheel: 'always', wheelIgnore: '.x3d-levers, .x3d-pad', padToggled: () => ui(), keys,
  });
  // Continuous input (wheel, gestures): the camera follows at once, no tween, one draw per frame.
  function follow() { eng.jump(camTarget()); camData(); ui(); }

  // F4c-43: a lever refreshes the panel in place; it never opens the sheet, turns a page or selects a cube.
  const lever = (inp: HTMLInputElement, out: string) => inp.addEventListener('input', () => { $(out).textContent = inp.value; levered = true; matrix?.clear(); litPath(); marks.around(retarget); ui(); showPanel(pane, true); });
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
      if (dragged) { savedL = null; saveLevers(); } else if (e.type === 'pointerup') toCorner();
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  // Single-pointer alternative to dragging the panel (F4c-49, SC 2.5.7): a tap or click on the handle moves it to the
  // next corner of the stage, clockwise from the top left.
  function toCorner() {
    const s = stage.getBoundingClientRect(), b = levers.getBoundingClientRect(), [x, y] = nextCorner(lx, ly, s.width - b.width, s.height - b.height);
    moved = true; placeLevers(x, y); savedL = null; saveLevers();
  }
  grip.addEventListener('click', (ev) => { if (ev.detail === 0) toCorner(); }); // Enter or Space on the handle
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
  // F4e-7 (author 2026-12-08): the panel is dragged also when closed (and by its fold button when open): a press on the
  // fold button that moves is a drag; one that does not still opens or closes it.
  const foldBtn = $<HTMLButtonElement>('[data-act="levers"]');
  dragHandle(foldBtn, levers, stage, (x, y) => { moved = true; placeLevers(x, y); }, (d) => { if (d) { savedL = null; saveLevers(); } });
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
    add('p', 'Cubo', 'x3d-kicker');
    if (!selected) {
      add('h2', 'Scegli un cubo');
      add('p', 'La vista vola sul cubo; più attenzione riceve un vicino, più si alza; gli altri si abbassano e sbiadiscono.');
      add('p', 'Con «Cammino» il cubo scelto diventa la partenza: la mappa mostra il cammino più breve verso ogni altro cubo.');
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
      near.forEach(([k, v]) => { const li = document.createElement('li'); li.textContent = `${byId.get(k)!.title} (${v.toFixed(2).replace('.', ',')})`; ol.append(li); });
      box.append(ol);
    }
  }
  function render(i: number) {
    pane = i;
    cubePane(panes[0]);
    panes.forEach((p, k) => { p.hidden = k !== pane; });
    paths.shown(); matrix?.shown(); gravity?.shown();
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
        // A copy does not carry a select's choice, and an open <details> with a name would close when put in the page.
        l.querySelectorAll('details[name]').forEach((e) => e.removeAttribute('name'));
        const real = leafEl.querySelectorAll('select');
        l.querySelectorAll('select').forEach((e, i) => { e.value = real[i].value; });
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
    if (!quiet) sheet(true);
  }
  // Drag-follow, as in the reader: a sideways drag on the panel takes the page; a mouse takes it by the outer fifth
  // (elsewhere it selects text); vertical moves scroll the panel.
  let drag: { x: number; y: number; id: number; lead: number; d: CurlDrag | null; dead?: boolean } | null = null;
  const edge = (x: number) => { const r = leafEl.getBoundingClientRect(); return x > r.right - r.width * 0.2 || x < r.left + r.width * 0.2; };
  const noTake = (t: EventTarget | null) => !!(t as Element).closest?.('a, button, input, select, label, summary, table, pre');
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
  // RV28A-3: the wheel reads the panels in order: the pane's content scrolls first, then the next pane; no wrap.
  attachPanelWheel({
    el: panels,
    active: () => !panels.hidden && !curl && !drag?.d,
    next: () => { if (pane < panes.length - 1) showPanel(pane + 1, false, 1); },
    prev: () => { if (pane > 0) showPanel(pane - 1, false, -1); },
  });
  // F4f-3 (author 2026-12-11, «Tutti chiusi all'avvio»): at every width the panels start closed and open on request
  // («Pannelli», or choosing a cube); on wide screens they open as a side column, below 980 px as a sheet.
  function sheet(open: boolean) {
    const was = !panels.hidden;
    if (!open) win.restore();
    panels.hidden = !open;
    box = null;
    if (open && !was) panels.querySelector<HTMLElement>('.x3d-close')?.focus({ preventScroll: true });
    retarget(false);
  }
  // Closing from the keyboard (Esc, ×) returns the focus to the chosen cube, or the first one: the button that used to
  // toggle the panels is gone (author 2026-12-28), and the cubes are what opens them.
  function backToMap() { (keyOf.get(selected ?? paths.end ?? paths.start ?? '') ?? keys.querySelector<HTMLButtonElement>('.x-key'))?.focus(); }
  // «Wide» (author 2026-12-28): the open panels take a wider column on wide screens. Not remembered between visits.
  const wideBtn = $<HTMLButtonElement>('[data-act="wide"]');
  function widen(on: boolean) {
    app.classList.toggle('wide', on);
    wideBtn.setAttribute('aria-pressed', String(on));
    const name = on ? 'Pannello stretto' : 'Pannello largo';
    wideBtn.setAttribute('aria-label', name); wideBtn.title = name;
    box = null; // the stage changes size: the ResizeObserver re-fits the camera
  }
  // RV31C-D5: the panels start docked. Moved, they float over the map, which takes the room back; «Aggancia» docks them.
  const dock = $<HTMLButtonElement>('[data-act="dock"]');
  const float = (on: boolean) => { if (panels.classList.toggle('pw-float', on) === dock.hidden) { dock.hidden = !on; box = null; retarget(false); } };
  const win = panelWindow({ panel: panels, stage, key: 'x3d-panels', noun: 'i pannelli', pronoun: 'li', close: $<HTMLButtonElement>('.x3d-close'), bar: $('.x3d-phead'),
    open: () => !panels.hidden, foot: () => 68, lift: () => float(true), resized: () => { box = null; } });
  if (win.move.moved()) { panels.classList.add('pw-float'); dock.hidden = false; }
  dock.addEventListener('click', () => { win.move.reset(); float(false); win.grip.focus({ preventScroll: true }); });
  function mode() {
    win.restore();
    panels.hidden = true;
    box = null;
    toggleLevers(false); // F4f-3: the levers start closed too
    requestAnimationFrame(() => { if (!moved) placeHome(); retarget(false); });
  }
  narrow.addEventListener('change', mode);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !panels.hidden) { sheet(false); backToMap(); } });
  // A click on the empty scene hides the panels (author 2026-12-28). A drag that moves, turns or zooms the map is not a
  // click (gestures3d marks it), and a click on a cube selects it instead.
  // The tap is measured here, from the press on the scene to the click, and not only by the shared gesture flag: that
  // flag stays set if a drag's release lands outside the SVG, and a click on the scene would then never hide the panels
  // (seen once on CI at 390 px, EX-1; finding EX-F2). Two pointers down at once = a pinch or a twist, never a tap.
  let tap: { x: number; y: number; multi: boolean } | null = null, down = 0;
  svg.addEventListener('pointerdown', (ev) => { if (down++ === 0) tap = { x: ev.clientX, y: ev.clientY, multi: false }; else if (tap) tap.multi = true; });
  const up = () => { down = Math.max(0, down - 1); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  svg.addEventListener('click', (ev) => {
    const t = tap; tap = null;
    if (!t || t.multi || Math.hypot(ev.clientX - t.x, ev.clientY - t.y) >= 6) return; // a drag, not a click
    if (panels.hidden || (ev.target as Element).closest('.x-cube')) return;
    sheet(false);
  });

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
  scene();
  targets();
  Object.assign(eng.cam, camTarget()); // start at the overview: the engine's default camera centres a 9 x 9 floor
  retarget();
  app.dataset.ready = 'true';
}
