// Preview-only example of the photo slot on a cube (spec docs/spec/CHI-chi-sono.md, CHI-D15, author 2026-12-12). The
// lenses of the examples page are src/scripts/chiLenti.ts, loaded by src/components/ChiLenti.astro.
import { createEngine, ISO } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { box, facesViewer, SPAN, type Camera } from '../lib/graph/stage';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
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

document.querySelectorAll<HTMLElement>('figure.cx-photo3d').forEach(photoCube);
