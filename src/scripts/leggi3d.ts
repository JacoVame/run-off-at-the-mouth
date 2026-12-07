// Leggi sphere (spec F4c, second revision, F4c-54; sheet D chosen by the author on 2026-12-07): one cube per article
// inside a faint wireframe sphere with a weak frosted-glass look, drawn by the shared engine (no floor). Choosing a
// cube wraps it in a faint translucent sphere and pans the scene to bring it into the free part of the stage (pan
// only, the zoom stays); a 2D card opens over part of the scene. The server's list stays in the DOM: it is the page
// without JS and the «Elenco» view. Gestures, view pad and keys come from gestures3d.ts (this page fits the viewport,
// so one finger and the wheel belong to the scene, as on Esplora).
import { ballPoints } from '../lib/sphere';
import type { FilterDetail } from './leggiSearch';
import type { Camera } from '../lib/graph/stage';
import { createEngine, type P3 } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';

const RW = 200; // sphere radius, world units
const SIDE = 26; // cube side
const ZMIN = 0.55, ZMAX = 2.8, TMIN = 25, TMAX = 75;
const TILT = 62, AZ = 30, FOCAL = 2600;
const PAN_MS = 700;
const LEVEL_TOP: Record<string, string> = { 'per-chiunque': 'var(--face1)', tecnico: 'var(--face2)', scavare: 'var(--face3)' };
const MERIDIANS = 12, PARALLELS = 7, SEG = 48;

const app = document.querySelector<HTMLElement>('[data-l3d]');
if (app && matchMedia('(min-width: 20em) and (min-height: 26em)').matches) init(app);

