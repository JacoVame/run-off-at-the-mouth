// Builds the Esplora dataset at BUILD time: graph, metrics, deterministic layout, reading order.
import Graph from 'graphology';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import { getPublishedPosts, getConcepts, LEVEL_LABEL, KIND_LABEL } from '../posts';
import { measure, type TextMeasures } from '../readability';
import { mulberry32, topoOrder, adamicAdar, type Adj } from './algo';
import { betweenness, compile, groups, pagerank } from './lab';
import { closeness as closeWords, terms } from './words';
import { buildEdges, postNode, conceptNode, type Edge } from './edges';
import { PREREQUISITE_TYPES, LAYOUT_SEED, VIEW, MIN_NODES_FOR_METRICS } from './config';

export interface MapNode {
  id: string; // 'p:<slug>' or 'c:<slug>'
  kind: 'post' | 'concept';
  slug: string;
  href: string;
  title: string; // post title or concept name
  label: string; // level (post) or kind (concept)
  minutes: number | null; // posts only
  tags: string[];
  community: number;
  pagerank: number; // normalised 0..1 (max = 1) for display
  betweenness: number; // normalised 0..1
  gulpease: number | null; // posts only
  measures: TextMeasures | null; // posts only (spec MIS)
  readOrder: number | null; // posts only
  publishedAt: number | null; // posts only: publication time (ms), e.g. for the levers' start cube
  postCount: number; // concepts: how many posts are about it
  x: number;
  y: number;
}
export type MapEdge = Edge;
export interface MapStats {
  nodes: number;
  posts: number;
  concepts: number;
  edges: number;
  authoredEdges: number;
  density: number;
  components: number;
  orphans: string[]; // node ids
  communities: number;
  meaningful: boolean;
}
export interface Suggestion {
  a: string;
  b: string;
  score: number;
}
export type WordPair = [string, string, number, string[]];
export interface MapData {
  nodes: MapNode[];
  edges: MapEdge[];
  stats: MapStats;
  /** M8: [essay, essay, closeness of the words 0..1, the words that weigh most]. */
  words: WordPair[];
  suggestions: Suggestion[]; // author-facing: pairs probably worth linking
  view: { w: number; h: number };
}

const norm = (m: Record<string, number>): Record<string, number> => {
  const max = Math.max(0, ...Object.values(m));
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, max > 0 ? v / max : 0]));
};

