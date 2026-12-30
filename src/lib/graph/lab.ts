// Esplora's experiments (spec EX2a): the measures of the map, recomputed under the reader's assumptions.
// Pure and dependency-free: the build and the browser run this same code, so the default map is one and the same (EX2-1).
// The unit tests check it against graphology and against small graphs worked out by hand (EX2-2).
import { mulberry32 } from './algo.ts';
import { RELATION_DISTANCE, TAG_DISTANCE_BASE, LAYOUT_SEED } from './config.ts';

export type Rel = keyof typeof RELATION_DISTANCE;
export type WeightKey = Rel | 'tag';
export type Weights = Record<WeightKey, number>;
/** What the distances are when nobody touches anything. */
export const DEFAULT_WEIGHTS: Weights = { ...RELATION_DISTANCE, tag: TAG_DISTANCE_BASE };
export const WEIGHT_KEYS = Object.keys(DEFAULT_WEIGHTS) as WeightKey[];
export const WEIGHT_RANGE = { min: 0.5, max: 8, step: 0.5 } as const;

export interface LabEdge { a: string; b: string; type: string; distance: number; derived: boolean; alt?: string[] }

/** The distance of a link under other weights. `alt` holds the other relations written between the same two: the closest
 *  one counts, as in the build. A tag link's stored distance is base / shared tags. `about` has no slider. */
export function reweigh(e: LabEdge, w: Weights): number {
  if (e.derived) return (w.tag * e.distance) / TAG_DISTANCE_BASE;
  return Math.min(...[e.type, ...(e.alt ?? [])].map((t) => w[t as Rel] ?? e.distance));
}

/** Compact graph: node positions 0..n-1, one list of [neighbour, distance] per node. */
export type G = [number, number][][];
export function compile(ids: string[], edges: { a: string; b: string; distance: number }[]): G {
  const at = new Map(ids.map((id, i) => [id, i])), g: G = ids.map(() => []);
  for (const { a, b, distance } of edges) {
    const i = at.get(a), j = at.get(b);
    if (i === undefined || j === undefined) continue;
    g[i].push([j, distance]); g[j].push([i, distance]);
  }
  return g;
}

/** PageRank (Brin and Page, 1998), link strength = 1 / distance. With `from`, every restart goes back to that node
 *  (personalised PageRank): the map as seen from there. `start` = a nearby answer, to get there in fewer steps. */
export function pagerank(g: G, o: { from?: number; back?: number; start?: number[] } = {}): number[] {
  const n = g.length, alpha = 1 - (o.back ?? 0.15), seat = new Float64Array(n);
  if (o.from === undefined) seat.fill(1 / n); else seat[o.from] = 1;
  // Flat lists: from, to and the share of the walk that takes each link. «Quanto è solido?» runs this 200 times.
  const loose: number[] = [], a: number[] = [], b: number[] = [], share: number[] = [];
  g.forEach((l, i) => {
    if (!l.length) loose.push(i);
    let out = 0;
    for (const e of l) out += 1 / e[1];
    for (const e of l) { a.push(i); b.push(e[0]); share.push(alpha / e[1] / out); }
  });
  const A = Int32Array.from(a), B = Int32Array.from(b), W = Float64Array.from(share);
  let x = o.start ? Float64Array.from(o.start) : seat.slice(), y = new Float64Array(n);
  for (let it = 0; it < 500; it++) {
    let still = 1 - alpha, err = 0;
    for (const i of loose) still += alpha * x[i];
    for (let i = 0; i < n; i++) y[i] = still * seat[i];
    for (let k = 0; k < A.length; k++) y[B[k]] += x[A[k]] * W[k];
    for (let i = 0; i < n; i++) err += Math.abs(y[i] - x[i]);
    [x, y] = [y, x];
    if (err < 1e-10) break;
  }
  return Array.from(x);
}

const same = (a: number, b: number) => a < Infinity && b < Infinity && Math.abs(a - b) <= 1e-9 * Math.max(1, a, b);
/** Shortest distances from `s` with how many shortest paths reach each node, for Brandes. The next node is
 *  looked for among the reached ones only: the maps are small and sparse, and a heap would not pay. */
