// Esplora, the paths (spec RV31D): the tree of the shortest paths from one cube, and the three things «longest» can mean.
// Pure and dependency-free, so `node --test` runs it and the browser computes it again under the reader's weights.
import { dijkstra, pathTo, type Adj } from './algo.ts';

/** Two sums of distances that differ only by rounding are the same length. */
const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

export interface Tree {
  root: string;
  dist: Map<string, number>;
  /** The node before each one on its way from the root: these links ARE the tree. */
  prev: Map<string, string>;
  /** Every node that can be reached, without the root, from the nearest to the farthest; ties by id. */
  order: string[];
}
export function treeFrom(adj: Adj, root: string): Tree {
  const { dist, prev } = dijkstra(adj, root);
  const order = [...dist.keys()].filter((id) => id !== root).sort((a, b) => (same(dist.get(a)!, dist.get(b)!) ? (a < b ? -1 : 1) : dist.get(a)! - dist.get(b)!));
  return { root, dist, prev, order };
}
/** The tree's branches, [parent, child], one per reached node. */
export const branches = (t: Tree): [string, string][] => t.order.map((id) => [t.prev.get(id)!, id]);
/** The shortest path from the root to `id`; empty if it cannot be reached. */
export const wayTo = (t: Tree, id: string): string[] => pathTo(t, t.root, id) ?? [];
/** How close a node is to the root: 1 = the root, 0 = the farthest one reached, null = not reached. */
export function nearness(t: Tree, id: string): number | null {
  const d = t.dist.get(id);
  if (d === undefined) return null;
  const max = t.order.length ? t.dist.get(t.order[t.order.length - 1])! : 0;
  return max ? 1 - d / max : 1;
}

/** «Longest», first meaning: the nodes farthest from the root (more than one if they tie). */
export function farthest(t: Tree): { dist: number; to: string[] } {
  if (!t.order.length) return { dist: 0, to: [] };
  const dist = t.dist.get(t.order[t.order.length - 1])!;
  return { dist, to: t.order.filter((id) => same(t.dist.get(id)!, dist)) };
}

/** «Longest», second meaning: the two nodes farthest from each other among those that a path joins (all the ties). */
export function farthestPairs(adj: Adj): { dist: number; pairs: [string, string][] } {
  let dist = 0, pairs: [string, string][] = [];
  for (const a of adj.keys()) for (const [b, d] of dijkstra(adj, a).dist) {
    if (a >= b) continue;
    if (pairs.length && same(d, dist)) pairs.push([a, b]);
    else if (d > dist) { dist = d; pairs = [[a, b]]; }
  }
  return { dist, pairs: pairs.sort((p, q) => (p.join('|') < q.join('|') ? -1 : 1)) };
}

/** Linked nodes the exact search accepts: 2^18 x 18 values are 19 MB, and each node more doubles them. */
export const WALK_LIMIT = 18;
/**
 * «Longest», third meaning: the longest walk that never passes twice through a node, by distance. NP-hard in general;
 * exact here by dynamic programming over the subsets (Held and Karp's scheme): best[set][v] = the longest walk that
 * visits exactly `set` and ends in v. Null when a connected piece has more than `limit` nodes: the page says so.
 */
export function longestWalk(adj: Adj, limit = WALK_LIMIT): { path: string[]; dist: number } | null {
  const seen = new Set<string>(), pieces: string[][] = [];
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    const piece = [s]; seen.add(s);
    for (let i = 0; i < piece.length; i++) for (const { to } of adj.get(piece[i])!) if (!seen.has(to)) { seen.add(to); piece.push(to); }
    if (piece.length > limit) return null;
    pieces.push(piece);
  }
  let out: { path: string[]; dist: number } = { path: [], dist: 0 };
  for (const ids of pieces) {
    const n = ids.length;
    if (n < 2) continue;
    const at = new Map(ids.map((id, i) => [id, i])), nb = ids.map((id) => adj.get(id)!.map(({ to, w }) => [at.get(to)!, w] as const));
    const best = new Float32Array((1 << n) * n).fill(-1);
    for (let v = 0; v < n; v++) best[(1 << v) * n + v] = 0;
    let top = -1, end = 0;
    for (let set = 1; set < 1 << n; set++) for (let v = 0; v < n; v++) {
      const d = best[set * n + v];
      if (d < 0) continue;
      if (d > top) { top = d; end = set * n + v; }
      for (const [u, w] of nb[v]) {
        if (set & (1 << u)) continue;
        const k = (set | (1 << u)) * n + u;
        if (d + w > best[k]) best[k] = d + w;
      }
    }
    // Backwards: the node before v is one whose value plus the link gives v's (compared after the same rounding).
    let set = Math.floor(end / n), v = end % n, dist = 0;
    const path = [ids[v]];
    while (set !== 1 << v) {
      const rest = set & ~(1 << v), [u, w] = nb[v].find(([u, w]) => rest & (1 << u) && best[rest * n + u] >= 0 && Math.fround(best[rest * n + u] + w) === best[set * n + v])!;
      path.push(ids[u]); dist += w; set = rest; v = u;
    }
    if (dist > out.dist) out = { path, dist };
  }
  return out;
}
