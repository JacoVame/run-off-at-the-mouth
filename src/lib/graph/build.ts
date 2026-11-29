// Builds the Esplora dataset at BUILD time: graph, metrics, deterministic layout, reading order.
import Graph from 'graphology';
import pagerank from 'graphology-metrics/centrality/pagerank.js';
import betweenness from 'graphology-metrics/centrality/betweenness.js';
import louvain from 'graphology-communities-louvain';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import { getPublishedPosts, readingMinutes, LEVEL_LABEL } from '../posts';
import { gulpease } from '../readability';
import { mulberry32, topoOrder, adamicAdar, type Adj } from './algo';
import {
  RELATION_DISTANCE,
  TAG_DISTANCE_BASE,
  PREREQUISITE_TYPES,
  LAYOUT_SEED,
  VIEW,
  MIN_NODES_FOR_METRICS,
} from './config';

export interface MapNode {
  id: string;
  title: string;
  level: string;
  minutes: number;
  tags: string[];
  community: number;
  pagerank: number; // normalised 0..1 (max = 1) for display
  betweenness: number; // normalised 0..1
  gulpease: number | null;
  x: number;
  y: number;
  readOrder: number; // 1-based position in the suggested reading order
}
export interface MapEdge {
  a: string;
  b: string;
  type: string; // relation type, or 'tag' for derived edges
  distance: number;
  derived: boolean;
  note?: string;
  directed: boolean; // a -> b has meaning (a relates to b)
}
export interface MapStats {
  nodes: number;
  edges: number;
  authoredEdges: number;
  density: number;
  components: number;
  orphans: string[];
  communities: number;
  meaningful: boolean;
}
export interface Suggestion {
  a: string;
  b: string;
  score: number;
}
export interface MapData {
  nodes: MapNode[];
  edges: MapEdge[];
  stats: MapStats;
  suggestions: Suggestion[]; // author-facing: pairs probably worth linking
  view: { w: number; h: number };
}

const norm = (m: Record<string, number>): Record<string, number> => {
  const max = Math.max(0, ...Object.values(m));
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, max > 0 ? v / max : 0]));
};

export async function buildMap(): Promise<MapData> {
  const posts = await getPublishedPosts();
  const ids = posts.map((p) => p.id);

  // 1. Edges: authored first, derived (shared tags) only where no authored edge exists.
  const edgeMap = new Map<string, MapEdge>();
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const p of posts) {
    for (const r of p.data.relates) {
      const k = key(p.id, r.to);
      const d = RELATION_DISTANCE[r.type];
      const prev = edgeMap.get(k);
      if (!prev || d < prev.distance) {
        edgeMap.set(k, { a: p.id, b: r.to, type: r.type, distance: d, derived: false, note: r.note, directed: true });
      }
    }
  }
  const authoredEdges = edgeMap.size;
  for (let i = 0; i < posts.length; i++) {
    for (let j = i + 1; j < posts.length; j++) {
      const shared = posts[i].data.tags.filter((t) => posts[j].data.tags.includes(t)).length;
      const k = key(posts[i].id, posts[j].id);
      if (shared > 0 && !edgeMap.has(k)) {
        edgeMap.set(k, {
          a: posts[i].id,
          b: posts[j].id,
          type: 'tag',
          distance: TAG_DISTANCE_BASE / shared,
          derived: true,
          directed: false,
        });
      }
    }
  }
  const edges = [...edgeMap.values()];

  // 2. Reading order: prerequisite edges (B estende/applica A  =>  A before B). A cycle is an authoring error.
  const prereqs: [string, string][] = [];
  for (const p of posts) {
    for (const r of p.data.relates) {
      if ((PREREQUISITE_TYPES as readonly string[]).includes(r.type)) prereqs.push([r.to, p.id]);
    }
  }
  const topo = topoOrder(ids, prereqs);
  if (!topo.ok) {
    throw new Error(`[ordine di lettura] ciclo di prerequisiti tra: ${topo.stuck.join(', ')}. Un articolo non può richiedere sé stesso.`);
  }
  const readOrder = new Map(topo.order.map((id, i) => [id, i + 1]));

  // 3. Graph + metrics. Strength = 1/distance (PageRank, Louvain, layout); distance for betweenness.
  const strength = new Graph({ type: 'undirected' });
  const dist = new Graph({ type: 'undirected' });
  for (const id of ids) {
    strength.addNode(id);
    dist.addNode(id);
  }
  for (const e of edges) {
    strength.addEdge(e.a, e.b, { weight: 1 / e.distance });
    dist.addEdge(e.a, e.b, { weight: e.distance });
  }

  const hasEdges = edges.length > 0;
  const pr = hasEdges ? pagerank(strength, { getEdgeWeight: 'weight' }) : Object.fromEntries(ids.map((i) => [i, 0]));
  const bc = hasEdges ? betweenness(dist, { getEdgeWeight: 'weight' }) : Object.fromEntries(ids.map((i) => [i, 0]));
  const comm: Record<string, number> = hasEdges
    ? louvain(strength, { getEdgeWeight: 'weight', rng: mulberry32(LAYOUT_SEED) })
    : Object.fromEntries(ids.map((id, i) => [id, i]));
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

  // community ids -> compact 0..k-1 ordered by first appearance
  const commIdx = new Map<number, number>();
  const nodes: MapNode[] = posts.map((p, i) => {
    if (!commIdx.has(comm[p.id])) commIdx.set(comm[p.id], commIdx.size);
    const g = gulpease(p.body ?? '');
    return {
      id: p.id,
      title: p.data.title,
      level: LEVEL_LABEL[p.data.level],
      minutes: readingMinutes(p),
      tags: p.data.tags,
      community: commIdx.get(comm[p.id])!,
      pagerank: prN[p.id],
      betweenness: bcN[p.id],
      gulpease: g ? g.index : null,
      x: Math.round(place(xs[i], x0, x1, VIEW.w) * 10) / 10,
      y: Math.round(place(ys[i], y0, y1, VIEW.h) * 10) / 10,
      readOrder: readOrder.get(p.id)!,
    };
  });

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
  const suggestions: Suggestion[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (edgeMap.has(key(ids[i], ids[j]))) continue;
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
      edges: edges.length,
      authoredEdges,
      density: n > 1 ? Math.round(((2 * edges.length) / (n * (n - 1))) * 1000) / 1000 : 0,
      components,
      orphans: ids.filter((i) => adj.get(i)!.length === 0),
      communities: commIdx.size,
      meaningful: n >= MIN_NODES_FOR_METRICS,
    },
    suggestions: suggestions.slice(0, 5),
    view: { w: VIEW.w, h: VIEW.h },
  };
}
