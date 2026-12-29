import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chains, clarkEvans, itName, LOBES, parseBrain, type V3 } from '../src/lib/brain.ts';
import { cellScale, growNeuron, REACH, SOMA } from '../src/lib/neuron.ts';
import { rasterLobes, traceLabel } from '../src/lib/outline.ts';
import { THEMES } from '../src/styles/tokens.ts';

// Specs LEGGI3 and LEGGI4: the brain asset and the neurons' places built by scripts/brain/build_brain.py from BodyParts3D.
const bin = readFileSync('public/brain/cervello.bin');
const brain = parseBrain(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
const cells = JSON.parse(readFileSync('src/data/brain-cells.json', 'utf8')) as { points: V3[]; volume: number; reach: number };

// The regions of «brain» (FMA50801) in BodyParts3D 4.0 partof_element_parts.txt: the smallest compound inside the brain
// containing each of its 59 element files. Deep structures are left out of the asset, never renamed.
const ATLAS = ['cerebellum', 'cerebral aqueduct', 'fourth ventricle', 'habenula', 'hypothalamus', 'intermediate hypothalamic region',
  'left angular gyrus', 'left cingulate gyrus', 'left fusiform gyrus', 'left hippocampus', 'left inferior colliculus', 'left inferior frontal gyrus',
  'left inferior temporal gyrus', 'left insula', 'left internal capsule', 'left lateral ventricle', 'left middle frontal gyrus',
  'left middle temporal gyrus', 'left occipital lobe', 'left parahippocampal gyrus', 'left postcentral gyrus', 'left precentral gyrus',
  'left superior colliculus', 'left superior frontal gyrus', 'left superior parietal lobule', 'left supramarginal gyrus', 'medulla oblongata',
  'midbrain', 'pineal body', 'pons', 'right angular gyrus', 'right cingulate gyrus', 'right fusiform gyrus', 'right hippocampus',
  'right inferior colliculus', 'right inferior frontal gyrus', 'right inferior temporal gyrus', 'right insula', 'right internal capsule',
  'right lateral ventricle', 'right middle frontal gyrus', 'right middle temporal gyrus', 'right occipital lobe', 'right parahippocampal gyrus',
  'right postcentral gyrus', 'right precentral gyrus', 'right superior colliculus', 'right superior frontal gyrus', 'right superior parietal lobule',
  'right supramarginal gyrus', 'subcortex of left cerebral hemisphere', 'subcortex of right cerebral hemisphere', 'third ventricle'];

test('LEGGI3-1 · every region of the asset is a BodyParts3D region of the brain, with an Italian name and a lobe', () => {
  assert.ok(brain.regions.length >= 40, `${brain.regions.length} regions`);
  for (const r of brain.regions) {
    assert.ok(ATLAS.includes(r.en), r.en);
    assert.notEqual(itName(r.en), r.en, `no Italian name for ${r.en}`);
    assert.ok(r.lobe >= 0 && r.lobe < LOBES.length, `${r.en}: lobe ${r.lobe}`);
  }
  assert.ok(brain.regions.some((r) => r.en === 'cerebellum') && brain.regions.some((r) => r.en === 'pons'), 'cerebellum and brainstem drawn');
});

test('LEGGI3-1 · the asset is consistent: indices in range, every set present, inside the bounding sphere', () => {
  const n = brain.v.length / 3;
  for (const set of [brain.wire, brain.fine, brain.coarse]) { assert.ok(set.length > 0); for (const i of set) assert.ok(i < n); }
  assert.ok(brain.coarse.length < brain.fine.length, 'the coarse borders are lighter than the fine ones');
  let reach = 0;
  for (const v of [brain.v, brain.hull.v]) for (let i = 0; i < v.length; i += 3) reach = Math.max(reach, Math.hypot(v[i], v[i + 1], v[i + 2]));
  assert.ok(Math.abs(reach - cells.reach) < 0.2, `reach ${reach} vs ${cells.reach}`);
  assert.match(brain.attribution, /^BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4\.0 International$/);
});

test('itName: side, gender, the hemisphere «subcortex», unknown names kept as they are', () => {
  assert.equal(itName('left superior frontal gyrus'), 'giro frontale superiore sinistro');
  assert.equal(itName('right insula'), 'insula destra');
  assert.equal(itName('left internal capsule'), 'capsula interna sinistra');
  assert.equal(itName('subcortex of right cerebral hemisphere'), "sottocorteccia dell'emisfero destro");
  assert.equal(itName('cerebellum'), 'cervelletto');
  assert.equal(itName('left foo gyrus'), 'left foo gyrus');
});

// ---- LEGGI4: the outer shape and the neurons.
const { hull, sulci } = brain, nf = hull.lobe.length;
const OUTER = [0, 1, 2, 3, 5, 6, 7];
/** Faces on each side of every mesh edge. */
const edges = () => {
  const e = new Map<string, number[]>();
  for (let t = 0; t < nf; t++) for (let k = 0; k < 3; k++) {
    const a = hull.f[t * 3 + k], b = hull.f[t * 3 + (k + 1) % 3], key = a < b ? `${a} ${b}` : `${b} ${a}`;
    if (e.has(key)) e.get(key)!.push(t); else e.set(key, [t]);
  }
  return [...e.values()];
};
/** Inside the hull: an odd number of faces above the point. */
const inside = (x: number, y: number, z: number) => {
  let n = 0;
  for (let t = 0; t < nf; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => hull.f[t * 3 + k] * 3), v = hull.v;
    const d = (v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (v[b + 1] - v[a + 1]);
    const u = ((x - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (y - v[a + 1])) / d, w = ((v[b] - v[a]) * (y - v[a + 1]) - (x - v[a]) * (v[b + 1] - v[a + 1])) / d;
    if (u >= 0 && w >= 0 && u + w <= 1 && v[a + 2] + u * (v[b + 2] - v[a + 2]) + w * (v[c + 2] - v[a + 2]) > z) n++;
  }
  return n % 2 === 1;
};

test('LEGGI4-1 · the outer shape is a closed mesh facing outwards, one atlas lobe per face; the sulci have unit normals', () => {
  assert.ok(edges().every((t) => t.length === 2), 'every edge has two faces');
  for (const i of hull.f) assert.ok(i < hull.v.length / 3);
  let vol = 0;
  for (let t = 0; t < nf; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => [...hull.v.subarray(hull.f[t * 3 + k] * 3, hull.f[t * 3 + k] * 3 + 3)]);
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  assert.ok(Math.abs(vol / cells.volume - 1) < 0.05, `volume ${vol} vs ${cells.volume}`);
  assert.deepEqual([...new Set(hull.lobe)].sort(), OUTER);
  assert.equal(sulci.len.reduce((a, b) => a + b, 0), sulci.v.length / 3);
  for (let i = 0; i < sulci.n.length; i += 3) assert.ok(Math.abs(Math.hypot(sulci.n[i], sulci.n[i + 1], sulci.n[i + 2]) - 1) < 0.03);
});

test('LEGGI4-2 · in profile the frontal, parietal, temporal, occipital lobes, cerebellum and brainstem are seen, from outside', () => {
  const n = hull.v.length / 3, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), a = (-10 * Math.PI) / 180, t = (70 * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const [p, q, r] = hull.v.subarray(i * 3, i * 3 + 3), y1 = p * Math.sin(a) + q * Math.cos(a);
    x[i] = p * Math.cos(a) - q * Math.sin(a); y[i] = y1 * Math.cos(t) - r * Math.sin(t); z[i] = y1 * Math.sin(t) + r * Math.cos(t);
  }
  const r = rasterLobes(x, y, z, hull.f, hull.lobe, 170), seen = new Map<number, number>();
  let all = 0;
  for (const g of r.g) if (g) { seen.set(g - 1, (seen.get(g - 1) ?? 0) + 1); all++; }
  console.log('LEGGI4-2 share of the profile per lobe:', [...seen].sort((p, q) => p[0] - q[0]).map(([l, k]) => `${LOBES[l]} ${Math.round((100 * k) / all)}%`).join(', '));
  for (const l of [0, 1, 2, 3, 6, 7]) assert.ok((seen.get(l) ?? 0) / all > 0.02, LOBES[l]);
  assert.ok(seen.get(0)! > seen.get(2)! && seen.get(1)! > seen.get(3)!, 'frontal > temporal, parietal > occipital');
  // The visible face is the outer one: turning the winding round shows the far side, a different picture.
  assert.match(traceLabel(r, 0, 3, 12), /^M[^M]+Z$/); // one closed outline
});

test('rasterLobes and traceLabel: a square seen from the front, nothing from behind; the nearer of two wins', () => {
  const x = Float32Array.from([0, 10, 10, 0]), y = Float32Array.from([0, 0, 10, 10]), z = new Float32Array(4);
  const front = Uint16Array.from([0, 1, 2, 0, 2, 3]), back = Uint16Array.from([0, 2, 1, 0, 3, 2]);
  const r = rasterLobes(x, y, z, front, Uint8Array.from([2, 2]), 20);
  assert.ok(r.g.filter((g) => g === 3).length > 350);
  // The path is a start and then steps: added up they give the points.
  const steps = traceLabel(r, 3, 1, 4).match(/-?[\d.]+/g)!.map(Number), at = [0, 0], nums: number[] = [];
  steps.forEach((s, i) => { at[i % 2] += s; nums.push(at[i % 2]); });
  assert.ok(Math.min(...nums) >= -1 && Math.max(...nums) <= 11 && Math.max(...nums) >= 9);
  assert.equal(rasterLobes(x, y, z, back, Uint8Array.from([2, 2]), 20).g.some((g) => g > 0), false);
  const two = rasterLobes(Float32Array.from([...x, ...x]), Float32Array.from([...y, ...y]), Float32Array.from([0, 0, 0, 0, 5, 5, 5, 5]), Uint16Array.from([...front, ...[...front].map((i) => i + 4)]), Uint8Array.from([0, 0, 1, 1]), 20);
  assert.equal(two.g.some((g) => g === 1), false);
});

test('LEGGI4-3 · touching lobes have clearly different colours in the three themes (OKLab distance ≥ 0.1)', () => {
  const pairs = new Set<string>();
  for (const [p, q] of edges()) { const a = hull.lobe[p], b = hull.lobe[q]; if (a !== b) pairs.add(a < b ? `${a} ${b}` : `${b} ${a}`); }
  assert.ok(pairs.has('3 6'), 'occipital and cerebellum touch');
  const lab = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.0782717662 * m - 0.808675766 * s];
  };
  for (const [id, t] of Object.entries(THEMES)) {
    const d = [...pairs].map((k) => { const [p, q] = k.split(' ').map((i) => lab(t.brain[+i])); return [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), k] as const; }).sort((a, b) => a[0] - b[0]);
    console.log(`LEGGI4-3 ${id}: closest touching lobes ${d[0][1]} at ${d[0][0].toFixed(3)}`);
    assert.ok(d[0][0] >= 0.1, `${id} ${d[0][1]} ${d[0][0]}`);
  }
});

