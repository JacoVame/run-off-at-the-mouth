// Leggi brain (specs LEGGI3, LEGGI4). Pure functions, no DOM: shared by the page script and the tests.
//
// The shapes come from public/brain/cervello.bin and the neurons' places from src/data/brain-cells.json, both
// built offline from BodyParts3D by scripts/brain/build_brain.py (format described there).

export type V3 = [number, number, number];

/** Lobe groups, in the order of LOBE in scripts/brain/build_brain.py (BodyParts3D PART-OF tree). */
export const LOBES = ['Lobo frontale', 'Lobo parietale', 'Lobo temporale', 'Lobo occipitale', 'Insula', 'Sistema limbico',
  'Cervelletto', 'Tronco encefalico', 'Diencefalo', 'Sostanza bianca e ventricoli'] as const;

// Italian names (author 2026-12-28, D7 «ok»): standard anatomical terms for the FMA preferred names of BodyParts3D.
const IT: Record<string, string> = {
  'superior frontal gyrus': 'giro frontale superiore', 'middle frontal gyrus': 'giro frontale medio',
  'inferior frontal gyrus': 'giro frontale inferiore', 'precentral gyrus': 'giro precentrale', 'postcentral gyrus': 'giro postcentrale',
  'supramarginal gyrus': 'giro sopramarginale', 'angular gyrus': 'giro angolare', 'superior parietal lobule': 'lobulo parietale superiore',
  'middle temporal gyrus': 'giro temporale medio', 'inferior temporal gyrus': 'giro temporale inferiore', 'fusiform gyrus': 'giro fusiforme',
  'parahippocampal gyrus': 'giro paraippocampale', 'cingulate gyrus': 'giro del cingolo', 'occipital lobe': 'lobo occipitale',
  insula: 'insula', hippocampus: 'ippocampo', 'internal capsule': 'capsula interna', 'lateral ventricle': 'ventricolo laterale',
  'superior colliculus': 'collicolo superiore', 'inferior colliculus': 'collicolo inferiore', cerebellum: 'cervelletto', pons: 'ponte',
  'medulla oblongata': 'midollo allungato', midbrain: 'mesencefalo', hypothalamus: 'ipotalamo',
  'intermediate hypothalamic region': 'regione ipotalamica intermedia', habenula: 'abenula', 'pineal body': 'corpo pineale',
  'third ventricle': 'terzo ventricolo', 'fourth ventricle': 'quarto ventricolo', 'cerebral aqueduct': 'acquedotto cerebrale',
};
const FEMININE = /^(insula|capsula)/;

/** Italian name of a BodyParts3D region («left superior frontal gyrus» → «giro frontale superiore sinistro»). */
export function itName(en: string): string {
  const sub = en.match(/^subcortex of (left|right) cerebral hemisphere$/);
  if (sub) return `sottocorteccia dell'emisfero ${sub[1] === 'left' ? 'sinistro' : 'destro'}`;
  const m = en.match(/^(left|right) (.*)$/), base = m ? m[2] : en, it = IT[base];
  if (!it) return en; // never invent: an unknown name stays as the atlas writes it
  if (!m) return it;
  const f = FEMININE.test(it);
  return `${it} ${m[1] === 'left' ? (f ? 'sinistra' : 'sinistro') : (f ? 'destra' : 'destro')}`;
}

export interface Brain {
  radius: number;
  regions: { en: string; lobe: number }[];
  /** World coordinates, xyz per vertex. */
  v: Float32Array;
  /** Region index of each vertex. */
  reg: Uint16Array;
  /** Vertex pairs: outer wire, fine borders, coarse borders (drawn while the view moves). */
  wire: Uint16Array; fine: Uint16Array; coarse: Uint16Array;
  /** The outer shape: vertices (xyz), faces, and the lobe of each face (LEGGI4). */
  hull: { v: Float32Array; f: Uint16Array; lobe: Uint8Array };
  /** Folds of the cortex: points (xyz), outward unit normals (xyz), points per line. */
  sulci: { v: Float32Array; n: Float32Array; len: Uint16Array };
  attribution: string;
}

