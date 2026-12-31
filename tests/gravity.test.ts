// Gravity on Esplora's floor (spec RV31F: RV31F-1, and the calculation half of RV31F-2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL, MARGIN, XGRID } from '../src/lib/graph/stage.ts';
import { CUT, DEPTH, bodyAt, edgeFade, forces, gravityFloor, massOf, potential, pull, well, type Body } from '../src/lib/graph/gravity.ts';

const near = (a: number, b: number, tol = 1e-12, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);
// Deterministic pseudo-random numbers in [0, 1).
const random = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const crowd = (seed: number, n = 16): Body[] => {
  const r = random(seed), cells = new Set<number>();
  while (cells.size < n) cells.add(Math.floor(r() * XGRID * XGRID));
  return [...cells].map((c) => bodyAt([c % XGRID, Math.floor(c / XGRID)], massOf(r())));
};

test('massOf: 0.4 + 0.6 x measure, times the slider, nothing when switched off', () => {
  near(massOf(0), 0.4); near(massOf(1), 1); near(massOf(0.5), 0.7);
  near(massOf(0.5, 2), 1.4); near(massOf(1, 0), 0);
  assert.equal(massOf(1, 2, false), 0);
  assert.equal(massOf(null), 0); assert.equal(massOf(null, 2), 0); // the measure says nothing: like a cube switched off
});

// By hand, with a law whose roots are whole numbers: eps = 3, cut = sqrt(91), so sqrt(cut² + eps²) = 10;
// at r = 4, sqrt(r² + eps²) = 5; at r = 0, 3.
//   well(4) = 1/5 - 1/10 - (91 - 16) / 2000 = 0.0625        pull(4) = 4 · (1/125 - 1/1000) = 0.028
//   well(0) = 1/3 - 1/10 - 91 / 2000 = 0.18783333…          pull(0) = 0
const HAND = { eps: 3, cut: Math.sqrt(91) };
test('RV31F-1 · two bodies by hand: potential, force, equal and opposite', () => {
  near(well(4, HAND), 0.0625); near(pull(4, HAND), 0.028);
  near(well(0, HAND), 1 / 3 - 0.1455); assert.equal(pull(0, HAND), 0);
  const two = [{ x: 0, y: 0, m: 2 }, { x: 4, y: 0, m: 5 }];
  near(potential(two, 0, 0, HAND), -(2 * (1 / 3 - 0.1455) + 5 * 0.0625));
  const [a, b] = forces(two, HAND);
  near(a[0], 0.28); near(b[0], -0.28); // 2 · 5 · 0.028, each towards the other
  assert.equal(a[1], 0); near(b[1], 0);
});

test('RV31F-1 · three bodies by hand: a right angle adds up, a symmetric middle feels nothing', () => {
  const f = forces([{ x: 0, y: 0, m: 1 }, { x: 4, y: 0, m: 2 }, { x: 0, y: 4, m: 3 }], HAND);
  // On the corner: 2 · 0.028 along x, 3 · 0.028 along y. The other two are sqrt(32) apart, sqrt(32 + 9) = sqrt(41).
  near(f[0][0], 0.056); near(f[0][1], 0.084);
  const k = 2 * 3 * (41 ** -1.5 - 0.001) * 4; // each component of the pull along the diagonal
  near(f[1][0], -0.056 - k); near(f[1][1], k);
  near(f[2][0], k); near(f[2][1], -0.084 - k);
  const row = forces([{ x: 0, y: 0, m: 1 }, { x: 4, y: 0, m: 7 }, { x: 8, y: 0, m: 1 }], HAND);
  near(row[1][0], 0); near(row[0][0], -row[2][0]);
});

test('RV31F-1 · the forces of any set of bodies add up to zero', () => {
  for (let s = 1; s <= 20; s++) {
    const f = forces(crowd(s));
    near(f.reduce((t, v) => t + v[0], 0), 0); near(f.reduce((t, v) => t + v[1], 0), 0);
  }
});

