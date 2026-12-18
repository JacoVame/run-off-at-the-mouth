import { test } from 'node:test';
import assert from 'node:assert/strict';
import { f1 } from '../src/lib/fmt.ts';

// CHI3D-9: f1 was rewritten for speed; its output must stay identical to the original formula, or every SVG path
// string (and every visual reference) would change.
const ref = (v: number) => (Math.round(v * 10) / 10).toString();

test('engine3d f1 matches the original formula on edge cases', () => {
  for (const v of [0, -0, 0.04, -0.04, 0.05, -0.05, 0.95, -0.95, 1, -1, 9.96, -9.96, 123.45, -123.45, 1e6 + 0.36, -1e6 - 0.36, NaN, Infinity, -Infinity])
    assert.equal(f1(v), ref(v));
});
test('engine3d f1 matches the original formula on 200 000 random coordinates', () => {
  let seed = 42;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 200_000; k++) { const v = (rnd() - 0.5) * 4000; if (f1(v) !== ref(v)) assert.equal(f1(v), ref(v)); }
});
