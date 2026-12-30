// EX2-1, EX2-2: the measures of Esplora's experiments, against graphology and against graphs worked out by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import graphology from 'graphology';
import gPagerank from 'graphology-metrics/centrality/pagerank.js';
import gBetweenness from 'graphology-metrics/centrality/betweenness.js';
import gLouvain from 'graphology-communities-louvain';
import { mulberry32 } from '../src/lib/graph/algo.ts';
import { betweenness, closeness, compile, compute, defaults, fromQuery, groups, loss, modularity, pagerank, ranking, reweigh, solidity, toQuery, type LabEdge } from '../src/lib/graph/lab.ts';

const near = (a: number[], b: number[], eps = 1e-9) => { assert.equal(a.length, b.length); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < eps, `${i}: ${x} vs ${b[i]}`)); };
const E = (a: string, b: string, type = 'analogo', distance = 2, derived = false): LabEdge => ({ a: 'p:' + a, b: 'p:' + b, type, distance, derived });
const nodes = (s: string) => [...s].map((c, i) => ({ id: 'p:' + c, gulpease: 50 + i, minutes: 10 }));
const chain = [E('a', 'b'), E('b', 'c'), E('c', 'd')]; // a - b - c - d

test('EX2-1: PageRank, betweenness and groups agree with graphology on random graphs', () => {
  const rnd = mulberry32(7);
  for (let round = 0; round < 40; round++) {
    const n = 6 + Math.floor(rnd() * 15), ids = Array.from({ length: n }, (_, i) => 'n' + i);
    const s = new graphology.Graph({ type: 'undirected' }), d = new graphology.Graph({ type: 'undirected' });
    ids.forEach((i) => { s.addNode(i); d.addNode(i); });
    const es: { a: string; b: string; distance: number }[] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rnd() < 0.25) es.push({ a: ids[i], b: ids[j], distance: [1, 1.5, 2, 3, 4][Math.floor(rnd() * 5)] });
    if (!es.length) continue;
    es.forEach((e) => { s.addEdge(e.a, e.b, { weight: 1 / e.distance }); d.addEdge(e.a, e.b, { weight: e.distance }); });
    const g = compile(ids, es), by = (o: Record<string, number>) => ids.map((i) => o[i]);
    near(pagerank(g), by(gPagerank(s, { getEdgeWeight: 'weight', tolerance: 1e-12, maxIterations: 1000 })), 1e-6);
    near(betweenness(g), by(gBetweenness(d, { getEdgeWeight: 'weight', normalized: false })), 1e-6);
    const theirs = by(gLouvain(s, { getEdgeWeight: 'weight', rng: mulberry32(1) }));
    assert.ok(modularity(g, groups(g)) >= modularity(g, theirs) - 0.02, `round ${round}`);
  }
});

test('EX2-2: by hand, on a chain a-b-c-d with every link 2 long', () => {
  const g = compile(['p:a', 'p:b', 'p:c', 'p:d'], chain);
  near(betweenness(g), [0, 2, 2, 0]); // b lies on a-c, a-d
  near(closeness(g), [3 / 12, 3 / 8, 3 / 8, 3 / 12]);
  const [a, b] = pagerank(g); // a = .0375 + .85 b/2; b = .0375 + .85 (a + b/2)
  assert.ok(Math.abs(a - (0.0375 + 0.425 * b)) < 1e-9 && Math.abs(b - (0.0375 + 0.85 * a + 0.425 * b)) < 1e-9);
  assert.equal(closeness(compile(['x', 'y', 'z'], [{ a: 'x', b: 'y', distance: 1 }]))[0], 0.5); // half of the others reached
});

test('EX2-2: two triangles joined by one link are two groups, and a finer resolution never gives fewer', () => {
  const g = compile([...'abcdef'], [['a', 'b'], ['b', 'c'], ['a', 'c'], ['d', 'e'], ['e', 'f'], ['d', 'f'], ['c', 'd']].map(([a, b]) => ({ a, b, distance: 1 })));
  assert.deepEqual(groups(g), [0, 0, 0, 1, 1, 1]);
  assert.ok(new Set(groups(g, 4)).size > 2);
  assert.equal(new Set(groups(g, 0.1)).size, 1);
  assert.deepEqual(groups(compile(['a', 'b'], [])), [0, 1]);
});

