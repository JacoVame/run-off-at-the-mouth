// CHI5 · the «Strati» lens as a cut geological block (spec docs/spec/CHI5-strati-blocco.md). Pure geometry, no DOM:
// drawn by src/scripts/chiLenti.ts, tested in tests/chi.test.ts. World units: x across the block [0, W], y in depth
// [0, D], z up [0, H]; time t in [0, 1] (the model's normalised time) runs from the bottom (z = 0) to the top.
// Keep this file free of non-erasable TypeScript syntax: Node imports it directly in the tests.
import type { Segment, TimelineModel } from './timeline';

export const W = 820, D = 560, H = 440;
/** Thinnest vein, in world units (about four months): a shorter entry is drawn this thick, centred on its time. */
export const MIN_VEIN = 4.4;

export type ScarKey = 'laurea' | 'cassa' | 'firstel';
/** A rock band: an era, or a gap between eras (era null, the «lacuna»). Bottom to top, covering [0, 1]. */
export interface Band { id: string; era: string | null; i: number; t0: number; t1: number }
export interface Scar {
  key: ScarKey; kind: 'faglia' | 'piega';
  /** The scar's time: every boundary older than T is moved by the fraction t/T of `f`, younger ones by all of it. */
  T: number;
  f(x: number, y: number): number;
  /** Faults only: where the fault plane crosses the line of depth y. */
  line?(y: number): number;
}
/** `open`: still going (`end: oggi`); an entry with no end is a single-date event, not an open one. */
export interface Vein { id: string; kind: string; t0: number; t1: number; open: boolean; x: number; half: number; seed: number }

const step = (d: number, w: number) => 1 / (1 + Math.exp(-d / w));
/** FNV-1a of an id, in [0, 1): a stable per-entry seed for the decorative raggedness. */
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/** Bands: the eras plus the gaps between them, so the column has no hole and no era fills a gap (CHI5-3). */
export function bandsOf(m: TimelineModel): Band[] {
  const out: Band[] = [];
  let prev = 0;
  for (const e of m.eras) {
    if (e.t0 > prev + 1e-9) out.push({ id: `lacuna-${out.length}`, era: null, i: out.length, t0: prev, t1: e.t0 });
    out.push({ id: e.id, era: e.id, i: out.length, t0: e.t0, t1: e.t1 });
    prev = e.t1;
  }
  if (prev < 1 - 1e-9) out.push({ id: `lacuna-${out.length}`, era: null, i: out.length, t0: prev, t1: 1 });
  return out;
}

// The scars (author 2026-12-26: «aggiungi pieghe e faglie in modo che nel vissuto siano presenti le "cicatrici"»;
// moments given by the author on 2026-12-27). Placed by date only: the end of the degree, the start of the cassa
// integrazione role, the end of Firstel. Their texts live in src/data/chi/testi.ts (CICATRICI). Every displacement is
// zero at the corner (0, 0), so there each layer is exactly as thick as its era is long (CHI5-2).
const fold = (x: number, y: number) => 52 * Math.sin((2 * Math.PI * (0.82 * x + 0.57 * y)) / 760 + 0.9) + 18 * Math.sin((2 * Math.PI * (x - 0.4 * y)) / 430);
const SCAR_DEFS: { key: ScarKey; seg: string; edge: 't0' | 't1'; fault?: { line(y: number): number; thr: number } }[] = [
  { key: 'laurea', seg: 'laurea-informatica', edge: 't1', fault: { line: (y) => W * (0.4 + (0.22 * y) / D), thr: 48 } },
  { key: 'cassa', seg: 'italtel#1', edge: 't0' },
  { key: 'firstel', seg: 'firstel', edge: 't1', fault: { line: (y) => W * (0.86 - (0.05 * y) / D), thr: 30 } },
];
export function scarsOf(m: TimelineModel): Scar[] {
  const seg = new Map(m.segments.map((s) => [s.id, s]));
  const out: Scar[] = [];
  for (const d of SCAR_DEFS) {
    const s = seg.get(d.seg);
    if (!s) continue; // the anchor entry is gone: no scar rather than a scar at an invented time
    const T = s[d.edge];
    if (!(T > 0)) continue;
    if (d.fault) { const { line, thr } = d.fault; out.push({ key: d.key, kind: 'faglia', T, line, f: (x, y) => thr * step(x - line(y), 1.2) }); }
    else out.push({ key: d.key, kind: 'piega', T, f: (x, y) => fold(x, y) - fold(0, 0) });
  }
  return out;
}

/** Height of the boundary at time t over the point (x, y). */
export function heightFn(scars: Scar[]) {
  return (t: number, x: number, y: number) => {
    let z = t * H;
    for (const s of scars) z += s.f(x, y) * Math.min(1, t / s.T);
    return z;
  };
}