function from(g: G, s: number) {
  const n = g.length, dist: number[] = new Array(n).fill(Infinity), sigma: number[] = new Array(n).fill(0);
  const prev: number[][] = g.map(() => []), done: boolean[] = new Array(n).fill(false), order: number[] = [];
  dist[s] = 0; sigma[s] = 1;
  const open = [s];
  for (;;) {
    if (!open.length) return { dist, sigma, prev, order };
    let k = 0;
    for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[k]]) k = i;
    const u = open[k]; open[k] = open[open.length - 1]; open.pop();
    done[u] = true; order.push(u);
    for (const [v, w] of g[u]) {
      if (done[v]) continue;
      const d = dist[u] + w;
      if (same(d, dist[v])) { sigma[v] += sigma[u]; prev[v].push(u); }
      else if (d < dist[v]) { if (dist[v] === Infinity) open.push(v); dist[v] = d; sigma[v] = sigma[u]; prev[v] = [u]; }
    }
  }
}
export const distances = (g: G): number[][] => g.map((_, s) => from(g, s).dist);

/** Betweenness (Brandes, 2001) on distances: how many shortest paths pass through each node (pairs counted once). */
export function betweenness(g: G): number[] {
  const c: number[] = g.map(() => 0);
  g.forEach((_, s) => {
    const { sigma, prev, order } = from(g, s), delta: number[] = g.map(() => 0);
    for (const w of order.reverse()) {
      for (const u of prev[w]) delta[u] += (sigma[u] / sigma[w]) * (1 + delta[w]);
      if (w !== s) c[w] += delta[w] / 2;
    }
  });
  return c;
}

/** Closeness (Wasserman and Faust, 1994): 1 / mean distance, scaled by the share of the map that can be reached. */
export function closeness(g: G): number[] {
  return distances(g).map((d) => {
    const near = d.filter((x) => x > 0 && x < Infinity), sum = near.reduce((a, b) => a + b, 0);
    return sum ? (near.length / sum) * (near.length / (g.length - 1)) : 0;
  });
}

/** Groups: Louvain modularity (Blondel et al., 2008), strength = 1 / distance. Numbered by first appearance. Some seeded
 *  visiting orders are tried and the best modularity wins, so the result does not hang on one order. */
