// The «Chi sono» timeline in 3D, three lenses (spec docs/spec/CHI3D-timeline-3d.md; first drawn as the preview-only
// examples CHI3D-E, author 2026-12-12). Markup in src/components/ChiLenti.astro, on /chi/ and on the examples page.
// Drawn with the shared engine (src/scripts/engine3d.ts).
//
// Second round (author's comments on the examples, 2026-12-13): A is a helicoid surface, not lines; labels appear one
// at a time, on hover or selection, beside the form with a leader line, never over it, with the zone (era) and the
// patch highlighted; rotate, tilt, pan and zoom by mouse and touch, no sliders and no panels.
import { createEngine, f1, ISO, type P3, type Project } from './engine3d';
import { attachViewInput, type ViewState } from './gestures3d';
import { panelWindow, type PanelWindow } from './panelWindow';
import { box, projector, SPAN, type Camera } from '../lib/graph/stage';
import { sentieroCurvo, sistema } from '../lib/chi/shapes';
import { blocco, D, H, W } from '../lib/chi/blocco';
import type { Segment, TimelineModel } from '../lib/chi/timeline';

interface Info { id: string; label: string; when: string; era: string; check: boolean }
interface EraInfo { id: string; title: string; when: string }
interface Scar { quando: string; righe: [string, string] }
interface Data { model: TimelineModel; /** CHI8: one segment per entry, for Orbite */ orbits?: TimelineModel; /** ids of the two suns */ suns?: string[]; info: Info[]; eras: EraInfo[]; scars?: Record<string, Scar> }

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !reduce.matches;
const app = document.querySelector<HTMLElement>('[data-cx]');
const data: Data = app ? JSON.parse(app.querySelector('.cx-data')!.textContent!) : { model: { segments: [], eras: [], lanes: 0, first: 0, last: 0 }, info: [], eras: [] };
const infoOf = new Map(data.info.map((i) => [i.id, i]));
const eraOf = new Map(data.eras.map((e) => [e.id, e]));
const segOf = new Map([...data.model.segments, ...(data.orbits?.segments ?? [])].map((s) => [s.id, s]));
/** CHI4: on /chi/ the stage is the page's first screen and a chosen entry opens a card tied to it (as in «Leggi»). */
const onPage = app?.dataset.cx === 'page';
const card = onPage ? app!.querySelector<HTMLElement>('.cx-card') : null;
const cardBody = card?.querySelector<HTMLElement>('.cx-card-body') ?? null;
const tether = onPage ? app!.querySelector<SVGSVGElement>('.cx-tether') : null;
const tPath = tether?.querySelector('path') ?? null;
/** The card's box in the root's pixels, read when it opens and on resize, never inside a frame (CHI3D-9). */
let cardBox: { l: number; t: number; r: number; b: number } | null = null;
let storiaWin: PanelWindow | null = null;
let cardWin: PanelWindow | null = null; // CHI8-6, RV31C: the card's place, once the reader has moved it, and its maximized state
/** CHI8-13: the reader's own width of the card, in px; 0 = automatic. */
const cardWidth = { get: () => { try { return Number(localStorage.getItem('chi-scheda-w')) || 0; } catch { return 0; } }, set: (x: number) => { try { if (x) localStorage.setItem('chi-scheda-w', String(Math.round(x))); else localStorage.removeItem('chi-scheda-w'); } catch { /* storage off */ } } };
const readCard = () => {
  if (!card || card.hidden || cardWin?.maxed()) { cardBox = null; return; }
  const a = app!.getBoundingClientRect(), b = card.getBoundingClientRect();
  cardBox = { l: b.left - a.left, t: b.top - a.top, r: b.right - a.left, b: b.bottom - a.top };
};

/** Stage layout: wide stages keep their right side for the label; narrow ones keep a band on top. */
const WIDE = 600, BAND = 46, GAP = 22;
/** RV31B, phones: how much more height the wheel takes below than the minimized header above, and both together. */
const LOW = 120, TAKEN = 320;
/** CHI8: from this width Orbite stands between the page's two texts; below it, under the header's. */
const ROOMY = 1100;
/** CHI8-11: how long the innermost orbit takes to turn once, in ms; the others follow Kepler's third law. */
const YEAR = 60_000;
/** How much closer the camera comes to a chosen thing. */
const PICKED = onPage ? 1.15 : 1.3;

type Lit = { kind: 'seg' | 'era' | 'scar'; id: string };
const eraOfLit = (l: Lit | null) => (!l || l.kind === 'scar' ? null : l.kind === 'era' ? l.id : segOf.get(l.id)?.era ?? null);

/** CHI7 (author 2026-12-29): while the scene is moved or flies to an entry the page's texts over it fade (html.cx-play);
 *  they come back a moment after it rests, and not while a pointer still holds the scene. */
const REST_MS = 1300;
let playT = 0, held = false;
const rest = () => { playT = 0; if (held) playT = window.setTimeout(rest, REST_MS); else root.classList.remove('cx-play'); };
function play() {
  if (!onPage) return;
  root.classList.add('cx-play');
  clearTimeout(playT);
  playT = window.setTimeout(rest, REST_MS);
}
if (onPage) for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { held = false; });

/** CHI7-11: both texts over the scene are minimized (classes on <html>, set before the first paint by the page). */
const bothMin = () => onPage && root.classList.contains('cx-min-testa') && root.classList.contains('cx-min-lente');