test('LEGGI4-4 · 600 places inside the outer shape, uniform and apart with 11, 60 and 300 articles; the first 11 are the approved ones', () => {
  const pts = cells.points;
  assert.equal(pts.length, 600);
  for (const p of pts) assert.ok(inside(p[0] + 0.013, p[1] + 0.017, p[2]), p.join(' '));
  assert.deepEqual(pts.slice(0, 11), [[-49, -93, -81], [-56, 55, 91], [76, 64, 107], [-105, -59, 65], [37, -81, 57], [-112, 69, -30], [35, 90, -44], [139, -24, 63], [-65, 4, -100], [-148, -82, -31], [-32, -77, 138]]);
  for (const n of [11, 60, 300]) {
    const a = pts.slice(0, n), ratio = clarkEvans(a, cells.volume), s = cellScale(n, cells.volume);
    let near = Infinity;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(a[i][0] - a[j][0], a[i][1] - a[j][1], a[i][2] - a[j][2]));
    console.log(`LEGGI4-4 ${n} articles: Clark-Evans ${ratio.toFixed(2)}, nearest pair ${near.toFixed(1)}, neuron scale ${s.toFixed(2)}`);
    assert.ok(ratio >= 1, `ratio ${ratio}`);
    assert.ok(near > 2 * SOMA * s, 'two cell bodies never touch in space');
  }
});

