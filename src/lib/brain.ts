// Leggi brain (spec LEGGI3). Pure functions, no DOM: shared by the page script and the tests.
//
// The lines come from public/brain/cervello.bin and the candidate cube centres from src/data/brain-cubes.json, both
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
  attribution: string;
}

/** Parse cervello.bin (format in scripts/brain/build_brain.py). */
export function parseBrain(buf: ArrayBuffer): Brain {
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'BRN2') throw new Error('cervello.bin: bad magic');
  const hl = dv.getUint32(4, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  const nv: number = h.nv;
  let o = 8 + hl;
  // Vertices: three planes (x, y, z) of int16 deltas; Int16Array addition wraps like the encoder's 16-bit deltas.
  const d = new Int16Array(buf.slice(o, o + nv * 6)); o += nv * 6;
  const q = new Int16Array(nv * 3);
  for (let a = 0; a < 3; a++) {
    let run = 0;
    for (let i = 0; i < nv; i++) { run = (run + d[a * nv + i]) << 16 >> 16; q[i * 3 + a] = run; }
  }
  const reg = new Uint16Array(new Uint8Array(buf, o, nv)); o += nv + (nv % 2);
  const sets: Record<string, Uint16Array> = {};
  for (const [k, n] of h.sets as [string, number][]) {
    const e = new Uint16Array(buf.slice(o, o + n * 4)); o += n * 4;
    for (let i = 1; i < e.length; i++) e[i] = (e[i] + e[i - 1]) & 0xffff;
    sets[k] = e;
  }
  if (o !== buf.byteLength) throw new Error('cervello.bin: size does not match the header');
  const v = new Float32Array(q.length), s = h.radius / 32767;
  for (let i = 0; i < q.length; i++) v[i] = q[i] * s;
  return { radius: h.radius, regions: h.regions, v, reg, wire: sets.wire, fine: sets.fine, coarse: sets.coarse, attribution: h.attribution };
}

/**
 * n cube centres from the candidates, in their fixed order: a candidate is kept if it is at least minDist from those
 * already kept; when a full pass keeps nothing, the distance shrinks by 10% (the rule of ballPoints in sphere.ts). The
 * first n of a longer run are the same points, so a new article never moves the others while the distance holds.
 */
export function pickCubes(cands: V3[], n: number, minDist: number): { pts: V3[]; minDist: number } {
  const pts: V3[] = [], taken = new Set<number>();
  let d = minDist;
  const far = (p: V3) => pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) >= d);
  while (pts.length < Math.min(n, cands.length)) {
    let placed = false;
    for (let i = 0; i < cands.length && pts.length < n; i++) {
      if (taken.has(i) || !far(cands[i])) continue;
      pts.push(cands[i]); taken.add(i); placed = true;
    }
    if (!placed) d *= 0.9;
  }
  return { pts, minDist: d };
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