/** Parse cervello.bin (format in scripts/brain/build_brain.py). */
export function parseBrain(buf: ArrayBuffer): Brain {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'BRN3') throw new Error('cervello.bin: bad magic');
  const hl = dv.getUint32(4, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl;
  const bytes = (n: number) => { const b = new Uint8Array(buf, o, n); o += n + (n % 2); return b; };
  /** n values stored as 16-bit deltas; the sums wrap like the encoder's. */
  const u16 = (n: number) => { const a = new Uint16Array(buf.slice(o, o + n * 2)); o += n * 2; for (let i = 1; i < n; i++) a[i] += a[i - 1]; return a; };
  /** n points stored as three planes of deltas, to world units. */
  const points = (n: number) => {
    const v = new Float32Array(n * 3), s = h.radius / 32767;
    for (let a = 0; a < 3; a++) { const q = new Int16Array(u16(n).buffer); for (let i = 0; i < n; i++) v[i * 3 + a] = q[i] * s; }
    return v;
  };
  const v = points(h.nv), reg = new Uint16Array(bytes(h.nv)), sets: Record<string, Uint16Array> = {};
  for (const [k, n] of h.sets as [string, number][]) sets[k] = u16(n * 2);
  const [nhv, nhf] = h.hull as [number, number], [nsp, nsl] = h.sulci as [number, number];
  const hull = { v: points(nhv), f: u16(nhf * 3), lobe: bytes(nhf) };
  const sv = points(nsp), planes = new Int8Array(bytes(nsp * 3)), n = new Float32Array(nsp * 3);
  for (let i = 0; i < nsp; i++) for (let a = 0; a < 3; a++) n[i * 3 + a] = planes[a * nsp + i] / 127;
  const len = new Uint16Array(buf.slice(o, o + nsl * 2)); o += nsl * 2;
  if (o !== buf.byteLength) throw new Error('cervello.bin: size does not match the header');
  return { radius: h.radius, regions: h.regions, v, reg, wire: sets.wire, fine: sets.fine, coarse: sets.coarse, hull, sulci: { v: sv, n, len }, attribution: h.attribution };
}

/** Clark-Evans ratio of a point set in a volume: mean nearest-neighbour distance over its expectation for a uniform
 *  random set of the same density (0.554 · (V/n)^(1/3) in 3D). ≈ 1 random, < 1 clustered, > 1 regular. */
export function clarkEvans(pts: V3[], volume: number): number {
  let sum = 0;
  for (const p of pts) {
    let best = Infinity;
    for (const q of pts) if (q !== p) best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
    sum += best;
  }
  return sum / pts.length / (0.55396 * Math.cbrt(volume / pts.length));
}

/** Joins edges (pairs of vertices) into polylines, each of one lobe, using every edge once: `end[c]` = where polyline c
 *  stops in `ids`. Drawn as polylines, a shared vertex is written once instead of once per edge. */
export function chains(edges: Uint16Array, lobeOf: Uint8Array): { ids: Uint16Array; end: Uint32Array; lobe: Uint8Array } {
  const n = edges.length / 2, at = new Map<number, number[]>(), used = new Uint8Array(n);
  for (let e = 0; e < n; e++) for (const v of [edges[e * 2], edges[e * 2 + 1]]) { const l = at.get(v); if (l) l.push(e); else at.set(v, [e]); }
  const ids: number[] = [], end: number[] = [], lobe: number[] = [];
  const free = (v: number, l: number) => at.get(v)!.find((e) => !used[e] && lobeOf[edges[e * 2]] === l);
  const run = (start: number, l: number) => {
    let v = start, e = free(v, l);
    if (e === undefined) return;
    ids.push(v);
    while (e !== undefined) { used[e] = 1; v = edges[e * 2] === v ? edges[e * 2 + 1] : edges[e * 2]; ids.push(v); e = free(v, l); }
    end.push(ids.length); lobe.push(l);
  };
  // Open ends first (odd number of edges), so the polylines come out as long as possible; then what is left: loops.
  for (const [v, l] of at) if (l.length % 2) run(v, lobeOf[edges[l[0] * 2]]);
  for (let e = 0; e < n; e++) while (!used[e]) run(edges[e * 2], lobeOf[edges[e * 2]]);
  return { ids: Uint16Array.from(ids), end: Uint32Array.from(end), lobe: Uint8Array.from(lobe) };
}
