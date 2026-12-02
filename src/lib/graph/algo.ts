// Pure graph algorithms (no dependencies, no Astro). Shared by the build and by the browser (Esplora page).
// Keep erasable TypeScript only, so `node --test` can run the tests directly.

/** Weighted neighbour: `w` is a conceptual DISTANCE (> 0): the smaller, the closer. */
export interface Neighbour {
  to: string;
  w: number;
}
export type Adj = Map<string, Neighbour[]>;

// ---------------------------------------------------------------------------------------------
// Dijkstra (1959) with a binary min-heap. O((n + m) log n).
// ---------------------------------------------------------------------------------------------
class MinHeap {
  private a: { k: number; v: string }[] = [];
  get size() {
    return this.a.length;
  }
  push(k: number, v: string) {
    const a = this.a;
    a.push({ k, v });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].k <= a[i].k) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): { k: number; v: string } | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].k < a[m].k) m = l;
        if (r < a.length && a[r].k < a[m].k) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

export interface ShortestPaths {
  dist: Map<string, number>;
  prev: Map<string, string>;
}

/** Single-source shortest paths. Stops early when `dst` is settled. */
export function dijkstra(adj: Adj, src: string, dst?: string): ShortestPaths {
  const dist = new Map<string, number>([[src, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  const heap = new MinHeap();
  heap.push(0, src);
  for (let item = heap.pop(); item; item = heap.pop()) {
    const u = item.v;
    if (done.has(u)) continue;
    done.add(u);
    if (u === dst) break;
    for (const { to, w } of adj.get(u) ?? []) {
      const nd = item.k + w;
      if (nd < (dist.get(to) ?? Infinity)) {
        dist.set(to, nd);
        prev.set(to, u);
        heap.push(nd, to);
      }
    }
  }
  return { dist, prev };
}

/** Reconstruct the path src -> dst, or null if unreachable. */
export function pathTo(sp: ShortestPaths, src: string, dst: string): string[] | null {
  if (!sp.dist.has(dst)) return null;
  const path = [dst];
  while (path[path.length - 1] !== src) {
    const p = sp.prev.get(path[path.length - 1]);
    if (p === undefined) return null;
    path.push(p);
  }
  return path.reverse();
}

// ---------------------------------------------------------------------------------------------
// Spreading activation (Collins & Loftus, 1975) with the "fan effect" (Anderson, ACT-R):
// a node passes on a fraction `decay` of its activation, split among its neighbours in proportion
// to link strength (1 / distance). The more links a node has, the less each link receives.
// ---------------------------------------------------------------------------------------------
export interface SpreadOptions {
  decay?: number; // fraction passed on at each step (default 0.6)
  steps?: number; // number of propagation steps (default 3)
  threshold?: number; // nodes below this activation stop propagating (default 0.02)
}
export const SPREAD_DEFAULTS = { decay: 0.6, steps: 3, threshold: 0.02 } as const;

/** Total activation per node (sources start at 1 and count at step 0). */
export function spreadActivation(adj: Adj, sources: string[], opts: SpreadOptions = {}): Map<string, number> {
  const decay = opts.decay ?? SPREAD_DEFAULTS.decay;
  const steps = opts.steps ?? SPREAD_DEFAULTS.steps;
  const threshold = opts.threshold ?? SPREAD_DEFAULTS.threshold;

  const total = new Map<string, number>();
  let frontier = new Map<string, number>();
  for (const s of sources) {
    frontier.set(s, 1);
    total.set(s, 1);
  }
  for (let t = 0; t < steps; t++) {
    const next = new Map<string, number>();
    for (const [u, a] of frontier) {
      if (a < threshold) continue;
      const nbrs = adj.get(u) ?? [];
      const sum = nbrs.reduce((s, n) => s + 1 / n.w, 0);
      if (!sum) continue;
      for (const { to, w } of nbrs) {
        const give = a * decay * (1 / w / sum);
        next.set(to, (next.get(to) ?? 0) + give);
      }
    }
    for (const [v, a] of next) total.set(v, (total.get(v) ?? 0) + a);
    frontier = next;
  }
  return total;
}

// ---------------------------------------------------------------------------------------------
// Topological order (Kahn, 1962). `prereqs` are pairs [prerequisite, dependent].
// Deterministic: among available nodes, `before` decides (default: smallest id first).
// ---------------------------------------------------------------------------------------------
export type TopoResult = { ok: true; order: string[] } | { ok: false; stuck: string[] };

export function topoOrder(
  nodes: string[],
  prereqs: [string, string][],
  before: (a: string, b: string) => number = (a, b) => (a < b ? -1 : a > b ? 1 : 0),
): TopoResult {
  const indeg = new Map<string, number>(nodes.map((n) => [n, 0]));
  const out = new Map<string, string[]>(nodes.map((n) => [n, []]));
  for (const [a, b] of prereqs) {
    out.get(a)!.push(b);
    indeg.set(b, indeg.get(b)! + 1);
  }
  const ready = nodes.filter((n) => indeg.get(n) === 0).sort(before);
  const order: string[] = [];
  while (ready.length) {
    const n = ready.shift()!;
    order.push(n);
    for (const m of out.get(n)!) {
      indeg.set(m, indeg.get(m)! - 1);
      if (indeg.get(m) === 0) {
        ready.push(m);
        ready.sort(before);
      }
    }
  }
  if (order.length === nodes.length) return { ok: true, order };
  return { ok: false, stuck: nodes.filter((n) => !order.includes(n)).sort() };
}

/** All transitive prerequisites of `node`, following [prerequisite, dependent] pairs backwards. */
export function transitivePrereqs(prereqs: [string, string][], node: string): Set<string> {
  const parents = new Map<string, string[]>();
  for (const [a, b] of prereqs) parents.set(b, [...(parents.get(b) ?? []), a]);
  const seen = new Set<string>();
  const stack = [...(parents.get(node) ?? [])];
  while (stack.length) {
    const n = stack.pop()!;
    if (seen.has(n)) continue;
    seen.add(n);
    stack.push(...(parents.get(n) ?? []));
  }
  return seen;
}

// ---------------------------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------------------------
/** Deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Adamic–Adar link-prediction score for a non-adjacent pair: sum over common neighbours of 1/ln(degree). */
export function adamicAdar(adj: Adj, a: string, b: string): number {
  const nb = new Set((adj.get(b) ?? []).map((n) => n.to));
  let s = 0;
  for (const { to } of adj.get(a) ?? []) {
    if (!nb.has(to)) continue;
    const deg = (adj.get(to) ?? []).length;
    if (deg > 1) s += 1 / Math.log(deg);
  }
  return s;
}