export function groups(g: G, resolution = 1): number[] {
  const rnd = mulberry32(LAYOUT_SEED);
  const base = g.map((l) => new Map(l.map(([j, d]) => [j, 1 / d] as [number, number])));
  const m2 = base.reduce((s, l) => s + [...l.values()].reduce((a, b) => a + b, 0), 0);
  let best = g.map((_, i) => i), bestQ = -Infinity;
  if (m2) for (let run = 0; run < 8; run++) {
    let net = base, of = g.map((_, i) => i);
    for (;;) {
      const n = net.length, k = net.map((l) => [...l.values()].reduce((a, b) => a + b, 0)), com = net.map((_, i) => i), tot = [...k];
      const order = net.map((_, i) => i);
      for (let i = n - 1; run && i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      let any = false, moved = true;
      while (moved) {
        moved = false;
        for (const i of order) {
          const into = new Map<number, number>();
          for (const [j, w] of net[i]) if (j !== i) into.set(com[j], (into.get(com[j]) ?? 0) + w);
          const old = com[i]; tot[old] -= k[i];
          const gain = (c: number) => (into.get(c) ?? 0) - (resolution * tot[c] * k[i]) / m2;
          let to = old, top = gain(old);
          for (const c of into.keys()) { const q = gain(c); if (q > top + 1e-12) { top = q; to = c; } }
          tot[to] += k[i]; com[i] = to;
          if (to !== old) moved = any = true;
        }
      }
      if (!any) break;
      const names = [...new Set(com)], next = names.map(() => new Map<number, number>());
      net.forEach((l, i) => { const a = names.indexOf(com[i]); for (const [j, w] of l) { const b = names.indexOf(com[j]); next[a].set(b, (next[a].get(b) ?? 0) + w); } });
      of = of.map((c) => names.indexOf(com[c])); net = next;
    }
    const q = modularity(g, of, resolution);
    if (q > bestQ + 1e-12) { bestQ = q; best = of; }
  }
  const seen = [...new Set(best)];
  return best.map((c) => seen.indexOf(c));
}
export function modularity(g: G, of: number[], resolution = 1): number {
  const tot = new Map<number, number>(); let m2 = 0, inside = 0;
  g.forEach((l, i) => { for (const [j, d] of l) { m2 += 1 / d; tot.set(of[i], (tot.get(of[i]) ?? 0) + 1 / d); if (of[i] === of[j]) inside += 1 / d; } });
  return m2 ? inside / m2 - resolution * [...tot.values()].reduce((s, t) => s + (t / m2) ** 2, 0) : 0;
}

// ---- The experiments ------------------------------------------------------------------------------------------------
export const HEIGHTS = ['pagerank', 'ponte', 'vicinanza', 'legami', 'gulpease', 'minuti'] as const;
export type Height = (typeof HEIGHTS)[number];
export const COLOURS = ['gruppo', 'livello', 'data'] as const;
export type Colour = (typeof COLOURS)[number];
export interface LabState {
  height: Height;
  colour: Colour;
  weights: Weights;
  tags: boolean; // links from shared tags count
  from: string | null; // M3: PageRank seen from this node
  back: number; // M3: probability of going back to it at each step
  without: string | null; // M5: this node is taken away
  resolution: number; // M4: Louvain, below 1 = fewer and larger groups, above 1 = more and smaller
  until: number | null; // M7: only what was published by then (ms); null = today
  words: number; // M8: from this closeness up, two texts count as similar
  shake: number; // M6: how much each weight varies, 0 = off, 0.5 = up to half as much again (or as little)
}
export const BACK = 0.15;
export const WORDS = 0.07;
export const RESOLUTION_RANGE = { min: 0.25, max: 3, step: 0.25 } as const;
export const WORDS_RANGE = { min: 0.02, max: 0.14, step: 0.01 } as const;
export const defaults = (): LabState => ({ height: 'pagerank', colour: 'gruppo', weights: { ...DEFAULT_WEIGHTS }, tags: true, from: null, back: BACK, without: null, resolution: 1, until: null, words: WORDS, shake: 0 });
export interface LabNode { id: string; gulpease: number | null; minutes: number | null; publishedAt?: number | null }

export interface LabResult {
  edges: { a: string; b: string; type: string; distance: number; derived: boolean }[]; // those that still count
  value: Map<string, number | null>; // the chosen measure, raw
  rank: Map<string, number>; // 1 = highest; equal values share the place
  group: Map<string, number>;
  bridge: string | null;
}

/** Places from the highest down, 1 = highest; equal values (within rounding) share one; null has none. */
function places(v: (number | null)[]): (number | null)[] {
  const order = v.flatMap((x, i) => (x === null ? [] : [i])).sort((a, b) => v[b]! - v[a]!), out: (number | null)[] = v.map(() => null);
  order.forEach((i, k) => { out[i] = k && Math.abs(v[order[k - 1]]! - v[i]!) < 1e-9 ? out[order[k - 1]] : k + 1; });
  return out;
}
export function ranking(value: Map<string, number | null>): Map<string, number> {
  const ids = [...value.keys()], p = places([...value.values()]);
  return new Map(ids.flatMap((id, i) => (p[i] === null ? [] : [[id, p[i]] as [string, number]])).sort((a, b) => a[1] - b[1]));
}

/** The nodes on the map: those already published at the chosen date, without the one taken away. A concept is there as
 *  soon as something published leads to it. */
export function present<N extends LabNode>(all: N[], edges: LabEdge[], s: LabState): N[] {
  let on = new Set(all.map((n) => n.id));
  if (s.until !== null) {
    on = new Set(all.filter((n) => n.publishedAt != null && n.publishedAt <= s.until!).map((n) => n.id));
    const undated = new Set(all.filter((n) => n.publishedAt == null).map((n) => n.id));
    for (let grew = true; grew; ) {
      grew = false;
      for (const e of edges) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) if (on.has(a) && undated.has(b) && !on.has(b)) { on.add(b); grew = true; }
    }
  }
  return all.filter((n) => on.has(n.id) && n.id !== s.without);
}
const usable = (edges: LabEdge[], s: LabState, on: Set<string>) => edges.filter((e) => (s.tags || !e.derived) && on.has(e.a) && on.has(e.b));
const linksOf = (edges: LabEdge[], s: LabState, on: Set<string>, w = s.weights) =>
  usable(edges, s, on).map((e) => ({ a: e.a, b: e.b, type: e.type, derived: e.derived, distance: reweigh(e, w) }));

