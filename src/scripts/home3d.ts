// Home 3D scene on the shared engine (spec F4c, second revision, F4c-51): the same relief floor, light and cubes as
// Esplora; one cube per published article on the slots of the 7 x 7 lattice (centre first, spiral outwards), top
// colour = level; the free slots stay as ghost cubes (watermark, never interactive, hidden from assistive tech); no
// links. Choosing a cube flies the camera to it, raises the columns to their reading time and swaps the card.
// Gestures, view pad and keys come from gestures3d.ts; on this page one finger and the wheel stay with the page,
// which scrolls (author 2026-12-07). Without JS the server-rendered CSS scene stays as decoration and the «Tutti i
// cubi» list carries the content.
import { CELL, SPAN, relief, type Camera } from '../lib/graph/stage';
import { columnHeight } from '../lib/scene';
import { createEngine, ISO, type Project } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';

const ZMIN = 0.55, ZMAX = 2.8, TMIN = 25, TMAX = 75;
/** At rest every column is a cube (its height = its side on the floor quad); ghosts are low watermark tiles. */
const REST_H = CELL - 4, GHOST_H = 10, GHOST_ART_H = 3;
/** Reading-time columns, scaled from the CSS scene's 42 px cube to this one. */
const minutesH = (min: number) => (columnHeight(min) * REST_H) / 42;
/** Camera azimuth offsets per article, so each article has its own view (as in the CSS scene). */
const OFFS = [-16, 14, -28, 22, -6, 30, -20, 8, -32, 18];
const LEVEL_TOP: Record<string, string> = { 'per-chiunque': 'var(--face1)', tecnico: 'var(--face2)', scavare: 'var(--face3)' };
/** Slow drift of the camera around a chosen article (± degrees, period ms), as the CSS scene's. */
const DRIFT = 2.5, DRIFT_MS = 18000;

const scene = document.querySelector<HTMLElement>('[data-scene]');
const card = document.querySelector<HTMLElement>('[data-feature]');
if (scene && card) init(scene, card);