/** Wire one figure: engine, form, hover/selection label, gestures and keys, chronological list. */
function figure(fig: HTMLElement) {
  const form = fig.dataset.form!;
  // CHI8: Orbite has one planet per entry and two suns; the other lenses keep one mark per role.
  const model = form === 'elica' && data.orbits ? data.orbits : data.model, suns = form === 'elica' ? data.suns ?? [] : [];
  const order = [...suns, ...model.segments.map((s) => s.id)];
  const stage = fig.querySelector<HTMLElement>('.cx-stage')!;
  const svg = fig.querySelector<SVGSVGElement>('svg.cx-svg')!;
  const live = fig.querySelector<HTMLElement>('.cx-info')!;
  // The bounding sphere is a loose fit for a flat floor: C starts closer.
  const baseZoom = form === 'sentiero' ? 1.55 : 1;
  // CHI5: the block starts as in the approved mockup (azimuth 34°, tilt 62°).
  const v: ViewState = { rot: form === 'strati' ? -11 : 0, tiltOff: (form === 'strati' ? 62 : form === 'elica' ? 34 : 58) - ISO, zoom: baseZoom, panX: 0, panY: 0 };
  let fit = 1;
  // CHI3D-9: the stage size is cached (read on resize and when the view is shown), never measured inside a frame: a
  // getBoundingClientRect after the paths are rewritten forces a layout every frame.
  let box0 = { w: 1, h: 1 };
  // On the page, Strati's label never goes over the header's text. `freeL` is where
  // that text ends, in stage pixels (read with the stage size, never inside a frame).
  let freeL = 0;
  const head = onPage ? document.querySelector<HTMLElement>('.chi-head') : null;
  /** The page's texts over the stage (header, lens block), in stage pixels: marks and labels keep clear of them. */
  interface Rect { l: number; t: number; r: number; b: number }
  let texts: Rect[] = [];
  /** CHI8-4: the controls a label never covers: the wheel, the round buttons, the view pad. */
  let controls: Rect[] = [];
  /** Radius of the ring round the chosen mark. */
  /** The mark (planet or sun) whose disc is at this point, if any. */
  let markAt: (x: number, y: number) => Lit | null = () => null;
  let ringOf: (id: string) => number = () => 13;
  function readControls() {
    const r = (app ?? fig).getBoundingClientRect(), pad = fig.querySelector<HTMLElement>('.x3d-pad');
    controls = onPage ? [...document.querySelectorAll('.cx-wheel, .cx-menu, [data-cx-fold]')].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { l: b.left - r.left, t: b.top - r.top, r: b.right - r.left, b: b.bottom - r.top }; }) : [];
    if (pad && pad.offsetWidth) controls.push({ l: pad.offsetLeft, t: pad.offsetTop, r: pad.offsetLeft + pad.offsetWidth, b: pad.offsetTop + pad.offsetHeight });
  }
  const measure = () => {
    // CHI8-1: the laid-out size, not getBoundingClientRect: a lens change measures while the entrance still turns and
    // scales the figure, and that box left the scene drawn at 88%, away from the pointer and from the tether.
    const cs = getComputedStyle(svg), r = (onPage ? app! : svg).getBoundingClientRect(); // on the page the root, never transformed, shares the stage's origin
    box0 = { w: Math.max(1, parseFloat(cs.width) || 0), h: Math.max(1, parseFloat(cs.height) || 0) };
    texts = onPage ? [...(head?.children ?? []), ...app!.querySelectorAll('.cx-lens-copy, .cx-lens-mini, .cx-wheel-row .cx-fold, .cx-wheel, .cx-menu')].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { l: b.left - r.left, t: b.top - r.top, r: b.right - r.left, b: b.bottom - r.top }; }) : [];
    // The pad belongs to the figure, which the entrance transforms: its laid-out place in the stage.
    const pad = fig.querySelector<HTMLElement>('.x3d-pad');
    readControls();
    if (head) freeL = Math.max(0, ...[...head.children].map((c) => c.getBoundingClientRect().right)) - r.left;
  };
  const size = () => box0;
  /** Where the form's centre sits on the stage before panning. */
  // CHI4/CHI7: on the page's first screen the form stands in the middle, between the header (top left) and the lens
  // block (bottom right); the entry's card opens top right.
  // CHI7-11: with both texts minimized (`free` = 1) it moves to the middle of the stage they leave.
  let free = bothMin() ? 1 : 0;
  const home = () => {
    const a = homeAt(false), b = free ? homeAt(true) : a;
    return { x: a.x + (b.x - a.x) * free, y: a.y + (b.y - a.y) * free };
  };
  const homeAt = (clear: boolean) => {
    const { w, h } = size();
    // RV31B: on a phone, between the minimized header and the wheel, whatever the lens and the texts.
    if (onPage && w < WIDE) return { x: w / 2, y: (h - LOW) / 2 };
    if (clear && onPage && w >= WIDE) return form === 'elica' ? { x: w * 0.475, y: h * 0.51 } : card && !card.hidden ? { x: w * 0.38, y: h * 0.6 } : { x: w * 0.48, y: h * 0.52 };
    // CHI8-3: where the solar system stands, searched together with the shape of its orbits (shapes.ts, ORBITS).
    if (onPage && form === 'elica') return w >= ROOMY ? { x: w * 0.369, y: h * 0.615 } : { x: w * 0.386, y: h * 0.655 };
    // CHI7: the header lies top left and the lens block bottom right, so the form stands between them, left of the middle (the wheel above the texts).
    if (onPage && w >= WIDE) return card && !card.hidden ? { x: w * 0.4, y: h * 0.6 } : { x: w * 0.44, y: h * 0.52 };
    return w >= WIDE ? { x: w * 0.3, y: h / 2 } : { x: w / 2, y: (h + BAND) / 2 };
  };
  const view = () => { const { w, h } = size(); const c = home(); return { vw: w, vh: h, ox: c.x + v.panX, oy: c.y + v.panY }; };

  // ---- Hover and selection. The hovered thing wins over the selected one; with neither, no label at all.
  let hover: Lit | null = null, selected: Lit | null = null;
  let focus: P3 | null = null; // camera focus while something is selected; null = the whole form
  const shown = () => hover ?? selected;

  const pts: P3[] = []; // world points that bound the form: camera focus, zoom fit, the form's box on screen
  let overlay: (P: Project, fly: boolean) => void = () => {};
  let pickAt: ((x: number, y: number) => Lit | null) | null = null; // CHI7-8: nearest mark, in stage pixels
  let eraLabel: (id: string) => string = () => 'Era';
  let anchorOf: (P: Project, l: Lit) => [number, number] | null = () => null;
  let arrange: (l: Lit | null) => void = () => {}; // CHI8 (P3): the chosen orbit opens
  let middle: P3 | null = null, reach = 0; // CHI8: a form with a centre and a radius of its own
  // CHI3D-9 (author 2026-12-18: «procedi con il disegno semplificato in movimento»): during a camera tween the full
  // drawing (group cx-full) is hidden and a sketch of a few lines (group cx-sketch) is drawn instead; the last frame of
  // the tween and every frame at rest draw the full picture. During the tween the full group is moved off the stage with
  // one transform (paint culls it, its paths are not touched): emptying or hiding hundreds of paths cost a long frame.
  let sketch: (P: Project) => void = () => {};
  let column: Lit[] = []; // CHI5: layers and scars, bottom to top (Up/Down keys)
  let sketchy = true; // false: the lens draws in full during a flight too (CHI5)
  let wasFlying = false;
  const eng = createEngine(svg, {
    moving, view, floor: false, sketchCubes: true, front: (P) => { labels(P); tie(P); },
    overlay: (P, _d, fly) => {
      const flying = fly && sketchy;
      if (flying !== wasFlying) {
        if (flying) { gFull.setAttribute('transform', 'translate(-100000 -100000)'); gSketch.style.display = ''; }
        else { gFull.removeAttribute('transform'); gSketch.style.display = 'none'; }
        wasFlying = flying;
      }
      if (flying) sketch(P); else overlay(P, fly);
    },
  });
  const gFull = eng.mk('g', { class: 'cx-full' }, eng.gLinks), gSketch = eng.mk('g', { class: 'cx-sketch' }, eng.gLinks);
  gSketch.style.display = 'none';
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
    // CHI7-8 (author 2026-12-28, «come fosse un vero sistema solare»): one elliptical, tilted orbit per era around a sun,
    // an entry is a planet with a trail as long as its duration (geometry and honesty rule in shapes.ts, `sistema`).
    // Orbits, trails, planets and sun share one painter's order, far to near, rewritten every frame into a pool of paths
    // whose class says what an item is and how strong it is (farther = fainter, seven steps towards the background).
    const [closed, geo] = [sistema(model), new Map<number, ReturnType<typeof sistema>>()];
    let sy = closed, opened = -1; // `opened`: the orbit of the chosen thing, drawn with wider lanes (P3)
    middle = closed.centre; reach = 400;
    column = model.eras.map((e) => ({ kind: 'era', id: e.id }) as Lit); // Up/Down walk the orbits
    const toneOf = (id: string) => 'k-' + segOf.get(id)!.kind; // the kinds' colours of Strati (--st-k-*)
    const grad = (id: string, stops: [string, string][], focus = false) => {
      const g = eng.mk('radialGradient', { id, ...(focus ? { cx: '0.35', cy: '0.32', r: '0.7' } : {}) }, eng.defs);
      for (const [offset, style] of stops) eng.mk('stop', { offset, style }, g);
    };
    for (const [t, v] of [['hi', '--hi'], ...[...new Set(model.segments.map((s) => s.kind))].map((k) => ['k-' + k, '--st-k-' + k])]) for (const q of [0, 1, 2]) {
      const base = `color-mix(in srgb, var(${v}) ${[42, 78, 100][q]}%, var(--bg))`;
      grad(`or-${t}-${q}`, [['0', `stop-color:color-mix(in srgb, ${base} 40%, #fff)`], ['0.45', `stop-color:${base}`], ['1', `stop-color:color-mix(in srgb, ${base} 50%, #000)`]], true);
    }
    // CHI8-12 (author 2026-12-30: «diversi in dimensione e colore»): the VIC-20 is a large warm star, 1995 a small blue one.
    grad('or-sun-0', [['0', 'stop-color:#fff1c2'], ['0.5', 'stop-color:#ffc53d'], ['1', 'stop-color:#ea6a12']]);
    grad('or-sun-1', [['0', 'stop-color:#ffffff'], ['0.45', 'stop-color:#a9d4ff'], ['1', 'stop-color:#2f7fe6']]);
    grad('or-halo-0', [['0.17', 'stop-color:#ffa52e;stop-opacity:.55'], ['1', 'stop-color:#ffa52e;stop-opacity:0']]);
    grad('or-halo-1', [['0.17', 'stop-color:#6db4ff;stop-opacity:.6'], ['1', 'stop-color:#6db4ff;stop-opacity:0']]);

    type Item = { kind: 'ring' | 'trail' | 'planet' | 'sun' | 'stem' | 'notch'; id: string; era: string; pts: P3[]; /** place along the trail, 0–1 */ a: number; b: number; minor: boolean };
    const RING = 6, TRAIL = 4; // segments of a polyline per painted piece
    /** Half the width of a trail along its length, 0–1. RV31A-5 (author 2026-12-31: «le orbite degli eventi troppo spesse, confondono,
     *  rendile molto sottili»): from 0.5 to 1.2 px across, it was 1.2 to 5; the chosen one doubles. */
    const TRAIL_W = (t: number) => 0.25 + 0.35 * t;
    // The marks of one arrangement. Opening an orbit moves points only: same marks, same order (`arrange`).
    const marks = (sy: ReturnType<typeof sistema>): Item[] => {
    const items: Item[] = sy.suns.map((p, k) => ({ kind: 'sun', id: suns[k] ?? '', era: '', pts: [p], a: 0, b: 0, minor: false }));
    // An orbit is drawn only where no trail runs over it: a trail is a widened stretch of the same line.
    const runs = [...sy.trails.values()].flat();
    for (const o of sy.orbits) o.lanes.forEach((ring, l) => {
      const n = ring.length - 1, on = runs.filter((p) => p.era === o.era && p.lane === l).sort((a, b) => a.f0 - b.f0);
      let from = 0;
      for (const [f0, f1_] of [...on.map((p) => [p.f0, p.f1]), [1, 1]]) {
        if (f0 - from > 0.002) {
          const m = Math.max(1, Math.ceil((f0 - from) * n)), bare = Array.from({ length: m + 1 }, (_, j) => o.at(from + ((f0 - from) * j) / m, l));
          for (let j = 0; j + 1 < bare.length; j += RING) items.push({ kind: 'ring', id: '', era: o.era, pts: bare.slice(j, j + RING + 1), a: 0, b: 0, minor: l > 0 });
        }
        from = Math.max(from, f1_);
      }
    });
    for (const s of model.segments) {
      const parts = sy.trails.get(s.id)!, total = parts.reduce((n, p) => n + p.pts.length - 1, 0);
      let done = 0;
      for (const p of parts) for (let j = 0; j + 1 < p.pts.length; j += TRAIL) {
        const q = p.pts.slice(j, j + TRAIL + 1);
        items.push({ kind: 'trail', id: s.id, era: p.era, pts: q, a: done / total, b: (done + q.length - 1) / total, minor: false });
        done += q.length - 1;
      }
      const at = sy.planets.get(s.id)!, era = parts[parts.length - 1].era;
      items.push({ kind: 'stem', id: s.id, era, pts: [sy.orbits[at.k].at(at.f, at.lane), at.p], a: 1, b: 1, minor: false }); // no length where the planet stands on its trail
      // CHI8-D4: where a later role of the entry begins, a notch across its trail.
      for (const r of data.model.segments) if (r.entry === s.entry && r.id !== s.id && r.t0 > s.t0 + 1e-9) {
        const p = parts.find((q) => r.t0 < model.eras[q.k].t1 - 1e-9) ?? parts[parts.length - 1], e = model.eras[p.k], f = (r.t0 - e.t0) / (e.t1 - e.t0);
        items.push({ kind: 'notch', id: s.id, era: p.era, pts: [sy.orbits[p.k].at(f, p.lane - 0.42), sy.orbits[p.k].at(f, p.lane + 0.42)], a: 1, b: 1, minor: false });
      }
      items.push({ kind: 'planet', id: s.id, era, pts: [at.p], a: 1, b: 1, minor: false });
    }
    return items;
    };
    const items = marks(closed);
    const halos = sy.suns.map((_, k) => eng.mk('circle', { class: 'cx-or-halo', fill: `url(#or-halo-${k})` }, gFull));
    for (const o of sy.orbits) for (let j = 0; j < o.lanes[0].length; j += 6) pts.push(o.lanes[o.lanes.length - 1][j]);
    const far = Math.max(...pts.map((p) => Math.hypot(p[0] - sy.centre[0], p[1] - sy.centre[1], p[2])));

    const pool = items.map(() => mkPath('cx-or')), idx = items.map((_, i) => i), depth = new Float64Array(items.length);
    const lastC = items.map(() => ''), lastF = items.map(() => ''), lastD = items.map(() => ''), lastI = items.map(() => ''), lastE = items.map(() => '');
    // Screen points of the last frame, for hit testing: planets first, then trails and orbits.
    const planetXY = new Map<string, [number, number]>();
    const scr: [number, number, number][][] = items.map(() => []);
    // Where the label of each orbit points: a bare stretch of it, chosen once in the opening view. No numbers on the orbits
    // (author 2026-12-30: «confondono perché non hanno un riferimento visibile immediato»): an orbit answers with its era.
    const spot: number[] = [];
    const chooseSpots = (P: Project) => {
      const rings = sy.orbits.map((o) => o.lanes[0].map(P)), u = markSize(), taken: [number, number][] = [...planetXY.values()], stars = sy.suns.map(P);
      rings.forEach((ring, k) => {
        let best = 0, score = -Infinity;
        for (let j = 0; j < ring.length - 1; j += 2) {
          const [x, y] = ring[j];
          let d = Math.min(60, ...stars.map((q) => Math.hypot(x - q[0], y - q[1]) - SUN[0] * u));
          if (x < 24 || y < 24 || x > box0.w - 24 || y > box0.h - 24 || texts.some((b) => x > b.l - 24 && x < b.r + 24 && y > b.t - 24 && y < b.b + 24)) d -= 1000;
          for (const q of taken) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y));
          rings.forEach((r, i) => { if (i !== k) for (let n = 0; n < r.length; n += 3) d = Math.min(d, Math.hypot(r[n][0] - x, r[n][1] - y) * 1.6); });
          if (d > score) { score = d; best = j; }
        }
        spot[k] = best;
        taken.push([ring[best][0], ring[best][1]]);
      });
    };
    const SUN = [19, 11]; // radii of the two suns
    ringOf = (id) => Math.max(13, (SUN[suns.indexOf(id)] ?? 0) * markSize() + 4);
    const markSize = () => Math.max(0.75, Math.min(1.7, fit * v.zoom * 1.1)); // marks grow a little with the zoom
    overlay = (P) => {
      const lit = shown(), litEra = eraOfLit(lit), one = lit?.kind === 'seg' ? lit.id : null;
      const u = markSize();
      for (let n = 0; n < items.length; n++) {
        const it = items[n], q = scr[n];
        let z = 0;
        for (let k = 0; k < it.pts.length; k++) { q[k] = P(it.pts[k]); z += q[k][2]; }
        depth[n] = z / it.pts.length + (it.kind === 'planet' ? 14 : it.kind === 'notch' ? 6 : it.kind === 'ring' ? -2 : 0);
        if (it.kind === 'planet' || it.kind === 'sun') planetXY.set(it.id, [q[0][0], q[0][1]]);
      }
      halos.forEach((el, k) => { const q = P(sy.suns[k]); el.setAttribute('cx', f1(q[0])); el.setAttribute('cy', f1(q[1])); el.setAttribute('r', f1(SUN[k] * 3 * u)); });
      idx.sort((a, b) => depth[a] - depth[b]);
      let slot = -1, run = '', d = '';
      const flush = () => { if (slot >= 0 && lastD[slot] !== d) { pool[slot].setAttribute('d', d); lastD[slot] = d; } };
      const disc = (x: number, y: number, r0: number) => { const r = Math.round(r0 * 5) / 5; return `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`; };
      for (const n of idx) {
        const it = items[n], q = scr[n], near = 0.35 + 0.65 * Math.min(1, Math.max(0, (depth[n] + far * 0.8) / (far * 1.6)));
        const hot = it.id !== '' && it.id === one, dim = it.kind === 'sun' || hot ? 1 : one ? (opened >= 0 && it.era === sy.orbits[opened].era ? 0.75 : 0.4) : litEra && it.era !== litEra ? 0.4 : 1; // the rest steps back, less on the open orbit
        let cls = 'cx-or ', piece = '', fill = '';
        if (it.kind === 'sun') { const k = suns.indexOf(it.id); cls += `sun${k ? ' second' : ''}${hot ? ' hot' : ''}`; piece = disc(q[0][0], q[0][1], SUN[k] * u); }
        else if (it.kind === 'stem' || it.kind === 'notch') { cls += `${it.kind} ${hot ? 'hi' : toneOf(it.id)}`; piece = line(q); }
        else if (it.kind === 'planet') { cls += 'pl'; fill = `url(#or-${hot ? 'hi' : toneOf(it.id)}-${dim < 0.7 ? 0 : dim < 1 ? 1 : near > 0.68 || hot ? 2 : 1})`; piece = disc(q[0][0], q[0][1], (hot ? 8.5 : 6) * u); }
        else if (it.kind === 'ring') {
          cls += `ring s${Math.max(1, Math.round(near * (it.minor ? 0.4 : 0.75) * 6))}${it.era === litEra ? ' zone' : ''}${it.minor ? ' minor' : ''}`;
          piece = line(q);
        } else {
          cls += `tr ${hot ? 'hi' : toneOf(it.id)} s${Math.max(1, Math.round((0.3 + 0.7 * it.b) * near * dim * 6))}`;
          // A ribbon that widens from the start of the entry to the planet; each piece laps a little over the next one.
          const m = q.length, L: string[] = [], R: string[] = [];
          for (let k = 0; k < m; k++) {
            const p0 = q[Math.max(0, k - 1)], p1 = q[Math.min(m - 1, k + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy) || 1;
            const w = TRAIL_W(it.a + ((it.b - it.a) * k) / (m - 1)) * u * (hot ? 2 : 1), lap = k === m - 1 ? 0.6 : 0;
            const x = q[k][0] + (dx / len) * lap, y = q[k][1] + (dy / len) * lap, nx = (-dy / len) * w, ny = (dx / len) * w;
            L.push(f1(x + nx) + ' ' + f1(y + ny)); R.push(f1(x - nx) + ' ' + f1(y - ny));
          }
          piece = 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
        }
        const id = it.id, era = it.id ? '' : it.era, key = cls + '|' + id + '|' + era + '|' + fill;
        if (key !== run) {
          flush();
          slot++; run = key; d = '';
          const el = pool[slot];
          if (lastC[slot] !== cls) { el.setAttribute('class', cls); lastC[slot] = cls; }
          if (lastF[slot] !== fill) { if (fill) el.setAttribute('fill', fill); else el.removeAttribute('fill'); lastF[slot] = fill; }
          if (lastI[slot] !== id) { if (id) el.dataset.id = id; else delete el.dataset.id; lastI[slot] = id; }
          if (lastE[slot] !== era) { if (era) el.dataset.era = era; else delete el.dataset.era; lastE[slot] = era; }
        }
        d += piece;
      }
      flush();
      for (let j = slot + 1; j < pool.length; j++) {
        if (lastD[j] !== '') { pool[j].setAttribute('d', ''); lastD[j] = ''; }
        if (lastI[j] !== '') { delete pool[j].dataset.id; lastI[j] = ''; }
        if (lastE[j] !== '') { delete pool[j].dataset.era; lastE[j] = ''; }
      }
      if (!spot.length) chooseSpots(P);
    };
    // In flight (CHI3D-9): the same system with few elements: every orbit in one path, the trails in one path per kind
    // at an even width, the planets, the sun; no depth order and no fading. At rest the full drawing takes over.
    const every = (q: P3[], n: number) => q.filter((_, i) => i % n === 0 || i === q.length - 1);
    let skRings = sy.orbits.map((o) => every(o.lanes[0], 3));
    const skKinds = [...new Set(model.segments.map((s) => s.kind))].map((k) => ({
      el: mkPath(`cx-or-sk k-${k}`, gSketch), kind: k, trails: [] as P3[][],
    }));
    const skTrails = () => { for (const k of skKinds) k.trails = model.segments.filter((s) => s.kind === k.kind).flatMap((s) => sy.trails.get(s.id)!.map((p) => every(p.pts, 3))); };
    skTrails();
    arrange = (l) => {
      const k = !l ? -1 : l.kind === 'era' ? sy.orbits.findIndex((o) => o.era === l.id) : sy.planets.get(l.id)?.k ?? -1;
      if (k === opened) return;
      opened = k;
      if (k >= 0 && !geo.has(k)) geo.set(k, sistema(model, k));
      sy = k < 0 ? closed : geo.get(k)!;
      place();
    };
    /** Every mark where the orbits have turned to. */
    const phase = closed.rate.map(() => 0);
    const place = () => {
      sy.turn(phase);
      const next = marks(sy);
      items.forEach((it, n) => { it.pts = next[n].pts; });
      skRings = sy.orbits.map((o) => every(o.lanes[0], 3));
      skTrails();
    };
    // CHI8-11: the orbits turn, each at its own speed, while nobody is reading: a label, a card, a drag or a flight stop
    // them, and so do the site's motion switch, reduced motion, a hidden tab and a scene out of the window.
    let speed = 0, raf = 0, last = 0, inView = true, cost = 10;
    const after = new MessageChannel(); // its message comes once the frame is laid out and painted
    let began = 0;
    after.port1.onmessage = () => { cost += (Math.min(200, performance.now() - began) - cost) * 0.2; };
    new IntersectionObserver((e) => { inView = e[e.length - 1].isIntersecting; }).observe(svg);
    const wanted = () => moving() && !fig.hidden && !document.hidden && inView && !selected && !hover && !held && !wasFlying && performance.now() > shownAt + 2000; // the entrance ends first, then the orbits start
    const step = (now: number) => {
      raf = 0;
      const on = wanted(), dt = Math.min(300, now - last);
      if (!moving() || wasFlying) { speed = 0; return; }
      // 20 times a second (the marks move a few pixels a second); on a slow machine less often, so that the movement
      // takes about a quarter of its time at most.
      if (dt >= Math.max(48, Math.min(250, cost * 4))) {
        last = now; began = performance.now();
        speed += ((on ? 1 : 0) - speed) * Math.min(1, dt / 250); // it starts and stops softly
        if (!on && speed < 0.02) { speed = 0; return; }
        closed.rate.forEach((r, k) => { phase[k] = (phase[k] + (r * speed * dt) / YEAR) % 1; });
        place();
        eng.draw();
        after.port2.postMessage(0);
      }
      raf = requestAnimationFrame(step);
    };
    let shownAt = performance.now();
    new MutationObserver(() => { if (!fig.hidden) shownAt = performance.now(); }).observe(fig, { attributes: true, attributeFilter: ['hidden'] });
    if (onPage) setInterval(() => { if (!raf && wanted()) { last = performance.now(); raf = requestAnimationFrame(step); } }, 300);
    const skSuns = sy.suns.map((_, k) => eng.mk('circle', { class: `cx-or sun${k ? ' second' : ''}` }, gSketch));
    const skLit = mkPath('cx-or-sk hi', gSketch);
    const skDots = model.segments.map((s) => ({ id: s.id, el: eng.mk('circle', { class: 'cx-or', fill: `url(#or-${toneOf(s.id)}-1)` }, gSketch) }));
    sketch = (P) => {
      const u = markSize(), lit = shown(), one = lit?.kind === 'seg' ? lit.id : null;
      sk.setAttribute('d', skRings.map((q) => line(q.map(P))).join(''));
      for (const k of skKinds) k.el.setAttribute('d', k.trails.map((q) => line(q.map(P))).join(''));
      skLit.setAttribute('d', one && sy.trails.has(one) ? sy.trails.get(one)!.map((p) => line(every(p.pts, 3).map(P))).join('') : '');
      const put = (el: Element, id: string, w: P3, r: number) => { const q = P(w); planetXY.set(id, [q[0], q[1]]); el.setAttribute('cx', f1(q[0])); el.setAttribute('cy', f1(q[1])); el.setAttribute('r', f1(r)); };
      skSuns.forEach((el, k) => put(el, suns[k], sy.suns[k], SUN[k] * u));
      for (const d of skDots) put(d.el, d.id, sy.planets.get(d.id)!.p, 6 * u);
    };
    // Small marks and thin lines: the pointer takes the nearest planet within reach, then a trail, then an orbit.
    markAt = (x, y) => { const m = [...planetXY].map(([id, q]) => ({ id, e: Math.hypot(q[0] - x, q[1] - y) })).sort((a, b) => a.e - b.e)[0]; return m && m.e < 12 ? { kind: 'seg', id: m.id } : null; };
    pickAt = (x, y) => {
      const near = (list: Iterable<[Lit, [number, number]]>, r: number) => { let best: Lit | null = null; for (const [l, p] of list) { const e = Math.hypot(p[0] - x, p[1] - y); if (e < r) { r = e; best = l; } } return best; };
      const along = (kind: Item['kind'], r: number) => {
        let best: Lit | null = null;
        items.forEach((it, n) => {
          if (it.kind !== kind) return;
          const q = scr[n];
          for (let k = 1; k < q.length; k++) {
            const [ax, ay] = q[k - 1], bx = q[k][0] - ax, by = q[k][1] - ay, g = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), e = Math.hypot(ax + bx * g - x, ay + by * g - y);
            if (e < r) { r = e; best = it.id ? { kind: 'seg', id: it.id } : { kind: 'era', id: it.era }; }
          }
        });
        return best;
      };
      const marked = [...planetXY].map(([id, p]) => [{ kind: 'seg', id }, p] as [Lit, [number, number]]), u = markSize();
      return near(marked, 8)
        ?? suns.map((id, k) => near(marked.filter(([l]) => l.id === id), SUN[k] * u + 3)).find(Boolean) ?? near(marked, 22)
        ?? along('trail', 7) ?? along('ring', 8);
    };
    const pointOf = (l: Lit): P3 | null => {
      if (l.kind === 'seg') return sy.planets.get(l.id)?.p ?? sy.suns[suns.indexOf(l.id)] ?? null;
      const k = sy.orbits.findIndex((o) => o.era === l.id);
      return k < 0 ? null : sy.orbits[k].lanes[0][spot[k] ?? 0];
    };
    anchorOf = (P, l) => { const w = pointOf(l); if (!w) return null; const q = P(w); return [q[0], q[1]]; };
    // The camera leans towards the chosen planet, keeping the sun and the other orbits in the picture: as little as it
    // takes for the planet to stand clear of the page's texts (all the way, it stands in the free corner).
    focusOf = (l) => {
      if (l.kind !== 'seg') return null;
      const w = pointOf(l);
      if (!w) return null;
      const { x, y } = home(), M = 26;
      const lean = (a: number) => [0, 1, 2].map((k) => sy.centre[k] + (w[k] - sy.centre[k]) * a) as P3;
      for (const a of [0.35, 0.5, 0.65, 0.8]) {
        const f = lean(a), q = projector({ az: 45 + v.rot, tilt: ISO + v.tiltOff, zoom: fit * baseZoom * PICKED, fx: f[0], fy: f[1], fz: f[2], focal: 4200 })(w[0], w[1], w[2]);
        if (![...texts, ...(cardBox ? [cardBox] : [])].some((b) => x + q[0] > b.l - M && x + q[0] < b.r + M && y + q[1] > b.t - M && y + q[1] < b.b + M)) return { p: f };
      }
      return { p: lean(1) };
    };
  } else if (form === 'strati') {
    // CHI5 (spec docs/spec/CHI5-strati-blocco.md, approved by the author 2026-12-27): a cut geological block. One rock
    // band per era (and per gap between eras), the entries as veins of their kind's colour, the scars as faults and a
    // fold. Technique (CHI5 «Technique»): with an orthographic camera every planar face maps affinely, so each side
    // face is drawn ONCE in face-local coordinates (u along the face, v = H - z) and placed every frame by one matrix;
    // its textures are userSpaceOnUse patterns inside the face, so they follow at no cost. Only the top surface, the
    // veins cropping out on it, the fault traces and the era labels are recomputed per frame.
    sketchy = false; // the full drawing is cheap enough to stay on during a camera flight
    const bl = blocco(model);
    const { bands, faults, veins, Z, xs } = bl;
    const fold = bl.scars.find((s) => s.kind === 'piega');
    column = [...bands.filter((b) => b.era).map((b) => ({ t: b.t0, l: { kind: 'era', id: b.era! } as Lit })), ...bl.scars.map((s) => ({ t: s.T, l: { kind: 'scar', id: s.key } as Lit }))].sort((a, b) => a.t - b.t).map((c) => c.l);
    const m3 = (x: number) => String(Math.round(x * 1000) / 1000);
    const pt = (q: [number, number, number]) => f1(q[0]) + ' ' + f1(q[1]);
    const ink = (v: string, k = 62) => `color-mix(in srgb, var(${v}) ${k}%, #000)`;
    const lite = (v: string) => `color-mix(in srgb, var(${v}) 45%, #fff)`;
    // ---- Textures (original drawings): one tile per rock, per vein kind, and the top's speckle.
    const P_ = (parent: Element, d: string, style: string, extra: Record<string, string | number> = {}) => eng.mk('path', { d, style, ...extra }, parent);
    const R_ = (parent: Element, w: number, h: number, v: string) => eng.mk('rect', { width: w, height: h, style: `fill:var(${v})` }, parent);
    const TILES: Record<string, (g: Element, v: string) => [number, number]> = {
      cracks: (g, v) => { R_(g, 90, 60, v); P_(g, 'M0 22 L18 18 L30 0 M18 18 L26 40 L10 60 M26 40 L52 34 L60 12 L90 18 M52 34 L64 60 M60 12 L44 0', `fill:none;stroke:${ink(v)};stroke-width:1.4`); P_(g, 'M3 25 L16 22 L23 39 L8 56 Z M30 4 L56 10 L49 30 L28 37 L21 20 Z M57 37 L86 23 L88 56 L68 58 Z', 'fill:#000;opacity:.07'); return [90, 60]; },
      streak: (g, v) => { R_(g, 120, 14, v); P_(g, 'M0 4 C30 3 60 6 120 4 M10 10 C40 9 80 11 110 10', `fill:none;stroke:${ink(v)};stroke-width:.9;opacity:.8`); return [120, 14]; },
      bricks: (g, v) => { R_(g, 48, 22, v); P_(g, 'M0 0.5 H48 M0 11 H48 M12 0 V11 M36 11 V22', `fill:none;stroke:${ink(v)};stroke-width:1.3`); eng.mk('rect', { x: 13, y: 1.5, width: 22, height: 4, style: 'fill:#fff;opacity:.25' }, g); return [48, 22]; },
      dots: (g, v) => { R_(g, 26, 18, v); P_(g, 'M4 4h1.6v1.6h-1.6z M15 9h1.4v1.4h-1.4z M9 14h1.2v1.2h-1.2z M21 3h1.2v1.2h-1.2z M22 15h1.4v1.4h-1.4z', `fill:${ink(v)}`); return [26, 18]; },
      hatch: (g, v) => { R_(g, 10, 10, v); P_(g, 'M0 10 L10 0', `stroke:${ink(v)};stroke-width:1`); return [10, 10]; },
      plain: (g, v) => { R_(g, 10, 10, v); return [10, 10]; },
      vein: (g, v) => { R_(g, 44, 16, v); P_(g, 'M0 4 C10 3 24 6 44 4 M0 11 C14 10 30 13 44 11', `fill:none;stroke:${ink(v, 55)};stroke-width:.7;opacity:.55`); P_(g, 'M4 6l7-2l3 2l-7 2z M22 9l9-3l2 2l-8 3z M34 2l6-1l1 2l-6 1z M12 13l5-2l2 1l-5 2z', `fill:${lite(v)};opacity:.75`); P_(g, 'M18 3h1.4v1.4h-1.4z M30 13h1.2v1.2h-1.2z M8 9h1.2v1.2h-1.2z M40 8h1.3v1.3h-1.3z', `fill:${ink(v, 55)}`); return [44, 16]; },
      grass: (g) => { R_(g, 60, 60, '--st-top'); P_(g, 'M6 8c3-3 8-2 8 2s-6 5-8 2z M30 20c4-2 9 0 8 4s-7 4-9 0z M44 6c2-2 6-1 5 2s-5 3-6 0z M12 40c4-3 10-1 9 3s-8 4-10 0z M40 44c3-2 8 0 7 3s-6 4-8 1z M52 30c2-1 5 0 4 2s-4 2-5 0z M24 52c2-1 5 0 4 2s-4 2-5 0z', 'fill:var(--st-grass);opacity:.85'); return [60, 60]; },
    };
    const pattern = (id: string, tile: string, v: string) => {
      const p = eng.mk('pattern', { id, patternUnits: 'userSpaceOnUse' }, eng.defs);
      const [w, h] = TILES[tile](p, v);
      p.setAttribute('width', String(w)); p.setAttribute('height', String(h));
      return p;
    };
    // Rocks by era, bottom to top (cycled if the eras grow): texture and the number of thin laminae drawn inside.
    const ROCKS = [{ tile: 'cracks', lam: 0 }, { tile: 'streak', lam: 3 }, { tile: 'plain', lam: 2 }, { tile: 'bricks', lam: 0 }, { tile: 'plain', lam: 7 }, { tile: 'dots', lam: 2 }, { tile: 'dots', lam: 0 }];
    let eraN = 0;
    const rock = bands.map((b) => {
      if (!b.era) { pattern(`st-b${b.i}`, 'hatch', '--st-gap'); return { lam: 0, v: '--st-gap' }; }
      const k = eraN++ % ROCKS.length, r = ROCKS[k];
      pattern(`st-b${b.i}`, r.tile, `--st-l${k}`);
      return { lam: r.lam, v: `--st-l${k}` };
    });
    const kinds = [...new Set(veins.map((v) => v.kind))];
    for (const k of kinds) pattern(`st-v-${k}`, 'vein', `--st-k-${k}`);
    // Top patterns are referenced from screen space: each gets the top plane's matrix every frame.
    const topPats = [pattern('st-top', 'grass', '--st-top'), ...[...new Set(veins.filter((v) => v.open).map((v) => v.kind))].map((k) => pattern(`st-vt-${k}`, 'vein', `--st-k-${k}`))];

    // ---- The block. D2 (author 2026-12-27, «Bordi sfumati»): it fades out towards its border. Not a mask (measured,
    // CHI3D-9: a mask over the block cost about a quarter of the frames at CPU ×6). CHI7 (author 2026-12-28, «il blur
    // della scena è troppo coprente, limitarlo a pochi pixel»): the radial veil over the block's box (clear only up to
    // 55% of it, so it hid the corners) gives way to a feather of a few pixels along the block's silhouette: three
    // strokes of the page's background, centred on the outline, so only its outermost pixels fade.
    const gScene = eng.mk('g', { class: 'cx-block' }, gFull);
    type Face = { n: [number, number]; o: [number, number]; e: [number, number]; len: number; y?: number };
    const FACES: Face[] = [
      { n: [0, -1], o: [0, 0], e: [1, 0], len: W, y: 0 },
      { n: [1, 0], o: [W, 0], e: [0, 1], len: D },
      { n: [0, 1], o: [W, D], e: [-1, 0], len: W, y: D },
      { n: [-1, 0], o: [0, D], e: [0, -1], len: D },
    ];
    const at = (F: Face, u: number): [number, number] => [F.o[0] + F.e[0] * u, F.o[1] + F.e[1] * u];
    const uOf = (F: Face, x: number) => (F.e[0] > 0 ? x : W - x); // u of a point of an x-running face
    const usOf = (F: Face) => (F.y === undefined ? Array.from({ length: 29 }, (_, i) => (F.len * i) / 28) : xs(F.y).map((x) => uOf(F, x)).sort((a, b) => a - b));
    const light = [-0.5, -0.65];
    const faceEls = FACES.map((F) => {
      const g = eng.mk('g', { class: 'cx-face' }, gScene);
      const us = usOf(F);
      const edge = (t: number) => us.map((u) => { const [x, y] = at(F, u); return f1(u) + ' ' + f1(H - Z(t, x, y)); });
      const area = (t0: number, t1: number) => 'M' + edge(t1).join('L') + 'L' + edge(t0).reverse().join('L') + 'Z';
      let lam = '';
      const his: SVGPathElement[] = [];
      for (const b of bands) {
        eng.mk('path', { class: b.era ? 'cx-band' : 'cx-band gap', ...(b.era ? { 'data-era': b.era } : {}), fill: `url(#st-b${b.i})`, style: `--flat:var(${rock[b.i].v})`, d: area(b.t0, b.t1) }, g);
        const n = rock[b.i].lam;
        for (let j = 1; j <= n; j++) lam += 'M' + edge(b.t0 + ((b.t1 - b.t0) * j) / (n + 1)).join('L');
      }
      eng.mk('path', { class: 'cx-lam', d: lam }, g);
      const dn = F.n[0] * light[0] + F.n[1] * light[1];
      eng.mk('path', { class: 'cx-shade', style: `opacity:${m3(Math.max(0, 0.32 - dn * 0.3))}`, d: area(0, 1) }, g);
      for (const b of bands) if (b.era) his.push(eng.mk('path', { class: 'cx-band-hi', 'data-era': b.era, d: area(b.t0, b.t1) }, g) as SVGPathElement);
      // The fold: the surface of its time, traced on every face, below which the layers bend.
      if (fold) eng.mk('path', { class: 'cx-scar fold', 'data-scar': fold.key, d: 'M' + edge(fold.T).join('L') }, g);
      return { F, g, his };
    });

    // ---- The top surface (today): fill, relief shading in four buckets, fault scarps; static world points.
    const gTop = eng.mk('g', { class: 'cx-topsurf' }, gScene);
    const ringW: P3[] = [];
    const ringAt: number[] = []; // index in ringW where each face's run of the top edge starts (CHI7 feather)
    for (const F of FACES) { ringAt.push(ringW.length); for (const u of usOf(F).slice(0, -1)) { const [x, y] = at(F, u); ringW.push([x, y, Z(1, x, y)]); } }
    // The bottom edge of each face (CHI7 feather): world points at the oldest time.
    const baseW: P3[][] = FACES.map((F) => usOf(F).map((u) => { const [x, y] = at(F, u); return [x, y, Z(0, x, y)] as P3; }));
    const NX = 24, NY = 16;
    const grid: P3[] = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = (W * i) / NX, y = (D * j) / NY; grid.push([x, y, Z(1, x, y)]); }
    const gi = (i: number, j: number) => j * (NX + 1) + i;
    const buckets: number[][][] = [[], [], [], []]; // cells by light level: two darker, two lighter (static: world normals)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = grid[gi(i, j)], b = grid[gi(i + 1, j)], c = grid[gi(i, j + 1)];
      const ux = [b[0] - a[0], 0, b[2] - a[2]], uy = [0, c[1] - a[1], c[2] - a[2]];
      const nx = -ux[2] * uy[1], ny = -uy[2] * ux[0], nz = ux[0] * uy[1];
      const d = (nx * -0.5 + ny * -0.65 + nz * 0.57) / Math.hypot(nx, ny, nz);
      const k = d < 0.5 ? 0 : d < 0.56 ? 1 : d > 0.66 ? 3 : d > 0.61 ? 2 : -1;
      if (k >= 0) buckets[k].push([gi(i, j), gi(i + 1, j), gi(i + 1, j + 1), gi(i, j + 1)]);
    }
    const topFill = eng.mk('path', { class: 'cx-top-fill', fill: 'url(#st-top)' }, gTop);
    const topShade = buckets.map((_, k) => eng.mk('path', { class: `cx-top-shade s${k}` }, gTop));
    const scarps = faults.map((s) => ({ s, ...bl.faultTop(s), el: eng.mk('path', { class: 'cx-scarp' }, gTop) }));

    // ---- Over the top: the veins (one group per entry: its two side views and, if open, its outcrop), the faults.
    const gOver = eng.mk('g', { class: 'cx-over' }, gScene);
    const yFaces = [0, 2] as const;
    const veinEls = veins.map((v) => {
      const g = eng.mk('g', { class: `x-cube cx-entry k-${v.kind}`, 'data-id': v.id }, gOver) as SVGGElement;
      const sides = yFaces.map((fi) => {
        const F = FACES[fi], q = bl.vein(v, F.y!);
        const T = q.map((r) => f1(uOf(F, r[0])) + ' ' + f1(H - r[1])), B = q.map((r) => f1(uOf(F, r[0])) + ' ' + f1(H - r[2]));
        return eng.mk('path', { class: 'cx-vein', fill: `url(#st-v-${v.kind})`, d: 'M' + T.join('L') + 'L' + B.reverse().join('L') + 'Z' }, g) as SVGPathElement;
      });
      const cr = v.open ? { ...bl.crop(v), el: eng.mk('path', { class: 'cx-crop', fill: `url(#st-vt-${v.kind})` }, g) } : null;
      cubes.set(v.id, g);
      return { v, g, sides, cr };
    });
    const sideFaults = faults.map((s) => yFaces.map((fi) => {
      const F = FACES[fi], x = s.line!(F.y!), u = uOf(F, x), top = Math.max(Z(1, x - 3, F.y!), Z(1, x + 3, F.y!));
      const d = `M${f1(u)} ${f1(H)}L${f1(u)} ${f1(H - top)}`;
      return [eng.mk('path', { class: 'cx-scar fault', d }, gOver), eng.mk('path', { class: 'cx-scar-hit', 'data-scar': s.key, d }, gOver)] as SVGPathElement[];
    }));
    const topFaults = scarps.map((q) => [eng.mk('path', { class: 'cx-scar fault' }, gOver), eng.mk('path', { class: 'cx-scar-hit', 'data-scar': q.s.key }, gOver)]);
    const edgeEl = eng.mk('path', { class: 'cx-edge' }, gScene);
    const feather = [0, 1, 2].map((k) => eng.mk('path', { class: `cx-feather f${k}` }, gFull));
    // Era labels at the leftmost vertical edge, with a short leader (outside the mask: they do not fade). Examples page
    // only: on /chi/ the header and the lens texts take that side, and an era is named when hovered or chosen.
    const gLab = eng.mk('g', { class: 'cx-elabs' }, gFull);
    const labEls = bands.map((b) => {
      const t = eng.mk('text', { class: b.era ? 'cx-elab' : 'cx-elab gap', 'text-anchor': 'end' }, gLab);
      t.textContent = b.era ? eraOf.get(b.era)?.title ?? b.era : 'lacuna';
      return { b, t, l: eng.mk('path', { class: 'cx-elead' }, gLab) };
    });

    // World points that bound the block: camera focus, zoom fit, the label's side.
    for (const [x, y] of [[0, 0], [W, 0], [W, D], [0, D]]) pts.push([x, y, 0]);
    for (let k = 0; k < ringW.length; k += 4) pts.push(ringW[k]);
    let vis = [true, false, false, true], yVis = 0;
    const affine = (P: Project, o: P3, u: P3, w: P3) => {
      const a = P(o), b = P(u), c = P(w);
      return `matrix(${m3((b[0] - a[0]) / 100)} ${m3((b[1] - a[1]) / 100)} ${m3((c[0] - a[0]) / 100)} ${m3((c[1] - a[1]) / 100)} ${f1(a[0])} ${f1(a[1])})`;
    };
    const show = (e: Element & { style: CSSStyleDeclaration }, on: boolean) => { const d = on ? '' : 'none'; if (e.style.display !== d) e.style.display = d; };
    let litWas: string | null | undefined, flat = false;
    overlay = (P, fly) => {
      // CHI3D-9: during a camera flight the textures give way to their flat colours (one class on the stage).
      if (fly !== flat) { flat = fly; svg.classList.toggle('cx-flat', fly); }
      vis = FACES.map((F) => { const cx = F.o[0] + (F.e[0] * F.len) / 2, cy = F.o[1] + (F.e[1] * F.len) / 2; return P([cx + F.n[0], cy + F.n[1], H / 2])[2] > P([cx, cy, H / 2])[2]; });
      yVis = vis[0] ? 0 : D;
      const tr: string[] = [];
      FACES.forEach((F, fi) => {
        const e = faceEls[fi];
        show(e.g as SVGGElement, vis[fi]);
        if (!vis[fi]) return;
        tr[fi] = affine(P, [...at(F, 0), H], [...at(F, 100), H], [...at(F, 0), H - 100]);
        e.g.setAttribute('transform', tr[fi]);
      });
      for (const { sides } of veinEls) yFaces.forEach((fi, k) => { show(sides[k], vis[fi]); if (vis[fi]) sides[k].setAttribute('transform', tr[fi]); });
      for (const pair of sideFaults) yFaces.forEach((fi, k) => { for (const e of pair[k]) { show(e, vis[fi]); if (vis[fi]) e.setAttribute('transform', tr[fi]); } });
      // Top: the ring, the shading, the plane's matrix for its patterns.
      const G = grid.map((p) => pt(P(p)));
      const ringS = 'M' + ringW.map((p) => pt(P(p))).join('L') + 'Z';
      // CHI7 feather: the silhouette is the top edge over the hidden faces, the vertical edges between a shown and a
      // hidden face, and the bottom edge of the shown faces.
      let sil = '';
      FACES.forEach((F, fi) => {
        if (!vis[fi]) { const a = ringAt[fi], b = fi + 1 < FACES.length ? ringAt[fi + 1] : ringW.length; sil += 'M' + [...ringW.slice(a, b), ringW[b % ringW.length]].map((p) => pt(P(p))).join('L'); }
        else sil += 'M' + baseW[fi].map((p) => pt(P(p))).join('L');
        if (vis[fi] !== vis[(fi + 1) % FACES.length]) { const [x, y] = at(F, F.len); sil += 'M' + pt(P([x, y, Z(0, x, y)])) + 'L' + pt(P([x, y, Z(1, x, y)])); }
      });
      for (const e of feather) e.setAttribute('d', sil);
      topFill.setAttribute('d', ringS);
      const ptr = affine(P, [0, 0, H], [100, 0, H], [0, 100, H]);
      for (const p of topPats) p.setAttribute('patternTransform', ptr);
      buckets.forEach((cells, k) => { let d = ''; for (const c of cells) d += 'M' + G[c[0]] + 'L' + G[c[1]] + 'L' + G[c[2]] + 'L' + G[c[3]] + 'Z'; topShade[k].setAttribute('d', d); });
      for (const q of scarps) q.el.setAttribute('d', 'M' + q.hi.map((p) => pt(P(p))).join('L') + 'L' + q.lo.slice().reverse().map((p) => pt(P(p))).join('L') + 'Z');
      topFaults.forEach((els, k) => { const d = 'M' + scarps[k].hi.map((p) => pt(P(p))).join('L'); for (const e of els) e.setAttribute('d', d); });
      for (const { cr } of veinEls) if (cr) cr.el.setAttribute('d', 'M' + cr.L.map((p) => pt(P(p))).join('L') + 'L' + cr.R.slice().reverse().map((p) => pt(P(p))).join('L') + 'Z');
      // Outline: the top ring and the visible vertical edges.
      let o = ringS;
      for (const [x, y] of [[0, 0], [W, 0], [W, D], [0, D]]) { if (((x === 0 ? vis[3] : vis[1]) || (y === 0 ? vis[0] : vis[2]))) o += 'M' + pt(P([x, y, 0])) + 'L' + pt(P([x, y, Z(1, x, y)])); }
      edgeEl.setAttribute('d', o);
      // Era labels (wide stages of the examples page), stacked at least 17 px apart, from the top down.
      const wide = !onPage && box0.w >= WIDE;
      show(gLab as SVGGElement, wide);
      if (wide) {
        const c = ([[0, 0], [W, 0], [W, D], [0, D]] as [number, number][]).map(([x, y]) => ({ x, y, s: P([x, y, H / 2]) })).reduce((a, b) => (b.s[0] < a.s[0] ? b : a));
        let last = -Infinity;
        for (let i = labEls.length - 1; i >= 0; i--) {
          const { b, t, l } = labEls[i];
          const q = P([c.x, c.y, Z((b.t0 + b.t1) / 2, c.x, c.y)]);
          const y = Math.max(q[1], last + 17);
          last = y;
          t.setAttribute('x', f1(q[0] - 28)); t.setAttribute('y', f1(y + 4));
          l.setAttribute('d', `M${f1(q[0] - 24)} ${f1(y)}L${f1(q[0] - 6)} ${f1(q[1])}L${f1(q[0] - 1)} ${f1(q[1])}`);
        }
      }
      const litEra = eraOfLit(shown());
      if (litEra !== litWas) { litWas = litEra; for (const e of faceEls) for (const h of e.his) h.classList.toggle('zone', h.dataset.era === litEra); for (const l of labEls) l.t.classList.toggle('zone', l.b.era === litEra); }
    };
    const veinPoint = (id: string): P3 | null => {
      const v = veins.find((q) => q.id === id);
      return v ? [v.x, yVis, (Z(v.t0, v.x, yVis) + Z(v.t1, v.x, yVis)) / 2] : null;
    };
    const eraPoint = (id: string): P3 | null => {
      const b = bands.find((q) => q.era === id);
      return b ? [W / 2, yVis, Z((b.t0 + b.t1) / 2, W / 2, yVis)] : null;
    };
    const scarPoint = (key: string): P3 | null => {
      const s = bl.scars.find((q) => q.key === key);
      if (!s) return null;
      if (s.line) { const y = D / 2, x = s.line(y); return [x, y, Math.max(Z(1, x - 4, y), Z(1, x + 4, y))]; }
      return [W / 2, yVis, Z(s.T, W / 2, yVis)];
    };
    anchorOf = (P, l) => {
      const w = l.kind === 'seg' ? veinPoint(l.id) : l.kind === 'era' ? eraPoint(l.id) : scarPoint(l.id);
      if (!w) return null;
      const q = P(w);
      return [q[0], q[1]];
    };
    focusOf = (l) => {
      if (l.kind === 'scar') return null;
      if (l.kind === 'era') { const b = bands.find((q) => q.era === l.id); return b ? { p: [W / 2, D / 2, Z((b.t0 + b.t1) / 2, W / 2, D / 2)] } : null; }
      const p = veinPoint(l.id);
      return p ? { p } : null;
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
    const el = (t as Element | null)?.closest?.('[data-id], [data-era], [data-scar]') as SVGElement | null;
    if (!el) return null;
    if (el.dataset.scar) return { kind: 'scar', id: el.dataset.scar };
    const id = el.dataset.id, era = el.dataset.era;
    return id ? { kind: 'seg', id } : era ? { kind: 'era', id: era } : null;
  };
  const litAt = (ev: MouseEvent): Lit | null => {
    if (!pickAt) return litOf(ev.target);
    const r = svg.getBoundingClientRect();
    return pickAt(ev.clientX - r.left, ev.clientY - r.top);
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
    arrange(l);
    if (onPage) openCard(l?.kind === 'seg' ? l.id : null);
    if (l?.kind === 'seg') { const i = infoOf.get(l.id)!; live.textContent = `${i.label} · ${i.when}${i.era ? ` · era «${i.era}»` : ''}${i.check ? ' · da verificare' : ''}`; }
    else if (l?.kind === 'scar') { const c = data.scars?.[l.id]; live.textContent = c ? `Cicatrice · ${c.quando} · ${c.righe.join(' ')}` : ''; }
    else if (l) { const e = eraOf.get(l.id)!; live.textContent = `${eraLabel(l.id)} «${e.title}» · ${e.when}`; }
    else live.textContent = '';
    // Fly: to the selection (turned to the front in A, a little closer), or back to the whole form.
    const f = l ? focusOf(l) : null;
    focus = f ? f.p : null;
    if (f?.az !== undefined) { const target = f.az - 45; v.rot = target + 360 * Math.round((v.rot - target) / 360); }
    v.zoom = baseZoom * (f ? PICKED : 1); v.panX = 0; v.panY = 0;
    if (l) clearCard(l);
    if (l) play();
    refresh();
    eng.fly(cam(), false);
  }
  svg.addEventListener('pointermove', (ev) => {
    if (ev.buttons) return; // a drag, not a hover
    const l = litAt(ev);
    if (!same(l, hover)) { hover = l; if (pickAt) svg.style.cursor = l ? 'pointer' : ''; refresh(); }
  });
  svg.addEventListener('pointerdown', () => { held = true; });
  // CHI8-11: on its way a planet passes behind the page's texts; a click there still reaches it. Links, buttons, the card
  // and a selection of text keep theirs.
  if (onPage) document.addEventListener('click', (ev) => {
    const t = ev.target as Element;
    if (fig.hidden || svg.contains(t) || t.closest('a, button, input, .cx-card, .x3d-pad, .cx-wheel, .cx-menu') || !(app!.contains(t) || head?.contains(t)) || !getSelection()?.isCollapsed) return;
    const r = svg.getBoundingClientRect(), l = markAt(ev.clientX - r.left, ev.clientY - r.top);
    if (l) select(l);
  });
  svg.addEventListener('pointerleave', () => { if (hover) { hover = null; refresh(); } });
  svg.addEventListener('click', (ev) => { if (input.gestured()) return; const l = litAt(ev); select(same(l, selected) ? null : l); });
  fig.querySelectorAll<HTMLButtonElement>('.cx-list button').forEach((b) => b.addEventListener('click', () => select({ kind: 'seg', id: b.dataset.id! })));
  // Keys on the stage: Left/Right step through the entries in time, Escape clears (Shift+arrows pan, Q/E rotate, R/F
  // tilt, +/- zoom: gestures3d).
  svg.addEventListener('keydown', (ev) => {
    if (ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') { select(null); return; }
    // CHI5-5: Up/Down walk the block's layers and scars in time, so the mouse is not the only way to them.
    const up = ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowDown' ? -1 : 0;
    if (up && column.length) {
      ev.preventDefault();
      const i = selected && selected.kind !== 'seg' ? column.findIndex((c) => same(c, selected)) : up > 0 ? -1 : column.length;
      select(column[Math.min(column.length - 1, Math.max(0, i + up))]);
      return;
    }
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
    if (!tpl) { cardWin?.restore(); card.hidden = true; cardBody.replaceChildren(); svg.classList.remove('has-sel'); readCard(); return; }
    cardBody.replaceChildren(tpl.content.cloneNode(true));
    card.hidden = false;
    card.dataset.id = id!;
    svg.classList.add('has-sel');
    fitCard();
  }
  /** A large card may cover the mark it belongs to: the view moves by as little as it takes to bring it out, so ring and
   *  tether are always seen. Where the card takes the whole width there is no room, and nothing moves. */
  function clearCard(l: Lit) {
    if (!cardBox || l.kind !== 'seg') return;
    const vt = view(), pj = projector(cam()), c = cardBox, M = 44, a = anchorOf((q) => { const u = pj(q[0], q[1], q[2]); return [vt.ox + u[0], vt.oy + u[1], u[2]]; }, l);
    if (!a || a[0] < c.l - 24 || a[0] > c.r + 24 || a[1] < c.t - 24 || a[1] > c.b + 24) return;
    const to = ([[c.l - M, a[1]], [c.r + M, a[1]], [a[0], c.t - M], [a[0], c.b + M]] as [number, number][])
      .filter(([x, y]) => x > 16 && x < vt.vw - 16 && y > 16 && y < vt.vh - 16 && !controls.some((b) => x > b.l - 14 && x < b.r + 14 && y > b.t - 14 && y < b.b + 14))
      .sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]))[0];
    if (to) { v.panX += to[0] - a[0]; v.panY += to[1] - a[1]; }
  }
  /** CHI8-13 (author 2026-12-30: «appaiono tagliati e troppo stretti»): the card is as tall as its text, never cut. The
   *  reader's width and place win; else the narrowest width that leaves the controls and the middle of the scene free. */
  function fitCard() {
    if (!card || card.hidden || fig.hidden || cardWin?.maxed()) return;
    readControls(); // the lens's text may have changed height since the last measure, and the wheel with it
    const { w, h } = size(), top = w - 24, tall = () => card.offsetHeight > h - 16;
    const setW = (x: number) => { card.style.width = `${Math.round(Math.min(top, x))}px`; };
    const own = cardWidth.get(), widths = [480, 560, 640, 720, 800, 900, 1040, 1200].filter((x) => x < top);
    widths.push(top);
    if (own || cardWin?.move.moved()) {
      let x = own || widths[0];
      for (setW(x); tall() && x < top; setW(x)) x += 24;
    }
    if (cardWin?.move.moved()) { cardWin.move.reapply(); readCard(); return; }
    const c0 = home(), keep: Rect = { l: c0.x - 90, t: c0.y - 80, r: c0.x + 90, b: c0.y + 80 }, edge = w - Math.max(20, w / 2 - 492);
    let best = Infinity, free = false, at = { x: 8, y: 8, W: own || widths[widths.length - 1] };
    for (const W of own ? [parseFloat(card.style.width)] : widths) {
      if (free) break; // a wider one would only cover more: each width tried costs a layout
      setW(W);
      const ch = card.offsetHeight;
      if (tall()) continue;
      const over = (x: number, y: number, b: Rect) => Math.max(0, Math.min(x + W, b.r + 8) - Math.max(x, b.l - 8)) * Math.max(0, Math.min(y + ch, b.b + 8) - Math.max(y, b.t - 8));
      const x1 = Math.max(8, Math.min(edge, w - 8) - W);
      for (let x = x1; x >= 8; x -= 16) for (let y = 12; y <= Math.max(12, h - ch - 8); y += 12) {
        const far = (x1 - x) * 0.6 + y * 0.3 + (W - widths[0]) * 0.8;
        if (far >= best) break; // further down only gets worse
        const hit = controls.reduce((n, b) => n + over(x, y, b), 0) * 4 + over(x, y, keep) * 2;
        if (hit + far < best) { best = hit + far; at = { x, y, W }; free = !hit; }
      }
    }
    setW(at.W);
    Object.assign(card.style, { left: `${at.x}px`, top: `${at.y}px`, right: 'auto', bottom: 'auto' });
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
    for (const c of [ring, ringBack]) { c.setAttribute('cx', f1(a[0])); c.setAttribute('cy', f1(a[1])); c.setAttribute('r', f1(ringOf(selected!.id))); }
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
  // CHI8-4: a third bold line for the labels that would not fit in the stage otherwise.
  const lines = ['cx-t1', 'cx-t1', 'cx-t1', 'cx-t2', 'cx-t2', 'cx-t2'].map((cls) => eng.mk('tspan', { class: cls }, text) as SVGTSpanElement);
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
  /** Words into at most n lines of about `w` characters (the last one takes the rest), padded with empty lines. */
  const wrap = (t: string, w: number, n: number) => {
    const out: string[] = [];
    let cur = '';
    for (const word of t.split(' ')) {
      if (cur && cur.length + 1 + word.length > w && out.length < n - 1) { out.push(cur); cur = word; } else cur = cur ? cur + ' ' + word : word;
    }
    out.push(cur);
    while (out.length < n) out.push('');
    return out;
  };
  function labels(P: Project) {
    const lit = onPage && !hover && selected?.kind === 'seg' ? null : onPage && hover && same(hover, selected) && selected?.kind === 'seg' ? null : shown();
    const a = lit ? anchorOf(P, lit) : null;
    if (!lit || !a) { tip.style.display = 'none'; return; }
    tip.style.display = '';
    let head: string, details: string[];
    if (lit.kind === 'seg') { const i = infoOf.get(lit.id)!; head = i.label; details = [i.when, i.era ? `era «${i.era}»` : '', i.check ? 'da verificare' : '']; }
    else if (lit.kind === 'scar') { const c = data.scars?.[lit.id]; head = c ? `Cicatrice · ${c.quando}` : 'Cicatrice'; details = c ? wrap(c.righe.join(' '), 36, 3) : ['', '', '']; }
    else { const e = eraOf.get(lit.id)!; head = `${eraLabel(lit.id)} · ${e.title}`; details = [e.when, '', '']; }
    let x0 = Infinity, x1 = -Infinity;
    for (const p of pts) { const q = P(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
    const { w, h } = size();
    x0 = Math.max(0, x0); x1 = Math.min(w, x1);
    const fill = (hd: string[]) => {
      const all = [hd[0], hd[1] ?? '', hd[2] ?? '', ...details];
      // Only changes reach the DOM: rewriting the same text every frame of a flight costs a text layout each time.
      lines.forEach((t, k) => { if (t.textContent !== all[k]) { t.textContent = all[k]; t.style.display = all[k] ? '' : 'none'; } });
      return Math.max(...lines.map((t) => textWidth(t)));
    };
    // CHI5: on the page the block's left side lies under the header's text, so Strati's label never goes there; if it
    // fits on neither side it stays on the right, over the block, inside the stage.
    const minX = onPage && form === 'strati' ? freeL : 0, inside = onPage && form === 'strati';
    const fits = (tw: number) => (x1 + GAP + tw + 8 <= w ? 'right' : x0 - GAP - tw - 8 >= minX ? 'left' : inside ? 'right' : null);
    let tw = fill([head]), side = fits(tw);
    const cut = head.indexOf(' · ');
    if (!side && cut > 0) { tw = fill([head.slice(0, cut), head.slice(cut + 3)]); side = fits(tw); }
    if (!side) tw = fill([head]);
    if (onPage && (tw > w * 0.45 || form === 'elica')) tw = fill(wrap(head, 38, 3));
    const shownLines = lines.filter((t) => t.textContent);
    const th = (shownLines.length - 1) * 16;
    const where = side ?? 'top';
    let ty = where === 'top' ? 18 : Math.min(h - 8 - th, Math.max(18, a[1] - th / 2));
    let tx = where === 'right' ? Math.min(x1 + GAP, w * 0.9 - tw - 8) : where === 'left' ? x0 - GAP : Math.min(w - tw - 8, Math.max(8, a[0] - tw / 2));
    // CHI7: beside the form the label may meet the lens block (bottom right): it stays above it.
    if (where === 'right') for (const b of texts) if (b.t > h * 0.3 && tx < b.r + 12 && tx + tw > b.l - 12 && ty + th > b.t - 12 && ty < b.b) ty = Math.max(18, Math.min(ty, b.t - th - 16));
    // CHI8-4: the label stays whole in the stage and covers no control and no card. Orbite's stands beside its planet;
    // the other lenses keep theirs beside the form, and take a place around the mark only when that one is not free.
    let end: [number, number] = where === 'right' ? [tx - 6, ty - 4] : where === 'left' ? [tx + 6, ty - 4] : [a[0], ty + th + 8];
    if (where === 'left') tx -= tw;
    if (onPage) {
      const bw = tw + 12, bh = th + 24, hard = cardBox ? [...controls, cardBox] : controls;
      const over = (x: number, y: number, b: Rect, m: number) => Math.max(0, Math.min(x + bw, b.r + m) - Math.max(x, b.l - m)) * Math.max(0, Math.min(y + bh, b.b + m) - Math.max(y, b.t - m));
      const cost = (x: number, y: number) => {
        let c = hard.reduce((n, b) => n + over(x, y, b, 6) * 50, 0) + texts.reduce((n, b) => n + over(x, y, b, 4), 0);
        if (x < 4 || y < 4 || x + bw > w - 4 || y + bh > h - 4) c += 1e7;
        return c + over(x, y, { l: a[0] - 9, t: a[1] - 9, r: a[0] + 9, b: a[1] + 9 }, 0) * 20; // nor its own mark
      };
      let best = form === 'elica' ? Infinity : cost(tx - 6, ty - 16);
      if (best > 0) {
        // The scene fades out towards its edges (the mask of .cx-stage): the label keeps to where it can be read.
        const ex = w * 0.07, ey = h * 0.06, clampX = (x: number) => Math.max(ex, Math.min(w - bw - ex, x)), clampY = (y: number) => Math.max(ey, Math.min(h - bh - ey, y));
        for (const gap of [24, 60, 110, 180, 260]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
          const x = clampX(a[0] + dx * (gap + bw / 2) - bw / 2), y = clampY(a[1] + dy * (gap + bh / 2) - bh / 2), k = cost(x, y) + (form === 'elica' ? gap * 0.01 : 0);
          if (k < best - 1e-6) { best = k; tx = x + 6; ty = y + 16; end = [Math.max(x, Math.min(x + bw, a[0])), Math.max(y, Math.min(y + bh, a[1]))]; }
        }
      }
    }
    shownLines.forEach((t, k) => { t.setAttribute('x', f1(tx)); t.setAttribute('y', f1(ty + k * 16)); });
    // The box behind the text from the cached widths (getBBox would force a layout every frame): the first baseline
    // is ty, lines are 16 px apart, a 0.9rem line rises about 12 px above its baseline and descends about 4.
    const bb = { x: tx, y: ty - 12, width: tw, height: th + 16 };
    back.setAttribute('x', f1(bb.x - 6)); back.setAttribute('y', f1(bb.y - 4)); back.setAttribute('width', f1(bb.width + 12)); back.setAttribute('height', f1(bb.height + 8));
    lead.setAttribute('d', `M${f1(a[0])} ${f1(a[1])}L${f1(end[0])} ${f1(end[1])}`);
    dot.setAttribute('cx', f1(a[0])); dot.setAttribute('cy', f1(a[1]));
  }

  // ---- Camera: focus on the centre of the form, zoom so its bounding sphere fits; gestures and keys from gestures3d.
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const c = middle ?? lo.map((x, k) => (x + hi[k]) / 2);
  const radius = reach || Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const cam = (): Camera => { const f = focus ?? c; return { az: 45 + v.rot, tilt: ISO + v.tiltOff, zoom: fit * v.zoom, fx: f[0], fy: f[1], fz: f[2], focal: form === 'strati' ? 1e9 : 4200 }; };
  let introUntil = 0; // while the entrance flies, a resize (the panel just shown) retargets the flight instead of cutting it
  const fitNow = () => {
    measure(); const { w, h } = size();
    let r = w >= WIDE ? Math.min(w * 0.36, h * 0.46) : Math.min(w * 0.46, onPage ? Math.max(90, (h - TAKEN) / 2) : (h - BAND) * 0.46);
    fit = (r / radius) * (!onPage ? 1 : w < WIDE ? (form === 'sentiero' ? 0.78 : 1) : form === 'elica' ? (w >= ROOMY ? 0.95 : 0.83) : 1); // RV31B: on a phone the path's first and last entries stay in the stage
  };
  const refit = () => { fitNow(); fitCard(); if (performance.now() < introUntil) eng.fly(cam(), false); else eng.jump(cam()); };
  const input = attachViewInput({
    stage, svg, pad: fig.querySelector<HTMLElement>('.x3d-pad'), v, lim: { zmin: 0.5, zmax: 4, tmin: 15, tmax: 88 },
    centre: () => { const r = svg.getBoundingClientRect(), h0 = home(); return { x: r.left + h0.x, y: r.top + h0.y }; },
    follow: () => { play(); eng.jump(cam()); }, step: () => { play(); eng.fly(cam(), false); },
    touch: 'one', wheel: 'ctrl', primary: 'orbit',
  });
  // RV31B-D3: below 47.5rem one finger up or down belongs to the page (touch-action: pan-y); two fingers are the scene's.
  if (onPage) svg.addEventListener('touchmove', (ev) => { if (ev.touches.length > 1 && ev.cancelable) ev.preventDefault(); }, { passive: false });
  new ResizeObserver(refit).observe(svg);
  const padEl = fig.querySelector<HTMLElement>('.x3d-pad');
  if (onPage && padEl) new ResizeObserver(() => measure()).observe(padEl); // open or closed
  if (onPage && padEl) padEl.addEventListener('pointerup', () => requestAnimationFrame(measure)); // dragged elsewhere
  refit();
  /** Entrance: the first time the view is shown the camera arrives turning and closing in (skipped with motion off).
   *  On a lens change it does not: the lens's defocus is the transition, and a camera flight under it halved the frame
   *  rate on the runner (CHI3D-9, 2026-12-18). */
  let foldRun = 0;
  return {
    close() { if (selected) select(null); },
    /** CHI8-5: the card was moved: the tether follows it. */
    retie() { readCard(); eng.draw(); },
    /** CHI8-13: the reader changed the card's width, or gave it back. */
    refit() { fitCard(); eng.draw(); },
    /** CHI7-11: a text was minimized or brought back: read the free room again and glide to the new home. */
    refold() {
      const run = ++foldRun, to = bothMin() ? 1 : 0, from = free, t0 = performance.now();
      if (fig.hidden || from === to || !moving()) { free = to; refit(); return; }
      measure(); fitCard();
      const step = (now: number) => {
        if (run !== foldRun) return;
        const p = Math.min(1, (now - t0) / 350);
        free = from + (to - from) * (1 - (1 - p) ** 3);
        eng.jump(cam());
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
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
let intros: Map<string, { intro(sweep?: boolean): void; close(): void; refold(): void; retie(): void; refit(): void }> | null = null; // engines start the first time the view is shown
const lenses = [...app.querySelectorAll<HTMLButtonElement>('.cx-wheel [role="radio"]')];
const rot = app.querySelector<HTMLElement>('.cx-wheel-rot')!;
const lensN = app.querySelector('.cx-lens-n')!, lensName = app.querySelector('.cx-lens-name')!, lensLine = app.querySelector('.cx-lens-line')!, lensFrase = app.querySelector('.cx-lens-frase')!;
const lensMini = app.querySelector('.cx-lens-mini');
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
    if (on) { lensN.textContent = String(i + 1); lensName.textContent = f.dataset.name!; if (lensMini) lensMini.textContent = f.dataset.name!; lensFrase.textContent = f.dataset.frase!; lensLine.textContent = f.dataset.line!; }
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

// ---- Mode on /chi/ (CHI3D-4, as the colophon's F4d D3): from 20em × 26em (RV31B-D1) with JS the lenses are the default view of
// «Il percorso»; a button switches to the text and back, remembered like Movimento. The examples page always shows them.
const root = document.documentElement;
const mq = matchMedia('(min-width: 20em) and (min-height: 26em)');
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
  if (!want) { cardWin?.restore(); storiaWin?.restore(); }
  if (want) { if (intros) intros.get(current)!.intro(); else start(); }
}
// CHI4-4: the card's close button and Escape inside it clear the choice and give the focus back to the scene.
const closeCard = () => {
  if (!intros) return;
  intros.get(current)!.close();
  figs.find((f) => f.dataset.form === current)?.querySelector<SVGSVGElement>('.cx-svg')?.focus();
};
// CHI8-6: the card moves by drag and with Alt+arrows, as the panels of Esplora (F4e-6/7), and remembers its place.
if (card) {
  const close = card.querySelector<HTMLButtonElement>('.cx-close')!;
  cardWin = panelWindow({ panel: card, stage: app, key: 'chi-scheda', noun: 'la scheda', pronoun: 'la', close, open: () => !card.hidden,
    handles: (t) => !!t.closest('.pw-grip') || !t.closest('a, button'), moved: () => { if (!card.hidden) intros?.get(current)?.retie(); },
    resized: () => intros?.get(current)?.refit(), foot: () => 80 }); // the menu and the view pad stay free under it
  close.addEventListener('click', closeCard);
}
// CHI8-13: the grip changes the width (the height is the text's); arrows do the same, a double click gives it back.
const grip = card?.querySelector<HTMLButtonElement>('.cx-grip');
if (card && grip) {
  const widen = (x: number) => {
    const a = app.getBoundingClientRect(), b = card.getBoundingClientRect(), W = Math.max(256, Math.min(a.width - 24, x));
    cardWidth.set(W);
    card.style.width = `${W}px`;
    cardWin!.move.moveTo(b.left - a.left, b.top - a.top); // it stays where it is, or moves in from the stage's edge
    intros?.get(current)?.refit(); // and gets wider again if its text would not fit
  };
  grip.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const x0 = ev.clientX, w0 = card.offsetWidth;
    let on = false;
    grip.setPointerCapture(ev.pointerId);
    const move = (e: PointerEvent) => { if (!on && Math.abs(e.clientX - x0) < 4) return; on = true; widen(w0 + e.clientX - x0); };
    const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('keydown', (ev) => {
    const d = ev.altKey ? 0 : ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (d) { ev.preventDefault(); widen(card.offsetWidth + d * (ev.shiftKey ? 64 : 16)); }
  });
  grip.addEventListener('dblclick', () => { cardWidth.set(0); cardWin!.move.reset(); intros?.get(current)?.refit(); });
}
card?.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); closeCard(); } });
// The site header can wrap: the first screen is sized under its measured height (CHI4-1).
const hdr = document.querySelector<HTMLElement>('header.site');
if (onPage && hdr) new ResizeObserver(() => root.style.setProperty('--chi-hdr', `${hdr.offsetHeight}px`)).observe(hdr);
toggle?.addEventListener('click', () => {
  store.set(VIEW_KEY, root.classList.contains('cx3d') ? 'testo' : 'lenti');
  apply();
});

// ---- CHI7 (author 2026-12-28). «Leggi come testo» and «Voci in ordine di tempo» in a menu of their own, as the view
// pad: a round button shows the two choices; Escape or a click elsewhere closes it.
const menu = onPage ? app.querySelector<HTMLElement>('.cx-menu') : null;
const menuBtn = menu?.querySelector<HTMLButtonElement>('.cx-menu-toggle') ?? null;
const listBtn = menu?.querySelector<HTMLButtonElement>('[data-cx-listopen]') ?? null;
const setMenu = (open: boolean, focusBack = false) => {
  if (!menu || !menuBtn) return;
  menu.dataset.open = String(open);
  menuBtn.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector<HTMLButtonElement>('.cx-menu-item')!.focus();
  else if (focusBack) menuBtn.focus();
};
const listOf = () => figs.find((f) => f.dataset.form === current)?.querySelector<HTMLDetailsElement>('.cx-list-wrap') ?? null;
const setList = (open: boolean, focusIt = false) => {
  for (const f of figs) { const d = f.querySelector<HTMLDetailsElement>('.cx-list-wrap'); if (d && (f.dataset.form !== current || !open)) d.open = false; }
  const d = listOf();
  if (d) d.open = open;
  listBtn?.setAttribute('aria-expanded', String(open));
  if (open && focusIt) d?.querySelector<HTMLButtonElement>('.cx-list button')?.focus();
};
menuBtn?.addEventListener('click', () => setMenu(menu!.dataset.open !== 'true'));
menu?.querySelector('[data-cx-totext]')?.addEventListener('click', () => {
  setMenu(false); setList(false);
  store.set(VIEW_KEY, 'testo');
  apply();
  toggle?.focus();
});
listBtn?.addEventListener('click', () => { const open = !(listOf()?.open); setMenu(false); setList(open, true); if (!open) menuBtn?.focus(); });
for (const f of figs) f.querySelector('.cx-list-wrap')?.addEventListener('keydown', (ev) => { if ((ev as KeyboardEvent).key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); setList(false); menuBtn?.focus(); } });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && menu?.dataset.open === 'true') setMenu(false, true); });
document.addEventListener('click', (ev) => {
  const t = ev.target as Node;
  if (menu?.dataset.open === 'true' && !menu.contains(t)) setMenu(false);
  const d = listOf();
  if (d?.open && !d.contains(t) && !menu?.contains(t)) setList(false);
});