function measureBy(s: LabState, nodes: LabNode[], g: G, start?: number[]): (number | null)[] {
  switch (s.height) {
    case 'pagerank': { const i = nodes.findIndex((n) => n.id === s.from); return pagerank(g, i < 0 ? { start } : { from: i, back: s.back, start }); }
    case 'ponte': return betweenness(g);
    case 'vicinanza': return closeness(g);
    case 'legami': return g.map((l) => l.length);
    case 'gulpease': return nodes.map((n) => n.gulpease);
    case 'minuti': return nodes.map((n) => n.minutes);
  }
}

/** The chosen measure alone, without groups and bridge: what a comparison needs. */
export function valuesOf(all: LabNode[], edges: LabEdge[], s: LabState): Map<string, number | null> {
  const nodes = present(all, edges, s), ids = nodes.map((n) => n.id), v = measureBy(s, nodes, compile(ids, linksOf(edges, s, new Set(ids))));
  return new Map(ids.map((id, i) => [id, v[i]]));
}

export function compute(all: LabNode[], edges: LabEdge[], s: LabState): LabResult {
  const nodes = present(all, edges, s), ids = nodes.map((n) => n.id), kept = linksOf(edges, s, new Set(ids)), g = compile(ids, kept);
  const val = measureBy(s, nodes, g), grp = groups(g, s.resolution), bt = s.height === 'ponte' ? (val as number[]) : betweenness(g);
  const value = new Map(ids.map((id, i) => [id, val[i]])), top = bt.indexOf(Math.max(0, ...bt));
  return { edges: kept, value, rank: ranking(value), group: new Map(ids.map((id, i) => [id, grp[i]])), bridge: bt[top] > 0 ? ids[top] : null };
}

/** M5: what taking `s.without` away does to the others. */
export interface Loss { pieces: string[][]; pairs: number; longer: { a: string; b: string; before: number; after: number }[]; cut: number }
export function loss(all: LabNode[], edges: LabEdge[], s: LabState): Loss {
  const ids = present(all, edges, { ...s, without: null }).map((n) => n.id), rest = ids.filter((id) => id !== s.without);
  const before = distances(compile(ids, linksOf(edges, s, new Set(ids)))), after = distances(compile(rest, linksOf(edges, s, new Set(rest))));
  const longer: Loss['longer'] = []; let pairs = 0, cut = 0;
  rest.forEach((a, i) => rest.forEach((b, j) => {
    if (j <= i) return;
    const x = before[ids.indexOf(a)][ids.indexOf(b)], y = after[i][j];
    if (x === Infinity) return;
    pairs++;
    if (y === Infinity) cut++; else if (!same(x, y)) longer.push({ a, b, before: x, after: y });
  }));
  longer.sort((p, q) => q.after - q.before - (p.after - p.before));
  const pieces: string[][] = [], seen = new Set<number>();
  rest.forEach((_, i) => { if (seen.has(i)) return; const p = after[i].flatMap((d, j) => (d < Infinity ? [j] : [])); p.forEach((j) => seen.add(j)); pieces.push(p.map((j) => rest[j])); });
  return { pieces: pieces.sort((a, b) => b.length - a.length), pairs, longer, cut };
}

/** M6: the ranking again under `runs` random sets of weights, each weight between w / (1 + shake) and w * (1 + shake).
 *  Same seed every time: the same question gets the same answer. */
export const RUNS = 200;
export interface Hold { same: number; min: number; max: number } // share of runs on today's place; best and worst place
export function solidity(all: LabNode[], edges: LabEdge[], s: LabState, runs = RUNS): Map<string, Hold> {
  const nodes = present(all, edges, s), ids = nodes.map((n) => n.id), rnd = mulberry32(LAYOUT_SEED);
  // Only the distances change from one run to the next: the lists are built once and refilled.
  const on = new Set(ids), src = usable(edges, s, on), g = compile(ids, linksOf(edges, s, on));
  const at = new Map(ids.map((id, i) => [id, i])), next = ids.map(() => 0), cells = src.map((e) => [e.a, e.b].map((id) => { const i = at.get(id)!; return g[i][next[i]++]; }));
  const today = measureBy(s, nodes, g), start = s.height === 'pagerank' ? (today as number[]) : undefined;
  const base = places(today), hold = base.map((r): Hold | null => (r === null ? null : { same: 0, min: r, max: r }));
  for (let k = 0; k < runs; k++) {
    const w = { ...s.weights };
    for (const key of WEIGHT_KEYS) w[key] *= (1 + s.shake) ** (2 * rnd() - 1);
    src.forEach((e, i) => { const d = reweigh(e, w); for (const c of cells[i]) c[1] = d; });
    places(measureBy(s, nodes, g, start)).forEach((r, i) => { const h = hold[i]; if (!h || r === null) return; if (r === base[i]) h.same += 1 / runs; h.min = Math.min(h.min, r); h.max = Math.max(h.max, r); });
  }
  return new Map(ids.flatMap((id, i) => (hold[i] ? [[id, hold[i]] as [string, Hold]] : [])));
}