function init(scene: HTMLElement, card: HTMLElement) {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // one live query, read per frame
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const stage = scene.querySelector<HTMLElement>('.x3d-stage')!;
  const svg = stage.querySelector<SVGSVGElement>('.x3d-svg')!;
  const pad = stage.querySelector<HTMLElement>('.x3d-pad');
  const legend = document.querySelector<HTMLElement>('[data-scene-legend]')!;
  const reset = legend.querySelector<HTMLButtonElement>('[data-scene-reset]')!;
  const isoText = legend.querySelector<HTMLElement>('[data-iso-text]')!;
  const artText = legend.querySelector<HTMLElement>('[data-art-text]')!;
  const body = card.querySelector<HTMLElement>('.feature-body')!;

  // The server-rendered CSS scene is the no-JS picture; its buttons carry the data. From here on the engine draws.
  const src = [...scene.querySelectorAll<HTMLButtonElement>('.cam .cube')];
  const ghostCells = [...scene.querySelectorAll<HTMLElement>('.cam .gh')].map((g) => [Number(g.dataset.x), Number(g.dataset.y)] as [number, number]);
  scene.classList.add('engine');
  scene.removeAttribute('aria-hidden');
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', 'Gli articoli come cubi: scegline uno. Due dita o i comandi della vista muovono la scena.');
  legend.hidden = false;

  const v: ViewState = { rot: 0, tiltOff: 0, zoom: 1, panX: 0, panY: 0 };
  let box: { w: number; h: number } | null = null;
  const fit = () => {
    if (!box) { const r = stage.getBoundingClientRect(); box = { w: r.width, h: r.height }; }
    return { ...box, k: Math.min(box.w / (SPAN * 1.45), box.h / (SPAN * 0.98)) };
  };
  // The camera is fitted again too: the stage narrows when the page's fonts arrive, or when a phone is turned, and a redraw
  // alone kept the scale of the old size (RV31A finding: about one load in five, and two of the three visual references).
  new ResizeObserver(() => { box = null; tipW = 0; eng.jump(camTarget()); eng.draw(); }).observe(stage);

  const eng = createEngine(svg, {
    moving,
    view: () => { const { w, h } = fit(); return { vw: w, vh: h, ox: w / 2 + v.panX, oy: h / 2 + v.panY }; },
    front: (P) => placeTip(P),
  });
  // RV31A-1: the title of the chosen cube, over its top face, on every frame (the camera flies and drifts). It stays
  // whole inside the stage: past an edge it stops at the edge, and with no room above it goes under the top face.
  const tip = stage.querySelector<HTMLAnchorElement>('[data-h-tip]')!;
  let tipW = 0, tipH = 0, tipAt = '';
  function placeTip(P: Project) {
    if (!selected || tip.hidden) return;
    if (!tipW) { tipW = tip.offsetWidth; tipH = tip.offsetHeight; }
    const [cx, cy] = selected.cell, x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL, q = P([x, y, relief(x, y) + selected.h]), { w, h } = fit();
    const lift = (CELL / 2) * eng.cam.zoom * 0.7 + 10; // clear of the top face
    const left = Math.max(6, Math.min(w - tipW - 6, q[0] - tipW / 2)), over = q[1] - lift - tipH;
    const top = Math.max(6, Math.min(h - tipH - 6, over >= 6 ? over : q[1] + lift));
    const at = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    if (at !== tipAt) { tip.style.transform = at; tipAt = at; }
  }
  const { mk, gCubes } = eng;

  // The engine paints cubes far to near by reordering them in the SVG, so the painted cubes cannot carry focus: the Tab
  // order would follow the camera. The server's buttons carry name, state and focus, in a stable order (newest first),
  // visually hidden in the stage; a painted cube answers the pointer and shows the focus of its button.
  const keys = document.createElement('div');
  keys.className = 'h-keys sr-only';
  stage.append(keys);
  const ghosts = eng.addTiles(ghostCells, 'x-ghost', GHOST_H);
  const cubes = src.map((b) => {
    const d = b.dataset;
    keys.append(b);
    b.removeAttribute('tabindex');
    b.classList.add('h-cube');
    const g = mk('g', { class: 'x-cube', 'aria-hidden': 'true', 'data-n': d.n! }, gCubes);
    g.style.setProperty('--top', LEVEL_TOP[d.lv!] ?? 'var(--face2)');
    g.style.setProperty('--rb', b.style.getPropertyValue('--rb'));
    b.addEventListener('focus', () => g.classList.add('kfocus'));
    b.addEventListener('blur', () => g.classList.remove('kfocus'));
    return Object.assign(eng.addCube(g, [Number(d.x), Number(d.y)]), { b, n: Number(d.n), min: Number(d.min) });
  });
  cubes.forEach((c) => { c.to = c.h = REST_H; });

  let selected: (typeof cubes)[number] | null = null;
  const tiltOf = (base: number) => Math.min(TMAX, Math.max(TMIN, base + v.tiltOff));
  let drift = 0;
  // The camera looks at a chosen article from the side away from the others, so the taller columns around it never
  // hide it: the camera sits in direction (sin az, cos az) on the floor (projector in stage.ts). The centre article
  // keeps the overview's side. A per-article offset keeps one view per article.
  const cx0 = cubes.reduce((t, o) => t + o.cell[0], 0) / cubes.length, cy0 = cubes.reduce((t, o) => t + o.cell[1], 0) / cubes.length;
  function lookAz(c: (typeof cubes)[number]) {
    const dx = c.cell[0] - cx0, dy = c.cell[1] - cy0, off = OFFS[c.n % OFFS.length] * 0.4;
    return (Math.hypot(dx, dy) < 0.5 ? 45 : (Math.atan2(dx, dy) * 180) / Math.PI) + off;
  }
  function camTarget(): Camera {
    const k = fit().k * v.zoom;
    if (selected) {
      const [cx, cy] = selected.cell, x = (cx + 0.5) * CELL, y = (cy + 0.5) * CELL;
      return { az: lookAz(selected) + v.rot + drift, tilt: tiltOf(50), zoom: k * 1.35, fx: x, fy: y, fz: relief(x, y) + selected.to / 2, focal: 1500 };
    }
    return { az: 45 + v.rot, tilt: tiltOf(ISO), zoom: k, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 };
  }
  function camData() {
    stage.dataset.zoom = v.zoom.toFixed(3);
    stage.dataset.az = String(+(45 + v.rot).toFixed(2));
    stage.dataset.tilt = tiltOf(ISO).toFixed(2);
    stage.dataset.pan = v.panX.toFixed(1) + ' ' + v.panY.toFixed(1);
  }
  let flewAt = 0;
  function fly(heights: boolean) {
    flewAt = performance.now();
    const t = camTarget();
    eng.fly(t, heights); camData(); ui();
    stage.dataset.cam = [t.az, t.tilt, t.fx, t.fy].map((x) => x.toFixed(1)).join(' '); // the view each article gets (tests)
  }
  function follow() { eng.jump(camTarget()); camData(); ui(); }
  function ui() {
    reset.hidden = !selected && v.zoom === 1 && !v.panX && !v.panY && !v.tiltOff && !v.rot;
  }

  // ---- Card swap (R2): fade out 400 ms, swap, fade in 600 ms = 1000 ms total (≤ 2000 ms, F4c-2).
  const fill = (d: DOMStringMap) => {
    const q = (k: string) => body.querySelector<HTMLElement>(`[data-f="${k}"]`)!;
    q('group').textContent = d.group!;
    q('level').textContent = d.level!;
    q('min').textContent = d.min!;
    const t = q('date') as HTMLTimeElement; t.textContent = d.date!; t.dateTime = d.iso!;
    const a = q('link') as HTMLAnchorElement; a.textContent = d.title!; a.href = d.url!;
    q('desc').textContent = d.desc!;
    (q('read') as HTMLAnchorElement).href = d.url!;
    card.dataset.lv = d.lv!;
  };
  let pending: Animation | null = null;
  const swap = (d: DOMStringMap) => {
    pending?.cancel();
    if (!moving()) return fill(d);
    pending = body.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-0.6rem)' }], { duration: 400, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    const out = pending;
    out.finished.then(() => {
      fill(d);
      out.cancel(); // drop the faded-out fill before fading in, or opacity 0 would stick
      pending = body.animate([{ opacity: 0, transform: 'translateY(0.7rem)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0,0,.2,1)', fill: 'none' });
    }, () => {});
  };

  // ---- Selection: article view = columns at their reading time, the chosen one lit; overview = cubes again.
  function select(c: (typeof cubes)[number] | null) {
    selected = c;
    drift = 0;
    for (const o of cubes) {
      o.b.setAttribute('aria-pressed', String(o === c));
      o.g.classList.toggle('hot', o === c);
      o.to = c ? minutesH(o.min) : REST_H;
    }
    for (const gh of ghosts) gh.to = c ? GHOST_ART_H : GHOST_H;
    const art = !!c;
    scene.dataset.view = art ? 'article' : 'iso';
    isoText.hidden = art; artText.hidden = !art;
    if (c) swap(c.b.dataset);
    tip.hidden = !c;
    if (c) {
      const d = c.b.dataset;
      tip.href = d.url!; tip.querySelector('.h-tip-t')!.textContent = d.title!;
      tip.dataset.n = d.n!; tipW = 0; tipAt = '';
    }
    fly(true);
    if (c) driftLoop();
  }
  // Drift: while an article is chosen and nothing else moves the camera, it sways slowly around the article.
  let driftRaf = 0;
  function driftLoop() {
    if (driftRaf) return;
    const t0 = performance.now();
    const tick = (now: number) => {
      driftRaf = 0;
      if (!selected || !moving()) { if (drift) { drift = 0; eng.jump(camTarget()); } delete stage.dataset.drift; return; }
      if (now - flewAt > 1250 && !stage.classList.contains('dragging')) { drift = DRIFT * Math.sin(((now - t0) / DRIFT_MS) * 2 * Math.PI); stage.dataset.drift = drift.toFixed(3); eng.jump(camTarget()); }
      driftRaf = requestAnimationFrame(tick);
    };
    driftRaf = requestAnimationFrame(tick);
  }

  const input = attachViewInput({
    stage, svg, pad, v, lim: { zmin: ZMIN, zmax: ZMAX, tmin: TMIN, tmax: TMAX },
    centre: () => { const r = stage.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    follow, step: () => fly(false),
    touch: 'two', wheel: 'ctrl', wheelIgnore: '.x3d-pad', keys: stage,
  });

  for (const c of cubes) {
    c.g.addEventListener('click', () => { if (!input.gestured()) select(selected === c ? null : c); });
    c.b.addEventListener('click', () => select(selected === c ? null : c)); // Enter, Space, assistive tech
  }
  reset.addEventListener('click', () => { v.rot = v.tiltOff = v.panX = v.panY = 0; v.zoom = 1; select(null); });

  camData(); ui();
  eng.fly(camTarget(), false);
  eng.draw();
}
