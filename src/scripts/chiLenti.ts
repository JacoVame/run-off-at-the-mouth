// The «Chi sono» timeline in 3D, three lenses (spec docs/spec/CHI3D-timeline-3d.md; first drawn as the preview-only
// examples CHI3D-E, author 2026-12-12). Markup in src/components/ChiLenti.astro, on /chi/ and on the examples page.
// Drawn with the shared engine (src/scripts/engine3d.ts).
//
// Second round (author's comments on the examples, 2026-12-13): A is a helicoid surface, not lines; labels appear one
// at a time, on hover or selection, beside the form with a leader line, never over it, with the zone (era) and the
// patch highlighted; rotate, tilt, pan and zoom by mouse and touch, no sliders and no panels.
import { createEngine, f1, ISO, type P3, type Project } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { box, SPAN, type Camera } from '../lib/graph/stage';
import { elicoide, sentieroCurvo, strataMorbidi } from '../lib/chi/shapes';
import type { Segment, TimelineModel } from '../lib/chi/timeline';

interface Info { id: string; label: string; when: string; era: string; check: boolean }
interface EraInfo { id: string; title: string; when: string }
interface Data { model: TimelineModel; info: Info[]; eras: EraInfo[] }

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
const app = document.querySelector<HTMLElement>('[data-cx]');
const data: Data = app ? JSON.parse(app.querySelector('.cx-data')!.textContent!) : { model: { segments: [], eras: [], lanes: 0, first: 0, last: 0 }, info: [], eras: [] };
const { model } = data;
const infoOf = new Map(data.info.map((i) => [i.id, i]));
const eraOf = new Map(data.eras.map((e) => [e.id, e]));
const segOf = new Map(model.segments.map((s) => [s.id, s]));
const order = model.segments.map((s) => s.id);
/** CHI4: on /chi/ the stage is the page's first screen and a chosen entry opens a card tied to it (as in «Leggi»). */
const onPage = app?.dataset.cx === 'page';
const card = onPage ? app!.querySelector<HTMLElement>('.cx-card') : null;
const cardBody = card?.querySelector<HTMLElement>('.cx-card-body') ?? null;
const tether = onPage ? app!.querySelector<SVGSVGElement>('.cx-tether') : null;
const tPath = tether?.querySelector('path') ?? null;
/** The card's box in the root's pixels, read when it opens and on resize, never inside a frame (CHI3D-9). */
let cardBox: { l: number; t: number; r: number; b: number } | null = null;
const readCard = () => {
  if (!card || card.hidden) { cardBox = null; return; }
  const a = app!.getBoundingClientRect(), b = card.getBoundingClientRect();
  cardBox = { l: b.left - a.left, t: b.top - a.top, r: b.right - a.left, b: b.bottom - a.top };
};

/** Stage layout: wide stages keep their right side for the label; narrow ones keep a band on top. */
const WIDE = 600, BAND = 46, GAP = 22;

type Lit = { kind: 'seg' | 'era'; id: string };
const eraOfLit = (l: Lit | null) => (!l ? null : l.kind === 'era' ? l.id : segOf.get(l.id)?.era ?? null);

