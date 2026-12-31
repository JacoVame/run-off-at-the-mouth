import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dijkstra, mulberry32, type Adj } from '../src/lib/graph/algo.ts';
import { WALK_LIMIT, branches, farthest, farthestPairs, longestWalk, nearness, treeFrom, wayTo } from '../src/lib/graph/paths.ts';

// Spec RV31D, criteria 4, 5 and 6: the tree and the three «longest», against graphs worked out by hand and brute force.
type Link = [string, string, number];
const graph = (ids: string, links: Link[]): Adj => {
  const adj: Adj = new Map(ids.split('').map((id) => [id, []]));
  for (const [a, b, w] of links) { adj.get(a)!.push({ to: b, w }); adj.get(b)!.push({ to: a, w }); }
  return adj;
};
const link = (adj: Adj, a: string, b: string) => adj.get(a)!.find((n) => n.to === b)?.w;
const length = (adj: Adj, p: string[]) => p.slice(1).reduce((s, id, i) => s + link(adj, p[i], id)!, 0);
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
/** Every walk without repeats, tried one by one: gives the shortest per pair and the longest of all. */
function brute(adj: Adj) {
  const short = new Map<string, number>(); let long = 0;
  const go = (from: string, at: string, seen: Set<string>, d: number) => {
    const k = from + at;
    short.set(k, Math.min(short.get(k) ?? Infinity, d)); long = Math.max(long, d);
    for (const { to, w } of adj.get(at)!) if (!seen.has(to)) { seen.add(to); go(from, to, seen, d + w); seen.delete(to); }
  };
  for (const s of adj.keys()) go(s, s, new Set([s]), 0);
  return { short, long };
}
function random(seed: number): Adj {
  const rnd = mulberry32(seed), ids = 'abcdefgh'.slice(0, 2 + Math.floor(rnd() * 7)), links: Link[] = [], p = 0.2 + rnd() * 0.5;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (rnd() < p) links.push([ids[i], ids[j], [0.5, 1, 1.5, 2, 3, 4, 4 / 3][Math.floor(rnd() * 7)]]);
  return graph(ids, links);
}

// By hand: a-b 1, b-c 1, a-c 3, c-d 2, e alone. From a: b 1, c 2 (through b, not the direct 3), d 4 (a b c d).
const HAND = graph('abcde', [['a', 'b', 1], ['b', 'c', 1], ['a', 'c', 3], ['c', 'd', 2]]);

test('the tree on a graph by hand: distances, order, paths, nearness; an unlinked node is not in it', () => {
  const t = treeFrom(HAND, 'a');
  assert.deepEqual(t.order, ['b', 'c', 'd']);
  assert.deepEqual(branches(t), [['a', 'b'], ['b', 'c'], ['c', 'd']]);
  assert.deepEqual(wayTo(t, 'd'), ['a', 'b', 'c', 'd']);
  assert.deepEqual(wayTo(t, 'e'), []);
  assert.deepEqual(['a', 'b', 'c', 'd', 'e'].map((id) => nearness(t, id)), [1, 0.75, 0.5, 0, null]);
  const alone = treeFrom(HAND, 'e');
  assert.deepEqual([alone.order, farthest(alone).to, nearness(alone, 'e')], [[], [], 1]);
});

test('the three «longest» on a graph by hand', () => {
  assert.deepEqual(farthest(treeFrom(HAND, 'a')), { dist: 4, to: ['d'] });
  assert.deepEqual(farthest(treeFrom(HAND, 'c')), { dist: 2, to: ['a', 'd'] }); // a tie: both
  assert.deepEqual(farthestPairs(HAND), { dist: 4, pairs: [['a', 'd']] });
  // The longest walk takes the direct a-c (3): b a c d = 1 + 3 + 2.
  const w = longestWalk(HAND)!;
  assert.equal(w.dist, 6);
  assert.deepEqual([w.path, [...w.path].reverse()].find((p) => p[0] === 'b'), ['b', 'a', 'c', 'd']);
  // A star: the farthest pairs are its three pairs of points, and no walk touches more than three nodes.
  const star = graph('oxyz', [['o', 'x', 1], ['o', 'y', 1], ['o', 'z', 1]]);
  assert.deepEqual(farthestPairs(star), { dist: 2, pairs: [['x', 'y'], ['x', 'z'], ['y', 'z']] });
  assert.equal(longestWalk(star)!.path.length, 3);
});

test('no links: no pairs and no walk, not an error', () => {
  const none = graph('ab', []);
  assert.deepEqual(farthestPairs(none), { dist: 0, pairs: [] });
  assert.deepEqual(longestWalk(none), { path: [], dist: 0 });
});

test('300 random graphs: one branch fewer than the cubes, each way to the root is a shortest path, the «longest» as by brute force', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const adj = random(seed), { short, long } = brute(adj);
    let far = 0;
    for (const root of adj.keys()) {
      const t = treeFrom(adj, root), cubes = [root, ...t.order], b = branches(t);
      assert.equal(b.length, cubes.length - 1);
      assert.deepEqual(new Set(cubes), new Set([...adj.keys()].filter((id) => short.has(root + id))));
      for (const [p, c] of b) near(t.dist.get(p)! + link(adj, p, c)!, t.dist.get(c)!);
      for (const id of t.order) {
        const way = wayTo(t, id);
        assert.equal(way[0], root); assert.equal(way[way.length - 1], id);
        way.slice(1).forEach((x, i) => assert.equal(t.prev.get(x), way[i])); // it runs along the tree
        near(length(adj, way), short.get(root + id)!); near(t.dist.get(id)!, dijkstra(adj, root, id).dist.get(id)!);
      }
      const f = farthest(t);
      near(f.dist, Math.max(0, ...t.order.map((id) => short.get(root + id)!)));
      far = Math.max(far, f.dist);
    }
    const pairs = farthestPairs(adj);
    near(pairs.dist, far);
    for (const [a, b] of pairs.pairs) near(short.get(a + b)!, far);
    const w = longestWalk(adj)!;
    near(w.dist, long);
    assert.equal(new Set(w.path).size, w.path.length);
    if (w.path.length) near(length(adj, w.path), long);
  }
});

test(`the longest walk is exact up to ${WALK_LIMIT} linked nodes and refused above`, () => {
  const line = (n: number) => { const ids = 'abcdefghijklmnopqrstuvwxyz'.slice(0, n); return graph(ids, [...ids].slice(1).map((c, i) => [ids[i], c, 1] as Link)); };
  assert.equal(longestWalk(line(WALK_LIMIT))!.dist, WALK_LIMIT - 1);
  assert.equal(longestWalk(line(WALK_LIMIT + 1)), null);
});
