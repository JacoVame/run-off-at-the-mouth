// Esplora 3D stage geometry (spec F4c-d: F4c-14, F4c-27).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID, CELL, SPAN, MARGIN, relief, floorAlpha, snapToLattice, quad, prism, linkCurve, project, displayActivation, facesViewer, type Camera } from '../src/lib/graph/stage.ts';

const VIEW = { w: 1000, h: 640, pad: 70 };
// Real positions of the 5 published posts (build of 2026-12-06).
const REAL = [
  { id: 'p:test', x: 930, y: 305.5 }, { id: 'p:riemann', x: 305.9, y: 570 }, { id: 'p:fiume', x: 517.7, y: 344.2 },
  { id: 'p:vuoto', x: 70, y: 293.7 }, { id: 'p:terzo', x: 749.6, y: 70 },
];

test('snapToLattice: distinct cells inside the 9x9 lattice, deterministic, order-independent', () => {
  const a = snapToLattice(REAL, VIEW), b = snapToLattice(REAL.slice().reverse(), VIEW);
  assert.deepEqual([...a].sort(), [...b].sort());
  const cells = [...a.values()].map((c) => c.join(','));
  assert.equal(new Set(cells).size, REAL.length);
  for (const [cx, cy] of a.values()) { assert.ok(cx >= 0 && cx < GRID && cy >= 0 && cy < GRID); }
  assert.deepEqual(a.get('p:vuoto'), [0, 4]); // far left
  assert.deepEqual(a.get('p:test'), [8, 4]); // far right
});

test('snapToLattice: collisions go to the nearest free cell; more than 81 nodes is an explicit error', () => {
  const same = Array.from({ length: 5 }, (_, i) => ({ id: 'n' + i, x: 500, y: 320 }));
  const m = snapToLattice(same, VIEW);
  assert.equal(new Set([...m.values()].map((c) => c.join(','))).size, 5);
  for (const [cx, cy] of m.values()) assert.ok(Math.abs(cx - 4) <= 1 && Math.abs(cy - 4) <= 1);
  assert.throws(() => snapToLattice(Array.from({ length: 82 }, (_, i) => ({ id: 'n' + i, x: 0, y: 0 })), VIEW), /do not fit/);
});

test('prism: the base is exactly the mesh quad; the top is the same corners raised by h', () => {
  const q = quad(3, 5), p = prism(3, 5, 40);
  assert.deepEqual(p.base, q);
  p.top.forEach((t, i) => { assert.equal(t[0], q[i][0]); assert.equal(t[1], q[i][1]); assert.ok(Math.abs(t[2] - q[i][2] - 40) < 1e-9); });
  assert.equal(q[0][2], relief(3 * CELL, 5 * CELL));
  assert.equal(p.sides.length, 4);
});

test('relief: hills and valleys (not flat), bounded', () => {
  const hs: number[] = [];
  for (let y = 0; y <= SPAN; y += CELL) for (let x = 0; x <= SPAN; x += CELL) hs.push(relief(x, y));
  assert.ok(Math.max(...hs) - Math.min(...hs) > 25);
  assert.ok(Math.max(...hs.map(Math.abs)) < 40);
});

test('floorAlpha: opaque on the lattice centre, zero at the outer margin (no border)', () => {
  assert.equal(floorAlpha(SPAN / 2, SPAN / 2), 1);
  assert.equal(floorAlpha(-MARGIN * CELL, -MARGIN * CELL), 0);
  assert.ok(floorAlpha(0, 0) > 0 && floorAlpha(0, 0) < 1);
});

test('linkCurve: starts and ends at the two cell centres, lies on the relief, is curved', () => {
  const pts = linkCurve([1, 1], [6, 4], 'a|b');
  assert.deepEqual(pts[0].slice(0, 2), [1.5 * CELL, 1.5 * CELL]);
  assert.deepEqual(pts.at(-1)!.slice(0, 2), [6.5 * CELL, 4.5 * CELL]);
  for (const [x, y, z] of pts) assert.ok(Math.abs(z - relief(x, y) - 1.5) < 1e-9);
  const mid = pts[12], lx = (pts[0][0] + pts.at(-1)![0]) / 2, ly = (pts[0][1] + pts.at(-1)![1]) / 2;
  assert.ok(Math.hypot(mid[0] - lx, mid[1] - ly) > 10);
});

test('project: higher points are drawn higher on screen; the focus is at the centre', () => {
  const cam = { az: 45, tilt: 54.7356, zoom: 1, fx: 270, fy: 270, fz: 0, focal: 4000 };
  const [x0, y0] = project(cam, [270, 270, 0]);
  assert.ok(Math.abs(x0) < 1e-9 && Math.abs(y0) < 1e-9);
  assert.ok(project(cam, [270, 270, 50])[1] < y0);
});

test('displayActivation: source = 1, strongest neighbour = top, order preserved', () => {
  const d = displayActivation(new Map([['s', 1], ['a', 0.4], ['b', 0.1], ['c', 0]]), 's');
  assert.equal(d.get('s'), 1);
  assert.ok(Math.abs(d.get('a')! - 0.85) < 1e-9);
  assert.ok(d.get('a')! > d.get('b')! && d.get('b')! > d.get('c')!);
});

test('facesViewer keeps exactly the sides nearer than the cube centre, at every camera the stage uses', () => {
  // Independent criterion: a side faces the viewer iff its centroid is nearer (larger depth) than the prism's axis.
  for (const az of [45, 135, 225, 315, 27, 63, 117, 207]) for (const tilt of [54.7356, 60, 70]) for (const focal of [1500, 4200]) {
    const cam: Camera = { az, tilt, zoom: 1, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal };
    const pr = prism(4, 4, 80);
    const mid = [(4.5) * CELL, (4.5) * CELL, (pr.base.reduce((s, p) => s + p[2], 0) / 4) + 40] as [number, number, number];
    const centre = project(cam, mid)[2];
    const shown = pr.sides.map((f) => facesViewer(f.map((p) => project(cam, p))));
    const nearer = pr.sides.map((f) => f.map((p) => project(cam, p)[2]).reduce((s, d) => s + d, 0) / 4 > centre);
    assert.deepEqual(shown, nearer, `az ${az} tilt ${tilt} focal ${focal}`);
    assert.equal(shown.filter(Boolean).length, 2); // no camera of the stage looks along a face
  }
});
