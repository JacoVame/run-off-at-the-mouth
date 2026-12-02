import test from 'node:test';
import assert from 'node:assert/strict';
import Graph from 'graphology';
import { dijkstra as gDijkstra } from 'graphology-shortest-path';
import {
  dijkstra,
  pathTo,
  spreadActivation,
  topoOrder,
  transitivePrereqs,
  mulberry32,
  adamicAdar,
  type Adj,
} from '../src/lib/graph/algo.ts';
import { gulpeaseRaw, gulpease } from '../src/lib/readability.ts';

function randomGraph(seed: number, n: number, m: number) {
  const rnd = mulberry32(seed);
  const adj: Adj = new Map();
  const g = new Graph({ type: 'undirected' });
  for (let i = 0; i < n; i++) {
    adj.set(`n${i}`, []);
    g.addNode(`n${i}`);
  }
  let added = 0;
  while (added < m) {
    const a = Math.floor(rnd() * n);
    const b = Math.floor(rnd() * n);
    if (a === b || g.hasEdge(`n${a}`, `n${b}`)) continue;
    const w = 0.5 + Math.floor(rnd() * 8) / 2; // 0.5 .. 4
    g.addEdge(`n${a}`, `n${b}`, { weight: w });
    adj.get(`n${a}`)!.push({ to: `n${b}`, w });
    adj.get(`n${b}`)!.push({ to: `n${a}`, w });
    added++;
  }
  return { adj, g };
}

test('dijkstra: stessa lunghezza del percorso minimo di graphology (50 grafi casuali)', () => {
  for (let s = 1; s <= 50; s++) {
    const { adj, g } = randomGraph(s, 25, 45);
    const sp = dijkstra(adj, 'n0');
    for (let i = 1; i < 25; i++) {
      const id = `n${i}`;
      const oracle = gDijkstra.bidirectional(g, 'n0', id, 'weight');
      const mine = pathTo(sp, 'n0', id);
      if (oracle === null) {
        assert.equal(mine, null, `seed ${s} ${id}: irraggiungibile`);
        continue;
      }
      assert.ok(mine, `seed ${s} ${id}: percorso atteso`);
      const len = (p: string[]) => p.slice(1).reduce((t, v, k) => t + g.getEdgeAttribute(p[k], v, 'weight'), 0);
      assert.ok(Math.abs(len(mine) - len(oracle)) < 1e-9, `seed ${s} ${id}: ${len(mine)} vs ${len(oracle)}`);
      assert.ok(Math.abs(sp.dist.get(id)! - len(oracle)) < 1e-9);
    }
  }
});

test('dijkstra: sorgente = destinazione e nodo isolato', () => {
  const adj: Adj = new Map([['a', []], ['b', []]]);
  const sp = dijkstra(adj, 'a');
  assert.deepEqual(pathTo(sp, 'a', 'a'), ['a']);
  assert.equal(pathTo(sp, 'a', 'b'), null);
});

test('spreadActivation: sorgente = 1, vicini decrescono, conservazione entro il decadimento', () => {
  const adj: Adj = new Map([
    ['a', [{ to: 'b', w: 1 }, { to: 'c', w: 1 }]],
    ['b', [{ to: 'a', w: 1 }]],
    ['c', [{ to: 'a', w: 1 }, { to: 'd', w: 1 }]],
    ['d', [{ to: 'c', w: 1 }]],
  ]);
  const r = spreadActivation(adj, ['a'], { decay: 0.6, steps: 1 });
  assert.equal(r.get('a'), 1);
  assert.ok(Math.abs(r.get('b')! - 0.3) < 1e-12);
  assert.ok(Math.abs(r.get('c')! - 0.3) < 1e-12);
  assert.equal(r.get('d'), undefined);
  // un solo passo: l'attivazione distribuita = decay * sorgente
  assert.ok(Math.abs(r.get('b')! + r.get('c')! - 0.6) < 1e-12);
});

test('spreadActivation: effetto fan (più legami = meno per legame) e legami forti ricevono di più', () => {
  const adj: Adj = new Map([
    ['a', [{ to: 'b', w: 0.5 }, { to: 'c', w: 2 }]],
    ['b', [{ to: 'a', w: 0.5 }]],
    ['c', [{ to: 'a', w: 2 }]],
  ]);
  const r = spreadActivation(adj, ['a'], { steps: 1 });
  assert.ok(r.get('b')! > r.get('c')!);
});

test('topoOrder: ordine valido, deterministico, e rilevamento cicli', () => {
  const nodes = ['c', 'a', 'b', 'd'];
  const res = topoOrder(nodes, [['a', 'b'], ['b', 'c'], ['a', 'd']]);
  assert.ok(res.ok);
  if (res.ok) assert.deepEqual(res.order, ['a', 'b', 'c', 'd']);
  const cyc = topoOrder(['x', 'y', 'z'], [['x', 'y'], ['y', 'x']]);
  assert.equal(cyc.ok, false);
  if (!cyc.ok) assert.deepEqual(cyc.stuck, ['x', 'y']);
});

test('transitivePrereqs', () => {
  const p: [string, string][] = [['a', 'b'], ['b', 'c'], ['x', 'c']];
  assert.deepEqual([...transitivePrereqs(p, 'c')].sort(), ['a', 'b', 'x']);
  assert.equal(transitivePrereqs(p, 'a').size, 0);
});

test('adamicAdar: vicino comune di grado basso pesa di più', () => {
  const adj: Adj = new Map([
    ['a', [{ to: 'h', w: 1 }]],
    ['b', [{ to: 'h', w: 1 }]],
    ['h', [{ to: 'a', w: 1 }, { to: 'b', w: 1 }]],
  ]);
  assert.ok(Math.abs(adamicAdar(adj, 'a', 'b') - 1 / Math.log(2)) < 1e-12);
});

test('gulpease: valori noti della formula', () => {
  // 100 parole, 10 frasi, 500 lettere -> 89 + 30 - 50 = 69
  assert.equal(Math.round(gulpeaseRaw(100, 10, 500)), 69);
  // clamp 0..100
  assert.equal(gulpeaseRaw(100, 1, 2000), 0);
  assert.equal(gulpeaseRaw(100, 100, 100), 100);
});

test('gulpease: testo troppo corto -> null; codice e formule esclusi', () => {
  assert.equal(gulpease('Poche parole qui.'), null);
  const prosa = Array(30).fill('Questa è una frase semplice e breve.').join(' ');
  const base = gulpease(prosa)!;
  const con = gulpease(prosa + '\n```js\nconst x = 1; const y = 2;\n```\n$$x^2+y^2=z^2$$')!;
  assert.equal(base.words, con.words);
});

test('topoOrder: a custom tie-break (e.g. oldest first) decides among available nodes, prerequisites still win', () => {
  const date: Record<string, number> = { a: 3, b: 1, c: 2 };
  const by = (x: string, y: string) => date[x] - date[y];
  const free = topoOrder(['a', 'b', 'c'], [], by);
  assert.deepEqual(free.ok && free.order, ['b', 'c', 'a']);
  const withPrereq = topoOrder(['a', 'b', 'c'], [['a', 'b']], by);
  assert.deepEqual(withPrereq.ok && withPrereq.order, ['c', 'a', 'b']);
});
