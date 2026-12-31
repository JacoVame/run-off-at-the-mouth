// Colophon 3D, «spaccato a strati» (spec docs/spec/F4d-colophon-3d.md, criteria F4d-1…15).
// The server renders the scrolling colophon; each <h2> section sits in a [data-csec] wrapper whose value is its layer
// (1 = bottom, author's order S1). From 20em × 26em (RV31B-D1, the threshold of every scene), unless the reader chose the text, the page becomes an
// isometric stack of seven equal slabs (no size encodes any quantity). Choosing a slab moves it out of the stack and
// turns it into the reading panel (F4d-15): its slot stays empty and faintly lit, and a luminous link joins the
// panel's edge to the slot's centre. With nothing chosen the scene has the whole stage. Long sections are split into
// pages that turn with the reader's curl (curl.ts); no paragraph, list item or heading is split across pages.
// The panel holds copies of the section (ids and test hooks removed); the original sections stay in the DOM.
import { curlEndNow, curlOpen, curlRun, dragFollow, dragRelease, type Curl, type CurlDrag, type Dir } from './curl';
import { attachPanelWheel } from './panelWheel';
import { panelWindow, type PanelWindow } from './panelWindow';

const SVGNS = 'http://www.w3.org/2000/svg';
const KEY = 'colophon-view';
const MQ = '(min-width: 20em) and (min-height: 26em)';
/** The slab's move into the panel (F4d-3: the whole change lasts at most 1.2 s). */
// F4f-9 (author 2026-12-11: «troppo rigida/plastica … più fluido e morbido senza scatti»): one longer move on a
// single ease-in-out curve shared by the stack and the slab, the slab's path bent through its side point instead of
// stopping there, and the panel's text fading in while the move ends.
export const MOVE_MS = 1050;
const FADE_MS = 420;
/** cubic-bezier(x1, 0, x2, 1) as a function of time, solved by Newton steps on x(s) = t. */
function bezierEase(x1: number, x2: number) {
  const bx = (s: number) => 3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s * s * (1 - s) + s ** 3;
  const dx = (s: number) => 3 * x1 * (1 - s) ** 2 + 6 * (x2 - x1) * s * (1 - s) + 3 * (1 - x2) * s * s;
  const by = (s: number) => 3 * s * s * (1 - s) + s ** 3;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 8; i++) { const d = dx(s); if (Math.abs(d) < 1e-6) break; s = Math.min(1, Math.max(0, s - (bx(s) - t) / d)); }
    return by(s);
  };
}
/** Soft start, long soft landing: zero speed only at the very ends, continuous in between, and under way at once
 *  (a symmetric cubic ease-in-out stood almost still for the first 300 ms). */
export const easeMove = bezierEase(0.3, 0.15);
/** Slab thickness and gap between slabs, as fractions of the slab side. */
// CLW (author 2026-12-29: «Lo spessore di ogni slice non porta alcuna informazione, riducilo»): 0.085 → 0.03.
const THICK = 0.03, GAP = 0.15, N = 7;
/** CLW (author 2026-12-28: «Le sezioni/piani devono diventare delle mesh ondulate diverse tra loro, impilate come
 *  adesso; al click la mesh si trasforma in piano come adesso»). Each layer's top is a G×G mesh lifted by its own
 *  wave; the wave's height is AMP × the slab side, the same for every layer (no shape or height encodes a quantity).
 *  With AMP < GAP / 2 two neighbouring meshes never touch. Choosing a layer flattens its mesh into the plane that
 *  becomes the panel; closing lets the plane land and wave again. */
export const AMP = 0.03, G = 10;
/** The fraction of MOVE_MS the mesh takes to flatten (at the start of the move) or to wave again (at its end). */
export const WAVE_PART = 0.3;
/** Wave shapes in [-1, 1]² → about [-1, 1], one per layer from the bottom: decoration only, all different. */
export const WAVES: ((u: number, v: number) => number)[] = [
  (u) => Math.sin(Math.PI * (u + 0.25)), // one long swell
  (_u, v) => Math.sin(2 * Math.PI * v), // ripples across
  (u, v) => Math.sin(0.75 * Math.PI * (u + v)), // diagonal folds
  (u, v) => { const r = Math.hypot(u, v); return Math.cos(2.4 * Math.PI * r) * (1 - 0.3 * r); }, // concentric rings
  (u, v) => Math.sin(2 * Math.PI * u) * Math.cos(1.5 * Math.PI * v), // crossed waves
  (u, v) => u * v, // saddle
  (u, v) => Math.sin(Math.PI * (1.3 * u + 0.35 * Math.sin(2.5 * v))), // dune
];
/** Each shape rescaled to span exactly [-1, 1] on the mesh's own (G + 1)² vertices, so every layer's wave has the same
 *  height, AMP × the side, peak to peak 2 × AMP (review of PR #61: the raw shapes spanned 1.87–2.0). */
