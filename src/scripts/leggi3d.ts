// Leggi brain (spec LEGGI3, author 2026-12-28; before it the sphere of F4c-54): one cube per article inside a human
// brain in wireframe (BodyParts3D, CC BY 4.0), its regions outlined and coloured by lobe, drawn by the shared engine
// (no floor). The frosted glass of the sphere is gone (D3). Choosing a
// cube wraps it in a faint translucent sphere, turns the sphere (rotation and tilt) to bring the cube towards the
// reader and keeps the whole sphere in the middle of the free part of the stage (F4e-5); a 2D card opens over part of
// the scene. The server's list stays in the DOM: it is the page
// without JS and the «Elenco» view. Gestures, view pad and keys come from gestures3d.ts (this page fits the viewport,
// so one finger and the wheel belong to the scene, as on Esplora).
import { itName, LOBES, parseBrain, pickCubes, type Brain, type V3 } from '../lib/brain';
import brainCubes from '../data/brain-cubes.json';
import type { FilterDetail } from './leggiSearch';
import type { Camera } from '../lib/graph/stage';
import { createEngine, type P3 } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { movable } from './movable';

const RW = 200; // the brain's largest half-extent, world units (the sphere's radius before LEGGI3)
const SIDE = 26; // cube side
const ZMIN = 0.55, ZMAX = 2.8, TMIN = 25, TMAX = 75;
const TILT = 62, AZ = 30, FOCAL = 2600;
const PAN_MS = 700;
const LEVEL_TOP: Record<string, string> = { 'per-chiunque': 'var(--face1)', tecnico: 'var(--face2)', scavare: 'var(--face3)' };
// LEGGI3: radius = the brain's largest half-extent (world units); REACH = its bounding sphere, used where the whole
// shape must stay in view (F4e-5, F4f-6). Opacities: far half / near half of the lines; the wire is faint.
const REACH = brainCubes.reach;
const OP = { wire: [0.07, 0.17], fine: [0.32, 0.78], coarse: [0.32, 0.78] } as const;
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
    return { ...box, k: (Math.min(box.w, box.h) * 0.42) / REACH };
  };
  const tiltOf = () => Math.min(TMAX, Math.max(TMIN, TILT + v.tiltOff));
  const camTarget = (): Camera => ({ az: AZ + v.rot, tilt: tiltOf(), zoom: fit().k * v.zoom, fx: 0, fy: 0, fz: 0, focal: FOCAL });

  // Brain lines (LEGGI3): fetched once; until they arrive the cubes are drawn alone. One <path> per set, side and lobe,
  // far half behind the cubes (gLinks), near half in front (gFront), split by depth against the centre as the sphere's
  // wireframe was. While the view moves only the coarse borders are drawn; at rest the wire and the fine borders.
  type SetKey = keyof typeof OP;
  let brain: Brain | null = null, sx = new Float32Array(0), sy = new Float32Array(0), sd = new Float32Array(0), lobeOf = new Uint8Array(0);
  const paths: Record<string, SVGPathElement> = {};
  let viewMoving = false, restT = 0, lastDetail = '';
  const moved = () => { viewMoving = true; clearTimeout(restT); restT = window.setTimeout(() => { viewMoving = false; eng.draw(); }, REST_MS); };
  let selCircle: SVGCircleElement;
  let cubeAt: [number, number, number] | null = null; // F4f-5: the chosen cube on screen (x, y, ring radius), stage px
  const f1 = (n: number) => n.toFixed(1);
  /** Project every brain vertex into sx, sy, sd (the engine's projector, inlined into typed arrays). */
  function project(c: Camera, ox: number, oy: number) {
    const v = brain!.v, a = (c.az * Math.PI) / 180, t = (c.tilt * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
    for (let i = 0, j = 0; j < v.length; i++, j += 3) {
      const x = v[j] - c.fx, y = v[j + 1] - c.fy, z = v[j + 2] - c.fz, x1 = x * ca - y * sa, y1 = x * sa + y * ca, d = y1 * st + z * ct;
      const k = (c.focal / Math.max(1, c.focal - d)) * c.zoom;
      sx[i] = ox + x1 * k; sy[i] = oy + (y1 * ct - z * st) * k; sd[i] = d;
    }
  }
  function brainDraw(near: boolean, P: (p: P3) => [number, number, number]) {
    if (!brain) return;
    const detail = viewMoving ? 'coarse' : 'full';
    if (!near) { const { ox, oy } = view(); project(eng.cam, ox, oy); }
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
    overlay: (P, _d, flying) => { if (flying) moved(); brainDraw(false, P); },
    front: (P) => {
      brainDraw(true, P);
      // The brain's bounding sphere on screen: the projected centre, and the silhouette radius under perspective
      // (F4e-5, F4f-6 keep the whole brain in view; the attribute name is the sphere's, kept for those tests).
      const c = P([0, 0, 0]), z = eng.cam.zoom, dist = FOCAL, r = (REACH * z * dist) / Math.sqrt(Math.max(1, dist * dist - REACH * REACH));
      stage.dataset.sphere = `${f1(c[0])} ${f1(c[1])} ${f1(r)}`;
      if (selected) {
        const s = P([selected.at!.x, selected.at!.y, selected.at!.z + SIDE / 2]);
        selCircle.setAttribute('cx', f1(s[0])); selCircle.setAttribute('cy', f1(s[1]));
        selCircle.setAttribute('r', f1(SIDE * 1.15 * z * (FOCAL / Math.max(1, FOCAL - s[2]))));
        selCircle.style.display = '';
        cubeAt = [s[0], s[1], +selCircle.getAttribute('r')!];
      } else { selCircle.style.display = 'none'; cubeAt = null; }
      tie();
    },
  });
  const { mk } = eng;

  // F4f-5 (author 2026-12-11): a soft line from the chosen cube to the nearest point of the card's edge, redrawn on
  // every frame of the scene and on every move of the card. Stage pixels: the engine's SVG has the stage's size.
  function tie() {
    if (!cubeAt || card.hidden) { tether.classList.remove('on'); return; }
    const s = stage.getBoundingClientRect(), b = card.getBoundingClientRect();
    const l = b.left - s.left, t = b.top - s.top, r = l + b.width, btm = t + b.height;
    const [cx, cy, cr] = cubeAt;
    const x1 = Math.max(l, Math.min(r, cx)), y1 = Math.max(t, Math.min(btm, cy)), d = Math.hypot(x1 - cx, y1 - cy);
    if (d <= cr) { tether.classList.remove('on'); return; } // the cube is under the card, or touches it
    const x0 = cx + ((x1 - cx) / d) * cr, y0 = cy + ((y1 - cy) / d) * cr; // leave from the ring around the cube
    // Leave the card perpendicular to the edge it touches; the curve bends towards the cube.
    const side = x1 === l || x1 === r, k = 0.5;
    const c1 = side ? [x0 + (x1 - x0) * k, y0] : [x0, y0 + (y1 - y0) * k];
    const c2 = side ? [x1 - (x1 - x0) * k, y1] : [x1, y1 - (y1 - y0) * k];
    tPath.setAttribute('d', `M${f1(x0)} ${f1(y0)}C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(x1)} ${f1(y1)}`);
    tether.classList.add('on');
    stage.dataset.tether = `${f1(x0)} ${f1(y0)} ${f1(x1)} ${f1(y1)}`;
  }
  movable(card, stage, 'l3d-card', (t) => !t.closest('input, select, textarea'));
  new MutationObserver(tie).observe(card, { attributes: true, attributeFilter: ['style', 'hidden'] });
  for (const side of ['b', 'n'] as const) for (const key of Object.keys(OP) as SetKey[]) for (let l = 0; l < LOBES.length; l++)
    paths[side + key + l] = mk('path', { class: `l3d-wire ${key}`, stroke: `var(--brain${l})`, opacity: OP[key][side === 'n' ? 1 : 0] }, side === 'n' ? eng.gFront : eng.gLinks);
  const grad = mk('radialGradient', { id: 'l3d-sel-fill', cx: '38%', cy: '32%', r: '70%' }, eng.defs);
  mk('stop', { offset: 0, class: 'l3d-sel-stop1' }, grad);
  mk('stop', { offset: 1, class: 'l3d-sel-stop2' }, grad);
  selCircle = mk('circle', { class: 'l3d-sel', 'aria-hidden': 'true' }, eng.gFront);

  // ---- Cubes: positions from the article order (oldest first), so a new article never moves the others (F4c-54b).
  const { pts } = pickCubes(brainCubes.points as V3[], buttons.length, 0.62 * RW);
  const cubes = buttons.map((b) => {
    const n = Number(b.dataset.n), p = pts[n];
    const g = mk('g', { class: 'x-cube', 'aria-hidden': 'true', 'data-n': n, 'data-w': p.map((x) => x.toFixed(1)).join(' ') }, eng.gCubes);
    g.style.setProperty('--top', LEVEL_TOP[b.dataset.lv!] ?? 'var(--face2)');
    b.addEventListener('focus', () => g.classList.add('kfocus'));
    b.addEventListener('blur', () => g.classList.remove('kfocus'));
    const c = eng.addCube(g, [0, 0], false, { x: p[0], y: p[1], z: p[2] - SIDE / 2, s: SIDE });
    c.h = c.to = SIDE;
    return Object.assign(c, { b, n, id: b.dataset.url!.replace(/^\/p\/|\/$/g, '') });
  });
  stage.dataset.cubes = String(cubes.length);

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
  type C = (typeof cubes)[number];
  let selected: C | null = null, panBefore: [number, number, number] | null = null;
  const narrow = matchMedia('(max-width: 40rem)');
  const fill = (d: DOMStringMap) => {
    const q = (k: string) => card.querySelector<HTMLElement>(`[data-f="${k}"]`)!;
    q('group').textContent = d.group!; q('level').textContent = d.level!; q('min').textContent = d.min!;
    const t = q('date') as HTMLTimeElement; t.textContent = d.date!; t.dateTime = d.iso!;
    const a = q('link') as HTMLAnchorElement; a.textContent = d.title!; a.href = d.url!;
    q('desc').textContent = d.desc!;
    (q('read') as HTMLAnchorElement).href = d.url!;
    card.style.setProperty('--lvc', LEVEL_TOP[d.lv!] ?? 'var(--face2)');
  };
  function select(c: C | null) {
    selected = c;
    for (const o of cubes) { o.b.setAttribute('aria-pressed', String(o === c)); o.g.classList.toggle('hot', o === c); }
    card.hidden = !c;
    stage.classList.toggle('carded', !!c);
    if (!c) { if (panBefore) viewTo({ panX: panBefore[0], panY: panBefore[1], zoom: panBefore[2] }); panBefore = null; return; }
    fill(c.b.dataset);
    if (!panBefore) panBefore = [v.panX, v.panY, v.zoom];
    // F4e-5 (author 2026-12-08): the sphere stays in the middle of the part of the stage the card leaves free and stays
    // whole; rotation and tilt turn the chosen cube towards the reader (depth is largest where the view direction
    // (sin az·sin t, cos az·sin t, cos t) points at the cube, so az = atan2(x, y) and t = acos(z / r), clamped).
    const { w, h, k } = fit(), cr = card.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const free = narrow.matches ? { x: w / 2, y: (cr.top - sr.top) / 2 } : { x: (cr.left - sr.left) / 2, y: h / 2 };
    const at = c.at!, z = at.z + SIDE / 2, r = Math.hypot(at.x, at.y, z) || 1;
    const az = (Math.atan2(at.x, at.y) * 180) / Math.PI, tilt = (Math.acos(Math.max(-1, Math.min(1, z / r))) * 180) / Math.PI;
    let rot = az - AZ;
    rot = v.rot + ((((rot - v.rot) % 360) + 540) % 360) - 180; // the shorter way round
    const tiltOff = Math.min(TMAX, Math.max(TMIN, tilt)) - TILT;
    const zoomFit = (0.46 * Math.min(2 * free.x, 2 * free.y)) / ((REACH + SIDE) * k);
    viewTo({ rot, tiltOff, zoom: Math.min(v.zoom, zoomFit), panX: free.x - w / 2, panY: free.y - h / 2 });
  }
  // ---- Search (F4-S, leggiSearch.ts): articles that do not match fade and leave the Tab order; a chosen one closes.
  document.addEventListener('l:filter', (ev) => {
    const { ids } = (ev as CustomEvent<FilterDetail>).detail;
    for (const c of cubes) {
      const on = ids.has(c.id);
      c.b.hidden = !on;
      c.g.classList.toggle('off', !on);
    }
    if (selected && !ids.has(selected.id)) select(null);
    stage.dataset.shown = String(ids.size);
  });
  for (const c of cubes) {
    c.g.addEventListener('click', () => { if (!input.gestured()) select(selected === c ? null : c); });
    c.b.addEventListener('click', () => select(selected === c ? null : c));
  }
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
    lobeOf = Uint8Array.from(brain.reg, (r) => brain!.regions[r].lobe);
    stage.dataset.brain = String(brain.regions.length);
    eng.draw();
  }).catch(() => { stage.dataset.brain = 'error'; }); // the cubes, card and list keep working without the lines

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