/** Only what differs from the defaults goes in the address, so a view can be shared and the plain page keeps a plain URL. */
export function toQuery(s: LabState): string {
  const d = defaults(), q: string[] = [];
  if (s.height !== d.height) q.push('altezza=' + s.height);
  if (s.colour !== d.colour) q.push('colore=' + s.colour);
  for (const k of WEIGHT_KEYS) if (s.weights[k] !== d.weights[k]) q.push(`${k}=${s.weights[k]}`);
  if (!s.tags) q.push('senza-tag=1');
  if (s.from) q.push('da=' + encodeURIComponent(s.from.slice(2)), 'ritorno=' + s.back);
  if (s.without) q.push('senza=' + encodeURIComponent(s.without.slice(2)));
  if (s.resolution !== d.resolution) q.push('gruppi=' + s.resolution);
  if (s.until !== null) q.push('al=' + new Date(s.until).toISOString().slice(0, 10));
  if (s.words !== d.words) q.push('parole=' + s.words);
  if (s.shake) q.push('scossa=' + s.shake);
  return q.join('&');
}
/** Reads an address back. Anything unknown or out of range is ignored: a link can be old, or written by hand. */
/** Not yet published at the chosen date (M7). */
export const isLate = (s: LabState, n?: LabNode) => s.until !== null && n?.publishedAt != null && n.publishedAt > s.until;
/** An essay not yet out can be neither the starting point nor the one taken away. */
export function dropLate(s: LabState, nodes: LabNode[]): void {
  const late = (id: string | null) => isLate(s, nodes.find((n) => n.id === id));
  if (late(s.without)) s.without = null;
  if (late(s.from)) { s.from = null; s.back = BACK; }
}

export function fromQuery(search: string, nodes: LabNode[]): LabState {
  const ids = nodes.map((n) => n.id), s = defaults(), q = new URLSearchParams(search);
  const num = (k: string, lo: number, hi: number, or: number) => { const v = q.get(k), n = Number(v); return v !== null && v !== '' && n >= lo && n <= hi ? n : or; };
  const node = (k: string) => ids.find((id) => id.startsWith('p:') && id.slice(2) === q.get(k)) ?? null;
  s.height = HEIGHTS.find((h) => h === q.get('altezza')) ?? s.height;
  s.colour = COLOURS.find((c) => c === q.get('colore')) ?? s.colour;
  for (const k of WEIGHT_KEYS) s.weights[k] = num(k, WEIGHT_RANGE.min, WEIGHT_RANGE.max, s.weights[k]);
  s.tags = q.get('senza-tag') !== '1';
  s.without = node('senza');
  s.from = node('da');
  if (s.from === s.without) s.from = null;
  if (s.from) { s.back = num('ritorno', 0.05, 0.6, s.back); s.height = 'pagerank'; }
  s.shake = num('scossa', 0, 1, 0);
  s.resolution = num('gruppi', RESOLUTION_RANGE.min, RESOLUTION_RANGE.max, 1);
  s.words = num('parole', WORDS_RANGE.min, WORDS_RANGE.max, WORDS);
  // A day: the last publication by its end. Before the first essay, or from the last one on, it means nothing: today.
  const day = Date.parse((q.get('al') ?? '') + 'T23:59:59.999Z'), dates = nodes.flatMap((n) => (n.publishedAt != null ? [n.publishedAt] : [])), by = dates.filter((t) => t <= day);
  if (by.length && by.length < dates.length) s.until = Math.max(...by);
  dropLate(s, nodes);
  return s;
}
