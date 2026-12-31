// RV31E-1, 2, 3: eigenvalues, singular values, closure and cycles, against known graphs, brute force and NumPy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mulberry32 } from '../src/lib/graph/algo.ts';
import { adjacency, closure, eigen, independentCycles, normalize, pieces, repeated, simpleCycles, svd, triangles, type Matrix } from '../src/lib/graph/spectral.ts';

const EPS = 1e-8;
const near = (a: number[], b: number[], what = '', eps = EPS) => { assert.equal(a.length, b.length, what); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < eps, `${what} ${i}: ${x} vs ${b[i]}`)); };
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const down = (v: number[]) => v.forEach((x, i) => assert.ok(!i || v[i - 1] >= x, 'decreasing order'));
const square = (n: number, f: (i: number, j: number) => number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j)));
const linked = (n: number, pairs: number[][]) => { const m = square(n, () => 0); for (const [i, j] of pairs) m[i][j] = m[j][i] = 1; return m; };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const orthonormal = (v: number[][]) => v.forEach((x, i) => v.forEach((y, j) => assert.ok(Math.abs(dot(x, y) - (i === j ? 1 : 0)) < EPS)));
/** The largest component is positive (the first one on a tie). */
const signed = (v: number[]) => { const top = Math.max(...v.map(Math.abs)); assert.ok(v.find((x) => Math.abs(x) >= top * (1 - 1e-9))! > 0); };

function checkEigen(a: Matrix) {
  const { values, vectors } = eigen(a);
  assert.equal(values.length, a.length); down(values); orthonormal(vectors);
  vectors.forEach((v, k) => { near(a.map((r) => dot(r, v)), v.map((x) => x * values[k]), 'A·v = λ·v'); signed(v); });
  return values;
}
function checkSvd(m: Matrix) {
  const { values, rank, left, right } = svd(m);
  assert.equal(values.length, Math.min(m.length, m[0].length)); down(values);
  assert.ok(left.length === rank && right.length === rank && values.every((s, k) => (k < rank ? s > 0 : s === 0)));
  orthonormal(left); orthonormal(right); left.forEach(signed);
  m.forEach((r, i) => near(r.map((_, j) => left.reduce((s, u, k) => s + u[i] * values[k] * right[k][j], 0)), r, 'U·Σ·Vᵀ'));
  return values;
}

test('RV31E-1: A·v = λ·v on random symmetric matrices, dense, sparse and normalized', () => {
  const rnd = mulberry32(31);
  for (let round = 0; round < 60; round++) {
    const n = 1 + Math.floor(rnd() * 24), scale = [1, 1e-3, 50][round % 3], a = square(n, () => 0);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) a[i][j] = a[j][i] = (rnd() * 2 - 1) * scale;
    checkEigen(a);
    const g = square(n, () => 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (rnd() < 0.15) g[i][j] = g[j][i] = 1 / (1 + Math.floor(rnd() * 4));
    checkEigen(g);
    const v = checkEigen(normalize(g));
    assert.ok(v.every((x) => Math.abs(x) <= 1 + EPS));
    // One eigenvalue 1 per piece that holds a link: an isolated cube adds a 0.
    assert.equal(v.filter((x) => Math.abs(x - 1) < EPS).length, pieces(g) - g.filter((r) => r.every((x) => !x)).length);
  }
});

test('RV31E-1: path, cycle, complete and star have the spectrum of the books', () => {
  const sorted = (v: number[]) => v.sort((a, b) => b - a);
  for (const n of [3, 4, 7, 12]) {
    const path = range(n - 1).map((i) => [i, i + 1]);
    near(checkEigen(linked(n, path)), sorted(range(n).map((k) => 2 * Math.cos((Math.PI * (k + 1)) / (n + 1)))), 'path');
    near(checkEigen(linked(n, [...path, [n - 1, 0]])), sorted(range(n).map((k) => 2 * Math.cos((2 * Math.PI * k) / n))), 'cycle');
    near(checkEigen(square(n, (i, j) => +(i !== j))), [n - 1, ...new Array(n - 1).fill(-1)], 'complete');
    const star = linked(n, range(n - 1).map((i) => [0, i + 1]));
    near(checkEigen(star), [Math.sqrt(n - 1), ...new Array(n - 2).fill(0), -Math.sqrt(n - 1)], 'star');
    near([eigen(normalize(star)).values[n - 1]], [-1], 'two-sided: -1');
  }
});