export function normalised(f: (u: number, v: number) => number, n = G) {
  let lo = Infinity, hi = -Infinity;
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const z = f((a / n) * 2 - 1, (b / n) * 2 - 1); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const mid = (hi + lo) / 2, half = (hi - lo) / 2 || 1;
  return (u: number, v: number) => (f(u, v) - mid) / half;
}
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
/** The panel's place until the reader moves it: right, or bottom on narrow stages (fractions of the free space). */
const HOME = { fx: 1, fy: 1 };

const root = document.documentElement;
const app = document.querySelector<HTMLElement>('[data-c3d]');
const toggle = document.querySelector<HTMLButtonElement>('[data-c3d-toggle]');
if (app && toggle) init(app, toggle);

type Pt = [number, number];
interface Wave { from: number; to: number; t0: number; dur: number }
interface Layer {
  n: number; sec: HTMLElement; title: string; btn: HTMLButtonElement; slab: SVGGElement; lead: SVGPathElement;
  f: (u: number, v: number) => number; quads: SVGPathElement[]; l: SVGPathElement; r: SVGPathElement; t: SVGPathElement;
  /** 1 = the full wave, 0 = flat. */ amp: number; wave: Wave | null; /** shown while its wave runs, chosen or not */ showing: boolean; shaded: number;
}
/** Where things are, in stage pixels: stack centre (cx, oy), slab side s, label column [lx, lx + lw]. */
interface Geo { cx: number; oy: number; s: number; lx: number; lw: number }

