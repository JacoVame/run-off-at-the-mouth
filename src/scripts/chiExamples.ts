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
import { elicoide, sentiero, strati } from '../lib/chi/shapes';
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
  const v: ViewState = { rot: 0, tiltOff: (form === 'strati' ? 72 : 58) - ISO, zoom: 1, panX: 0, panY: 0 };
  let fit = 1;
  const size = () => { const r = svg.getBoundingClientRect(); return { w: Math.max(1, r.width), h: Math.max(1, r.height) }; };
  /** Where the form's centre sits on the stage before panning. */
  const home = () => { const { w, h } = size(); return w >= WIDE ? { x: w * 0.3, y: h / 2 } : { x: w / 2, y: (h + BAND) / 2 }; };
  const view = () => { const { w, h } = size(); const c = home(); return { vw: w, vh: h, ox: c.x + v.panX, oy: c.y + v.panY }; };

  // ---- Hover and selection. The hovered thing wins over the selected one; with neither, no label at all.
  let hover: Lit | null = null, selected: Lit | null = null;
  const shown = () => hover ?? selected;

  const pts: P3[] = []; // world points that bound the form: camera focus, zoom fit, the form's box on screen
  let overlay: (P: Project) => void = () => {};
  let anchorOf: (P: Project, l: Lit) => [number, number] | null = () => null;
  const eng = createEngine(svg, { moving, view, floor: form === 'sentiero', overlay: (P) => overlay(P), front: (P) => labels(P) });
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

  if (form === 'elica') {
    const he = elicoide(model);
    // A pool of paths, one per surface piece, rewritten far to near every frame (painter's order). The class says what
    // the piece is (bare surface by era parity, or a segment by kind), how lit it is, and whether it is highlighted.
    const pool = he.pieces.map(() => mkPath('cx-hx'));
    const eraIdx = new Map(model.eras.map((e, i) => [e.id, i]));
    for (const p of he.pieces) for (let k = 0; k < p.pts.length; k += 3) pts.push(p.pts[k]);
    // World area of each piece (Newell's method): the shade is its projected area over its world area, i.e. how
    // squarely it faces the viewer, normalised by the largest ratio in the frame so that it does not depend on zoom.
    const world = he.pieces.map(({ pts: q }) => {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; nx += (u[1] - w[1]) * (u[2] + w[2]); ny += (u[2] - w[2]) * (u[0] + w[0]); nz += (u[0] - w[0]) * (u[1] + w[1]); }
      return Math.max(1e-6, Math.hypot(nx, ny, nz) / 2);
    });
    const index = new Map(he.pieces.map((p, i) => [p, i]));
    overlay = (P) => {
      const lit = shown(), litEra = eraOfLit(lit);
      const drawn = he.pieces.map((p) => {
        const q = p.pts.map(P);
        let depth = 0, area = 0;
        for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; depth += u[2]; area += u[0] * w[1] - w[0] * u[1]; }
        return { p, q, depth: depth / q.length, face: Math.abs(area) / 2 / world[index.get(p)!] };
      }).sort((a, b) => a.depth - b.depth);
      const fmax = Math.max(1e-6, ...drawn.map((x) => x.face));
      drawn.forEach(({ p, q, face }, i) => {
        const el = pool[i];
        el.setAttribute('d', 'M' + q.map((x) => f1(x[0]) + ' ' + f1(x[1])).join('L') + 'Z');
        const shade = Math.min(3, Math.floor((face / fmax) * 4));
        let cls = `cx-hx l${shade} ` + (p.owner ? `seg k-${segOf.get(p.owner)!.kind}` : p.era ? `bare e${(eraIdx.get(p.era)! % 2) ? 'o' : 'e'}` : 'bare gap');
        if (p.owner && lit?.kind === 'seg' && p.owner === lit.id) cls += ' hot';
        else if (litEra && p.era === litEra) cls += ' zone';
        if (el.getAttribute('class') !== cls) el.setAttribute('class', cls);
        const id = p.owner ?? '', era = p.owner ? '' : p.era ?? '';
        if ((el.dataset.id ?? '') !== id) el.dataset.id = id;
        if ((el.dataset.era ?? '') !== era) el.dataset.era = era;
      });
    };
    anchorOf = (P, l) => {
      const s = l.kind === 'seg' ? segOf.get(l.id) : undefined;
      if (s) { const q = P(he.place(s)); return [q[0], q[1]]; }
      const e = model.eras.find((x) => x.id === l.id);
      if (e) { const q = P(he.at((e.t0 + e.t1) / 2, he.lanes)); return [q[0], q[1]]; }
      return null;
    };
  } else if (form === 'strati') {
    const st = strati(model);
    // One slab per era, its thickness = the era's duration: drawn as translucent faces, far ones first.
    const slabs = model.eras.map((e, i) => ({ e, el: eng.mk('path', { class: `cx-slab ${i % 2 ? 'odd' : 'even'}`, 'data-era': e.id }, eng.gLinks) }));
    for (const s of model.segments) {
      const z0 = st.z(s.t0), z1 = st.z(s.t1);
      add(s, { x: st.x(s.lane), y: SPAN / 2, z: z0, s: 18 }, Math.max(4, z1 - z0));
    }
    const W = 360 + 120, Y = 150;
    for (const { e } of slabs) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [st.z(e.t0), st.z(e.t1)]) pts.push([SPAN / 2 + (x * W) / 2, SPAN / 2 + (y * Y) / 2, z]);
    overlay = (P) => {
      const litEra = eraOfLit(shown());
      for (const { e, el } of slabs) {
        const b = box(SPAN / 2, SPAN / 2, st.z(e.t0), W, Math.max(1, st.z(e.t1) - st.z(e.t0)));
        const sq = (p: P3): P3 => [p[0], SPAN / 2 + (p[1] - SPAN / 2) / (W / Y), p[2]]; // box() has a square base: squash y
        const faces = [...b.sides, b.top].map((f) => f.map((p) => P(sq(p))));
        el.setAttribute('d', faces.filter((f, i) => i === 4 || facesViewer(f)).map((f) => 'M' + f.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z').join(''));
        el.classList.toggle('zone', litEra === e.id);
      }
    };
    anchorOf = (P, l) => {
      const e = l.kind === 'era' ? model.eras.find((x) => x.id === l.id) : undefined;
      if (e) { const q = P([SPAN / 2 + W / 2, SPAN / 2, (st.z(e.t0) + st.z(e.t1)) / 2]); return [q[0], q[1]]; }
      return cubeAnchor(l);
    };
  } else {
    const se = sentiero(model);
    const path = mkPath('cx-path');
    for (const s of model.segments) add(s, undefined, se.height(s), se.cells.get(s.id)!);
    for (const x of [0, SPAN]) for (const y of [0, SPAN]) pts.push([x, y, 0], [x, y, 160]);
    overlay = (P) => path.setAttribute('d', se.path.map((_, i) => { const q = P(se.spine(i / (se.path.length - 1))); return (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1]); }).join(''));
    anchorOf = (_P, l) => cubeAnchor(l);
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
    refresh();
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
    const end = where === 'right' ? [tx - 6, ty - 4] : where === 'left' ? [tx + 6, ty - 4] : [a[0], ty + th + 8];
    lead.setAttribute('d', `M${f1(a[0])} ${f1(a[1])}L${f1(end[0])} ${f1(end[1])}`);
    dot.setAttribute('cx', f1(a[0])); dot.setAttribute('cy', f1(a[1]));
  }

  // ---- Camera: focus on the centre of the form, zoom so its bounding sphere fits; gestures and keys from gestures3d.
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const c = lo.map((x, k) => (x + hi[k]) / 2);
  const radius = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const cam = (): Camera => ({ az: 45 + v.rot, tilt: ISO + v.tiltOff, zoom: fit * v.zoom, fx: c[0], fy: c[1], fz: c[2], focal: 4200 });
  const refit = () => { const { w, h } = size(); fit = (w >= WIDE ? Math.min(w * 0.36, h * 0.46) : Math.min(w * 0.46, (h - BAND) * 0.46)) / radius; eng.jump(cam()); };
  const input = attachViewInput({
    stage, svg, pad: null, v, lim: { zmin: 0.5, zmax: 4, tmin: 15, tmax: 88 },
    centre: () => { const r = svg.getBoundingClientRect(), h0 = home(); return { x: r.left + h0.x, y: r.top + h0.y }; },
    follow: () => eng.jump(cam()), step: () => eng.fly(cam(), false),
    touch: 'one', wheel: 'ctrl', primary: 'orbit',
  });
  new ResizeObserver(refit).observe(svg);
  refit();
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

document.querySelectorAll<HTMLElement>('figure.cx-form').forEach(figure);
document.querySelectorAll<HTMLElement>('figure.cx-photo3d').forEach(photoCube);