/** Entries become veins. Horizontal position carries no data: each vein takes the first place, along a well-spread
 *  sequence, where it does not overlap in x an already placed entry that overlaps it in time (the old lanes kept only
 *  concurrent entries apart, so every entry that followed another fell into lane 0, on the left). */
export function veinsOf(m: TimelineModel): Vein[] {
  const veins: Vein[] = m.segments.map((s: Segment) => ({ id: s.id, kind: s.kind, t0: s.t0, t1: s.t1, open: s.end === 'oggi', x: 0, half: 0, seed: hash(s.id) }));
  const placed: Vein[] = [], margin = 0.004;
  veins.slice().sort((a, b) => a.t0 - b.t0).forEach((v, i) => {
    v.half = 80 + 70 * v.seed;
    for (let k = 0; k < 400; k++) {
      const g = (0.37 + (i + k) * 0.6180339887) % 1, x = v.half + 12 + g * (W - 2 * v.half - 24);
      const clash = placed.some((p) => p.t0 < v.t1 + margin && v.t0 < p.t1 + margin && Math.abs(p.x - x) < p.half + v.half + 10);
      if (!clash || k === 399) { v.x = x; break; }
    }
    placed.push(v);
  });
  return veins;
}

export function blocco(m: TimelineModel) {
  const bands = bandsOf(m), scars = scarsOf(m), Z = heightFn(scars), veins = veinsOf(m);
  const faults = scars.filter((s) => s.kind === 'faglia');
  /** Samples of x along a line of depth y: uniform, plus points around each fault crossing so its step stays sharp. */
  const xs = (y: number, n = 28) => {
    const r = Array.from({ length: n + 1 }, (_, i) => (W * i) / n);
    for (const q of faults) { const c = q.line!(y); r.push(c - 2.5, c - 0.8, c + 0.8, c + 2.5); }
    return r.filter((x) => x >= 0 && x <= W).sort((a, b) => a - b);
  };
  /** A vein seen on the face of depth y: thick in the middle, pinching out into pointed tails, ragged; it stays
   *  inside its own time span and follows the deformed layers. At its centre it fills exactly [Z(t0), Z(t1)]
   *  (or MIN_VEIN, centred), so its height there is its duration (CHI5-2). Open veins reach the top (CHI5-4).
   *  Returns [x, zTop, zBottom] samples, left to right. */
  const vein = (v: Vein, y: number, n = 44) => {
    const out: [number, number, number][] = [], ph = 40 * v.seed;
    for (let j = 0; j <= n; j++) {
      const q = -1 + (2 * j) / n, x = v.x + q * v.half;
      const lo0 = Z(v.t0, x, y), hi0 = Z(v.t1, x, y), mid0 = (lo0 + hi0) / 2, span = Math.max(hi0 - lo0, MIN_VEIN);
      const lo = mid0 - span / 2, hi = mid0 + span / 2;
      const e = Math.pow(Math.max(0, 1 - q * q), 1.4);
      const rag = 1 + (0.13 * Math.sin(11 * q + ph) + 0.05 * Math.sin(29 * q + 2 * ph)) * Math.min(1, 3 * Math.abs(q));
      const th = Math.max(0.6, (span / 2) * Math.min(1, e * rag)), wander = (span / 2 - th) * 0.6 * Math.sin(3.1 * q + ph);
      const mid = Math.min(hi - th, Math.max(lo + th, mid0 + wander));
      const reach = v.open && Math.abs(q) < 0.35, top1 = Z(1, x, y);
      out.push(reach ? [x, top1, Math.min(mid - th, top1 - 6)] : [x, mid + th, mid - th]);
    }
    return out;
  };
  /** An open vein cropping out on the top surface: its two edges along y, world points just above the surface. */
  const crop = (v: Vein, n = 28) => {
    const hw = 0.35 * v.half, L: [number, number, number][] = [], R: [number, number, number][] = [];
    for (let j = 0; j <= n; j++) {
      const y = (D * j) / n, a = hw * (1 + 0.18 * Math.sin(j * 1.3 + 40 * v.seed)), b = hw * (1 + 0.18 * Math.sin(j * 1.7 + 20 * v.seed));
      L.push([v.x - a, y, Z(1, v.x - a, y) + 0.5]); R.push([v.x + b, y, Z(1, v.x + b, y) + 0.5]);
    }
    return { L, R };
  };
  /** A fault on the top surface: its trace and the scarp between the two sides. */
  const faultTop = (s: Scar, n = 20) => {
    const hi: [number, number, number][] = [], lo: [number, number, number][] = [];
    for (let j = 0; j <= n; j++) {
      const y = (D * j) / n, x = s.line!(y), a = Z(1, x - 4, y), b = Z(1, x + 4, y);
      hi.push([x, y, Math.max(a, b) + 0.5]); lo.push([x, y, Math.min(a, b)]);
    }
    return { hi, lo };
  };
  return { bands, scars, faults, veins, Z, xs, vein, crop, faultTop };
}
export type Blocco = ReturnType<typeof blocco>;