/** Wire one figure: engine, form, hover/selection label, gestures and keys, chronological list. */
function figure(fig: HTMLElement) {
  const form = fig.dataset.form!;
  const stage = fig.querySelector<HTMLElement>('.cx-stage')!;
  const svg = fig.querySelector<SVGSVGElement>('svg.cx-svg')!;
  const live = fig.querySelector<HTMLElement>('.cx-info')!;
  // The bounding sphere is a loose fit for a flat floor: C starts closer.
  const baseZoom = form === 'sentiero' ? 1.55 : 1;
  const v: ViewState = { rot: 0, tiltOff: (form === 'strati' ? 72 : 58) - ISO, zoom: baseZoom, panX: 0, panY: 0 };
  let fit = 1;
  // CHI3D-9: the stage size is cached (read on resize and when the view is shown), never measured inside a frame: a
  // getBoundingClientRect after the paths are rewritten forces a layout every frame.
  let box0 = { w: 1, h: 1 };
  // CHI4 (author 2026-12-26): on the page, Orbite starts beside the header's text, on its right. `freeL` is where
  // that text ends, in stage pixels (read with the stage size, never inside a frame).
  let freeL = 0;
  const head = onPage ? document.querySelector<HTMLElement>('.chi-head') : null;
  const measure = () => {
    const r = svg.getBoundingClientRect(); box0 = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
    if (head) freeL = Math.max(0, ...[...head.children].map((c) => c.getBoundingClientRect().right)) - r.left;
  };
  /** Orbite on the page's first screen: the span right of the header (a fade's width kept free at the right edge). */
  const besideText = () => onPage && form === 'elica' && box0.w >= WIDE && !(card && !card.hidden);
  const span = () => { const { w } = box0, L = freeL + 24, R = w - Math.max(24, w * 0.07); return { L, R }; };
  const size = () => box0;
  /** Where the form's centre sits on the stage before panning. */
  // CHI4: on the page's first screen the header lies top left and the wheel bottom left: the form stands right of
  // centre, and moves left while the card (top right) is open.
  const home = () => {
    const { w, h } = size();
    if (besideText()) { const { L, R } = span(); return { x: (L + R) / 2, y: h / 2 }; }
    if (onPage && w >= WIDE) return { x: w * (card && !card.hidden ? 0.5 : 0.58), y: h / 2 };
    return w >= WIDE ? { x: w * 0.3, y: h / 2 } : { x: w / 2, y: (h + BAND) / 2 };
  };
  const view = () => { const { w, h } = size(); const c = home(); return { vw: w, vh: h, ox: c.x + v.panX, oy: c.y + v.panY }; };

  // ---- Hover and selection. The hovered thing wins over the selected one; with neither, no label at all.
  let hover: Lit | null = null, selected: Lit | null = null;
  let focus: P3 | null = null; // camera focus while something is selected; null = the whole form
  const shown = () => hover ?? selected;

  const pts: P3[] = []; // world points that bound the form: camera focus, zoom fit, the form's box on screen
  let overlay: (P: Project) => void = () => {};
  const hitOf = new WeakMap<Element, Lit | null>(); // pooled paths whose entry changes per frame (Elica)
  let anchorOf: (P: Project, l: Lit) => [number, number] | null = () => null;
  // CHI3D-9 (author 2026-12-18: «procedi con il disegno semplificato in movimento»): during a camera tween the full
  // drawing (group cx-full) is hidden and a sketch of a few lines (group cx-sketch) is drawn instead; the last frame of
  // the tween and every frame at rest draw the full picture. During the tween the full group is moved off the stage with
  // one transform (paint culls it, its paths are not touched): emptying or hiding hundreds of paths cost a long frame.
  let sketch: (P: Project) => void = () => {};
  let wasFlying = false;
  const eng = createEngine(svg, {
    moving, view, floor: false, sketchCubes: true, front: (P) => { labels(P); tie(P); },
    overlay: (P, _d, flying) => {
      if (flying !== wasFlying) {
        if (flying) gFull.setAttribute('transform', 'translate(-100000 -100000)');
        else { gFull.removeAttribute('transform'); sk.setAttribute('d', ''); skHi.setAttribute('d', ''); }
        wasFlying = flying;
      }
      if (flying) sketch(P); else overlay(P);
    },
  });
  const gFull = eng.mk('g', { class: 'cx-full' }, eng.gLinks), gSketch = eng.mk('g', { class: 'cx-sketch' }, eng.gLinks);
  const mkPath = (cls: string, parent: Element = gFull) => eng.mk('path', { class: cls }, parent) as SVGPathElement;
  const sk = mkPath('cx-sk', gSketch), skHi = mkPath('cx-sk hi', gSketch);

  const cubes = new Map<string, SVGGElement>();
  const add = (s: Segment, at: { x: number; y: number; z: number; s: number } | undefined, h: number, cell: [number, number] = [0, 0]) => {
    const g = eng.mk('g', { class: 'x-cube', 'data-id': s.id }, eng.gCubes) as SVGGElement;
    const c = eng.addCube(g, cell, false, at);
    c.h = c.to = c.from = h;
    cubes.set(s.id, g);
  };
  const cubeAnchor = (l: Lit): [number, number] | null => {
    const g = l.kind === 'seg' ? cubes.get(l.id) : undefined;
    return g?.dataset.sx ? [Number(g.dataset.sx), Number(g.dataset.sy)] : null;
  };

  // Selection flies the camera to the selected thing (author 2026-12-13: «rotazione/zoom automatica per la gestione
  // del rischio» that the far side hides entries). `focusOf` gives the world point to centre and, for A, the azimuth
  // that turns it to the front.
  let focusOf: (l: Lit) => { p: P3; az?: number } | null = () => null;
  const kindVar: Record<string, string> = { lavoro: 'var(--link)', studio: 'var(--face3)', ricerca: 'var(--face3)', progetto: 'var(--face1)', corso: 'var(--face1)', certificazione: 'var(--face1)', comunita: 'var(--face2)' };
  const tint = (g: SVGGElement, s: Segment) => g.style.setProperty('--top', kindVar[s.kind] ?? 'var(--face2)');
  const line = (q: [number, number, number][]) => 'M' + q.map((x) => f1(x[0]) + ' ' + f1(x[1])).join('L');

  if (form === 'elica') {
    const he = elicoide(model);
    // Everything that is drawn shares one painter's order, far to near, rewritten every frame into a pool of paths:
    // surface pieces, the walls under the edges (body) and the year grooves (detail). The class says what an item is
    // (bare surface by era parity, or a segment by kind), how lit it is, and whether it is highlighted.
    type Item = { pts: P3[]; owner: string | null; era: string | null; kind: 'face' | 'rim' | 'year'; area: number };
    const newell = (q: P3[]) => {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; nx += (u[1] - w[1]) * (u[2] + w[2]); ny += (u[2] - w[2]) * (u[0] + w[0]); nz += (u[0] - w[0]) * (u[1] + w[1]); }
      return Math.max(1e-6, Math.hypot(nx, ny, nz) / 2);
    };
    const eraIdx = new Map(model.eras.map((e, i) => [e.id, i]));
    // Per geometry, everything a frame needs is allocated once: projected points go to one flat buffer, the painter's
    // order is an index sort, and nothing reads the DOM back.
    const build = (h: typeof he) => {
      const items: Item[] = [
        ...h.pieces.map((p) => ({ pts: p.pts, owner: p.owner, era: p.era, kind: 'face' as const, area: newell(p.pts) })),
        ...h.rims.map((p) => ({ pts: p.pts, owner: p.owner, era: p.era, kind: 'rim' as const, area: newell(p.pts) })),
        ...h.years.map((q) => ({ pts: q, owner: null, era: null, kind: 'year' as const, area: 1 })),
      ];
      const offs: number[] = [];
      let total = 0;
      for (const it of items) { offs.push(total); total += it.pts.length; }
      return {
        items, offs, sx: new Float64Array(total), sy: new Float64Array(total),
        depthOf: new Float64Array(items.length), faceOf: new Float64Array(items.length), orderIdx: items.map((_, i) => i),
        kindCls: items.map((it) => (it.owner ? `seg k-${segOf.get(it.owner)!.kind}` : it.era ? `bare e${(eraIdx.get(it.era)! % 2) ? 'o' : 'e'}` : 'bare gap')),
      };
    };
    const { items, offs, sx, sy, depthOf, faceOf, orderIdx, kindCls } = build(he);
    for (const p of he.pieces) for (let k = 0; k < p.pts.length; k += 3) pts.push(p.pts[k]);
    // Each pool slot remembers what it last wrote (class, id, era, d) so only changes reach the DOM.
    const pool = items.map(() => mkPath('cx-hx'));
    const lastCls: string[] = pool.map(() => ''), lastId: string[] = pool.map(() => ''), lastEra: string[] = pool.map(() => ''), lastD: string[] = pool.map(() => '');
    // data-id / data-era only change when a slot changes entry (tests and the DOM read them); hit-testing reads `hitOf`.
    const domId: string[] = pool.map(() => ''), domEra: string[] = pool.map(() => '');
    const segLit = new Map(model.segments.map((x) => [x.id, { kind: 'seg' as const, id: x.id }]));
    const eraLit = new Map(model.eras.map((x) => [x.id, { kind: 'era' as const, id: x.id }]));
    // Sketch: the inner and outer edges of the ribbon, a tick across it where each era begins; the lit entry (or era)
    // along the middle of its lane.
    const SK = 16 * he.turns, tAt = (k: number) => k / SK;
    const edges = [0, he.lanes].map((u) => Array.from({ length: SK + 1 }, (_, k) => he.at(tAt(k), u)));
    const ticks = model.eras.filter((e) => e.t0 > 0).map((e) => [he.at(e.t0, 0), he.at(e.t0, he.lanes)]);
    const litPts = (l: Lit | null): P3[] => {
      if (!l) return [];
      const span = l.kind === 'seg' ? he.spans.get(l.id) : (() => { const e = model.eras.find((x) => x.id === l.id); return e ? [e.t0, e.t1] as [number, number] : undefined; })();
      if (!span) return [];
      const u = l.kind === 'seg' ? (segOf.get(l.id)?.lane ?? 0) + 0.5 : he.lanes / 2, n = Math.max(2, Math.ceil((span[1] - span[0]) * SK));
      return Array.from({ length: n + 1 }, (_, k) => he.at(span[0] + ((span[1] - span[0]) * k) / n, u));
    };
    sketch = (P) => {
      let d = '';
      for (const e of edges) d += line(e.map(P));
      for (const t of ticks) d += line(t.map(P));
      sk.setAttribute('d', d);
      const h = litPts(shown());
      skHi.setAttribute('d', h.length ? line(h.map(P)) : '');
    };
    overlay = (P) => {
      const lit = shown(), litEra = eraOfLit(lit);
      let fmax = 1e-6;
      for (let n = 0; n < items.length; n++) {
        const it = items[n], o = offs[n], m = it.pts.length;
        let depth = 0;
        for (let k = 0; k < m; k++) { const q = P(it.pts[k]); sx[o + k] = q[0]; sy[o + k] = q[1]; depth += q[2]; }
        let area = 0;
        for (let k = 0; k < m; k++) { const a = o + k, b = o + ((k + 1) % m); area += sx[a] * sy[b] - sx[b] * sy[a]; }
        // A groove lies on the surface: nudge it nearer so it is painted just after the piece under it.
        depthOf[n] = depth / m + (it.kind === 'year' ? 4 : 0);
        faceOf[n] = Math.abs(area) / 2 / it.area;
        if (it.kind === 'face' && faceOf[n] > fmax) fmax = faceOf[n];
      }
      orderIdx.sort((a, b) => depthOf[a] - depthOf[b]);
      // Consecutive items (in painter's order) with the same class, entry and era go into one path: the same picture
      // and the same hit target, with far fewer elements to rewrite and paint.
      let slot = -1, runKey = '', d = '';
      const flush = () => {
        if (slot < 0) return;
        const el = pool[slot];
        if (lastD[slot] !== d) { el.setAttribute('d', d); lastD[slot] = d; }
      };
      for (let i = 0; i < orderIdx.length; i++) {
        const n = orderIdx[i], it = items[n], o = offs[n], m = it.pts.length;
        let cls: string;
        if (it.kind === 'year') cls = 'cx-hx yr';
        else {
          const shade = it.kind === 'rim' ? 0 : Math.min(3, Math.floor((faceOf[n] / fmax) * 4));
          cls = `cx-hx ${it.kind === 'rim' ? 'rim ' : ''}l${shade} ` + kindCls[n];
          if (it.owner && lit?.kind === 'seg' && it.owner === lit.id) cls += ' hot';
          else if (it.owner && lit?.kind === 'seg') cls += ' dim'; // the others step back: the lit one stands out in every theme
          else if (litEra && it.era === litEra) cls += ' zone';
        }
        const id = it.owner ?? '', era = it.owner ? '' : it.era ?? '';
        const key = cls + '|' + id + '|' + era;
        if (key !== runKey) {
          flush();
          slot++; runKey = key; d = '';
          const el = pool[slot];
          if (lastCls[slot] !== cls) { el.setAttribute('class', cls); lastCls[slot] = cls; }
          if (lastId[slot] !== id || lastEra[slot] !== era) { hitOf.set(el, id ? segLit.get(id)! : era ? eraLit.get(era)! : null); lastId[slot] = id; lastEra[slot] = era; }
          if (domId[slot] !== id) { el.dataset.id = id; domId[slot] = id; }
          if (domEra[slot] !== era) { el.dataset.era = era; domEra[slot] = era; }
        }
        d += 'M' + f1(sx[o]) + ' ' + f1(sy[o]);
        for (let k = 1; k < m; k++) d += 'L' + f1(sx[o + k]) + ' ' + f1(sy[o + k]);
        if (it.kind !== 'year') d += 'Z';
      }
      flush();
      for (let j = slot + 1; j < pool.length; j++) {
        if (lastD[j] !== '') { pool[j].setAttribute('d', ''); lastD[j] = ''; }
        if (lastId[j] !== '' || lastEra[j] !== '') { hitOf.set(pool[j], null); lastId[j] = ''; lastEra[j] = ''; }
        if (domId[j] !== '' || domEra[j] !== '') { pool[j].dataset.id = ''; pool[j].dataset.era = ''; domId[j] = ''; domEra[j] = ''; }
      }
    };
    const eraPoint = (id: string) => { const e = model.eras.find((x) => x.id === id); return e ? he.at((e.t0 + e.t1) / 2, he.lanes) : null; };
    const pointOf = (l: Lit) => (l.kind === 'seg' ? (segOf.get(l.id) ? he.place(segOf.get(l.id)!) : null) : eraPoint(l.id));
    anchorOf = (P, l) => { const w = pointOf(l); if (!w) return null; const q = P(w); return [q[0], q[1]]; };
    focusOf = (l) => {
      const w = pointOf(l);
      if (!w) return null;
      // Projector: depth grows with sin(θ + az), so the front of the stage faces θ = 90° − az.
      const theta = (Math.atan2(w[1] - SPAN / 2, w[0] - SPAN / 2) * 180) / Math.PI;
      return { p: w, az: 90 - theta };
    };
  } else if (form === 'strati') {
    const st = strataMorbidi(model);
    // Per layer, bottom to top: the underside grid (faint), the struts that show its thickness (only when lit), the top
    // quads and the top grid, each split in three opacity buckets so the layer fades out with no edge.
    const top0 = st.grid((x, y) => [x, y, 0]);
    const bucketOf = (i: number, j: number) => st.fade((top0[j][i][0] + top0[j][i + 1][0]) / 2, (top0[j][i][1] + top0[j + 1][i][1]) / 2);
    const layers = st.layers.map((L) => {
      const g = eng.mk('g', { class: `cx-layer ${L.i % 2 ? 'odd' : 'even'}`, 'data-era': L.era }, gFull);
      const mk = (cls: string) => eng.mk('path', { class: cls }, g);
      return {
        L, g, top: st.grid(L.top), bot: st.grid(L.bottom),
        under: [0, 1, 2].map((b) => mk(`cx-under f${b}`)), struts: mk('cx-struts'),
        fill: [0, 1, 2].map((b) => mk(`cx-top f${b}`)), mesh: [0, 1, 2].map((b) => mk(`cx-mesh f${b}`)),
      };
    });
    for (const s of model.segments) {
      const z0 = st.z(s.t0), z1 = st.z(s.t1);
      add(s, { x: st.x(s.lane), y: SPAN / 2, z: z0, s: 22 }, Math.max(4, z1 - z0));
      tint(cubes.get(s.id)!, s);
    }
    // Fit and label placement use the core of the layers, where the entries stand, not the faded border.
    const [cw, cd] = st.core;
    for (const L of st.layers) for (const x of [-1, 1]) for (const y of [-1, 1]) pts.push(L.top(SPAN / 2 + (x * cw) / 2, SPAN / 2 + (y * cd) / 2), L.bottom(SPAN / 2 + (x * cw) / 2, SPAN / 2 + (y * cd) / 2));
    // CHI3D-9: each grid point is projected and formatted once per frame and its string reused by every cell that
    // touches it; the underside is projected only for the lit layer, the only one that draws it. During a camera flight
    // the grid is drawn at half resolution (every other node, the last row and column kept); at rest, in full.
    const nodes = (n: number, k: number) => { const r: number[] = []; for (let i = 0; i < n; i += k) r.push(i); r.push(n); return r; };
    const I = nodes(st.nx, 1), J = nodes(st.ny, 1);
    const sT: string[][] = Array.from({ length: st.ny + 1 }, () => new Array<string>(st.nx + 1).fill(''));
    const sB: string[][] = Array.from({ length: st.ny + 1 }, () => new Array<string>(st.nx + 1).fill(''));
    const fmt = (P: Project, g: P3[][], out: string[][]) => {
      for (const j of J) for (const i of I) { const q = P(g[j][i]); out[j][i] = f1(q[0]) + ' ' + f1(q[1]); }
      return out;
    };
    // Sketch: the outline of each layer's core (where the entries stand), the lit layer's in the highlight colour.
    const rim = (f: (x: number, y: number) => P3) => {
      const r: P3[] = [], n = 6;
      for (let k = 0; k < 4 * n; k++) {
        const side = Math.floor(k / n), q = (k % n) / n;
        const x = side === 0 ? -1 + 2 * q : side === 1 ? 1 : side === 2 ? 1 - 2 * q : -1, y = side === 0 ? -1 : side === 1 ? -1 + 2 * q : side === 2 ? 1 : 1 - 2 * q;
        r.push(f(SPAN / 2 + (x * cw) / 2, SPAN / 2 + (y * cd) / 2));
      }
      r.push(r[0]);
      return r;
    };
    const outlines = st.layers.map((L) => ({ era: L.era, top: rim(L.top) }));
    sketch = (P) => {
      const litEra = eraOfLit(shown());
      let d = '', h = '';
      for (const o of outlines) { const s = line(o.top.map(P)); if (o.era === litEra) h += s; else d += s; }
      sk.setAttribute('d', d); skHi.setAttribute('d', h);
    };
    overlay = (P) => {
      const litEra = eraOfLit(shown());
      for (const y of layers) {
        const lit = litEra === y.L.era;
        const T = fmt(P, y.top, sT), B = lit ? fmt(P, y.bot, sB) : null;
        const fill = ['', '', ''], mesh = ['', '', ''], under = ['', '', ''];
        for (let jj = 0; jj + 1 < J.length; jj++) for (let ii = 0; ii + 1 < I.length; ii++) {
          const j = J[jj], i = I[ii], j2 = J[jj + 1], i2 = I[ii + 1];
          const b = bucketOf(i, j);
          if (b > 2) continue;
          fill[b] += 'M' + T[j][i] + 'L' + T[j][i2] + 'L' + T[j2][i2] + 'L' + T[j2][i] + 'Z';
          mesh[b] += 'M' + T[j2][i] + 'L' + T[j][i] + 'L' + T[j][i2];
          if (B) under[b] += 'M' + B[j2][i] + 'L' + B[j][i] + 'L' + B[j][i2];
        }
        y.fill.forEach((el, k) => el.setAttribute('d', fill[k]));
        y.mesh.forEach((el, k) => el.setAttribute('d', mesh[k]));
        y.under.forEach((el, k) => el.setAttribute('d', under[k]));
        // Thickness, when lit: a vertical strut every other node of the visible part, from the underside to the top.
        let struts = '';
        if (B) for (let j = 0; j <= st.ny; j += 2) for (let i = 0; i <= st.nx; i += 2) {
          if (st.fade(y.top[j][i][0], y.top[j][i][1]) > 1) continue;
          struts += 'M' + B[j][i] + 'L' + T[j][i];
        }
        y.struts.setAttribute('d', struts);
        y.g.classList.toggle('zone', lit);
      }
    };
    const eraPoint = (id: string): P3 | null => { const L = st.layers.find((x) => x.era === id); return L ? [SPAN / 2 + cw / 2, SPAN / 2, (L.zb + L.zt) / 2] : null; };
    anchorOf = (P, l) => {
      if (l.kind === 'era') { const w = eraPoint(l.id); if (!w) return null; const q = P(w); return [q[0], q[1]]; }
      return cubeAnchor(l);
    };
    focusOf = (l) => {
      if (l.kind === 'era') { const w = eraPoint(l.id); return w ? { p: [SPAN / 2, SPAN / 2, w[2]] } : null; }
      const s = segOf.get(l.id);
      return s ? { p: [st.x(s.lane), SPAN / 2, (st.z(s.t0) + st.z(s.t1)) / 2] } : null;
    };
  } else {
    const se = sentieroCurvo(model);
    // The floor: a relief grid larger than the home's, fading out towards its border (three opacity buckets), and the
    // zones: floor cells near the trail tinted by the era of the nearest trail point, one path per era.
    const N = 30, cs = se.size / N;
    const fade = (x: number, y: number) => { const r = Math.max(Math.abs(x - SPAN / 2), Math.abs(y - SPAN / 2)) / (se.size / 2); return r < 0.6 ? 0 : r < 0.82 ? 1 : 2; };
    const gp = (x: number, y: number): P3 => [x, y, se.ground(x, y)];
    // CHI3D-9: the floor lines and the zone cells all sit on a half-cell lattice, so each frame projects and formats
    // every lattice point once and the paths are joined from precomputed indices.
    const M = 2 * N + 1, at = (ii: number, jj: number) => jj * M + ii;
    const need = new Uint8Array(M * M);
    const use = (k: number) => { need[k] = 1; return k; };
    const lines: number[][][] = [[], [], []];
    for (let k = 0; k <= N; k++) for (let j = 0; j < N; j++) {
      const a = se.x0 + k * cs, b0 = se.y0 + j * cs;
      lines[fade(a, b0 + cs / 2)].push([0, 1, 2].map((h) => use(at(2 * k, 2 * j + h))));
      lines[fade(b0 + cs / 2, a)].push([0, 1, 2].map((h) => use(at(2 * j + h, 2 * k))));
    }
    const linePaths = [0, 1, 2].map((b) => mkPath(`cx-floor f${b}`));
    const zoneCells = new Map<string, number[][]>();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = se.x0 + (i + 0.5) * cs, y = se.y0 + (j + 0.5) * cs;
      const n = se.nearest(x, y);
      const era = n.d < 70 ? se.eraAt(n.t) : null;
      if (!era) continue;
      const q = [at(2 * i, 2 * j), at(2 * i + 2, 2 * j), at(2 * i + 2, 2 * j + 2), at(2 * i, 2 * j + 2)].map(use);
      (zoneCells.get(era) ?? zoneCells.set(era, []).get(era)!).push(q);
    }
    const lattice: { k: number; p: P3 }[] = [];
    for (let k = 0; k < M * M; k++) if (need[k]) { const x = se.x0 + ((k % M) * cs) / 2, y = se.y0 + (Math.floor(k / M) * cs) / 2; lattice.push({ k, p: gp(x, y) }); }
    const ls: string[] = new Array(M * M).fill('');
    const zones = model.eras.map((e, i) => ({ e, cells: zoneCells.get(e.id) ?? [], el: eng.mk('path', { class: `cx-zone ${i % 2 ? 'odd' : 'even'}`, 'data-era': e.id }, gFull) }));
    const trail = mkPath('cx-path', eng.gLinks); // drawn in both states, so outside cx-full
    const trailFly = Array.from({ length: 61 }, (_, k) => se.spine(k / 60));
    const trailPts = Array.from({ length: 241 }, (_, k) => se.spine(k / 240));
    for (const s of model.segments) {
      const b = se.place(s);
      add(s, { x: b[0], y: b[1], z: b[2], s: se.cube }, se.height(s));
      tint(cubes.get(s.id)!, s);
    }
    for (const x of [se.x0, se.x0 + se.size]) for (const y of [se.y0, se.y0 + se.size]) pts.push([x, y, 0], [x, y, 150]);
    // Sketch: the edge of the ground (the relief along the border), the trail, and the lit era's stretch of trail.
    const border: P3[] = [];
    for (let k = 0; k <= 4 * N; k++) {
      const side = Math.floor(Math.min(k, 4 * N - 1) / N), q = (k - side * N) / N;
      const x = side === 0 ? q : side === 1 ? 1 : side === 2 ? 1 - q : 0, y = side === 0 ? 0 : side === 1 ? q : side === 2 ? 1 : 1 - q;
      border.push(gp(se.x0 + x * se.size, se.y0 + y * se.size));
    }
    sketch = (P) => {
      sk.setAttribute('d', line(border.map(P)));
      trail.setAttribute('d', line(trailFly.map(P)));
      const e = model.eras.find((x) => x.id === eraOfLit(shown()));
      skHi.setAttribute('d', e ? line(Array.from({ length: 13 }, (_, k) => se.spine(e.t0 + ((e.t1 - e.t0) * k) / 12)).map(P)) : '');
    };
    overlay = (P) => {
      for (const { k, p } of lattice) { const q = P(p); ls[k] = f1(q[0]) + ' ' + f1(q[1]); }
      lines.forEach((b, k) => { let d = ''; for (const l of b) d += 'M' + ls[l[0]] + 'L' + ls[l[1]] + 'L' + ls[l[2]]; linePaths[k].setAttribute('d', d); });
      const litEra = eraOfLit(shown());
      for (const z of zones) { let d = ''; for (const c of z.cells) d += 'M' + ls[c[0]] + 'L' + ls[c[1]] + 'L' + ls[c[2]] + 'L' + ls[c[3]] + 'Z'; z.el.setAttribute('d', d); z.el.classList.toggle('zone', litEra === z.e.id); }
      trail.setAttribute('d', line(trailPts.map(P)));
    };
    const eraPoint = (id: string): P3 | null => { const e = model.eras.find((x) => x.id === id); return e ? se.spine((e.t0 + e.t1) / 2) : null; };
    anchorOf = (P, l) => {
      if (l.kind === 'era') { const w = eraPoint(l.id); if (!w) return null; const q = P(w); return [q[0], q[1]]; }
      return cubeAnchor(l);
    };
    focusOf = (l) => {
      if (l.kind === 'era') { const w = eraPoint(l.id); return w ? { p: w } : null; }
      const s = segOf.get(l.id);
      return s ? { p: se.place(s) } : null;
    };
  }

  const litOf = (t: EventTarget | null): Lit | null => {
    const h = hitOf.get(t as Element);
    if (h !== undefined) return h;
    const el = (t as Element | null)?.closest?.('[data-id], [data-era]') as SVGElement | null;
    if (!el) return null;
    const id = el.dataset.id, era = el.dataset.era;
    return id ? { kind: 'seg', id } : era ? { kind: 'era', id: era } : null;
  };
  const same = (a: Lit | null, b: Lit | null) => a?.kind === b?.kind && a?.id === b?.id;
  function refresh() {
    const lit = shown();
    for (const [k, g] of cubes) g.classList.toggle('hot', lit?.kind === 'seg' && k === lit.id);
    for (const b of fig.querySelectorAll<HTMLButtonElement>('.cx-list button')) b.setAttribute('aria-pressed', String(selected?.kind === 'seg' && b.dataset.id === selected.id));
    eng.draw();
  }
  function select(l: Lit | null) {
    selected = l;
    if (onPage) openCard(l?.kind === 'seg' ? l.id : null);
    if (l?.kind === 'seg') { const i = infoOf.get(l.id)!; live.textContent = `${i.label} · ${i.when} · era «${i.era}»${i.check ? ' · da verificare' : ''}`; }
    else if (l) { const e = eraOf.get(l.id)!; live.textContent = `Era «${e.title}» · ${e.when}`; }
    else live.textContent = '';
    // Fly: to the selection (turned to the front in A, a little closer), or back to the whole form.
    const f = l ? focusOf(l) : null;
    focus = f ? f.p : null;
    if (f?.az !== undefined) { const target = f.az - 45; v.rot = target + 360 * Math.round((v.rot - target) / 360); }
    v.zoom = baseZoom * (f ? (onPage ? 1.15 : 1.3) : 1); v.panX = 0; v.panY = 0;
    refresh();
    eng.fly(cam(), false);
  }
  svg.addEventListener('pointermove', (ev) => {
    if (ev.buttons) return; // a drag, not a hover
    const l = litOf(ev.target);
    if (!same(l, hover)) { hover = l; refresh(); }
  });
  svg.addEventListener('pointerleave', () => { if (hover) { hover = null; refresh(); } });
  svg.addEventListener('click', (ev) => { if (input.gestured()) return; const l = litOf(ev.target); select(same(l, selected) ? null : l); });
  fig.querySelectorAll<HTMLButtonElement>('.cx-list button').forEach((b) => b.addEventListener('click', () => select({ kind: 'seg', id: b.dataset.id! })));
  // Keys on the stage: Left/Right step through the entries in time, Escape clears (Shift+arrows pan, Q/E rotate, R/F
  // tilt, +/- zoom: gestures3d).
  svg.addEventListener('keydown', (ev) => {
    if (ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') { select(null); return; }
    const dir = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    ev.preventDefault();
    const i = selected?.kind === 'seg' ? order.indexOf(selected.id) : dir > 0 ? -1 : order.length;
    select({ kind: 'seg', id: order[Math.min(order.length - 1, Math.max(0, i + dir))] });
  });

  // ---- CHI4-4: the card of the chosen entry (page only), and the ring and tether that tie it to the scene.
  function openCard(id: string | null) {
    if (!card || !cardBody) return;
    const tpl = id ? app!.querySelector<HTMLTemplateElement>(`template[data-card="${id}"]`) : null;
    if (!tpl) { card.hidden = true; cardBody.replaceChildren(); svg.classList.remove('has-sel'); readCard(); return; }
    cardBody.replaceChildren(tpl.content.cloneNode(true));
    card.hidden = false;
    card.dataset.id = id!;
    svg.classList.add('has-sel');
    readCard();
  }
  const ringBack = eng.mk('circle', { class: 'cx-ring-back', r: 13 }, eng.gFront) as SVGCircleElement;
  const ring = eng.mk('circle', { class: 'cx-ring', r: 13 }, eng.gFront) as SVGCircleElement;
  ring.style.display = ringBack.style.display = 'none';
  function tie(P: Project) {
    if (!onPage) return;
    const a = selected?.kind === 'seg' ? anchorOf(P, selected) : null;
    ring.style.display = ringBack.style.display = a ? '' : 'none';
    if (!a) { tether!.classList.remove('on'); return; }
    for (const c of [ring, ringBack]) { c.setAttribute('cx', f1(a[0])); c.setAttribute('cy', f1(a[1])); }
    if (!cardBox) { tether!.classList.remove('on'); return; }
    // A soft line from the ring to the nearest point of the card's edge (stage and root share their origin).
    const { l, t, r, b } = cardBox;
    const x1 = Math.max(l, Math.min(r, a[0])), y1 = Math.max(t, Math.min(b, a[1])), d = Math.hypot(x1 - a[0], y1 - a[1]);
    if (d < 20) { tether!.classList.remove('on'); return; }
    const k = 15 / d, x0 = a[0] + (x1 - a[0]) * k, y0 = a[1] + (y1 - a[1]) * k;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.min(60, d * 0.15);
    tPath!.setAttribute('d', `M${f1(x0)} ${f1(y0)}Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}`);
    tether!.classList.add('on');
  }

  // ---- The label: beside the form (right, else left, else the top band), joined to its anchor by a leader line.
  const tip = eng.mk('g', { class: 'cx-tip' }, eng.gFront) as SVGGElement;
  const lead = eng.mk('path', { class: 'cx-lead' }, tip);
  const dot = eng.mk('circle', { class: 'cx-dot', r: 3.5 }, tip);
  const back = eng.mk('rect', { class: 'cx-tipback', rx: 4 }, tip);
  const text = eng.mk('text', { class: 'cx-tiptext' }, tip);
  // Five lines: up to two bold (the label, split at « · » when one line does not fit beside the form), three details.
  const lines = ['cx-t1', 'cx-t1', 'cx-t2', 'cx-t2', 'cx-t2'].map((cls) => eng.mk('tspan', { class: cls }, text) as SVGTSpanElement);
  // Text widths are cached per class and string: measuring inside a frame would force a layout too.
  const widths = new Map<string, number>();
  const textWidth = (t: SVGTSpanElement) => {
    const s = t.textContent ?? '';
    if (!s) return 0;
    const k = t.getAttribute('class') + '|' + s;
    let v = widths.get(k);
    if (v === undefined) { v = t.getComputedTextLength(); widths.set(k, v); }
    return v;
  };
  function labels(P: Project) {
    const lit = onPage && !hover && selected?.kind === 'seg' ? null : onPage && hover && same(hover, selected) && selected?.kind === 'seg' ? null : shown();
    const a = lit ? anchorOf(P, lit) : null;
    if (!lit || !a) { tip.style.display = 'none'; return; }
    tip.style.display = '';
    let head: string, details: string[];
    if (lit.kind === 'seg') { const i = infoOf.get(lit.id)!; head = i.label; details = [i.when, `era «${i.era}»`, i.check ? 'da verificare' : '']; }
    else { const e = eraOf.get(lit.id)!; head = `Era · ${e.title}`; details = [e.when, '', '']; }
    let x0 = Infinity, x1 = -Infinity;
    for (const p of pts) { const q = P(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
    const { w, h } = size();
    x0 = Math.max(0, x0); x1 = Math.min(w, x1);
    const fill = (hd: string[]) => {
      const all = [hd[0], hd[1] ?? '', ...details];
      // Only changes reach the DOM: rewriting the same text every frame of a flight costs a text layout each time.
      lines.forEach((t, k) => { if (t.textContent !== all[k]) { t.textContent = all[k]; t.style.display = all[k] ? '' : 'none'; } });
      return Math.max(...lines.map((t) => textWidth(t)));
    };
    const fits = (tw: number) => (x1 + GAP + tw + 8 <= w ? 'right' : x0 - GAP - tw - 8 >= 0 ? 'left' : null);
    let tw = fill([head]), side = fits(tw);
    const cut = head.indexOf(' · ');
    if (!side && cut > 0) { tw = fill([head.slice(0, cut), head.slice(cut + 3)]); side = fits(tw); }
    if (!side) tw = fill([head]);
    const shownLines = lines.filter((t) => t.textContent);
    const th = (shownLines.length - 1) * 16;
    const where = side ?? 'top';
    const ty = where === 'top' ? 18 : Math.min(h - 8 - th, Math.max(18, a[1] - th / 2));
    const tx = where === 'right' ? x1 + GAP : where === 'left' ? x0 - GAP : Math.min(w - tw - 8, Math.max(8, a[0] - tw / 2));
    text.setAttribute('text-anchor', where === 'left' ? 'end' : 'start');
    shownLines.forEach((t, k) => { t.setAttribute('x', f1(tx)); t.setAttribute('y', f1(ty + k * 16)); });
    // The box behind the text from the cached widths (getBBox would force a layout every frame): the first baseline
    // is ty, lines are 16 px apart, a 0.9rem line rises about 12 px above its baseline and descends about 4.
    const bb = { x: where === 'left' ? tx - tw : tx, y: ty - 12, width: tw, height: th + 16 };
    back.setAttribute('x', f1(bb.x - 6)); back.setAttribute('y', f1(bb.y - 4)); back.setAttribute('width', f1(bb.width + 12)); back.setAttribute('height', f1(bb.height + 8));
    const end = where === 'right' ? [tx - 6, ty - 4] : where === 'left' ? [tx + 6, ty - 4] : [a[0], ty + th + 8];
    lead.setAttribute('d', `M${f1(a[0])} ${f1(a[1])}L${f1(end[0])} ${f1(end[1])}`);
    dot.setAttribute('cx', f1(a[0])); dot.setAttribute('cy', f1(a[1]));
  }

  // ---- Camera: focus on the centre of the form, zoom so its bounding sphere fits; gestures and keys from gestures3d.
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const c = lo.map((x, k) => (x + hi[k]) / 2);
  const radius = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const cam = (): Camera => { const f = focus ?? c; return { az: 45 + v.rot, tilt: ISO + v.tiltOff, zoom: fit * v.zoom, fx: f[0], fy: f[1], fz: f[2], focal: 4200 }; };
  let introUntil = 0; // while the entrance flies, a resize (the panel just shown) retargets the flight instead of cutting it
  const fitNow = () => {
    measure(); const { w, h } = size();
    let r = w >= WIDE ? Math.min(w * 0.36, h * 0.46) : Math.min(w * 0.46, (h - BAND) * 0.46);
    if (besideText()) { const { L, R } = span(); r = Math.min(r, h * 0.44, Math.max(80, (R - L) / 2)); }
    fit = r / radius;
  };
  const refit = () => { readCard(); fitNow(); if (performance.now() < introUntil) eng.fly(cam(), false); else eng.jump(cam()); };
  const input = attachViewInput({
    stage, svg, pad: fig.querySelector<HTMLElement>('.x3d-pad'), v, lim: { zmin: 0.5, zmax: 4, tmin: 15, tmax: 88 },
    centre: () => { const r = svg.getBoundingClientRect(), h0 = home(); return { x: r.left + h0.x, y: r.top + h0.y }; },
    follow: () => eng.jump(cam()), step: () => eng.fly(cam(), false),
    touch: 'one', wheel: 'ctrl', primary: 'orbit',
  });
  new ResizeObserver(refit).observe(svg);
  refit();
  /** Entrance: the first time the view is shown the camera arrives turning and closing in (skipped with motion off).
   *  On a lens change it does not: the lens's defocus is the transition, and a camera flight under it halved the frame
   *  rate on the runner (CHI3D-9, 2026-12-18). */
  return {
    close() { if (selected) select(null); },
    intro(sweep = true) {
      fitNow();
      const end = cam();
      if (!sweep) { introUntil = 0; eng.jump(end); return; }
      introUntil = performance.now() + 1200;
      if (moving()) eng.jump({ ...end, az: end.az - 75, tilt: Math.max(15, end.tilt - 18), zoom: end.zoom * 0.5 });
      eng.fly(end, false);
    },
  };
}

/** Photo slot, 3D variant (CHI-D15): the photo on one face of an isometric cube, mapped with an affine transform. */

// ---- The lens selector (author 2026-12-13: «un selettore/pannello che mi faccia scegliere tra le 3 forme; usa delle
// transizioni»; 2026-12-18: a filter wheel, «la 1 con la 3», and «per ogni lente una transizione con una sfocatura
// diversa dalle altre»). A radio group drawn as a telescope filter wheel: the chosen lens turns to the notch, the form
// comes into focus with its own blur, its camera flies in; the choice is kept in the URL hash. Motion off: it appears.
if (app) lensView(app);

function lensView(app: HTMLElement) {
const always = app.dataset.cx === 'always';
const figs = [...app.querySelectorAll<HTMLElement>('figure.cx-form')];
let intros: Map<string, { intro(sweep?: boolean): void; close(): void }> | null = null; // engines start the first time the view is shown
const lenses = [...app.querySelectorAll<HTMLButtonElement>('.cx-wheel [role="radio"]')];
const rot = app.querySelector<HTMLElement>('.cx-wheel-rot')!;
const lensN = app.querySelector('.cx-lens-n')!, lensName = app.querySelector('.cx-lens-name')!, lensLine = app.querySelector('.cx-lens-line')!, lensFrase = app.querySelector('.cx-lens-frase')!;
const blurG = document.getElementById('cx-blur-g')!;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage off: the choice lasts for this page */ } } };
const LENS_KEY = 'chi-lente', VIEW_KEY = 'chi-vista';
/** One defocus per lens: x/y weights of the Gaussian (isotropic, vertical, horizontal), its peak and the starting move. */
const FOCUS: Record<string, { sx: number; sy: number; peak: number; from: string }> = {
  elica: { sx: 1, sy: 1, peak: 9, from: 'rotate(-6deg) scale(0.96)' }, // Orbite: the image spins into focus
  strati: { sx: 0.15, sy: 1, peak: 16, from: 'translateY(-1rem)' }, // Strati: it settles from above, like sediment
  sentiero: { sx: 1, sy: 0.15, peak: 16, from: 'translateX(1.5rem)' }, // Cammino: a step along the way
};
const FOCUS_MS = 650;
let focusRun = 0;
function focusIn(f: HTMLElement, id: string) {
  const run = ++focusRun, b = FOCUS[id];
  if (!b || !moving()) return;
  f.animate([{ transform: b.from, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: FOCUS_MS, easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)' });
  // CHI4-11 (author 2026-12-26, «Sì, togli la sfocatura»): on /chi/, where the scene fills the screen, the lens keeps
  // its own entrance movement and fade but no blur: blurring the full-screen figure cost 6–10 fps on every lens.
  if (!always) return;
  f.style.filter = 'url(#cx-blur)';
  const t0 = performance.now();
  const step = (now: number) => {
    if (run !== focusRun) { f.style.filter = ''; return; }
    const p = Math.min(1, (now - t0) / FOCUS_MS), s = b.peak * (1 - p) ** 3;
    blurG.setAttribute('stdDeviation', `${(b.sx * s).toFixed(2)} ${(b.sy * s).toFixed(2)}`);
    if (p < 1) requestAnimationFrame(step); else f.style.filter = '';
  };
  requestAnimationFrame(step);
}
let turn = 0;
let current = '';
function choose(id: string, focusLens = false) {
  if (!figs.some((f) => f.dataset.form === id)) id = 'strati';
  current = id;
  const i = lenses.findIndex((l) => l.dataset.form === id);
  // shortest way round to the notch
  let target = -i * (360 / lenses.length);
  while (target - turn > 180) target -= 360;
  while (turn - target > 180) target += 360;
  turn = target;
  rot.style.setProperty('--turn', `${turn}deg`);
  for (const l of lenses) { const on = l.dataset.form === id; l.setAttribute('aria-checked', String(on)); l.tabIndex = on ? 0 : -1; if (on && focusLens) l.focus(); }
  for (const f of figs) {
    const on = f.dataset.form === id;
    if (on) { lensN.textContent = String(i + 1); lensName.textContent = f.dataset.name!; lensFrase.textContent = f.dataset.frase!; lensLine.textContent = f.dataset.line!; }
    if (on === !f.hidden) continue;
    if (!on && intros) intros.get(f.dataset.form!)!.close();
    f.hidden = !on;
    if (on && intros) { focusIn(f, id); intros.get(id)!.intro(false); }
  }
  // The examples keep the lens in the URL hash; /chi/ remembers it (its hash belongs to the page's anchors).
  if (always) { if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); } else store.set(LENS_KEY, id);
}
lenses.forEach((l, i) => {
  l.addEventListener('click', () => choose(l.dataset.form!));
  l.addEventListener('keydown', (ev) => {
    const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
    if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); choose(lenses[ev.key === 'Home' ? 0 : lenses.length - 1].dataset.form!, true); return; }
    if (!d) return;
    ev.preventDefault();
    choose(lenses[(i + d + lenses.length) % lenses.length].dataset.form!, true);
  });
});
choose((always ? location.hash.slice(1) : store.get(LENS_KEY)) || 'strati');
if (always) addEventListener('hashchange', () => choose(location.hash.slice(1)));

