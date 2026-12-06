import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spiral, ring, layout, SLOTS, CELLS, columnHeight } from '../src/lib/scene.ts';

test('spiral starts at the centre and covers every slot once', () => {
  const s = spiral();
  assert.deepEqual(s[0], [4, 4]);
  assert.equal(s.length, SLOTS);
  assert.equal(new Set(s.map(([x, y]) => `${x},${y}`)).size, SLOTS);
  for (const [x, y] of s) assert.ok(x >= 1 && x <= 7 && y >= 1 && y <= 7);
});

test('spiral neighbours are adjacent cells (the lattice grows without gaps)', () => {
  const s = spiral();
  // The first 9 slots fill the 3x3 around the centre.
  for (const [x, y] of s.slice(0, 9)) assert.ok(Math.abs(x - 4) <= 1 && Math.abs(y - 4) <= 1);
});

test('ring surrounds the slots with 4 corners', () => {
  const r = ring();
  assert.equal(r.length, CELLS * 4 - 4);
  assert.equal(r.filter((c) => c.corner).length, 4);
});

test('ghost slots = slots - published posts (F4c-21)', () => {
  for (const n of [0, 5, 7, 49]) {
    const l = layout(n);
    assert.equal(l.posts.length, n);
    assert.equal(l.ghosts.length, SLOTS - n);
  }
  assert.throws(() => layout(SLOTS + 1), /exceed/);
});

test('column height grows with minutes and is clamped', () => {
  assert.ok(columnHeight(9) < columnHeight(25));
  assert.equal(columnHeight(200), 110);
});
