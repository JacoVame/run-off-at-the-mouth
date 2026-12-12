// Preview-only examples of the 3D forms of the timeline and of the photo slot (spec docs/spec/CHI-chi-sono.md,
// CHI3D-E and CHI-D15, author 2026-12-12). They exist so the author can judge look and UX before choosing; none of this
// ships until a form is chosen and specified (CHI3D-S5). Drawn with the shared engine (src/scripts/engine3d.ts).
import { createEngine, f1, type P3 } from './engine3d';
import { box, facesViewer, SPAN, type Camera } from '../lib/graph/stage';
import { elica, sentiero, strati } from '../lib/chi/shapes';
import type { Segment, TimelineModel } from '../lib/chi/timeline';

interface Info { id: string; label: string; when: string; era: string; check: boolean }
interface Data { model: TimelineModel; info: Info[] }

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
const data: Data = JSON.parse(document.getElementById('cx-data')!.textContent!);
const { model } = data;
const infoOf = new Map(data.info.map((i) => [i.id, i]));

function sample(n: number, f: (t: number) => P3): P3[] {
  return Array.from({ length: n + 1 }, (_, i) => f(i / n));
}

/** Wire one figure: engine, cubes, overlay, labels, rotate/tilt sliders, chronological list of buttons. */
function figure(fig: HTMLElement) {
  const form = fig.dataset.form!;
  const svg = fig.querySelector<SVGSVGElement>('svg.cx-svg')!;
  const info = fig.querySelector<HTMLElement>('.cx-info')!;
  const az = fig.querySelector<HTMLInputElement>('input[name="az"]')!;
  const tilt = fig.querySelector<HTMLInputElement>('input[name="tilt"]')!;
  let fit = 1;
  const view = () => { const r = svg.getBoundingClientRect(); return { vw: Math.max(1, r.width), vh: Math.max(1, r.height), ox: r.width / 2, oy: r.height / 2 }; };

  const he = elica(model), st = strati(model), se = sentiero(model);
  // World points that bound the form: used to centre the camera and to fit the zoom (a bounding sphere, so the size
  // does not change while the form turns).
  const pts: P3[] = [];
  let overlay: (P: (p: P3) => [number, number, number], d: (p: P3[], c?: boolean) => string) => void = () => {};
  let paths: SVGPathElement[] = [];
  const eng = createEngine(svg, {
    moving, view, floor: form === 'sentiero',
    overlay: (P, d) => overlay(P, d),
    front: (P) => labels(P),
  });
  const mkPath = (cls: string) => eng.mk('path', { class: cls }, eng.gLinks);

  const cubes = new Map<string, SVGGElement>();
  const add = (s: Segment, at: { x: number; y: number; z: number; s: number } | undefined, h: number, cell: [number, number] = [0, 0]) => {
    const g = eng.mk('g', { class: 'x-cube', 'data-id': s.id }, eng.gCubes) as SVGGElement;
    const c = eng.addCube(g, cell, false, at);
    c.h = c.to = c.from = h;
    cubes.set(s.id, g);
    g.addEventListener('click', () => select(s.id));
  };

  if (form === 'elica') {
    const spine = mkPath('cx-spine');
    paths = model.segments.map(() => mkPath('cx-arc'));
    for (const s of model.segments) { const p = he.place(s); add(s, { x: p[0], y: p[1], z: p[2], s: 16 }, 16); }
    pts.push(...sample(120, he.spine), ...model.segments.map(he.place));
    overlay = (_P, d) => {
      spine.setAttribute('d', d(sample(240, he.spine)));
      model.segments.forEach((s, i) => paths[i].setAttribute('d', d(sample(Math.max(4, Math.round((s.t1 - s.t0) * 240)), (u) => he.place({ ...s, t0: s.t0 + (s.t1 - s.t0) * u })))));
    };
  } else if (form === 'strati') {
    // One slab per era, its thickness = the era's duration: drawn as translucent faces, far ones first.
    const slabs = model.eras.map((e, i) => ({ e, el: eng.mk('path', { class: `cx-slab ${i % 2 ? 'odd' : 'even'}` }, eng.gLinks) }));
    for (const s of model.segments) {
      const z0 = st.z(s.t0), z1 = st.z(s.t1);
      add(s, { x: st.x(s.lane), y: SPAN / 2, z: z0, s: 18 }, Math.max(4, z1 - z0));
    }
    const W = 360 + 120, Y = 150;
    for (const { e } of slabs) pts.push([SPAN / 2 - W / 2, SPAN / 2 - Y / 2, st.z(e.t0)], [SPAN / 2 + W / 2, SPAN / 2 + Y / 2, st.z(e.t1)]);
    overlay = (P) => {
      for (const { e, el } of slabs) {
        const b = box(SPAN / 2, SPAN / 2, st.z(e.t0), W, Math.max(1, st.z(e.t1) - st.z(e.t0)));
        const scale = W / Y; // box() makes a square base: squash y
        const sq = (p: P3): P3 => [p[0], SPAN / 2 + (p[1] - SPAN / 2) / scale, p[2]];
        const faces = [...b.sides, b.top].map((f) => f.map((p) => P(sq(p))));
        el.setAttribute('d', faces.filter((f, i) => i === 4 || facesViewer(f)).map((f) => 'M' + f.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z').join(''));
      }
    };
  } else {
    const path = mkPath('cx-path');
    for (const s of model.segments) add(s, undefined, se.height(s), se.cells.get(s.id)!);
    pts.push([0, 0, 0], [SPAN, SPAN, 0], [SPAN / 2, SPAN / 2, 160]);
    overlay = (_P, d) => path.setAttribute('d', d(sample(se.path.length - 1, se.spine)));
  }

  // Labels: era names at the spine where each era starts (Elica, Stratigrafia), plus the selected segment.
  const gl = eng.gFront;
  const eraText = model.eras.map((e) => { const t = eng.mk('text', { class: 'cx-era' }, gl); t.textContent = e.title; return { e, t }; });
  const selText = eng.mk('text', { class: 'cx-sel' }, gl);
  let selected: string | null = null;
  function labels(P: (p: P3) => [number, number, number]) {
    for (const { e, t } of eraText) {
      const w = form === 'elica' ? he.spine(e.t0) : form === 'strati' ? ([SPAN / 2 - 250, SPAN / 2, (st.z(e.t0) + st.z(e.t1)) / 2] as P3) : se.spine(e.t0);
      const q = P(w);
      t.setAttribute('x', f1(q[0] + (form === 'strati' ? -8 : 10))); t.setAttribute('y', f1(q[1]));
      t.setAttribute('text-anchor', form === 'strati' ? 'end' : 'start');
    }
    const g = selected ? cubes.get(selected) : null;
    if (g?.dataset.sx) { selText.setAttribute('x', g.dataset.sx); selText.setAttribute('y', f1(Number(g.dataset.sy) - 26)); selText.textContent = infoOf.get(selected!)!.label; }
    else selText.textContent = '';
  }

  function select(id: string) {
    selected = id;
    for (const [k, g] of cubes) g.classList.toggle('hot', k === id);
    for (const b of fig.querySelectorAll<HTMLButtonElement>('.cx-list button')) b.setAttribute('aria-pressed', String(b.dataset.id === id));
    const i = infoOf.get(id)!;
    info.textContent = `${i.label} · ${i.when} · era «${i.era}»${i.check ? ' · da verificare' : ''}`;
    eng.draw();
  }
  fig.querySelectorAll<HTMLButtonElement>('.cx-list button').forEach((b) => b.addEventListener('click', () => select(b.dataset.id!)));

  // Camera: focus on the centre of the form; zoom so the bounding sphere fits the stage.
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const c = lo.map((v, k) => (v + hi[k]) / 2);
  const radius = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const cam = (): Camera => ({ az: Number(az.value), tilt: Number(tilt.value), zoom: fit, fx: c[0], fy: c[1], fz: c[2], focal: 4200 });
  const refit = () => { const v = view(); fit = (Math.min(v.vw, v.vh) * 0.46) / radius; eng.jump(cam()); };
  az.addEventListener('input', () => eng.jump(cam()));
  tilt.addEventListener('input', () => eng.jump(cam()));
  new ResizeObserver(refit).observe(svg);
  refit();
}

/** Photo slot, 3D variant (CHI-D15): the photo on one face of an isometric cube, mapped with an affine transform. */
function photoCube(fig: HTMLElement) {
  const svg = fig.querySelector<SVGSVGElement>('svg.cx-svg')!;
  const az = fig.querySelector<HTMLInputElement>('input[name="az"]')!;
  const href = fig.dataset.photo!;
  const S = 220;
  const view = () => { const r = svg.getBoundingClientRect(); return { vw: Math.max(1, r.width), vh: Math.max(1, r.height), ox: r.width / 2, oy: r.height / 2 }; };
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
      img!.setAttribute('transform', `matrix(${[x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]].map((v) => v.toFixed(2)).join(' ')})`);
      img!.style.display = facesViewer(f) ? '' : 'none';
    },
  });
  img = eng.mk('image', { href, width: 1, height: 1, preserveAspectRatio: 'xMidYMid slice', class: 'cx-photo-face' }, eng.gFront) as SVGImageElement;
  const g = eng.mk('g', { class: 'x-cube' }, eng.gCubes) as SVGGElement;
  const c = eng.addCube(g, [0, 0], false, { x: SPAN / 2, y: SPAN / 2, z: 0, s: S });
  c.h = c.to = c.from = S;
  const cam = (): Camera => { const v = view(); return { az: Number(az.value), tilt: 62, zoom: (Math.min(v.vw, v.vh) * 0.42) / (S * 0.9), fx: SPAN / 2, fy: SPAN / 2, fz: S / 2, focal: 4200 }; };
  az.addEventListener('input', () => eng.jump(cam()));
  new ResizeObserver(() => eng.jump(cam())).observe(svg);
  eng.jump(cam());
}

document.querySelectorAll<HTMLElement>('figure.cx-form').forEach(figure);
document.querySelectorAll<HTMLElement>('figure.cx-photo3d').forEach(photoCube);
