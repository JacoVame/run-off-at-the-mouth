// Leggi brain (specs LEGGI3 and LEGGI4; before them the sphere of F4c-54): one neuron per article inside a human brain
// (BodyParts3D, CC BY 4.0): its outer shape with the lobes tinted and outlined, the folds of the cortex, and inside, in
// wireframe, its regions coloured by lobe. Drawn by the shared engine (no floor); the engine's cubes are not used here.
// Choosing a neuron wraps it in a faint translucent sphere, turns the brain (rotation and tilt) to bring it towards the
// reader and keeps the whole brain in the middle of the free part of the stage (F4e-5); a 2D card opens over part of
// the scene. The server's list stays in the DOM: it is the page
// without JS and the «Elenco» view. Gestures, view pad and keys come from gestures3d.ts (this page fits the viewport,
// so one finger and the wheel belong to the scene, as on Esplora).
import { itName, LOBES, parseBrain, type Brain, type V3 } from '../lib/brain';
import { ARMED, cellScale, CROWD, growNeuron, SOMA, type Branch } from '../lib/neuron';
import { f1 } from '../lib/fmt';
import { rasterLobes, traceLabel } from '../lib/outline';
import brainCells from '../data/brain-cells.json';
import type { FilterDetail } from './leggiSearch';
import type { Camera } from '../lib/graph/stage';
import { createEngine, type P3 } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { movable } from './movable';

const ZMIN = 0.55, ZMAX = 2.8, TMIN = 25, TMAX = 75;
const TILT = 70, AZ = -10, FOCAL = 2600; // LEGGI4: the brain opens in profile, frontal lobe on the right
const PAN_MS = 700;
const LEVEL_TOP: Record<string, string> = { 'per-chiunque': 'var(--cell1)', tecnico: 'var(--cell2)', scavare: 'var(--cell3)' };
// REACH = the bounding sphere of the brain (world units), used where the whole shape must stay in view whatever its
// rotation (F4e-5). At zoom 1 the scale comes from the brain in profile instead: FIT = its width and height on screen
// per unit of scale, with a margin (LEGGI4; the bounding sphere left a third of the stage empty).
const REACH = brainCells.reach, FIT = { w: 421, h: 400 };
// Opacities: far half / near half of the lines. The wire is faint; under the tinted lobes the lines are quieter.
const OP = { wire: [0.03, 0.06], fine: [0.11, 0.27], coarse: [0.11, 0.27] } as const;
const OUTER = [0, 1, 2, 3, 5, 6, 7]; // lobes of the outer shape (OUTER in build_brain.py)
const GRID = { rest: [170, 5, 40], moving: [105, 3, 25] } as const; // outline: grid size, smoothing, shortest loop
const PICK = 24; // px: a click or tap takes the nearest neuron within this distance
const REST_MS = 160; // full detail this long after the last move of the view (author 2026-12-28, «D»)

const app = document.querySelector<HTMLElement>('[data-l3d]');
if (app && matchMedia('(min-width: 20em) and (min-height: 26em)').matches) init(app);

