// Preview-only examples of the 3D forms of the timeline and of the photo slot (spec docs/spec/CHI-chi-sono.md,
// CHI3D-E and CHI-D15, author 2026-12-12). They exist so the author can judge look and UX before choosing; none of this
// ships until a form is chosen and specified (CHI3D-S5). Drawn with the shared engine (src/scripts/engine3d.ts).
//
// Second round (author's comments on the examples, 2026-12-13): A is a helicoid surface, not lines; labels appear one
// at a time, on hover or selection, beside the form with a leader line, never over it, with the zone (era) and the
// patch highlighted; rotate, tilt, pan and zoom by mouse and touch, no sliders and no panels.
import { createEngine, f1, ISO, type P3, type Project } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { box, facesViewer, SPAN, type Camera } from '../lib/graph/stage';
import { elicoide, sentieroCurvo, strataMorbidi } from '../lib/chi/shapes';
import type { Segment, TimelineModel } from '../lib/chi/timeline';

interface Info { id: string; label: string; when: string; era: string; check: boolean }
interface EraInfo { id: string; title: string; when: string }
interface Data { model: TimelineModel; info: Info[]; eras: EraInfo[] }

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
const data: Data = JSON.parse(document.getElementById('cx-data')!.textContent!);
const { model } = data;
const infoOf = new Map(data.info.map((i) => [i.id, i]));
const eraOf = new Map(data.eras.map((e) => [e.id, e]));
const segOf = new Map(model.segments.map((s) => [s.id, s]));
const order = model.segments.map((s) => s.id);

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
  const size = () => { const r = svg.getBoundingClientRect(); return { w: Math.max(1, r.width), h: Math.max(1, r.height) }; };
  /** Where the form's centre sits on the stage before panning. */
  const home = () => { const { w, h } = size(); return w >= WIDE ? { x: w * 0.3, y: h / 2 } : { x: w / 2, y: (h + BAND) / 2 }; };
  const view = () => { const { w, h } = size(); const c = home(); return { vw: w, vh: h, ox: c.x + v.panX, oy: c.y + v.panY }; };

  // ---- Hover and selection. The hovered thing wins over the selected one; with neither, no label at all.
  let hover: Lit | null = null, selected: Lit | null = null;
  let focus: P3 | null = null; // camera focus while something is selected; null = the whole form
  const shown = () => hover ?? selected;

  const pts: P3[] = []; // world points that bound the form: camera focus, zoom fit, the form's box on screen
  let overlay: (P: Project) => void = () => {};
  let anchorOf: (P: Project, l: Lit) => [number, number] | null = () => null;
  const eng = createEngine(svg, { moving, view, floor: false, overlay: (P) => overlay(P), front: (P) => labels(P) });
  const mkPath = (cls: string) => eng.mk('path', { class: cls }, eng.gLinks) as SVGPathElement;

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
  const poly = (q: [number, number, number][]) => 'M' + q.map((x) => f1(x[0]) + ' ' + f1(x[1])).join('L') + 'Z';
  const line = (q: [number, number, number][]) => 'M' + q.map((x) => f1(x[0]) + ' ' + f1(x[1])).join('L');

  if (form === 'elica') {
    const he = elicoide(model);
    // Everything that is drawn shares one painter's order, far to near, rewritten every frame into a pool of paths:
    // surface pieces, the walls under the edges (body) and the year grooves (detail). The class says what an item is
    // (bare surface by era parity, or a segment by kind), how lit it is, and whether it is highlighted.
    type Item = { pts: P3[]; owner: string | null; era: string | null; kind: 'face' | 'rim' | 'year'; area: number; ta: number; tb: number; lane: number };
    const newell = (q: P3[]) => {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; nx += (u[1] - w[1]) * (u[2] + w[2]); ny += (u[2] - w[2]) * (u[0] + w[0]); nz += (u[0] - w[0]) * (u[1] + w[1]); }
      return Math.max(1e-6, Math.hypot(nx, ny, nz) / 2);
    };
    const items: Item[] = [
      ...he.pieces.map((p) => ({ ...p, kind: 'face' as const, area: newell(p.pts) })),
      ...he.rims.map((p) => ({ ...p, kind: 'rim' as const, area: newell(p.pts) })),
      ...he.years.map((q) => ({ pts: q, owner: null, era: null, kind: 'year' as const, area: 1, ta: 0, tb: 0, lane: 0 })),
    ];
    const pool = items.map(() => mkPath('cx-hx'));
    const eraIdx = new Map(model.eras.map((e, i) => [e.id, i]));
    for (const p of he.pieces) for (let k = 0; k < p.pts.length; k += 3) pts.push(p.pts[k]);
    overlay = (P) => {
      const lit = shown(), litEra = eraOfLit(lit);
      const drawn = items.map((it) => {
        const q = it.pts.map(P);
        let depth = 0, area = 0;
        for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; depth += u[2]; area += u[0] * w[1] - w[0] * u[1]; }
        // A groove lies on the surface: nudge it nearer so it is painted just after the piece under it.
        return { it, q, depth: depth / q.length + (it.kind === 'year' ? 4 : 0), face: Math.abs(area) / 2 / it.area };
      }).sort((a, b) => a.depth - b.depth);
      const fmax = Math.max(1e-6, ...drawn.filter((x) => x.it.kind === 'face').map((x) => x.face));
      drawn.forEach(({ it, q, face }, i) => {
        const el = pool[i];
        el.setAttribute('d', it.kind === 'year' ? line(q) : poly(q));
        let cls: string;
        if (it.kind === 'year') cls = 'cx-hx yr';
        else {
          const shade = it.kind === 'rim' ? 0 : Math.min(3, Math.floor((face / fmax) * 4));
          cls = `cx-hx ${it.kind === 'rim' ? 'rim ' : ''}l${shade} ` + (it.owner ? `seg k-${segOf.get(it.owner)!.kind}` : it.era ? `bare e${(eraIdx.get(it.era)! % 2) ? 'o' : 'e'}` : 'bare gap');
          if (it.owner && lit?.kind === 'seg' && it.owner === lit.id) cls += ' hot';
          else if (it.owner && lit?.kind === 'seg') cls += ' dim'; // the others step back: the lit one stands out in every theme
          else if (litEra && it.era === litEra) cls += ' zone';
        }
        if (el.getAttribute('class') !== cls) el.setAttribute('class', cls);
        const id = it.owner ?? '', era = it.owner ? '' : it.era ?? '';
        if ((el.dataset.id ?? '') !== id) el.dataset.id = id;
        if ((el.dataset.era ?? '') !== era) el.dataset.era = era;
      });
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
      const g = eng.mk('g', { class: `cx-layer ${L.i % 2 ? 'odd' : 'even'}`, 'data-era': L.era }, eng.gLinks);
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
    overlay = (P) => {
      const litEra = eraOfLit(shown());
      for (const y of layers) {
        const lit = litEra === y.L.era;
        const T = y.top.map((r) => r.map(P)), B = y.bot.map((r) => r.map(P));
        const fill = ['', '', ''], mesh = ['', '', ''], under = ['', '', ''];
        for (let j = 0; j < st.ny; j++) for (let i = 0; i < st.nx; i++) {
          const b = bucketOf(i, j);
          if (b > 2) continue;
          fill[b] += poly([T[j][i], T[j][i + 1], T[j + 1][i + 1], T[j + 1][i]]);
          mesh[b] += line([T[j + 1][i], T[j][i], T[j][i + 1]]);
          if (lit) under[b] += line([B[j + 1][i], B[j][i], B[j][i + 1]]);
        }
        y.fill.forEach((el, k) => el.setAttribute('d', fill[k]));
        y.mesh.forEach((el, k) => el.setAttribute('d', mesh[k]));
        y.under.forEach((el, k) => el.setAttribute('d', under[k]));
        // Thickness, when lit: a vertical strut every other node of the visible part, from the underside to the top.
        let struts = '';
        if (lit) for (let j = 0; j <= st.ny; j += 2) for (let i = 0; i <= st.nx; i += 2) {
          if (st.fade(y.top[j][i][0], y.top[j][i][1]) > 1) continue;
          struts += line([B[j][i], T[j][i]]);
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
    const lines: P3[][][] = [[], [], []];
    for (let k = 0; k <= N; k++) for (let j = 0; j < N; j++) {
      const a = se.x0 + k * cs, b0 = se.y0 + j * cs;
      lines[fade(a, b0 + cs / 2)].push([gp(a, b0), gp(a, b0 + cs / 2), gp(a, b0 + cs)]);
      lines[fade(b0 + cs / 2, a)].push([gp(b0, a), gp(b0 + cs / 2, a), gp(b0 + cs, a)]);
    }
    const linePaths = [0, 1, 2].map((b) => mkPath(`cx-floor f${b}`));
    const zoneCells = new Map<string, P3[][]>();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = se.x0 + (i + 0.5) * cs, y = se.y0 + (j + 0.5) * cs;
      const n = se.nearest(x, y);
      const era = n.d < 70 ? se.eraAt(n.t) : null;
      if (!era) continue;
      const q = [gp(x - cs / 2, y - cs / 2), gp(x + cs / 2, y - cs / 2), gp(x + cs / 2, y + cs / 2), gp(x - cs / 2, y + cs / 2)];
      (zoneCells.get(era) ?? zoneCells.set(era, []).get(era)!).push(q);
    }
    const zones = model.eras.map((e, i) => ({ e, cells: zoneCells.get(e.id) ?? [], el: eng.mk('path', { class: `cx-zone ${i % 2 ? 'odd' : 'even'}`, 'data-era': e.id }, eng.gLinks) }));
    const trail = mkPath('cx-path');
    const trailPts = Array.from({ length: 241 }, (_, k) => se.spine(k / 240));
    for (const s of model.segments) {
      const b = se.place(s);
      add(s, { x: b[0], y: b[1], z: b[2], s: se.cube }, se.height(s));
      tint(cubes.get(s.id)!, s);
    }
    for (const x of [se.x0, se.x0 + se.size]) for (const y of [se.y0, se.y0 + se.size]) pts.push([x, y, 0], [x, y, 150]);
    overlay = (P) => {
      lines.forEach((b, k) => { let d = ''; for (const l of b) d += line(l.map(P)); linePaths[k].setAttribute('d', d); });
      const litEra = eraOfLit(shown());
      for (const z of zones) { let d = ''; for (const c of z.cells) d += poly(c.map(P)); z.el.setAttribute('d', d); z.el.classList.toggle('zone', litEra === z.e.id); }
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
    if (l?.kind === 'seg') { const i = infoOf.get(l.id)!; live.textContent = `${i.label} · ${i.when} · era «${i.era}»${i.check ? ' · da verificare' : ''}`; }
    else if (l) { const e = eraOf.get(l.id)!; live.textContent = `Era «${e.title}» · ${e.when}`; }
    else live.textContent = '';
    // Fly: to the selection (turned to the front in A, a little closer), or back to the whole form.
    const f = l ? focusOf(l) : null;
    focus = f ? f.p : null;
    if (f?.az !== undefined) { const target = f.az - 45; v.rot = target + 360 * Math.round((v.rot - target) / 360); }
    v.zoom = baseZoom * (f ? 1.3 : 1); v.panX = 0; v.panY = 0;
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

  // ---- The label: beside the form (right, else left, else the top band), joined to its anchor by a leader line.
  const tip = eng.mk('g', { class: 'cx-tip' }, eng.gFront) as SVGGElement;
  const lead = eng.mk('path', { class: 'cx-lead' }, tip);
  const dot = eng.mk('circle', { class: 'cx-dot', r: 3.5 }, tip);
  const back = eng.mk('rect', { class: 'cx-tipback', rx: 4 }, tip);
  const text = eng.mk('text', { class: 'cx-tiptext' }, tip);
  // Five lines: up to two bold (the label, split at « · » when one line does not fit beside the form), three details.
  const lines = ['cx-t1', 'cx-t1', 'cx-t2', 'cx-t2', 'cx-t2'].map((cls) => eng.mk('tspan', { class: cls }, text) as SVGTSpanElement);
  function labels(P: Project) {
    const lit = shown();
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
      lines.forEach((t, k) => { t.textContent = all[k]; t.style.display = all[k] ? '' : 'none'; });
      return Math.max(...lines.map((t) => (t.textContent ? t.getComputedTextLength() : 0)));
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
    const bb = (text as SVGTextElement).getBBox();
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
  const fitNow = () => { const { w, h } = size(); fit = (w >= WIDE ? Math.min(w * 0.36, h * 0.46) : Math.min(w * 0.46, (h - BAND) * 0.46)) / radius; };
  const refit = () => { fitNow(); if (performance.now() < introUntil) eng.fly(cam(), false); else eng.jump(cam()); };
  const input = attachViewInput({
    stage, svg, pad: null, v, lim: { zmin: 0.5, zmax: 4, tmin: 15, tmax: 88 },
    centre: () => { const r = svg.getBoundingClientRect(), h0 = home(); return { x: r.left + h0.x, y: r.top + h0.y }; },
    follow: () => eng.jump(cam()), step: () => eng.fly(cam(), false),
    touch: 'one', wheel: 'ctrl', primary: 'orbit',
  });
  new ResizeObserver(refit).observe(svg);
  refit();
  /** Entrance when the form is chosen: the camera arrives turning and closing in (skipped with motion off). */
  return {
    intro() {
      fitNow();
      introUntil = performance.now() + 1200;
      const end = cam();
      if (moving()) eng.jump({ ...end, az: end.az - 75, tilt: Math.max(15, end.tilt - 18), zoom: end.zoom * 0.5 });
      eng.fly(end, false);
    },
  };
}

/** Photo slot, 3D variant (CHI-D15): the photo on one face of an isometric cube, mapped with an affine transform. */
function photoCube(fig: HTMLElement) {
  const stage = fig.querySelector<HTMLElement>('.cx-stage')!;
  const svg = fig.querySelector<SVGSVGElement>('svg.cx-svg')!;
  const href = fig.dataset.photo!;
  const S = 220;
  const v: ViewState = { rot: 0, tiltOff: 62 - ISO, zoom: 1, panX: 0, panY: 0 };
  const view = () => { const r = svg.getBoundingClientRect(); return { vw: Math.max(1, r.width), vh: Math.max(1, r.height), ox: r.width / 2 + v.panX, oy: r.height / 2 + v.panY }; };
  let img: SVGImageElement | null = null;
  let face = -1;
  const eng = createEngine(svg, {
    moving, view, floor: false,
    front: (P) => {
      const b = box(SPAN / 2, SPAN / 2, 0, S, S);
      const sides = b.sides.map((f) => f.map(P));
      if (face < 0) face = sides.map((f, i) => ({ i, vis: facesViewer(f), x: f.reduce((s, p) => s + p[0], 0) })).filter((f) => f.vis).sort((a, b2) => a.x - b2.x)[0].i;
      const f = sides[face];
      // Face corners: [base i, base i+1, top i+1, top i], wound so that seen from outside top i+1 is the top-left:
      // image origin = top i+1, x → top i, y → base i+1 (the other way round the photo is mirrored).
      const o = f[2], x = f[3], y = f[1];
      img!.setAttribute('transform', `matrix(${[x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]].map((n) => n.toFixed(2)).join(' ')})`);
      img!.style.display = facesViewer(f) ? '' : 'none';
    },
  });
  img = eng.mk('image', { href, width: 1, height: 1, preserveAspectRatio: 'xMidYMid slice', class: 'cx-photo-face' }, eng.gFront) as SVGImageElement;
  const g = eng.mk('g', { class: 'x-cube' }, eng.gCubes) as SVGGElement;
  const c = eng.addCube(g, [0, 0], false, { x: SPAN / 2, y: SPAN / 2, z: 0, s: S });
  c.h = c.to = c.from = S;
  const cam = (): Camera => { const r = view(); return { az: 45 + v.rot, tilt: ISO + v.tiltOff, zoom: v.zoom * (Math.min(r.vw, r.vh) * 0.42) / (S * 0.9), fx: SPAN / 2, fy: SPAN / 2, fz: S / 2, focal: 4200 }; };
  attachViewInput({
    stage, svg, pad: null, v, lim: { zmin: 0.5, zmax: 3, tmin: 15, tmax: 88 },
    centre: () => { const r = svg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    follow: () => eng.jump(cam()), step: () => eng.fly(cam(), false),
    touch: 'one', wheel: 'ctrl', primary: 'orbit',
  });
  new ResizeObserver(() => eng.jump(cam())).observe(svg);
  eng.jump(cam());
}

// ---- The form selector (author 2026-12-13: «un selettore/pannello che mi faccia scegliere tra le 3 forme; usa delle
// transizioni»): one form at a time, a tab list with arrow keys, the choice kept in the URL hash. The new form fades in
// and its camera flies in; with motion off it simply appears.
const figs = [...document.querySelectorAll<HTMLElement>('figure.cx-form')];
const intros = new Map(figs.map((f) => [f.dataset.form!, figure(f)]));
const tabs = [...document.querySelectorAll<HTMLButtonElement>('.cx-tabs [role="tab"]')];
function choose(id: string, focusTab = false) {
  if (!intros.has(id)) id = figs[0].dataset.form!;
  for (const t of tabs) { const on = t.dataset.form === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focusTab) t.focus(); }
  for (const f of figs) {
    const on = f.dataset.form === id;
    if (on === !f.hidden) continue;
    f.hidden = !on;
    if (on) { f.classList.remove('cx-enter'); void f.offsetWidth; if (moving()) f.classList.add('cx-enter'); intros.get(id)!.intro(); }
  }
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => choose(t.dataset.form!));
  t.addEventListener('keydown', (ev) => {
    const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); choose(tabs[ev.key === 'Home' ? 0 : tabs.length - 1].dataset.form!, true); return; }
    if (!d) return;
    ev.preventDefault();
    choose(tabs[(i + d + tabs.length) % tabs.length].dataset.form!, true);
  });
});
choose(location.hash.slice(1) || 'strati');
addEventListener('hashchange', () => choose(location.hash.slice(1)));
document.querySelectorAll<HTMLElement>('figure.cx-photo3d').forEach(photoCube);