test('the cut: depth and pull reach zero together, with no step; attraction everywhere inside', () => {
  assert.equal(well(CUT), 0); assert.equal(pull(CUT), 0); assert.equal(pull(CUT + 5), 0);
  assert.ok(well(CUT - 1e-4) < 1e-7 && pull(CUT - 1e-4) < 1e-4);
  for (let r = 0.01; r < CUT; r += 0.01) { assert.ok(pull(r) > 0); assert.ok(well(r) > 0 && well(r) < well(r - 0.01)); }
});

test('RV31F-1 · pull is minus the slope of well (finite differences, across the cut too)', () => {
  const h = 1e-5;
  for (let r = 0.05; r < CUT + 1; r += 0.05) near(pull(r), -(well(r + h) - well(r - h)) / (2 * h), 1e-6, `r ${r}`);
  near(pull(CUT), -(well(CUT + h) - well(CUT - h)) / (2 * h), 1e-5, 'at the cut');
});

test('RV31F-1 · the force on each cube is its mass times the slope of the DRAWN floor under it', () => {
  const h = 1e-3; // world units
  for (let s = 1; s <= 20; s++) {
    const bodies = crowd(s), z = gravityFloor(bodies), f = forces(bodies);
    bodies.forEach((b, i) => {
      const x = b.x * CELL, y = b.y * CELL, k = (-b.m * CELL) / DEPTH; // from world slope to cells and unit depth
      near(f[i][0], (k * (z(x + h, y) - z(x - h, y))) / (2 * h), 1e-6, `x, seed ${s}, body ${i}`);
      near(f[i][1], (k * (z(x, y + h) - z(x, y - h))) / (2 * h), 1e-6, `y, seed ${s}, body ${i}`);
    });
  }
});

test('RV31F-2 · the floor sinks under every cube switched on; far from the others, in the order of the masses', () => {
  // The corners of the lattice and its centre: farther apart than the cut.
  const cells: [number, number][] = [[0, 0], [12, 0], [0, 12], [12, 12], [6, 6]], measures = [0.9, 0.1, 0.5, 0, 1];
  const bodies = cells.map((c, i) => bodyAt(c, massOf(measures[i]))), z = gravityFloor(bodies);
  const under = bodies.map((b) => z(b.x * CELL, b.y * CELL));
  under.forEach((d, i) => near(d, -DEPTH * bodies[i].m * well(0), 1e-9));
  const order = (v: number[]) => v.map((_, i) => i).sort((a, b) => v[a] - v[b]);
  assert.deepEqual(order(under), order(bodies.map((b) => -b.m)));
  for (let s = 1; s <= 20; s++) { const c = crowd(s), g = gravityFloor(c); for (const b of c) assert.ok(g(b.x * CELL, b.y * CELL) <= -DEPTH * b.m * well(0) + 1e-9); }
});

test('RV31F-2 · a cube switched off makes no dent, receives no pull and leaves the others as they are', () => {
  const on = [bodyAt([6, 6], massOf(1)), bodyAt([8, 6], massOf(0.5))], off = [on[0], bodyAt([8, 6], massOf(0.5, 1, false))];
  assert.equal(potential(off, 3, 3), potential([on[0]], 3, 3));
  assert.deepEqual(forces(off).flat().map(Math.abs), [0, 0, 0, 0]);
  near(gravityFloor(off)(6.5 * CELL, 6.5 * CELL), gravityFloor([on[0]])(6.5 * CELL, 6.5 * CELL));
});

test('RV31F-2 · the floor stays still at its edge, even with every outer cell occupied; the fade never touches a cube', () => {
  const all: Body[] = [];
  for (let k = 0; k < XGRID; k++) all.push(bodyAt([k, 0], 1), bodyAt([k, XGRID - 1], 1), bodyAt([0, k], 1), bodyAt([XGRID - 1, k], 1));
  const z = gravityFloor(all), lo = -MARGIN * CELL, hi = (XGRID + MARGIN) * CELL;
  for (let k = lo; k <= hi; k += 5) for (const v of [z(k, lo), z(k, hi), z(lo, k), z(hi, k)]) assert.equal(Math.abs(v), 0);
  for (let y = 0; y <= XGRID; y += 0.25) for (let x = 0; x <= XGRID; x += 0.25) assert.equal(edgeFade(x, y), 1);
});