test('RV31E-1: isolated cubes, equal eigenvalues, empty and bad input', () => {
  const a = linked(4, [[0, 1], [1, 2]]); // 3 is isolated
  assert.deepEqual(normalize(a)[3], [0, 0, 0, 0]);
  near(checkEigen(normalize(a)), [1, 0, 0, -1]);
  assert.deepEqual(repeated(eigen(a).values), [false, true, true, false]);
  assert.deepEqual(repeated([]), []);
  assert.deepEqual(eigen([]), { values: [], vectors: [] });
  assert.deepEqual(eigen(square(2, () => 0)).values, [0, 0]);
  assert.throws(() => eigen([[0, 1], [0, 0]]), /symmetric/);
  assert.throws(() => eigen([[NaN]]), /symmetric/);
  assert.throws(() => svd([[Infinity]]), /finite/);
});

test('RV31E-2: U·Σ·Vᵀ gives the matrix back, singular values in decreasing order', () => {
  const rnd = mulberry32(32);
  for (let round = 0; round < 60; round++) {
    const m = 1 + Math.floor(rnd() * 16), n = 1 + Math.floor(rnd() * 16);
    checkSvd(Array.from({ length: m }, () => Array.from({ length: n }, () => rnd() * 2 - 1)));
    checkSvd(square(n, (i, j) => (i !== j && rnd() < 0.12 ? 1 / (1 + Math.floor(rnd() * 4)) : 0))); // like the hand-written links
    const x = range(m).map(() => rnd() + 0.1), y = range(n).map(() => rnd() + 0.1); // rank 1
    near([checkSvd(x.map((a) => y.map((b) => a * b)))[0]], [Math.sqrt(dot(x, x) * dot(y, y))]);
    assert.equal(svd(x.map((a) => y.map((b) => a * b))).rank, 1);
  }
  assert.deepEqual(checkSvd(square(3, () => 0)), [0, 0, 0]);
  assert.deepEqual(svd([]), { values: [], rank: 0, left: [], right: [] });
  // RV31E-D4: on a symmetric matrix they are the eigenvalues without their sign.
  const a = linked(5, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4]]);
  near(checkSvd(a), eigen(a).values.map(Math.abs).sort((x, y) => y - x));
});

/** Every ordered choice of cubes is tried, with no pruning beyond "there is a link". */
function brute(m: Matrix, directed: boolean) {
  let count = 0;
  const go = (path: number[]) => {
    const u = path[path.length - 1];
    if (m[u][path[0]] && (directed ? path.length > 1 : path.length > 2)) count++;
    m.forEach((_, v) => { if (m[u][v] && v > path[0] && !path.includes(v)) go([...path, v]); });
  };
  m.forEach((_, s) => go([s]));
  return directed ? count : count / 2;
}

test('RV31E-3: closure equal to a visit from each cube, on random directed graphs', () => {
  const rnd = mulberry32(33);
  for (let round = 0; round < 80; round++) {
    const n = 1 + Math.floor(rnd() * 14), p = rnd() * 0.3, m = square(n, (i, j) => +(i !== j && rnd() < p));
    const visit = m.map((_, s) => {
      const seen = new Set<number>(), todo = [s];
      while (todo.length) m[todo.pop()!].forEach((x, j) => { if (x && !seen.has(j)) { seen.add(j); todo.push(j); } });
      return m.map((_, j) => seen.has(j));
    });
    assert.deepEqual(closure(m), visit);
    assert.equal(visit.some((r, i) => r[i]), simpleCycles(m, true).count > 0);
  }
});

