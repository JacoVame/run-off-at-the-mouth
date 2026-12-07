import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ballPoints, lcg } from '../src/lib/sphere.ts';

// F4c-54b: cubes inside the Leggi sphere, seeded random but evenly spread, deterministic.
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('lcg is deterministic and in (0, 1)', () => {
  const a = lcg(7), b = lcg(7);
  for (let i = 0; i < 1000; i++) { const x = a(); assert.equal(x, b()); assert.ok(x > 0 && x < 1); }
});

for (const n of [1, 5, 12, 30]) {
  test(`ballPoints(${n}): inside the ball, min distance kept, deterministic`, () => {
    const r = ballPoints(n);
    assert.equal(r.pts.length, n);
    for (const p of r.pts) assert.ok(Math.hypot(...p) <= 0.72 + 1e-12);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(dist(r.pts[i], r.pts[j]) >= r.minDist - 1e-12);
    assert.deepEqual(ballPoints(n), r);
  });
}

test('ballPoints: a new article does not move the others while the distance holds', () => {
  const a = ballPoints(5), b = ballPoints(6);
  assert.equal(a.minDist, 0.62);
  assert.equal(b.minDist, 0.62);
  assert.deepEqual(b.pts.slice(0, 5), a.pts);
});

test('ballPoints: too many points relax the distance instead of looping', () => {
  const r = ballPoints(60);
  assert.equal(r.pts.length, 60);
  assert.ok(r.minDist < 0.62);
});