export async function buildMap(): Promise<MapData> {
  const posts = await getPublishedPosts();
  const concepts = await getConcepts();

  // 1. Edges (integrity checked inside): authored, concept-based, and weak tag-derived ones.
  const { edges, authoredEdges } = buildEdges(
    posts.map((p) => ({ id: p.id, tags: p.data.tags, concepts: p.data.concepts, relates: p.data.relates })),
    concepts.map((c) => ({ id: c.id, relates: c.data.relates })),
  );

  const ids = [...posts.map((p) => postNode(p.id)), ...concepts.map((c) => conceptNode(c.id))];
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const edgeKeys = new Set(edges.map((e) => key(e.a, e.b)));

  // 2. Reading order (posts only): B estende/applica A  =>  A before B. A cycle is an authoring error.
  const prereqs: [string, string][] = [];
  for (const p of posts)
    for (const r of p.data.relates)
      if ((PREREQUISITE_TYPES as readonly string[]).includes(r.type)) prereqs.push([r.to, p.id]);
  // Ties (no prerequisite between them): oldest first, then id (review F4b, E4).
  const when = new Map(posts.map((p) => [p.id, p.data.publishedAt.getTime()]));
  const topo = topoOrder(posts.map((p) => p.id), prereqs, (a, b) => when.get(a)! - when.get(b)! || (a < b ? -1 : a > b ? 1 : 0));
  if (!topo.ok) {
    throw new Error(`[ordine di lettura] ciclo di prerequisiti tra: ${topo.stuck.join(', ')}. Un articolo non può richiedere sé stesso.`);
  }
  const readOrder = new Map(topo.order.map((id, i) => [id, i + 1]));

  // 3. Metrics: the same code the browser runs for the reader's experiments (lab.ts, spec EX2a, EX2-1).
  const g = compile(ids, edges);
  const named = (v: number[]) => Object.fromEntries(ids.map((id, i) => [id, v[i]]));
  const pr = named(edges.length ? pagerank(g) : ids.map(() => 0)), bc = named(betweenness(g)), comm = named(groups(g));
  const prN = norm(pr);
  const bcN = norm(bc);

  // 4. Deterministic ForceAtlas2 layout (seeded start, fixed iterations) => same map on every build.
  const rnd = mulberry32(LAYOUT_SEED);
  const lay = new Graph({ type: 'undirected' });
  ids.forEach((id, i) => {
    const ang = (2 * Math.PI * i) / Math.max(1, ids.length);
    lay.addNode(id, { x: Math.cos(ang) + (rnd() - 0.5) * 0.1, y: Math.sin(ang) + (rnd() - 0.5) * 0.1 });
  });
  for (const e of edges) lay.addEdge(e.a, e.b, { weight: 1 / e.distance });
  if (ids.length > 1) {
    forceAtlas2.assign(lay, {
      iterations: 300,
      settings: { ...forceAtlas2.inferSettings(lay), gravity: 1, scalingRatio: 6, edgeWeightInfluence: 1, barnesHutOptimize: false },
    });
  }
  const xs = ids.map((i) => lay.getNodeAttribute(i, 'x') as number);
  const ys = ids.map((i) => lay.getNodeAttribute(i, 'y') as number);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const place = (v: number, lo: number, hi: number, size: number) =>
    hi - lo < 1e-9 ? size / 2 : VIEW.pad + ((v - lo) / (hi - lo)) * (size - 2 * VIEW.pad);
  const pos = new Map(ids.map((id, i) => [id, { x: Math.round(place(xs[i], x0, x1, VIEW.w) * 10) / 10, y: Math.round(place(ys[i], y0, y1, VIEW.h) * 10) / 10 }]));

  // community ids -> compact 0..k-1 ordered by first appearance
  const commIdx = new Map<number, number>();
  const compact = (id: string) => {
    if (!commIdx.has(comm[id])) commIdx.set(comm[id], commIdx.size);
    return commIdx.get(comm[id])!;
  };
  const aboutCount = new Map<string, number>();
  for (const e of edges) if (e.type === 'about') aboutCount.set(e.b, (aboutCount.get(e.b) ?? 0) + 1);

  const nodes: MapNode[] = [
    ...posts.map((p): MapNode => {
      const id = postNode(p.id);
      const m = measure(p.body ?? '');
      return {
        id, kind: 'post', slug: p.id, href: `/p/${p.id}/`, title: p.data.title, label: LEVEL_LABEL[p.data.level],
        minutes: m.minutes, tags: p.data.tags, community: compact(id), pagerank: prN[id], betweenness: bcN[id],
        gulpease: m.gulpease?.index ?? null, measures: m, readOrder: readOrder.get(p.id)!, publishedAt: p.data.publishedAt.getTime(), postCount: 0, ...pos.get(id)!,
      };
    }),
    ...concepts.map((c): MapNode => {
      const id = conceptNode(c.id);
      return {
        id, kind: 'concept', slug: c.id, href: `/c/${c.id}/`, title: c.data.name, label: KIND_LABEL[c.data.kind],
        minutes: null, tags: [], community: compact(id), pagerank: prN[id], betweenness: bcN[id],
        gulpease: null, measures: null, readOrder: null, publishedAt: null, postCount: aboutCount.get(id) ?? 0, ...pos.get(id)!,
      };
    }),
  ];

  // 5. Stats + author-facing link suggestions (Adamic–Adar on non-adjacent pairs).
  const adj: Adj = new Map(ids.map((i) => [i, []]));
  for (const e of edges) {
    adj.get(e.a)!.push({ to: e.b, w: e.distance });
    adj.get(e.b)!.push({ to: e.a, w: e.distance });
  }
  const seen = new Set<string>();
  let components = 0;
  for (const id of ids) {
    if (seen.has(id)) continue;
    components++;
    const st = [id];
    while (st.length) {
      const n = st.pop()!;
      if (seen.has(n)) continue;
      seen.add(n);
      st.push(...adj.get(n)!.map((x) => x.to));
    }
  }
  const n = ids.length;
  // 6. Closeness by vocabulary (M8): the closest 400 pairs, and every pair with a link written by hand.
  const written = new Set(edges.filter((e) => !e.derived).map((e) => key(e.a, e.b)));
  const words = closeWords(posts.map((p) => terms(p.body ?? ''))).sort((p, q) => q.sim - p.sim)
    .map((p): WordPair => [postNode(posts[p.i].id), postNode(posts[p.j].id), Math.round(p.sim * 1000) / 1000, p.shared])
    .filter(([a, b], i) => i < 400 || written.has(key(a, b)));

  const suggestions: Suggestion[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (edgeKeys.has(key(ids[i], ids[j]))) continue;
      const s = adamicAdar(adj, ids[i], ids[j]);
      if (s > 0) suggestions.push({ a: ids[i], b: ids[j], score: Math.round(s * 1000) / 1000 });
    }
  }
  suggestions.sort((p, q) => q.score - p.score);

  return {
    nodes,
    edges,
    stats: {
      nodes: n,
      posts: posts.length,
      concepts: concepts.length,
      edges: edges.length,
      authoredEdges,
      density: n > 1 ? Math.round(((2 * edges.length) / (n * (n - 1))) * 1000) / 1000 : 0,
      components,
      orphans: ids.filter((i) => adj.get(i)!.length === 0),
      communities: commIdx.size,
      meaningful: n >= MIN_NODES_FOR_METRICS,
    },
    words,
    suggestions: suggestions.slice(0, 5),
    view: { w: VIEW.w, h: VIEW.h },
  };
}