function init(app: HTMLElement) {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // one live query, read per frame
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const stage = app.querySelector<HTMLElement>('.l3d-stage')!;
  const svg = stage.querySelector<SVGSVGElement>('.l3d-svg')!;
  const pad = stage.querySelector<HTMLElement>('.x3d-pad');
  const card = stage.querySelector<HTMLElement>('.l3d-card')!;
  const tether = stage.querySelector<SVGSVGElement>('.l3d-tether')!, tPath = tether.querySelector('path')!;
  const modeBtn = document.querySelector<HTMLButtonElement>('[data-l3d-mode]')!;
  const buttons = [...stage.querySelectorAll<HTMLButtonElement>('.l-cube')];

  // ---- View mode: sphere (default with JS) or the server's list.
  function listMode(on: boolean) {
    root.classList.toggle('l3d', !on);
    app.hidden = on;
    modeBtn.setAttribute('aria-pressed', String(on));
    modeBtn.textContent = on ? 'Cervello' : 'Elenco';
    if (!on) { box = null; eng.draw(); }
  }
  modeBtn.hidden = false;
  modeBtn.addEventListener('click', () => listMode(modeBtn.getAttribute('aria-pressed') !== 'true'));

  // ---- Scene.
  const v: ViewState = { rot: 0, tiltOff: 0, zoom: 1, panX: 0, panY: 0 };
  let box: { w: number; h: number } | null = null;
  const fit = () => {
    if (!box) { const r = stage.getBoundingClientRect(); box = { w: r.width, h: r.height }; }
    return { ...box, k: Math.min(box.w / FIT.w, box.h / FIT.h) };
  };
  const tiltOf = () => Math.min(TMAX, Math.max(TMIN, TILT + v.tiltOff));
  const camTarget = (): Camera => ({ az: AZ + v.rot, tilt: tiltOf(), zoom: fit().k * v.zoom, fx: 0, fy: 0, fz: 0, focal: FOCAL });

  // Brain lines (LEGGI3): fetched once; until they arrive the neurons are drawn alone. One <path> per set, side and lobe,
  // far half behind the neurons (gLinks), near half in front (gFront), split by depth against the centre as the sphere's
  // wireframe was. While the view moves only the coarse borders are drawn; at rest the wire and the fine borders.
  type SetKey = keyof typeof OP;
  let brain: Brain | null = null, sx = new Float32Array(0), sy = new Float32Array(0), sd = new Float32Array(0), lobeOf = new Uint8Array(0);
  const paths: Record<string, SVGPathElement> = {};
  let viewMoving = false, restT = 0, lastDetail = '';
  const moved = () => { viewMoving = true; clearTimeout(restT); restT = window.setTimeout(() => { viewMoving = false; eng.draw(); }, REST_MS); };
  let selCircle: SVGCircleElement;
  let cellPos: [number, number, number] | null = null; // F4f-5: the chosen neuron on screen (x, y, ring radius), stage px
  let org = { ox: 0, oy: 0 }; // where the engine draws the brain's centre on this frame (it eases the pan, RV28A-10)
  let coarseIds = new Uint16Array(0), hx = new Float32Array(0), hy = new Float32Array(0), hd = new Float32Array(0), fx = new Float32Array(0), fy = new Float32Array(0);
  /** Screen points of a set of vertices (the engine's projector, inlined into typed arrays); `ids` = only those. */
  function project(v: Float32Array, X: Float32Array, Y: Float32Array, D: Float32Array | null, ids?: Uint16Array) {
    const c = eng.cam, { ox, oy } = org, a = (c.az * Math.PI) / 180, t = (c.tilt * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
    for (let q = 0, n = ids ? ids.length : v.length / 3; q < n; q++) {
      const i = ids ? ids[q] : q, j = i * 3;
      const x = v[j] - c.fx, y = v[j + 1] - c.fy, z = v[j + 2] - c.fz, x1 = x * ca - y * sa, y1 = x * sa + y * ca, d = y1 * st + z * ct;
      const k = (c.focal / Math.max(1, c.focal - d)) * c.zoom;
      X[i] = ox + x1 * k; Y[i] = oy + (y1 * ct - z * st) * k; if (D) D[i] = d;
    }
  }
  // The outer shape (LEGGI4): lobes tinted and outlined, folds as grooves in the background's colour, all behind the
  // neurons; the outline of the whole brain in front.
  const lobeEl: SVGPathElement[] = [];
  let foldEl: SVGPathElement, edgeEl: SVGPathElement;
  function shapeDraw() {
    const { hull, sulci } = brain!, [size, win, min] = GRID[viewMoving ? 'moving' : 'rest'];
    project(hull.v, hx, hy, hd);
    const r = rasterLobes(hx, hy, hd, hull.f, hull.lobe, size);
    for (const l of OUTER) lobeEl[l].setAttribute('d', traceLabel(r, l + 1, win, min));
    edgeEl.setAttribute('d', traceLabel(r, 0, win, min));
    if (!viewMoving) stage.dataset.bounds = [r.x0 + 2 * r.cell, r.y0 + 2 * r.cell, r.x0 + (r.w - 3) * r.cell, r.y0 + (r.h - 3) * r.cell].map(f1).join(' ');
    project(sulci.v, fx, fy, null);
    const c = eng.cam, a = (c.az * Math.PI) / 180, t = (c.tilt * Math.PI) / 180, dx = Math.sin(a) * Math.sin(t), dy = Math.cos(a) * Math.sin(t), dz = Math.cos(t), n = sulci.n;
    let d = '';
    for (let l = 0, i = 0; l < sulci.len.length; l++) {
      let on = false;
      for (const end = i + sulci.len[l]; i < end; i++) {
        if (n[i * 3] * dx + n[i * 3 + 1] * dy + n[i * 3 + 2] * dz < 0.08) { on = false; continue; } // on the far side
        d += (on ? 'L' : 'M') + f1(fx[i]) + ' ' + f1(fy[i]); on = true;
      }
    }
    foldEl.setAttribute('d', d);
  }
  function brainDraw(near: boolean, P: (p: P3) => [number, number, number]) {
    if (!brain) return;
    const detail = viewMoving ? 'coarse' : 'full';
    if (!near) { shapeDraw(); project(brain.v, sx, sy, sd, detail === 'coarse' ? coarseIds : undefined); }
    const cd = P([0, 0, 0])[2] * 2, active: SetKey[] = detail === 'coarse' ? ['coarse'] : ['wire', 'fine'];
    const out: Record<string, string> = {};
    for (const key of active) {
      const e = brain[key];
      for (let i = 0; i < e.length; i += 2) {
        const p = e[i], q = e[i + 1];
        if ((sd[p] + sd[q] > cd) !== near) continue;
        const id = key + lobeOf[p];
        out[id] = (out[id] ?? '') + 'M' + f1(sx[p]) + ' ' + f1(sy[p]) + 'L' + f1(sx[q]) + ' ' + f1(sy[q]);
      }
    }
    const side = near ? 'n' : 'b';
    for (const key of Object.keys(OP) as SetKey[]) for (let l = 0; l < LOBES.length; l++) {
      const el = paths[side + key + l], d = out[key + l] ?? '';
      if (el.getAttribute('d') !== d || d) el.setAttribute('d', d);
    }
    if (near && detail !== lastDetail) { stage.dataset.detail = detail; lastDetail = detail; }
  }
  const view = () => { const { w, h } = fit(); return { vw: w, vh: h, ox: w / 2 + v.panX, oy: h / 2 + v.panY }; };

  const eng = createEngine(svg, {
    moving, floor: false,
    view,
    overlay: (P, _d, flying) => { if (flying) moved(); const o = P([0, 0, 0]); org = { ox: o[0], oy: o[1] }; brainDraw(false, P); cellsDraw(P); },
    front: (P) => {
      brainDraw(true, P);
      // The brain's bounding sphere on screen: the projected centre, and the silhouette radius under perspective
      // (F4e-5, F4f-6 keep the whole brain in view; the attribute name is the sphere's, kept for those tests).
      const c = P([0, 0, 0]), z = eng.cam.zoom, dist = FOCAL, r = (REACH * z * dist) / Math.sqrt(Math.max(1, dist * dist - REACH * REACH));
      stage.dataset.sphere = `${f1(c[0])} ${f1(c[1])} ${f1(r)}`;
      if (selected) {
        const s = P(selected.at);
        selCircle.setAttribute('cx', f1(s[0])); selCircle.setAttribute('cy', f1(s[1]));
        selCircle.setAttribute('r', f1(30 * Math.sqrt(scale) * z * (FOCAL / Math.max(1, FOCAL - s[2]))));
        selCircle.style.display = '';
        cellPos = [s[0], s[1], +selCircle.getAttribute('r')!];
      } else { selCircle.style.display = 'none'; cellPos = null; }
      tie();
    },
  });
  const { mk } = eng;

  // F4f-5 (author 2026-12-11): a soft line from the chosen neuron to the nearest point of the card's edge, redrawn on
  // every frame of the scene and on every move of the card. Stage pixels: the engine's SVG has the stage's size.
  let cardBox: [number, number, number, number] | null = null;
  const retie = () => { cardBox = null; tie(); };
  function tie() {
    if (!cellPos || card.hidden) { tether.classList.remove('on'); return; }
    if (!cardBox) { // measured once per card position: asking on every frame forces a layout in the middle of it
      const s = stage.getBoundingClientRect(), b = card.getBoundingClientRect();
      cardBox = [b.left - s.left, b.top - s.top, b.right - s.left, b.bottom - s.top];
    }
    const [l, t, r, btm] = cardBox;
    const [cx, cy, cr] = cellPos;
    const x1 = Math.max(l, Math.min(r, cx)), y1 = Math.max(t, Math.min(btm, cy)), d = Math.hypot(x1 - cx, y1 - cy);
    if (d <= cr) { tether.classList.remove('on'); return; } // the neuron is under the card, or touches it
    const x0 = cx + ((x1 - cx) / d) * cr, y0 = cy + ((y1 - cy) / d) * cr; // leave from the ring around the neuron
    // Leave the card perpendicular to the edge it touches; the curve bends towards the neuron.
    const side = x1 === l || x1 === r, k = 0.5;
    const c1 = side ? [x0 + (x1 - x0) * k, y0] : [x0, y0 + (y1 - y0) * k];
    const c2 = side ? [x1 - (x1 - x0) * k, y1] : [x1, y1 - (y1 - y0) * k];
    tPath.setAttribute('d', `M${f1(x0)} ${f1(y0)}C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(x1)} ${f1(y1)}`);
    tether.classList.add('on');
    stage.dataset.tether = `${f1(x0)} ${f1(y0)} ${f1(x1)} ${f1(y1)}`;
  }
  movable(card, stage, 'l3d-card', (t) => !t.closest('input, select, textarea'));
  new MutationObserver(retie).observe(card, { attributes: true, attributeFilter: ['style', 'hidden'] });
  const sizes = new ResizeObserver(retie);
  sizes.observe(card); sizes.observe(stage);
  // Paint order: far lines, lobes, folds | neurons | near lines, outline, selection.
  for (const side of ['b', 'n'] as const) for (const key of Object.keys(OP) as SetKey[]) for (let l = 0; l < LOBES.length; l++)
    paths[side + key + l] = mk('path', { class: `l3d-wire ${key}`, stroke: `var(--brain${l})`, opacity: OP[key][side === 'n' ? 1 : 0] }, side === 'n' ? eng.gFront : eng.gLinks);
  for (const l of OUTER) lobeEl[l] = mk('path', { class: 'l3d-lobe', fill: `var(--brain${l})`, stroke: `var(--brain${l})` }, eng.gLinks);
  foldEl = mk('path', { class: 'l3d-fold' }, eng.gLinks);
  edgeEl = mk('path', { class: 'l3d-edge' }, eng.gFront);
  const grad = mk('radialGradient', { id: 'l3d-sel-fill', cx: '38%', cy: '32%', r: '70%' }, eng.defs);
  mk('stop', { offset: 0, class: 'l3d-sel-stop1' }, grad);
  mk('stop', { offset: 1, class: 'l3d-sel-stop2' }, grad);
  selCircle = mk('circle', { class: 'l3d-sel', 'aria-hidden': 'true' }, eng.gFront);

  // ---- Neurons: places from the article order (oldest first), so a new article never moves the others (F4c-54b).
  const total = buttons.length, crowd = total > CROWD, scale = cellScale(total, brainCells.volume);
  const discs = [1, 2, 3].map((k) => mk('path', { class: 'l3d-disc', fill: `var(--cell${k})` }, eng.gLinks)); // crowd, while the view moves
  const cells = buttons.map((b) => {
    const n = Number(b.dataset.n), at = brainCells.points[n % brainCells.points.length] as V3, top = LEVEL_TOP[b.dataset.lv!] ?? 'var(--cell2)';
    const g = mk('g', { class: 'x-cube l3d-cell', 'aria-hidden': 'true', 'data-n': n, 'data-w': at.join(' ') }, eng.gCubes);
    g.style.setProperty('--top', top);
    b.addEventListener('focus', () => g.classList.add('kfocus'));
    b.addEventListener('blur', () => g.classList.remove('kfocus'));
    const hit = mk('circle', { class: 'l3d-hit' }, g), arms = [0, 1, 2].map((w) => mk('path', { class: `l3d-arm w${w}` }, g));
    return {
      g, b, n, at, id: b.dataset.url!.replace(/^\/p\/|\/$/g, ''), shape: growNeuron(at, n + 1, scale, !crowd) as Branch[], arms, hit,
      soma: mk('circle', { class: 'x-top' }, g), core: mk('circle', { class: 'l3d-core' }, g), disc: Number(top.match(/\d/)![0]) - 1, on: true, x: 0, y: 0, d: 0,
    };
  });
  stage.dataset.cubes = String(total);
  function cellsDraw(P: (p: P3) => [number, number, number]) {
    const z = eng.cam.zoom, light = crowd && viewMoving, mid = P([0, 0, 0])[2], dots = ['', '', ''];
    // In a crowd only the nearest cells keep their dendrites (half of them, ARMED at most, so 300 articles are as busy
    // as 180); the others are a body that fades with the depth.
    const depths = crowd && !light ? cells.map((c) => P(c.at)[2]).sort((a, b) => b - a) : [], reachD = depths[Math.min(total >> 1, ARMED)] ?? -Infinity;
    for (const c of cells) {
      const q = P(c.at), k = z * (FOCAL / Math.max(1, FOCAL - q[2])), rad = Math.max(crowd ? 3 : 4.5, SOMA * scale * k);
      c.x = q[0]; c.y = q[1]; c.d = q[2];
      if (light) { if (c.on) dots[c.disc] += `M${f1(q[0] - rad)} ${f1(q[1])}a${f1(rad)} ${f1(rad)} 0 1 0 ${f1(rad * 2)} 0a${f1(rad)} ${f1(rad)} 0 1 0 ${f1(-rad * 2)} 0`; continue; }
      const d = ['', '', ''], near = q[2] > reachD;
      if (near) for (const s of c.shape) for (let i = 0; i < s.p.length; i++) {
        const e = P([s.p[i][0] + c.at[0], s.p[i][1] + c.at[1], s.p[i][2] + c.at[2]]);
        d[s.w] += (i ? 'L' : 'M') + f1(e[0]) + ' ' + f1(e[1]);
      }
      const wide = Math.max(0.75, k) * Math.sqrt(scale);
      c.arms.forEach((el, i) => { el.setAttribute('d', d[i]); el.style.strokeWidth = f1([0.7, 1.4, 2.8][i] * wide); });
      for (const [el, rr] of [[c.soma, rad], [c.core, rad * 0.38], [c.hit, Math.max(rad * 1.3, Math.min(18, 28 * scale * k))]] as const) { el.setAttribute('cx', f1(q[0])); el.setAttribute('cy', f1(q[1])); el.setAttribute('r', f1(rr)); }
      if (crowd) c.g.style.setProperty('--far', String(Math.round(100 * (near ? Math.min(1, 0.75 + (q[2] - mid) / 300) : Math.max(0.25, 0.5 + (q[2] - mid) / 400))) / 100)); // depth: the far ones fade
      c.g.dataset.sx = f1(q[0]); c.g.dataset.sy = f1(q[1]);
    }
    discs.forEach((el, i) => el.setAttribute('d', dots[i]));
    eng.gCubes.style.display = light ? 'none' : '';
    if (light) return;
    [...cells].sort((a, b) => a.d - b.d).forEach((c, i) => { if (eng.gCubes.children[i] !== c.g) eng.gCubes.insertBefore(c.g, eng.gCubes.children[i] ?? null); });
  }
  /** The neuron nearest to a point of the stage, the near ones first when several overlap. */
  function cellAt(x: number, y: number) {
    let best = Infinity, hit: (typeof cells)[number] | null = null;
    for (const c of cells) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (!c.on || d > PICK) continue;
      const cost = d - c.d / 40;
      if (cost < best) { best = cost; hit = c; }
    }
    return hit;
  }

  // ---- View tween (selection): the page owns pan, rotation, tilt and zoom here; with Movimento off it jumps.
  let panAnim = 0;
  type ViewTo = Partial<Pick<ViewState, 'rot' | 'tiltOff' | 'zoom' | 'panX' | 'panY'>>;
  function viewTo(to: ViewTo) {
    cancelAnimationFrame(panAnim);
    const from = { rot: v.rot, tiltOff: v.tiltOff, zoom: v.zoom, panX: v.panX, panY: v.panY }, t0 = performance.now();
    const goal = { ...from, ...to };
    const at = (k: number) => { for (const key of Object.keys(goal) as (keyof typeof goal)[]) v[key] = from[key] + (goal[key] - from[key]) * k; follow(); };
    if (!moving()) return at(1);
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / PAN_MS);
      at(ease(t));
      if (t < 1) panAnim = requestAnimationFrame(tick);
    };
    panAnim = requestAnimationFrame(tick);
  }
  function camData() {
    stage.dataset.zoom = v.zoom.toFixed(3);
    stage.dataset.az = String(+(AZ + v.rot).toFixed(2));
    stage.dataset.tilt = tiltOf().toFixed(2);
    stage.dataset.pan = v.panX.toFixed(1) + ' ' + v.panY.toFixed(1);
  }
  function follow() { moved(); eng.jump(camTarget()); camData(); }

  // ---- Selection and card.
  type C = (typeof cells)[number];
  let selected: C | null = null, panBefore: [number, number, number] | null = null;
  const narrow = matchMedia('(max-width: 40rem)');
  const fill = (d: DOMStringMap) => {
    const q = (k: string) => card.querySelector<HTMLElement>(`[data-f="${k}"]`)!;
    q('group').textContent = d.group!; q('level').textContent = d.level!; q('min').textContent = d.min!;
    const t = q('date') as HTMLTimeElement; t.textContent = d.date!; t.dateTime = d.iso!;
    const a = q('link') as HTMLAnchorElement; a.textContent = d.title!; a.href = d.url!;
    q('desc').textContent = d.desc!;
    (q('read') as HTMLAnchorElement).href = d.url!;
    card.style.setProperty('--lvc', LEVEL_TOP[d.lv!] ?? 'var(--cell2)');
  };
  function select(c: C | null) {
    selected = c;
    for (const o of cells) { o.b.setAttribute('aria-pressed', String(o === c)); o.g.classList.toggle('hot', o === c); }
    card.hidden = !c;
    stage.classList.toggle('carded', !!c);
    if (!c) { if (panBefore) viewTo({ panX: panBefore[0], panY: panBefore[1], zoom: panBefore[2] }); panBefore = null; return; }
    fill(c.b.dataset); cardBox = null;
    if (!panBefore) panBefore = [v.panX, v.panY, v.zoom];
    // F4e-5 (author 2026-12-08): the sphere stays in the middle of the part of the stage the card leaves free and stays
    // whole; rotation and tilt turn the chosen neuron towards the reader (depth is largest where the view direction
    // (sin az·sin t, cos az·sin t, cos t) points at the neuron, so az = atan2(x, y) and t = acos(z / r), clamped).
    const { w, h, k } = fit(), cr = card.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const free = narrow.matches ? { x: w / 2, y: (cr.top - sr.top) / 2 } : { x: (cr.left - sr.left) / 2, y: h / 2 };
    const [x, y, z] = c.at, r = Math.hypot(x, y, z) || 1;
    const az = (Math.atan2(x, y) * 180) / Math.PI, tilt = (Math.acos(Math.max(-1, Math.min(1, z / r))) * 180) / Math.PI;
    let rot = az - AZ;
    rot = v.rot + ((((rot - v.rot) % 360) + 540) % 360) - 180; // the shorter way round
    const tiltOff = Math.min(TMAX, Math.max(TMIN, tilt)) - TILT;
    const zoomFit = (0.46 * Math.min(2 * free.x, 2 * free.y)) / ((REACH + 10) * k);
    viewTo({ rot, tiltOff, zoom: Math.min(v.zoom, zoomFit), panX: free.x - w / 2, panY: free.y - h / 2 });
  }
  // ---- Search (F4-S, leggiSearch.ts): articles that do not match fade and leave the Tab order; a chosen one closes.
  document.addEventListener('l:filter', (ev) => {
    const { ids } = (ev as CustomEvent<FilterDetail>).detail;
    for (const c of cells) {
      const on = c.on = ids.has(c.id);
      c.b.hidden = !on;
      c.g.classList.toggle('off', !on);
    }
    if (selected && !ids.has(selected.id)) select(null);
    stage.dataset.shown = String(ids.size);
  });
  svg.addEventListener('click', (ev) => {
    if (input.gestured()) return;
    const r = stage.getBoundingClientRect(), c = cellAt(ev.clientX - r.left, ev.clientY - r.top);
    if (c) select(selected === c ? null : c);
  });
  for (const c of cells) c.b.addEventListener('click', () => select(selected === c ? null : c));
  card.querySelector('.l3d-close')!.addEventListener('click', () => { const c = selected; select(null); c?.b.focus(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && selected) { const c = selected; select(null); c.b.focus(); } });

  const input = attachViewInput({
    stage, svg, pad, v, lim: { zmin: ZMIN, zmax: ZMAX, tmin: TMIN, tmax: TMAX },
    centre: () => { const r = stage.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    follow, step: () => { moved(); eng.fly(camTarget(), false); camData(); },
    touch: 'one', wheel: 'always', wheelIgnore: '.x3d-pad, .l3d-card', keys: stage,
  });

  // ---- Brain lines (LEGGI3): same-origin asset, built offline (scripts/brain/build_brain.py).
  fetch('/brain/cervello.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((buf) => {
    brain = parseBrain(buf);
    const n = brain.v.length / 3;
    sx = new Float32Array(n); sy = new Float32Array(n); sd = new Float32Array(n);
    coarseIds = Uint16Array.from(new Set(brain.coarse));
    const nh = brain.hull.v.length / 3, nf = brain.sulci.v.length / 3;
    hx = new Float32Array(nh); hy = new Float32Array(nh); hd = new Float32Array(nh); fx = new Float32Array(nf); fy = new Float32Array(nf);
    lobeOf = Uint8Array.from(brain.reg, (r) => brain!.regions[r].lobe);
    stage.dataset.brain = String(brain.regions.length);
    eng.draw();
  }).catch(() => { stage.dataset.brain = 'error'; }); // the neurons, card and list keep working without the lines

  // D2 (author 2026-12-28, «D2 si»): with a mouse, the name of the region under the pointer: the nearest vertex of the
  // near half within 14 px. Decorative: hidden from assistive technologies, never on touch.
  const tip = stage.querySelector<HTMLElement>('.l3d-tip')!;
  stage.addEventListener('pointermove', (ev) => {
    if (!brain || ev.pointerType !== 'mouse' || ev.buttons || (ev.target as Element).closest('.x-cube, .l3d-card, .x3d-pad')) { tip.hidden = true; return; }
    const r = stage.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, cd = sd.length ? centreDepth() : 0;
    let best = 196, bi = -1;
    for (let i = 0; i < sx.length; i++) {
      if (sd[i] < cd) continue;
      const dx = sx[i] - x, dy = sy[i] - y, d = dx * dx + dy * dy;
      if (d < best) { best = d; bi = i; }
    }
    if (bi < 0) { tip.hidden = true; return; }
    const reg = brain.regions[brain.reg[bi]];
    tip.firstChild!.textContent = itName(reg.en);
    tip.lastChild!.textContent = LOBES[reg.lobe];
    tip.hidden = false;
    tip.style.left = `${f1(Math.min(x + 14, r.width - tip.offsetWidth - 4))}px`;
    tip.style.top = `${f1(Math.min(y + 14, r.height - tip.offsetHeight - 4))}px`;
  });
  stage.addEventListener('pointerleave', () => { tip.hidden = true; });
  stage.addEventListener('pointerdown', () => { tip.hidden = true; });
  function centreDepth() { // depth of the brain's centre with the current camera (the projector's formula)
    const c = eng.cam, a = (c.az * Math.PI) / 180, t = (c.tilt * Math.PI) / 180;
    return (-c.fx * Math.sin(a) - c.fy * Math.cos(a)) * Math.sin(t) - c.fz * Math.cos(t);
  }

  new ResizeObserver(() => { box = null; eng.jump(camTarget()); }).observe(stage);
  listMode(false);
  camData();
  eng.jump(camTarget());
}