// CHI7 (author 2026-12-28): in the 3D view the story stops at the stars; the photo and the three dots after it open the
// rest in a panel under the header; × and Escape close it and give the focus back to the dots.
const storia = onPage ? document.getElementById('chi-storia') : null;
const dots = document.querySelector<HTMLButtonElement>('.chi-dots');
// Author 2026-12-29: centred, in front of everything, the rest covered: while it is open it is a modal dialog.
const setStoria = (open: boolean, focusBack = false) => {
  if (!storia) return;
  if (!open) storiaWin?.restore();
  storia.classList.toggle('open', open);
  storia.setAttribute('role', open ? 'dialog' : 'region');
  if (open) storia.setAttribute('aria-modal', 'true'); else storia.removeAttribute('aria-modal');
  dots?.setAttribute('aria-expanded', String(open));
  if (open) storia.focus({ preventScroll: true });
  else if (focusBack) (root.classList.contains('cx-min-testa') ? document.querySelector<HTMLButtonElement>('[data-cx-fold="testa"]') : dots)?.focus({ preventScroll: true });
};
for (const el of document.querySelectorAll<HTMLElement>('[data-chi-storia]')) el.addEventListener('click', () => { if (root.classList.contains('cx3d')) setStoria(!storia?.classList.contains('open')); });
storia?.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { ev.preventDefault(); setStoria(false, true); return; }
  if (ev.key !== 'Tab') return;
  // The focus stays in the dialog: past its last control it starts again.
  const f = [...storia.querySelectorAll<HTMLElement>('button, a[href]')].filter((e) => e.getClientRects().length), i = f.indexOf(document.activeElement as HTMLElement);
  ev.preventDefault();
  f[(i + (ev.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
});
const storiaBg = onPage ? document.querySelector<HTMLElement>('.chi-storia-bg') : null;
storiaBg?.addEventListener('click', () => setStoria(false, true));
if (storia && storiaBg) {
  const close = storia.querySelector<HTMLButtonElement>('.chi-storia-close')!;
  close.addEventListener('click', () => setStoria(false, true));
  // The cover fills the window while the story is open: it is the stage the panel moves in.
  storiaWin = panelWindow({ panel: storia, stage: storiaBg, key: 'chi-storia', noun: 'il racconto', pronoun: 'lo', close, open: () => storia.classList.contains('open'), modal: true });
}
storiaBg?.addEventListener('wheel', (ev) => ev.preventDefault(), { passive: false }); // the page behind stays still
const lensBlock = onPage ? app.querySelector<HTMLElement>('.cx-lenses') : null;
// CHI7-11 (author 2026-12-29): each fixed text can be minimized with its own arrow, open at first, the choice remembered.
const foldLabels: (() => void)[] = [];
const FOLDS: Record<string, string> = { testa: 'il testo su di me', lente: 'il testo della lente' };
for (const b of onPage ? document.querySelectorAll<HTMLButtonElement>('[data-cx-fold]') : []) {
  const k = b.dataset.cxFold!, cls = `cx-min-${k}`;
  const label = () => {
    const min = root.classList.contains(cls), t = `${min ? 'Mostra' : 'Minimizza'} ${FOLDS[k]}`;
    b.setAttribute('aria-expanded', String(!min)); b.setAttribute('aria-label', t); b.title = t;
  };
  label();
  foldLabels.push(label);
  b.addEventListener('click', () => {
    const min = root.classList.toggle(cls);
    store.set(`chi-min-${k}`, min ? '1' : '0');
    // RV31B-D2: where there is room for one text only, opening one minimizes the other.
    if (!min && root.classList.contains('cx-tight')) for (const o of Object.keys(FOLDS)) if (o !== k) { root.classList.add(`cx-min-${o}`); store.set(`chi-min-${o}`, '1'); }
    refolded();
  });
}
function refolded() { for (const l of foldLabels) l(); if (intros) for (const f of intros.values()) f.refold(); }
// The page's own early script decides which texts are minimized (one rule, src/pages/chi/[...index].astro).
if (onPage) {
  let tight = root.classList.contains('cx-tight');
  addEventListener('resize', () => {
    const el = root as HTMLElement & { cxFolds?: () => void }, was = [tight, bothMin()].join();
    const keep = ['testa', 'lente'].map((k) => root.classList.contains(`cx-min-${k}`));
    el.cxFolds?.();
    const now = root.classList.contains('cx-tight');
    // Inside the same layout nothing changes: with storage off the reader's choice lives in the classes only.
    if (now === tight) ['testa', 'lente'].forEach((k, i) => root.classList.toggle(`cx-min-${k}`, keep[i]));
    tight = now;
    if ([tight, bothMin()].join() !== was) refolded();
  });
}
// The panel opens under the header, and the entry's card stays above the lens block: both read their sizes here.
const chiHead = onPage ? document.querySelector<HTMLElement>('.chi-head') : null;
if (chiHead) new ResizeObserver(() => root.style.setProperty('--chi-head-h', `${chiHead.offsetHeight}px`)).observe(chiHead);
if (lensBlock) new ResizeObserver(() => intros?.get(current)?.refit()).observe(lensBlock);
mq.addEventListener('change', apply);
apply();
}
