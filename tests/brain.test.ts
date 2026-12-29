import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clarkEvans, itName, LOBES, parseBrain, pickCubes, type V3 } from '../src/lib/brain.ts';

// Spec LEGGI3: the brain asset and the cube positions built by scripts/brain/build_brain.py from BodyParts3D.
const bin = readFileSync('public/brain/cervello.bin');
const brain = parseBrain(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
const cubes = JSON.parse(readFileSync('src/data/brain-cubes.json', 'utf8'));
const RW = 200, MIN = 0.62 * RW;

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
  for (let i = 0; i < brain.v.length; i += 3) reach = Math.max(reach, Math.hypot(brain.v[i], brain.v[i + 1], brain.v[i + 2]));
  assert.ok(Math.abs(reach - cubes.reach) < 0.2, `reach ${reach} vs ${cubes.reach}`);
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

test('LEGGI3-3 · one cube per article, from the candidates inside the brain, deterministic; a new article moves no other', () => {
  const cands = cubes.points as V3[];
  assert.ok(cands.length >= 500);
  for (const n of [1, 11, 12, 30]) {
    const a = pickCubes(cands, n, MIN);
    assert.equal(a.pts.length, n);
    for (const p of a.pts) assert.ok(cands.includes(p));
    assert.deepEqual(pickCubes(cands, n, MIN), a);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = a.pts[i], q = a.pts[j];
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) >= a.minDist - 1e-9);
    }
  }
  const eleven = pickCubes(cands, 11, MIN), twelve = pickCubes(cands, 12, MIN);
  if (eleven.minDist === twelve.minDist) assert.deepEqual(twelve.pts.slice(0, 11), eleven.pts);
});

test('LEGGI3-4 · uniform spread: 60 test cubes are not clustered (Clark-Evans ratio ≥ 1)', () => {
  const r = clarkEvans(pickCubes(cubes.points as V3[], 60, MIN).pts, cubes.volume);
  console.log(`LEGGI3-4 Clark-Evans ratio, 60 cubes: ${r.toFixed(2)}`);
  assert.ok(r >= 1, `ratio ${r}`);
});
