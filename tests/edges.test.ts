import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEdges, checkIntegrity, visibleConcepts, postNode, conceptNode, type PostIn, type ConceptIn } from '../src/lib/graph/edges.ts';
import { dijkstra, type Adj } from '../src/lib/graph/algo.ts';
import { ABOUT_DISTANCE, RELATION_DISTANCE } from '../src/lib/graph/config.ts';

const post = (id: string, o: Partial<PostIn> = {}): PostIn => ({ id, tags: [], concepts: [], relates: [], ...o });
const concept = (id: string, o: Partial<ConceptIn> = {}): ConceptIn => ({ id, relates: [], ...o });
const adjOf = (edges: ReturnType<typeof buildEdges>['edges']): Adj => {
  const adj: Adj = new Map();
  for (const e of edges) {
    for (const [u, v] of [[e.a, e.b], [e.b, e.a]]) adj.set(u, [...(adj.get(u) ?? []), { to: v, w: e.distance }]);
  }
  return adj;
};

test('F2b-1: slug di concetto sconosciuto rompe la build', () => {
  assert.throws(() => checkIntegrity([post('a', { concepts: ['godel'] })], []), /godel/);
  assert.throws(() => checkIntegrity([], [concept('x', { relates: [{ to: 'y', type: 'cita' }] })]), /"y"/);
  assert.throws(() => checkIntegrity([post('a', { relates: [{ to: 'zz', type: 'cita' }] })], []), /zz/);
});

test('F2b-2: due articoli sullo stesso concetto sono a distanza 2 x ABOUT_DISTANCE, senza relazione scritta', () => {
  const { edges } = buildEdges([post('a', { concepts: ['godel'] }), post('b', { concepts: ['godel'] })], [concept('godel')]);
  const sp = dijkstra(adjOf(edges), postNode('a'), postNode('b'));
  assert.equal(sp.dist.get(postNode('b')), 2 * ABOUT_DISTANCE);
});

test('articolo e concetto con lo stesso slug restano nodi distinti', () => {
  const { edges } = buildEdges([post('godel', { concepts: ['godel'] })], [concept('godel')]);
  assert.equal(edges.length, 1);
  assert.deepEqual([edges[0].a, edges[0].b], [postNode('godel'), conceptNode('godel')]);
});

test('relazione concetto-concetto e archi da tag solo tra articoli, mai sopra un arco scritto', () => {
  const { edges, authoredEdges } = buildEdges(
    [post('a', { tags: ['x'], relates: [{ to: 'b', type: 'estende' }] }), post('b', { tags: ['x'] }), post('c', { tags: ['x'] })],
    [concept('k1', { relates: [{ to: 'k2', type: 'analogo' }] }), concept('k2')],
  );
  assert.equal(authoredEdges, 2); // a-b, k1-k2
  const ab = edges.find((e) => e.a === postNode('a') && e.b === postNode('b'))!;
  assert.equal(ab.type, 'estende'); // non declassato a 'tag'
  assert.equal(ab.distance, RELATION_DISTANCE.estende);
  assert.equal(edges.filter((e) => e.derived).length, 2); // a-c, b-c
  assert.ok(edges.every((e) => !(e.derived && (e.a.startsWith('c:') || e.b.startsWith('c:')))));
});

test('niente concetti scritti: il grafo è identico al comportamento precedente', () => {
  const { edges } = buildEdges([post('a', { relates: [{ to: 'b', type: 'cita' }] }), post('b')], []);
  assert.equal(edges.length, 1);
  assert.equal(edges[0].distance, RELATION_DISTANCE.cita);
});

test('two relations on the same pair: the closest is the link, the other is kept in alt (EX2)', () => {
  const p = (id: string, relates: { to: string; type: 'cita' | 'estende' }[]) => ({ id, tags: ['x'], concepts: [], relates });
  for (const [x, y] of [['cita', 'estende'], ['estende', 'cita']] as const) {
    const { edges } = buildEdges([p('a', [{ to: 'b', type: x }]), p('b', [{ to: 'a', type: y }])], []);
    assert.equal(edges.length, 1);
    assert.deepEqual([edges[0].type, edges[0].distance, edges[0].alt], ['estende', 1, ['cita']]);
  }
});

test('F2b-7: un concetto si vede solo se un articolo visibile ne parla; i legami verso un concetto nascosto spariscono', () => {
  const concepts = [concept('k1', { relates: [{ to: 'k2', type: 'analogo' }, { to: 'k3', type: 'cita' }] }), concept('k2'), concept('k3', { relates: [{ to: 'k1', type: 'cita' }] })];
  const { shown, hidden } = visibleConcepts([post('a', { concepts: ['k1'] }), post('b', { concepts: ['k1', 'k2'] })], concepts);
  assert.deepEqual(shown.map((c) => [c.id, c.relates.map((r) => r.to)]), [['k1', ['k2']], ['k2', []]]);
  assert.deepEqual(hidden, ['k3']);
  assert.deepEqual(visibleConcepts([post('a')], concepts).shown, []);
  assert.doesNotThrow(() => buildEdges([post('a', { concepts: ['k1'] }), post('b', { concepts: ['k2'] })], shown));
});

test('F2b-7: uno slug sbagliato rompe la build anche in un concetto nascosto', () => {
  assert.throws(() => visibleConcepts([], [concept('x', { relates: [{ to: 'y', type: 'cita' }] })]), /"y"/);
  assert.throws(() => visibleConcepts([post('a', { concepts: ['godel'] })], []), /godel/);
});