function init(app: HTMLElement) {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // one live query, read per frame
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const stage = app.querySelector<HTMLElement>('.l3d-stage')!;
  const svg = stage.querySelector<SVGSVGElement>('.l3d-svg')!;
  const glass = stage.querySelector<HTMLElement>('.l3d-glass')!;
  const pad = stage.querySelector<HTMLElement>('.x3d-pad');
  const card = stage.querySelector<HTMLElement>('.l3d-card')!;
  const modeBtn = document.querySelector<HTMLButtonElement>('[data-l3d-mode]')!;
  const buttons = [...stage.querySelectorAll<HTMLButtonElement>('.l-cube')];

  // ---- View mode: sphere (default with JS) or the server's list.
  function listMode(on: boolean) {
    root.classList.toggle('l3d', !on);
    app.hidden = on;
    modeBtn.setAttribute('aria-pressed', String(on));
    modeBtn.textContent = on ? 'Sfera' : 'Elenco';
    if (!on) { box = null; eng.draw(); }
  }
  modeBtn.hidden = false;
  modeBtn.addEventListener('click', () => listMode(modeBtn.getAttribute('aria-pressed') !== 'true'));

  // ---- Scene.
  const v: ViewState = { rot: 0, tiltOff: 0, zoom: 1, panX: 0, panY: 0 };
  let box: { w: number; h: number } | null = null;
  const fit = () => {
    if (!box) { const r = stage.getBoundingClientRect(); box = { w: r.width, h: r.height }; }
    return { ...box, k: (Math.min(box.w, box.h) * 0.42) / RW };
  };
  const tiltOf = () => Math.min(TMAX, Math.max(TMIN, TILT + v.tiltOff));
  const camTarget = (): Camera => ({ az: AZ + v.rot, tilt: tiltOf(), zoom: fit().k * v.zoom, fx: 0, fy: 0, fz: 0, focal: FOCAL });

  // Wireframe: meridians and parallels, world points computed once; each frame splits the segments into the far half
  // (drawn behind the cubes) and the near half (in front), by depth against the centre.
  const wires: P3[][] = [];
  for (let m = 0; m < MERIDIANS; m++) {
    const a = (m / MERIDIANS) * Math.PI, pts: P3[] = [];
    for (let k = 0; k <= SEG; k++) { const t = (k / SEG) * 2 * Math.PI; pts.push([RW * Math.cos(t) * Math.cos(a), RW * Math.cos(t) * Math.sin(a), RW * Math.sin(t)]); }
    wires.push(pts);
  }
  for (let p = 1; p <= PARALLELS; p++) {
    const la = -Math.PI / 2 + (p / (PARALLELS + 1)) * Math.PI, r = RW * Math.cos(la), z = RW * Math.sin(la), pts: P3[] = [];
    for (let k = 0; k <= SEG; k++) { const t = (k / SEG) * 2 * Math.PI; pts.push([r * Math.cos(t), r * Math.sin(t), z]); }
    wires.push(pts);
  }
  let backPath: SVGPathElement, nearPath: SVGPathElement, selCircle: SVGCircleElement;
  const f1 = (n: number) => n.toFixed(1);
  function wireDraw(P: (p: P3) => [number, number, number], near: boolean) {
    const c = P([0, 0, 0]);
    let d = '';
    for (const pts of wires) {
      let open = false, prev: [number, number, number] | null = null;
      for (const p of pts) {
        const q = P(p), isNear = q[2] > c[2];
        if (prev && isNear === near) { d += (open ? 'L' : 'M' + f1(prev[0]) + ' ' + f1(prev[1]) + 'L') + f1(q[0]) + ' ' + f1(q[1]); open = true; }
        else open = false;
        prev = q;
      }
    }
    return d;
  }

  const eng = createEngine(svg, {
    moving, floor: false,
    view: () => { const { w, h } = fit(); return { vw: w, vh: h, ox: w / 2 + v.panX, oy: h / 2 + v.panY }; },
    overlay: (P) => { backPath.setAttribute('d', wireDraw(P, false)); },
    front: (P) => {
      nearPath.setAttribute('d', wireDraw(P, true));
      // Glass disc on the sphere's outline: the projected centre, and the radius of the silhouette under perspective.
      const c = P([0, 0, 0]), z = eng.cam.zoom, dist = FOCAL, r = (RW * z * dist) / Math.sqrt(Math.max(1, dist * dist - RW * RW));
      glass.style.cssText = `left:${f1(c[0] - r)}px;top:${f1(c[1] - r)}px;width:${f1(2 * r)}px;height:${f1(2 * r)}px`;
      stage.dataset.sphere = `${f1(c[0])} ${f1(c[1])} ${f1(r)}`;
      if (selected) {
        const s = P([selected.at!.x, selected.at!.y, selected.at!.z + SIDE / 2]);
        selCircle.setAttribute('cx', f1(s[0])); selCircle.setAttribute('cy', f1(s[1]));
        selCircle.setAttribute('r', f1(SIDE * 1.15 * z * (FOCAL / Math.max(1, FOCAL - s[2]))));
        selCircle.style.display = '';
      } else selCircle.style.display = 'none';
    },
  });
  const { mk } = eng;
  backPath = mk('path', { class: 'l3d-wire back' }, eng.gLinks);
  nearPath = mk('path', { class: 'l3d-wire near' }, eng.gFront);
  const grad = mk('radialGradient', { id: 'l3d-sel-fill', cx: '38%', cy: '32%', r: '70%' }, eng.defs);
  mk('stop', { offset: 0, class: 'l3d-sel-stop1' }, grad);
  mk('stop', { offset: 1, class: 'l3d-sel-stop2' }, grad);
  selCircle = mk('circle', { class: 'l3d-sel', 'aria-hidden': 'true' }, eng.gFront);

  // ---- Cubes: positions from the article order (oldest first), so a new article never moves the others (F4c-54b).
  const { pts } = ballPoints(buttons.length);
  const cubes = buttons.map((b) => {
    const n = Number(b.dataset.n), p = pts[n];
    const g = mk('g', { class: 'x-cube', 'aria-hidden': 'true', 'data-n': n, 'data-w': p.map((x) => x.toFixed(4)).join(' ') }, eng.gCubes);
    g.style.setProperty('--top', LEVEL_TOP[b.dataset.lv!] ?? 'var(--face2)');
    b.addEventListener('focus', () => g.classList.add('kfocus'));
    b.addEventListener('blur', () => g.classList.remove('kfocus'));
    const c = eng.addCube(g, [0, 0], false, { x: p[0] * RW, y: p[1] * RW, z: p[2] * RW - SIDE / 2, s: SIDE });
    c.h = c.to = SIDE;
    return Object.assign(c, { b, n, id: b.dataset.url!.replace(/^\/p\/|\/$/g, '') });
  });
  stage.dataset.cubes = String(cubes.length);

  // ---- Pan tween (selection): the page owns the pan; with Movimento off it jumps.
  let panAnim = 0;
  function panTo(x: number, y: number) {
    cancelAnimationFrame(panAnim);
    const x0 = v.panX, y0 = v.panY, t0 = performance.now();
    const done = () => { v.panX = x; v.panY = y; follow(); };
    if (!moving()) return done();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / PAN_MS), k = ease(t);
      v.panX = x0 + (x - x0) * k; v.panY = y0 + (y - y0) * k; follow();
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
  function follow() { eng.jump(camTarget()); camData(); }

  // ---- Selection and card.
  type C = (typeof cubes)[number];
  let selected: C | null = null, panBefore: [number, number] | null = null;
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
    if (!c) { if (panBefore) panTo(...panBefore); panBefore = null; return; }
    fill(c.b.dataset);
    if (!panBefore) panBefore = [v.panX, v.panY];
    // Bring the cube to the middle of the part of the stage the card leaves free.
    const { w, h } = fit(), cr = card.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const free = narrow.matches ? { x: w / 2, y: (cr.top - sr.top) / 2 } : { x: (cr.left - sr.left) / 2, y: h / 2 };
    const cx = Number(c.g.dataset.sx), cy = Number(c.g.dataset.sy);
    panTo(v.panX + free.x - cx, v.panY + free.y - cy);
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
    follow, step: () => { eng.fly(camTarget(), false); camData(); },
    touch: 'one', wheel: 'always', wheelIgnore: '.x3d-pad, .l3d-card', keys: stage,
  });

  new ResizeObserver(() => { box = null; eng.jump(camTarget()); }).observe(stage);
  listMode(false);
  camData();
  eng.jump(camTarget());
}