// ---- Mode on /chi/ (CHI3D-4, as the colophon's F4d D3): from 47.5rem × 32em with JS the lenses are the default view of
// «Il percorso»; a button switches to the text and back, remembered like Movimento. The examples page always shows them.
const root = document.documentElement;
const mq = matchMedia('(min-width: 47.5rem) and (min-height: 32em)');
const toggle = document.querySelector<HTMLButtonElement>('[data-cx-toggle]');
function start() {
  if (intros) return;
  intros = new Map(figs.map((f) => [f.dataset.form!, figure(f)]));
  intros.get(current)!.intro();
}
function apply() {
  const want = always || (mq.matches && store.get(VIEW_KEY) !== 'testo');
  root.classList.toggle('cx-wide', always || mq.matches);
  root.classList.toggle('cx3d', want);
  if (toggle) toggle.textContent = want ? 'Leggi come testo' : 'Vista a tre lenti';
  if (want) { if (intros) intros.get(current)!.intro(); else start(); }
}
// CHI4-4: the card's close button and Escape inside it clear the choice and give the focus back to the scene.
const closeCard = () => {
  if (!intros) return;
  intros.get(current)!.close();
  figs.find((f) => f.dataset.form === current)?.querySelector<SVGSVGElement>('.cx-svg')?.focus();
};
card?.querySelector('.cx-close')?.addEventListener('click', closeCard);
card?.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); closeCard(); } });
// The site header can wrap: the first screen is sized under its measured height (CHI4-1).
const hdr = document.querySelector<HTMLElement>('header.site');
if (onPage && hdr) new ResizeObserver(() => root.style.setProperty('--chi-hdr', `${hdr.offsetHeight}px`)).observe(hdr);
toggle?.addEventListener('click', () => {
  store.set(VIEW_KEY, root.classList.contains('cx3d') ? 'testo' : 'lenti');
  apply();
});
mq.addEventListener('change', apply);
apply();
}