test('RV31E-3: cycles equal to brute force, independent cycles = links − cubes + pieces', () => {
  const rnd = mulberry32(34);
  let seen = 0;
  for (let round = 0; round < 120; round++) {
    const n = 1 + Math.floor(rnd() * 7), p = 0.1 + rnd() * 0.8;
    const d = square(n, (i, j) => +(i !== j && rnd() < p)), a = square(n, (i, j) => +(d[Math.max(i, j)][Math.min(i, j)] > 0));
    for (const [m, directed] of [[d, true], [a, false]] as const) {
      const got = simpleCycles(m, directed);
      assert.deepEqual(got, { count: brute(m, directed), exact: true }); seen += got.count;
    }
    // Independently: a link that joins two cubes already together closes one cycle.
    const root = range(n); let closing = 0, tri = 0;
    const top = (x: number): number => (root[x] === x ? x : top(root[x]));
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      if (a[i][j]) { if (top(i) === top(j)) closing++; else root[top(i)] = top(j); }
      for (let k = 0; k < j; k++) if (a[i][j] && a[j][k] && a[i][k]) tri++;
    }
    assert.equal(pieces(a), root.filter((r, i) => r === i).length);
    assert.equal(independentCycles(a), closing); assert.equal(triangles(a), tri);
  }
  assert.ok(seen > 1000, 'the random graphs do have cycles');
  assert.equal(simpleCycles(square(5, (i, j) => +(i !== j)), false).count, 37); // K5: 10 + 15 + 12
  assert.equal(simpleCycles([[0, 1], [1, 0]], true).count, 1); // there and back
  assert.equal(simpleCycles([[0, 1], [1, 0]], false).count, 0);
});

test('RV31E-3: past the limit of steps the count is a lower bound and says so', () => {
  const k9 = square(9, (i, j) => +(i !== j)), all = simpleCycles(k9, false, Infinity);
  assert.deepEqual(all, { count: 62814, exact: true }); // sum over k of C(9, k) (k - 1)! / 2
  for (const limit of [0, 1, 50, 5000]) { const c = simpleCycles(k9, false, limit); assert.ok(!c.exact && c.count <= all.count, `${limit}`); }
  assert.ok(simpleCycles(k9, false, 5000).count > 0);
  assert.equal(simpleCycles(square(30, (i, j) => +(i !== j)), false).exact, false); // ends, though 30! would not
});

test('RV31E: the map of 2026-12-31 gives the numbers of the spec and of NumPy', () => {
  const f = JSON.parse(readFileSync(new URL('./fixtures/rv31e-map.json', import.meta.url), 'utf8'));
  const a = adjacency(f.ids, f.edges), d = adjacency(f.ids, f.edges, true), n = f.ids.length;
  const norm = eigen(normalize(a)), s = svd(d), c = closure(d), pairs = (m: (number | boolean)[][]) => m.flat().filter(Boolean).length;
  assert.deepEqual([n, pieces(a), independentCycles(a), triangles(a)], [16, 1, 23, 39]);
  assert.deepEqual(simpleCycles(a, false), { count: 20032, exact: true });
  assert.deepEqual(simpleCycles(d, true), { count: 0, exact: true });
  assert.deepEqual([pairs(d), pairs(c), c.filter((r, i) => r[i]).length], [15, 22, 0]);
  assert.ok(closure(a).flat().every(Boolean));
  near(eigen(a).values, f.eigen); near(norm.values, f.normalized); near(norm.vectors[1], f.second);
  assert.equal(repeated(eigen(a).values).filter(Boolean).length, 3);
  near(s.values, f.singular); assert.equal(s.rank, 6);
  near(s.left[0], f.caller); near(s.right[0], f.called);
});