function init(app: HTMLElement, toggle: HTMLButtonElement) {
  const mq = matchMedia(MQ);
  // RV31B-D4: below 47.5rem the panel opens over the lower part of the stage and the stack stays where it is.
  const beside = matchMedia('(min-width: 47.5rem)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* storage off: the choice lasts for this page */ } };
  let pref = read();

  const svg = app.querySelector<SVGSVGElement>('.c3d-svg')!;
  const list = app.querySelector<HTMLOListElement>('.c3d-layers')!;
  const panel = app.querySelector<HTMLElement>('.c3d-panel')!;
  const ptitle = panel.querySelector<HTMLElement>('.c3d-ptitle')!;
  const leafEl = panel.querySelector<HTMLElement>('.c3d-leaf')!;
  const pnav = panel.querySelector<HTMLElement>('.c3d-pnav')!;
  const count = panel.querySelector<HTMLElement>('.c3d-count')!;
  const prevBtn = panel.querySelector<HTMLButtonElement>('[data-go="prev"]')!;
  const nextBtn = panel.querySelector<HTMLButtonElement>('[data-go="next"]')!;
  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    parent.append(e);
    return e;
  };
  const defs = mk('defs', {}, svg);
  const glow = mk('filter', { id: 'c3d-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  mk('feGaussianBlur', { stdDeviation: 3 }, glow);
  const gLeads = mk('g', { class: 'c3d-leads' }, svg);
  const gStack = mk('g', { class: 'c3d-stack' }, svg);
  const slot = mk('g', { class: 'c3d-slot', 'data-slot': '' }, svg);
  const slotTop = mk('path', { class: 'face' }, slot), slotBot = mk('path', { class: 'face' }, slot);
  // The link's first leg lies in the slot's own plane, from its centre to its right edge: it is drawn in the stack's
  // paint order, so the slabs above hide it as they would hide anything inside the slot.
  const inLeg = mk('path', { class: 'in' }, slot);
  const inDot = mk('circle', { class: 'in-dot', r: 3.2 }, slot);
  const link = mk('g', { class: 'c3d-link', 'data-link': '' }, svg);
  const linkHalo = mk('path', { class: 'halo', filter: 'url(#c3d-glow)' }, link);
  const linkCore = mk('path', { class: 'core' }, link);
  const linkThrough = mk('path', { class: 'through' }, link); // the hidden leg, seen faintly through the slabs
  const linkDot = mk('circle', { class: 'dot', r: 2.4 }, link);

  // Layers, bottom (1) to top (7). Each gets a slab in the SVG and a button, the visible label, in a fixed order:
  // top layer first, so Tab and the arrows read the stack as it is drawn, from the top.
  const layers: Layer[] = [...document.querySelectorAll<HTMLElement>('[data-csec]')]
    .map((sec) => ({ sec, n: Number(sec.dataset.csec) }))
    .sort((a, b) => a.n - b.n)
    .map(({ sec, n }) => {
      const title = sec.querySelector('h2')!.textContent!.trim();
      const slab = mk('g', { class: 'c3d-slab', 'data-layer': n }, gStack);
      // Paint order: the mesh's quads from the back corner to the front one (a + b grows towards the viewer), then
      // the two front sides hanging under the mesh's front edges, then the outline of the mesh.
      const mesh = mk('g', { class: 'mesh' }, slab), quads: SVGPathElement[] = [];
      for (let d = 0; d <= 2 * (G - 1); d++) for (let a = Math.max(0, d - G + 1); a <= Math.min(G - 1, d); a++) {
        const q = mk('path', { class: 'q' }, mesh); q.dataset.a = String(a); q.dataset.b = String(d - a); quads.push(q);
      }
      const lp = mk('path', { class: 'l' }, slab), rp = mk('path', { class: 'r' }, slab), tp = mk('path', { class: 't' }, slab);
      const lead = mk('path', { class: 'c3d-lead' }, gLeads);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'c3d-layer';
      btn.textContent = title;
      btn.dataset.layer = String(n);
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-controls', 'c3d-panel');
      return { n, sec, title, btn, slab, lead, f: normalised(WAVES[(n - 1) % WAVES.length]), quads, l: lp, r: rp, t: tp, amp: 1, wave: null, showing: false, shaded: -1 };
    });
  [...layers].reverse().forEach((l) => { const li = document.createElement('li'); li.append(l.btn); list.append(li); });

  let win: PanelWindow | null = null; // the panel's handle, «maximize» and × (RV31C)
  let sel: Layer | null = null; // the layer shown in the panel
  let back: Layer | null = null; // a layer flying back into the stack: its slot stays empty until it lands
  let W = 0, H = 0;

  // ---- Geometry. The stage is the whole area with nothing chosen; with a panel beside it, the part left of it.
  /** The panel's box; `stage` is the width left to the stack, from `off`. Beside the stack the panel is as tall as the
   *  stage and moves sideways, below 47.5rem as wide as the stage and moves up and down (RV31C); not moved, it is at the
   *  right or at the bottom. The stack takes the side the panel leaves. */
  function panelBox() {
    const at = win?.move.at() ?? HOME;
    if (!beside.matches) { const h = Math.min(H, Math.max(H * 0.62, 20 * rem())); return { x: 0, y: (H - h) * at.fy, w: W, h, stage: W, off: 0 }; }
    const pw = Math.min(W * 0.56, 44 * rem()), gap = 1.2 * rem();
    return { x: (W - pw) * at.fx, y: 0, w: pw, h: H, stage: Math.max(0, W - pw - gap), off: at.fx < 0.5 ? pw + gap : 0 };
  }
  const rem = () => parseFloat(getComputedStyle(root).fontSize) || 16;
  function geo(open: boolean): Geo {
    const pb = open ? panelBox() : null, region = pb ? pb.stage : W;
    const lw = Math.max(7 * rem(), Math.min(13 * rem(), region * 0.3)), gap = 1.2 * rem();
    const zTop = (N * THICK + (N - 1) * GAP);
    const s = Math.max(40, Math.min((region - lw - gap - 8) / (2 * C30), (H - 24) / (1 + zTop), 28 * rem()));
    const comp = lw + gap + 2 * C30 * s;
    const x0 = (pb ? pb.off : 0) + Math.max(0, (region - comp) / 2);
    return { cx: x0 + lw + gap + C30 * s, oy: H / 2 + (zTop * s) / 2, s, lx: x0, lw };
  }
  let g: Geo = { cx: 0, oy: 0, s: 0, lx: 0, lw: 0 };
  const zOf = (i: number, s: number) => i * (THICK + GAP) * s;
  const P = (G: Geo, x: number, y: number, z: number): Pt => [G.cx + (x - y) * C30, G.oy + (x + y) * S30 - z];
  const poly = (pts: Pt[]) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  /** Top face of layer i (0 = bottom): corners back, right, front, left. */
  const topQuad = (G: Geo, i: number): Pt[] => { const h = G.s / 2, z = zOf(i, G.s) + THICK * G.s; return [P(G, -h, -h, z), P(G, h, -h, z), P(G, h, h, z), P(G, -h, h, z)]; };
  const slotCentre = (G: Geo, i: number): Pt => P(G, 0, 0, zOf(i, G.s) + (THICK * G.s) / 2);

  function labelY(G: Geo, i: number) {
    const corner = (k: number) => G.oy - zOf(k, G.s) - (THICK * G.s) / 2;
    const step = (THICK + GAP) * G.s, min = 2.9 * rem();
    if (step >= min) return corner(i);
    const span = (N - 1) * min, mid = (corner(0) + corner(N - 1)) / 2;
    const top = Math.max(min / 2, Math.min(H - min / 2 - span, mid - span / 2));
    return top + (N - 1 - i) * min;
  }
  /** Light for the mesh's shading, from the back left and above (world axes: x right-back, y left-front, z up). */
  const LIGHT = (() => { const v = [-0.45, -0.35, 1], m = Math.hypot(...v); return v.map((x) => x / m); })();
  /** Shade each quad by its slope: darker turned from the light, lighter towards it; flat = the plain top colour. */
  function shade(l: Layer) {
    if (l.shaded === l.amp) return;
    l.shaded = l.amp;
    const k = 2 * AMP * l.amp, e = 1e-3; // dz/dx = (AMP s) / (s / 2) · df/du
    for (const q of l.quads) {
      const u = ((+q.dataset.a! + 0.5) / G) * 2 - 1, v = ((+q.dataset.b! + 0.5) / G) * 2 - 1;
      const zx = (k * (l.f(u + e, v) - l.f(u - e, v))) / (2 * e), zy = (k * (l.f(u, v + e) - l.f(u, v - e))) / (2 * e);
      const lam = (-zx * LIGHT[0] - zy * LIGHT[1] + LIGHT[2]) / Math.hypot(zx, zy, 1) - LIGHT[2];
      q.style.setProperty('--d', Math.min(30, Math.max(0, -lam * 110)).toFixed(0) + '%');
      q.style.setProperty('--w', Math.min(18, Math.max(0, lam * 90)).toFixed(0) + '%');
    }
  }
  /** Vertex (a, b) of layer i's mesh, at its current amplitude, in the geometry G0. */
  function meshPt(l: Layer, i: number, G0: Geo, a: number, b: number): Pt {
    const h = G0.s / 2, u = (a / G) * 2 - 1, v = (b / G) * 2 - 1;
    return P(G0, u * h, v * h, zOf(i, G0.s) + THICK * G0.s + AMP * G0.s * l.amp * l.f(u, v));
  }
  /** The mesh's rim, 4G points from the back corner: back → right → front → left, the corners of topQuad. */
  function meshRim(l: Layer, G0: Geo): Pt[] {
    const i = layers.indexOf(l), r: Pt[] = [];
    for (let a = 0; a < G; a++) r.push(meshPt(l, i, G0, a, 0));
    for (let b = 0; b < G; b++) r.push(meshPt(l, i, G0, G, b));
    for (let a = G; a > 0; a--) r.push(meshPt(l, i, G0, a, G));
    for (let b = G; b > 0; b--) r.push(meshPt(l, i, G0, 0, b));
    return r;
  }
  /** A quad (4 corners) resampled to the rim's 4G points, so the ghost's polygon keeps one vertex count. */
  const ring = (q: Pt[]): Pt[] => q.flatMap((p, k) => { const n = q[(k + 1) % 4]; return Array.from({ length: G }, (_, j) => [p[0] + ((n[0] - p[0]) * j) / G, p[1] + ((n[1] - p[1]) * j) / G] as Pt); });
  function draw() {
    const G0 = g, h = G0.s / 2, T = THICK * G0.s;
    const f = (p: Pt) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    layers.forEach((l, i) => {
      const hide = (l === sel || l === back) && !l.showing;
      l.slab.style.display = hide ? 'none' : '';
      l.slab.dataset.amp = l.amp.toFixed(3);
      const top = (a: number, b: number): Pt => meshPt(l, i, G0, a, b);
      if (!hide) {
        const V: Pt[][] = [];
        for (let a = 0; a <= G; a++) { V.push([]); for (let b = 0; b <= G; b++) V[a].push(top(a, b)); }
        for (const q of l.quads) { const a = +q.dataset.a!, b = +q.dataset.b!; q.setAttribute('d', 'M' + [V[a][b], V[a + 1][b], V[a + 1][b + 1], V[a][b + 1]].map(f).join('L') + 'Z'); }
        shade(l);
        // Front sides: the mesh's front edges (y = +h and x = +h) and the same edges one thickness lower.
        const down = (p: Pt): Pt => [p[0], p[1] + T];
        const eL = V.map((row) => row[G]), eR = V[G].slice().reverse();
        l.l.setAttribute('d', 'M' + [...eL, ...eL.slice().reverse().map(down)].map(f).join('L') + 'Z');
        l.r.setAttribute('d', 'M' + [...eR, ...eR.slice().reverse().map(down)].map(f).join('L') + 'Z');
        const rim = [...V.map((row) => row[0]), ...V[G].slice(1), ...V.map((row) => row[G]).reverse().slice(1), ...V[0].slice(1).reverse()];
        l.t.setAttribute('d', 'M' + rim.map(f).join('L') + 'Z');
      }
      l.slab.classList.toggle('on', l === sel);
      // Labels sit level with their slab's left corner; when slabs are closer than two lines of label, the labels
      // spread evenly around the stack's middle instead. A leader line joins each to its slab's corner.
      const ly = labelY(G0, i);
      const bh = l.btn.offsetHeight || 32;
      l.btn.style.width = G0.lw.toFixed(1) + 'px';
      l.btn.style.transform = `translate(${G0.lx.toFixed(1)}px, ${(ly - bh / 2).toFixed(1)}px)`;
      const lc = top(0, G);
      const a: Pt = [G0.lx + G0.lw + 4, ly], b: Pt = [lc[0], lc[1] + T / 2];
      l.lead.setAttribute('d', `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${((a[0] + b[0]) / 2).toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
      l.lead.classList.toggle('on', l === sel);
    });
    // The empty slot and the link (F4d-15).
    const GS = g;
    const i = sel ? layers.indexOf(sel) : -1;
    slot.style.display = i < 0 ? 'none' : '';
    link.style.display = i < 0 || panel.hidden || win?.maxed() ? 'none' : '';
    if (i < 0) return;
    const z0 = zOf(i, GS.s), z1 = z0 + T;
    slotTop.setAttribute('d', poly([P(GS, -h, -h, z1), P(GS, h, -h, z1), P(GS, h, h, z1), P(GS, -h, h, z1)]));
    slotBot.setAttribute('d', poly([P(GS, -h, -h, z0), P(GS, h, -h, z0), P(GS, h, h, z0), P(GS, -h, h, z0)]));
    slot.dataset.layer = String(sel!.n);
    const above = layers[i + 1]?.slab ?? null; // the slot stays in the stack's paint order: above slabs cover it
    if (slot.parentNode !== gStack || slot.nextSibling !== above) gStack.insertBefore(slot, above);
    // A broken line (author 2026-12-08): from the slot's centre along the layer's plane (the x axis) to the middle of
    // its right edge, where it comes out between the slabs, then level to the panel's edge.
    const zm = zOf(i, GS.s) + T / 2, c = slotCentre(GS, i), pb = panelBox(), left = beside.matches && pb.off > 0, m = left ? P(GS, 0, h, zm) : P(GS, h, 0, zm); // the slot's edge on the panel's side
    const e: Pt = beside.matches ? [left ? pb.x + pb.w : pb.x, Math.max(24, Math.min(H - 24, m[1]))] : [m[0], pb.y + pb.h / 2 > m[1] ? pb.y : pb.y + pb.h]; // above or below the panel: straight to its nearer edge
    const leg = `M${f(c)}L${f(m)}`, out = `M${f(m)}L${f(e)}`;
    inLeg.setAttribute('d', leg); linkThrough.setAttribute('d', leg);
    inDot.setAttribute('cx', c[0].toFixed(1)); inDot.setAttribute('cy', c[1].toFixed(1));
    linkHalo.setAttribute('d', out); linkCore.setAttribute('d', out);
    linkDot.setAttribute('cx', m[0].toFixed(1)); linkDot.setAttribute('cy', m[1].toFixed(1));
    Object.assign(link.dataset, { x1: e[0].toFixed(1), y1: e[1].toFixed(1), x2: c[0].toFixed(1), y2: c[1].toFixed(1) });
  }

  // Stack moves between the two layouts (whole stage / left of the panel) with the same clock as the slab.
  let tween: { from: Geo; to: Geo; t0: number } | null = null, raf = 0;
  const ease = easeMove;
  function retarget(animate: boolean) {
    const to = geo(!!sel);
    if (!animate || !moving() || g.s === 0) { tween = null; g = to; draw(); return; }
    tween = { from: { ...g }, to, t0: performance.now() };
    kick();
  }
  /** A layer's wave changes from one amplitude to another (CLW), on the frame clock shared with the stack. */
  function wave(l: Layer, to: number, delay: number) {
    if (!moving()) { l.amp = to; l.wave = null; l.showing = false; return; }
    l.wave = { from: l.amp, to, t0: performance.now() + delay, dur: MOVE_MS * WAVE_PART };
    l.showing = false;
    kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const smooth = (k: number) => k * k * (3 - 2 * k);
  function frame(now: number) {
    raf = 0;
    let more = false;
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / MOVE_MS), e = ease(k), { from, to } = tween;
      g = { cx: from.cx + (to.cx - from.cx) * e, oy: from.oy + (to.oy - from.oy) * e, s: from.s + (to.s - from.s) * e, lx: from.lx + (to.lx - from.lx) * e, lw: from.lw + (to.lw - from.lw) * e };
      if (k < 1) more = true; else tween = null;
    }
    for (const l of layers) {
      const w = l.wave;
      if (!w) continue;
      more = true;
      if (now < w.t0) continue;
      // A layer coming back is shown again from the moment it starts to wave: its ghost is fading out over it.
      if (l === back) back = null;
      l.showing = true;
      const k = Math.min(1, (now - w.t0) / w.dur);
      l.amp = w.from + (w.to - w.from) * smooth(k);
      if (k >= 1) { l.wave = null; l.showing = false; }
    }
    draw();
    if (more) kick();
  }
  function measure() { const r = app.getBoundingClientRect(); W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`); }

  // ---- The slab becomes the panel: a ghost of its top face morphs into the panel's box (clip-path), and back.
  const anims = new Set<Animation>();
  function ghost(from: Pt[], to: Pt[], out: boolean, done: () => void) {
    if (!moving()) { done(); return; }
    const gh = document.createElement('div');
    gh.className = 'c3d-ghost';
    gh.setAttribute('aria-hidden', 'true');
    app.append(gh);
    const cp = (q: Pt[]) => `polygon(${q.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(', ')})`;
    // Two phases: the slab slides sideways out of (or into) the stack as it is, then unfolds into the panel's box.
    // With the panel below the stack, it slides down instead.
    const rh = out ? from : to, pb = panelBox(), by = beside.matches;
    const dx = !by ? 0 : pb.off > 0 ? pb.x + pb.w - 6 - Math.max(...rh.map((p) => p[0])) : pb.x + 6 - Math.min(...rh.map((p) => p[0])), dy = by ? 0 : Math.max(0, pb.y + 6 - Math.min(...rh.map((p) => p[1])));
    const side = rh.map((p) => [p[0] + dx, p[1] + dy] as Pt);
    // F4f-9: each vertex runs on a quadratic Bézier from its start through the side point (as control) to its end, so
    // the path bends instead of stopping at a corner; time follows easeMove, sampled finely (linear between samples).
    // CLW: leaving, the ghost rises out of the flattening mesh (opacity 0 → 0.95 while it flattens, then 0.35);
    // coming back, it fades out over the mesh that waves again.
    const N = 30, w = WAVE_PART;
    const op = (t: number) => out ? (t < w ? 0.95 * smooth(t / w) : 0.95 + (0.35 - 0.95) * ((t - w) / (1 - w)))
      : (t < 1 - w ? 0.35 + (0.95 - 0.35) * (t / (1 - w)) : 0.95 * (1 - smooth((t - 1 + w) / w)));
    const at = (u: number) => from.map((p, i) => {
      const q = side[i] ?? p, r = to[i] ?? to[to.length - 1], a0 = (1 - u) * (1 - u), a1 = 2 * u * (1 - u), a2 = u * u;
      return [a0 * p[0] + a1 * q[0] + a2 * r[0], a0 * p[1] + a1 * q[1] + a2 * r[1]] as Pt;
    });
    const frames: Keyframe[] = [];
    for (let i = 0; i <= N; i++) { const u = easeMove(i / N); frames.push({ offset: i / N, clipPath: cp(at(u)), opacity: op(i / N) }); }
    const a = gh.animate(frames, { duration: MOVE_MS, fill: 'forwards' });
    anims.add(a);
    const end = () => { anims.delete(a); gh.remove(); done(); };
    a.finished.then(end, end);
  }
  const panelQuad = (): Pt[] => { const pb = panelBox(); const r = pb.x + pb.w, b = pb.y + pb.h; return ring([[pb.x, pb.y], [r, pb.y], [r, b], [pb.x, b]]); };
  function fadeIn(el: Element, delay: number) {
    if (!moving()) return;
    const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, delay, easing: 'cubic-bezier(0.33, 0, 0.2, 1)', fill: 'backwards' });
    anims.add(a);
    const end = () => anims.delete(a);
    a.finished.then(end, end);
  }

  function select(l: Layer | null, opts: { focus?: boolean } = {}) {
    if (l === sel) return;
    finishAll();
    if (!l) win!.restore();
    const was = sel, wasOpen = !!sel;
    // Where the mesh is now, before the stack moves: its rim as drawn, still waved (review of PR #61), not its flat plane.
    const fromQuad = l ? meshRim(l, g) : null;
    sel = l;
    if (l) wave(l, 0, 0);
    if (was) wave(was, 1, MOVE_MS * (1 - WAVE_PART));
    layers.forEach((x) => x.btn.setAttribute('aria-pressed', String(x === sel)));
    app.dataset.sel = sel ? String(sel.n) : '';
    if (sel) {
      panelSize();
      panel.hidden = false;
      ptitle.textContent = sel.title;
      paginate(sel);
      if (was) { back = was; ghost(panelQuad(), ring(topQuad(geo(true), layers.indexOf(was))), false, () => { if (back === was) back = null; draw(); }); }
      retarget(true);
      ghost(fromQuad!, panelQuad(), true, () => draw());
      fadeIn(panel, wasOpen ? MOVE_MS * 0.4 : MOVE_MS * 0.62);
      fadeIn(link, MOVE_MS * 0.62);
    } else {
      panel.hidden = true;
      back = was;
      retarget(true);
      if (was) ghost(panelQuad(), ring(topQuad(geo(false), layers.indexOf(was))), false, () => { if (back === was) back = null; draw(); });
    }
    if (win!.maxed()) finishAll(); // the stack is covered: the next section is there at once
    draw();
    if (opts.focus) (sel ?? was)?.btn.focus({ preventScroll: true });
  }
  function finishAll() {
    if (curl) curlEndNow(curl);
    for (const a of [...anims]) a.finish();
    if (tween) { g = tween.to; tween = null; }
    for (const l of layers) if (l.wave) { l.amp = l.wave.to; l.wave = null; l.showing = false; }
    back = null;
  }

  // ---- Pages. Atoms are whole blocks (p, h3) and single list items; a list that continues on the next page is
  // reopened there (an <ol> keeps its numbering with `start`). A heading never ends a page.
  let pages: HTMLElement[] = [], page = 0;
  function panelSize() {
    const pb = panelBox();
    Object.assign(panel.style, { width: pb.w.toFixed(1) + 'px', height: pb.h.toFixed(1) + 'px', left: pb.x.toFixed(1) + 'px', top: pb.y.toFixed(1) + 'px', right: 'auto', bottom: 'auto' });
  }
  /** The panel's size changed: its pages are made again, open near the same point. */
  function repage() { if (!sel) return; const k = pages.length ? page / pages.length : 0; panelSize(); paginate(sel); render(Math.floor(k * pages.length)); }
  const scrub = (el: Element) => { for (const e of [el, ...el.querySelectorAll('*')]) for (const a of ['id', 'data-pkg', 'data-version', 'data-track']) e.removeAttribute(a); return el; };
  function paginate(l: Layer) {
    leafEl.textContent = '';
    pages = [];
    const atoms: { el: Element; list?: Element; n?: number }[] = [];
    for (const ch of l.sec.children) {
      if (ch.tagName === 'H2') continue;
      if (ch.tagName === 'UL' || ch.tagName === 'OL') [...ch.children].forEach((li, k) => atoms.push({ el: li, list: ch, n: k + 1 }));
      else atoms.push({ el: ch });
    }
    let pg = newPage(), openList: { src: Element; el: Element } | null = null;
    const place = (a: (typeof atoms)[number]) => {
      const node = scrub(a.el.cloneNode(true) as Element);
      if (a.list) {
        if (!openList || openList.src !== a.list) {
          const ls = scrub(a.list.cloneNode(false) as Element);
          if (ls.tagName === 'OL' && a.n! > 1) ls.setAttribute('start', String(a.n));
          pg.append(ls);
          openList = { src: a.list, el: ls };
        }
        openList.el.append(node);
      } else { pg.append(node); openList = null; }
      return node;
    };
    const over = () => pg.scrollHeight > pg.clientHeight + 1;
    for (const a of atoms) {
      const node = place(a);
      if (!over() || isOnly(node)) continue;
      // Does not fit: take it off (with its list if it was the list's only item), and a heading left last goes too.
      const carry: (typeof atoms)[number][] = [a];
      unplace(node);
      const last = pg.lastElementChild;
      if (last && last.tagName === 'H3' && pg.childElementCount > 1) { last.remove(); carry.unshift(atoms[atoms.indexOf(a) - 1]); }
      pg.hidden = true;
      pg = newPage();
      openList = null;
      carry.forEach(place);
    }
    // A block taller than a whole page (narrow stages, large text) scrolls inside it instead of being cut.
    for (const p of pages) { p.hidden = false; const tall = p.scrollHeight > p.clientHeight + 1; p.classList.toggle('tall', tall); if (tall) p.tabIndex = 0; p.hidden = true; }
    render(0);
  }
  /** The first atom on a page always stays, even if it is taller than the page. */
  function isOnly(node: Element) { const p = node.parentElement!; return p.classList.contains('c3d-page') ? p.childElementCount === 1 : p.childElementCount === 1 && p.parentElement!.childElementCount === 1; }
  function unplace(node: Element) { const p = node.parentElement!; node.remove(); if (!p.classList.contains('c3d-page') && p.childElementCount === 0) p.remove(); }
  function newPage() { const p = document.createElement('div'); p.className = 'c3d-page'; leafEl.append(p); pages.push(p); return p; }
  function render(i: number) {
    page = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, k) => { p.hidden = k !== page; });
    count.textContent = pages.length > 1 ? `${page + 1}/${pages.length}` : '';
    pnav.style.visibility = pages.length < 2 ? 'hidden' : ''; // keeps its room, so the page height never changes
    prevBtn.disabled = page === 0;
    nextBtn.disabled = page === pages.length - 1;
    leafEl.dataset.page = String(page);
    leafEl.dataset.pages = String(pages.length);
  }

  // Turning a page: the reader's curl, same geometry, timing and drag-follow (as the Esplora panels, F4c-46).
  let curl: Curl | null = null;
  function curlTo(to: number, dir: Dir, lead = 1) {
    if (curl) curlEndNow(curl);
    const from = page;
    const c: Curl = curlOpen({
      box: leafEl,
      moving,
      leaf: (d) => {
        if (d < 0) render(to);
        const l = leafEl.cloneNode(true) as HTMLElement;
        if (d < 0) render(from);
        l.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        return l;
      },
      show: (w) => render(w === 'to' ? to : from),
      ended: () => { if (curl === c) curl = null; },
    }, dir, lead);
    curl = c;
    return c;
  }
  function turn(dir: Dir) {
    const to = page + dir;
    if (to < 0 || to >= pages.length) return;
    const r = leafEl.getBoundingClientRect();
    if (moving() && r.width > 0 && r.height > 0) curlRun(curlTo(to, dir), 1);
    else render(to);
  }
  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));
  // RV28A-2: the wheel reads the panel through: its pages, then the next layer in the list (top to bottom) on its
  // first page; back, the previous layer on its last page.
  attachPanelWheel({
    el: panel,
    active: () => !!sel && !curl && !drag?.d,
    next: () => {
      if (page < pages.length - 1) return turn(1);
      const i = layers.indexOf(sel!);
      if (i > 0) select(layers[i - 1]);
    },
    prev: () => {
      if (page > 0) return turn(-1);
      const i = layers.indexOf(sel!);
      if (i < N - 1) { select(layers[i + 1]); render(pages.length - 1); }
    },
  });
  let drag: { x: number; y: number; id: number; lead: number; d: CurlDrag | null; dead?: boolean } | null = null;
  const noTake = (t: EventTarget | null) => !!(t as Element).closest?.('a, button');
  leafEl.addEventListener('pointerdown', (ev) => {
    if (curl || !moving() || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0) || noTake(ev.target)) return;
    const r = leafEl.getBoundingClientRect();
    if (ev.pointerType === 'mouse' && ev.clientX < r.right - r.width * 0.2 && ev.clientX > r.left + r.width * 0.2) return;
    drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, lead: ev.clientY > r.top + r.height / 2 ? 1 : -1, d: null };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id || drag.dead) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.d) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) >= 10) drag.dead = true; return; }
      const dir: Dir = dx < 0 ? 1 : -1, to = page + dir;
      if (!moving() || to < 0 || to >= pages.length) { drag.dead = true; return; }
      drag.d = { c: curlTo(to, dir, drag.lead), samples: [] };
    }
    ev.preventDefault();
    dragFollow(drag.d, dx);
  });
  const release = (ev: PointerEvent) => { if (!drag || ev.pointerId !== drag.id) return; const d = drag.d; drag = null; if (d) dragRelease(d); };
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);

  // ---- Input. A label or a slab chooses its layer; the chosen one again, its empty slot or Escape closes the panel.
  layers.forEach((l) => {
    l.btn.addEventListener('click', () => select(sel === l ? null : l));
    l.slab.addEventListener('click', () => select(l));
  });
  slot.addEventListener('click', () => select(null, { focus: true }));
  // RV31C: the panel's own controls at every width. The link follows a move; the stack changes side when it is over.
  const closeBtn = panel.querySelector<HTMLButtonElement>('.c3d-close')!;
  win = panelWindow({ panel, stage: app, key: 'c3d-panel', noun: 'il pannello', pronoun: 'lo', close: closeBtn, home: HOME, margin: 0,
    open: () => !!sel && on(), moved: () => draw(), settled: () => retarget(true),
    resized: () => { finishAll(); repage(); draw(); } });
  closeBtn.addEventListener('click', () => select(null, { focus: true }));
  list.addEventListener('keydown', (ev) => {
    const i = layers.findIndex((l) => l.btn === document.activeElement);
    if (i < 0) return;
    const to = ev.key === 'ArrowUp' ? i + 1 : ev.key === 'ArrowDown' ? i - 1 : -2;
    if (to === -2) return;
    ev.preventDefault();
    if (to < 0 || to >= N) return;
    select(layers[to]);
    layers[to].btn.focus({ preventScroll: true });
  });
  app.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sel) { ev.preventDefault(); select(null, { focus: true }); }
    else if (sel && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && panel.contains(document.activeElement)) { ev.preventDefault(); turn(ev.key === 'ArrowRight' ? 1 : -1); }
  });

  // ---- Anchors (F4d-8): /colophon/#musica, or any id inside a section, opens that layer.
  function fromHash(animate: boolean) {
    const id = decodeURIComponent(location.hash.slice(1));
    const t = id ? document.getElementById(id) : null;
    const l = t && layers.find((x) => x.sec.contains(t));
    if (!l || !on()) return;
    select(l);
    if (!animate) { finishAll(); draw(); }
  }
  addEventListener('hashchange', () => fromHash(true));

  // ---- Mode: the layered view or the text (S3), remembered like Movimento; the 3D view is the default (D3).
  const on = () => root.classList.contains('c3d');
  function apply() {
    root.classList.toggle('c3d-wide', mq.matches);
    const want = mq.matches && pref !== 'text';
    const was = on();
    root.classList.toggle('c3d', want);
    toggle.textContent = want ? 'Leggi come testo' : 'Vista a strati';
    if (want) { measure(); if (sel) { panelSize(); paginate(sel); } retarget(false); }
    else if (was) { win!.restore(); finishAll(); }
  }
  toggle.addEventListener('click', () => {
    pref = on() ? 'text' : 'layers';
    write(pref);
    apply();
    if (!on()) scrollTo(0, 0);
  });
  mq.addEventListener('change', apply);
  let rt = 0;
  new ResizeObserver(() => {
    if (!on()) return;
    measure();
    finishAll();
    retarget(false);
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(repage);
  }).observe(app);
  // Movimento switched off mid-move: finish everything at once.
  new MutationObserver(() => { if (!moving()) { drag = null; finishAll(); draw(); } }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });

  apply();
  fromHash(false);
  root.dataset.c3dReady = 'true';
  app.dataset.ready = 'true';
}