test('growNeuron: same article, same neuron; six dendrites that stay near the cell; lighter without forks', () => {
  const at: V3 = [76, 64, 107], a = growNeuron(at, 3);
  assert.deepEqual(growNeuron(at, 3), a);
  assert.notDeepEqual(growNeuron(at, 4), a);
  assert.ok(a.filter((b) => b.w === 2).length === 6 && a.length > 12);
  assert.ok(growNeuron(at, 3, 1, false).length < a.length / 2);
  for (const b of a) for (const p of b.p) assert.ok(Math.hypot(...p) < 3 * REACH);
  assert.equal(cellScale(11, cells.volume), 1);
  assert.ok(cellScale(300, cells.volume) < cellScale(150, cells.volume));
});

test('chains: every edge drawn exactly once, in polylines of one lobe', () => {
  const lobeOf = Uint8Array.from(brain.reg, (r) => brain.regions[r].lobe), key = (a: number, b: number) => (a < b ? `${a} ${b}` : `${b} ${a}`);
  for (const set of [brain.wire, brain.fine, brain.coarse]) {
    const c = chains(set, lobeOf), want: string[] = [], got: string[] = [];
    for (let i = 0; i < set.length; i += 2) want.push(key(set[i], set[i + 1]));
    for (let k = 0, i = 0; k < c.end.length; k++, i = c.end[k - 1]) {
      for (let j = i + 1; j < c.end[k]; j++) { got.push(key(c.ids[j - 1], c.ids[j])); assert.equal(lobeOf[c.ids[j - 1]], c.lobe[k]); }
    }
    assert.deepEqual(got.sort(), want.sort());
    assert.ok(c.ids.length < set.length * 0.8, `${c.ids.length} points for ${set.length / 2} edges`);
  }
});