test('EX2-2: seen from a node, that node gains; always going back leaves nothing to the others', () => {
  const g = compile(['p:a', 'p:b', 'p:c', 'p:d'], chain), plain = pagerank(g), mine = pagerank(g, { from: 3, back: 0.15 });
  assert.ok(mine[3] > plain[3] && mine[0] < plain[0]);
  near([mine.reduce((x, y) => x + y, 0)], [1]);
  near(pagerank(g, { from: 3, back: 1 }), [0, 0, 0, 1]);
});

test('EX2-2: weights, tags off, and two relations on the same pair', () => {
  const w = { ...defaults().weights, analogo: 5, tag: 2 };
  assert.equal(reweigh(E('a', 'b'), w), 5);
  assert.equal(reweigh(E('a', 'b', 'tag', 2, true), w), 1); // two shared tags: base / 2
  assert.equal(reweigh({ ...E('a', 'b'), alt: ['cita'] }, w), 3); // the closest relation counts
  assert.equal(reweigh(E('a', 'b', 'about', 1.5), w), 1.5);
  const es = [...chain, E('a', 'd', 'tag', 4, true)], on = compute(nodes('abcd'), es, { ...defaults(), height: 'legami' }), off = compute(nodes('abcd'), es, { ...defaults(), height: 'legami', tags: false });
  assert.deepEqual([...on.value.values()], [2, 2, 2, 2]);
  assert.deepEqual([...off.value.values()], [1, 2, 2, 1]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((x) => off.rank.get('p:' + x)), [3, 1, 1, 3]); // equal values share the place
});

test('EX2-2: taking away b splits the chain; taking a corner off a square makes one path longer', () => {
  const cut = loss(nodes('abcd'), chain, { ...defaults(), without: 'p:b' });
  assert.deepEqual([cut.pieces, cut.pairs, cut.cut, cut.longer], [[['p:c', 'p:d'], ['p:a']], 3, 2, []]);
  const sq = loss(nodes('abcd'), [...chain, E('d', 'a', 'cita', 3)], { ...defaults(), without: 'p:b' });
  assert.deepEqual([sq.pieces.length, sq.cut, sq.longer], [1, 0, [{ a: 'p:a', b: 'p:c', before: 4, after: 5 }]]);
});

test('EX2-2: solidity: no shake holds everything, the same seed repeats, places stay in range', () => {
  const es = [...chain, E('a', 'd', 'cita', 3), E('a', 'c', 'tag', 4, true)], s = defaults();
  for (const h of solidity(nodes('abcd'), es, s).values()) assert.ok(Math.abs(h.same - 1) < 1e-9 && h.min === h.max);
  const one = solidity(nodes('abcd'), es, { ...s, shake: 1 });
  assert.deepEqual(one, solidity(nodes('abcd'), es, { ...s, shake: 1 }));
  assert.ok([...one.values()].some((h) => h.same < 1 && h.max > h.min));
  for (const h of one.values()) assert.ok(h.min >= 1 && h.max <= 4);
});

test('EX2-4: the address keeps the state, says nothing by default and ignores nonsense', () => {
  const ids = nodes('abcd').map((n) => n.id);
  assert.equal(toQuery(defaults()), '');
  const s = { ...defaults(), colour: 'data' as const, tags: false, from: 'p:a', back: 0.3, without: 'p:b', shake: 0.5, weights: { ...defaults().weights, cita: 6.5 } };
  assert.deepEqual(fromQuery('?' + toQuery(s), ids), s);
  assert.deepEqual(fromQuery('?altezza=boh&cita=99&analogo=x&da=zz&scossa=-1&senza=', ids), defaults());
  assert.deepEqual([...ranking(new Map([['x', 1], ['y', null], ['z', 3]]))], [['z', 1], ['x', 2]]);
});
