// Esplora 3D stage geometry (spec F4c-d: F4c-14, F4c-27).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID, XGRID, CELL, SPAN, MARGIN, relief, floorAlpha, snapToLattice, quad, prism, linkCurve, project, projector, buildFloor, shareOfSource, shareHeight, facesViewer, type Camera } from '../src/lib/graph/stage.ts';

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

// RV31D-D2 replaces «the strongest neighbour is always 0.85»: halving what the neighbours get must show.
test('shareOfSource: source = 1, the others in proportion to it and not to each other; heights keep the order', () => {
  const d = shareOfSource(new Map([['s', 2], ['a', 0.8], ['b', 0.2], ['c', 0]]), 's');
  assert.deepEqual([...d], [['s', 1], ['a', 0.4], ['b', 0.1], ['c', 0]]);
  const half = shareOfSource(new Map([['s', 2], ['a', 0.4], ['b', 0.1], ['c', 0]]), 's');
  assert.ok(shareHeight(half.get('a')!) < shareHeight(d.get('a')!) - 20);
  assert.ok(shareHeight(1) > shareHeight(0.4) && shareHeight(0.4) > shareHeight(0.1) && shareHeight(0.1) > shareHeight(0));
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

// F4c-47: the shared engine's pure parts.
test('buildFloor: each vertex once, valid shapes, ≤ 60 paths, the same mesh every time', () => {
  const f = buildFloor();
  const n = f.v.length / 3, keys = new Set<string>();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = f.v.slice(i * 3, i * 3 + 3);
    keys.add(x.toFixed(3) + ',' + y.toFixed(3));
    assert.equal(z, relief(x, y)); // on the relief
  }
  assert.equal(keys.size, n); // no duplicate vertex
  const quads = f.quads.flatMap((b) => b.shapes), lines = f.lines.flatMap((b) => b.shapes);
  for (const s of [...quads, ...lines]) for (const i of s) assert.ok(Number.isInteger(i) && i >= 0 && i < n);
  for (const q of quads) assert.equal(q.length, 4);
  for (const l of lines) assert.equal(l.length, 4); // 3 subdivisions → 4 points: the line bends with the relief
  // Every visible quad of the margin-extended lattice is there, once.
  let visible = 0;
  for (let j = -MARGIN; j < GRID + MARGIN; j++) for (let i = -MARGIN; i < GRID + MARGIN; i++) if (floorAlpha((i + 0.5) * CELL, (j + 0.5) * CELL) > 0.01) visible++;
  assert.equal(quads.length, visible);
  assert.equal(new Set(quads.map((q) => [...q].sort((a, b) => a - b).join())).size, quads.length);
  // One path per opacity bucket, keys distinct and two-decimal.
  for (const bs of [f.quads, f.lines]) { assert.equal(new Set(bs.map((b) => b.op)).size, bs.length); for (const b of bs) assert.match(b.op, /^\d\.\d\d$/); }
  assert.ok(f.quads.length + f.lines.length <= 60, `${f.quads.length + f.lines.length} paths`);
  assert.deepEqual(buildFloor(), f);
  // Shared corners: fewer than half as many vertices to project as corners drawn (measured 720 for 1684).
  assert.ok(n * 2 < quads.length * 4 + lines.length * 4, `${n} vertices for ${quads.length * 4 + lines.length * 4} corners`);
});

test('projector: same result as project, for any camera and point', () => {
  const cams: Camera[] = [
    { az: 45, tilt: 54.7356, zoom: 1, fx: SPAN / 2, fy: SPAN / 2, fz: 0, focal: 4200 },
    { az: 207, tilt: 60, zoom: 1.7, fx: 130, fy: 410, fz: 33, focal: 1500 },
  ];
  for (const c of cams) {
    const pj = projector(c);
    for (const p of [[0, 0, 0], [SPAN, 0, 12], [SPAN / 3, SPAN, -20], [-120, 700, 140]] as [number, number, number][]) {
      const a = project(c, p), b = pj(p[0], p[1], p[2]);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(a[k] - b[k]) < 1e-9);
    }
  }
});

// Esplora's 13 x 13 lattice (author 2026-12-28): same cell size, a larger floor; the 9 x 9 default is unchanged.
test('XGRID: Esplora snaps to distinct cells of a 13x13 lattice, spread over it; 170 nodes is an explicit error', () => {
  assert.equal(XGRID, 13);
  const a = snapToLattice(REAL, VIEW, XGRID);
  assert.equal(new Set([...a.values()].map((c) => c.join(','))).size, REAL.length);
  for (const [cx, cy] of a.values()) assert.ok(cx >= 0 && cx < XGRID && cy >= 0 && cy < XGRID);
  assert.equal(a.get('p:vuoto')![0], 0); // far left
  assert.equal(a.get('p:test')![0], 12); // far right
  assert.deepEqual(snapToLattice(REAL, VIEW), snapToLattice(REAL, VIEW, GRID)); // default unchanged
  assert.throws(() => snapToLattice(Array.from({ length: 170 }, (_, i) => ({ id: 'n' + i, x: 0, y: 0 })), VIEW, XGRID), /13x13/);
});

test('buildFloor(1, XGRID): the 13x13 floor in 2x2-cell shading blocks, one line per cell edge, borderless, centred on its own span', () => {
  const f = buildFloor(1, XGRID), span = XGRID * CELL;
  let visible = 0;
  for (let j = -MARGIN; j < XGRID + MARGIN; j += 2) for (let i = -MARGIN; i < XGRID + MARGIN; i += 2) if (floorAlpha((i + 1) * CELL, (j + 1) * CELL, XGRID) > 0.01) visible++;
  const quads = f.quads.flatMap((b) => b.shapes);
  assert.equal(quads.length, visible);
  // Every lattice cell lies under one shading block (no hole in the floor under a cube).
  const covered = (cx: number, cy: number) => quads.some((q) => { const xs = q.map((i) => f.v[3 * i]), ys = q.map((i) => f.v[3 * i + 1]); return Math.min(...xs) <= cx * CELL && Math.max(...xs) >= (cx + 1) * CELL && Math.min(...ys) <= cy * CELL && Math.max(...ys) >= (cy + 1) * CELL; });
  for (let cy = 0; cy < XGRID; cy++) for (let cx = 0; cx < XGRID; cx++) assert.ok(covered(cx, cy), `cell ${cx},${cy}`);
  for (const l of f.lines.flatMap((b) => b.shapes)) assert.equal(l.length, 2);
  // The fade band is the 9x9 floor's, in cells: full opacity up to 0.9 cells inside the edge, zero by 1.8 cells beyond.
  assert.equal(floorAlpha(span / 2, 0.9 * CELL, XGRID), 1);
  assert.equal(floorAlpha(span / 2, -1.8 * CELL, XGRID), 0);
  assert.equal(floorAlpha(SPAN / 2, 0.9 * CELL), 1);
  assert.equal(floorAlpha(SPAN / 2, -1.8 * CELL), 0);
  assert.equal(floorAlpha(span / 2, span / 2, XGRID), 1);
  assert.equal(floorAlpha(-MARGIN * CELL, -MARGIN * CELL, XGRID), 0);
  assert.deepEqual(buildFloor(), buildFloor(3, GRID)); // default unchanged
  console.log(`XGRID floor: ${visible} shading blocks, ${f.v.length / 3} vertices, ${f.quads.length + f.lines.length} paths`);
});
