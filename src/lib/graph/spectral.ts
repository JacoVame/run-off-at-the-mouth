// Esplora's «Matrice» (spec RV31E): the map as a matrix, its closure, cycles, eigenvalues and singular values.
// Pure and dependency-free. Meant for maps of up to a few hundred cubes: every method here is dense.
// `tests/spectral.test.ts` checks it against graphs with a known spectrum, against brute force, and against NumPy.

/** Rows first: `m[i][j]` is the link from i to j. */
export type Matrix = number[][];
export interface MatrixEdge { a: string; b: string; distance: number; derived?: boolean }

/** Strengths, 1 / distance. Undirected: every link, both ways (symmetric). Directed: only the links written by hand,
 *  a -> b as stored (RV31E-D1, D6). Links to unknown cubes are left out; between the same two the closest one counts. */
export function adjacency(ids: string[], edges: MatrixEdge[], directed = false): Matrix {
  const at = new Map(ids.map((id, i) => [id, i])), m: Matrix = ids.map(() => new Array(ids.length).fill(0));
  for (const e of edges) {
    const i = at.get(e.a), j = at.get(e.b);
    if (i === undefined || j === undefined || i === j || (directed && e.derived)) continue;
    m[i][j] = Math.max(m[i][j], 1 / e.distance);
    if (!directed) m[j][i] = m[i][j];
  }
  return m;
}

/** D^-1/2 · A · D^-1/2 of a symmetric matrix (RV31E-D2): eigenvalues between -1 and 1. An isolated cube keeps a row of
 *  zeros, so it adds an eigenvalue 0, NOT a 1: the 1s count the pieces that hold at least one link. */
export function normalize(a: Matrix): Matrix {
  const s = a.map((r) => { const d = r.reduce((x, y) => x + y, 0); return d > 0 ? 1 / Math.sqrt(d) : 0; });
  return a.map((r, i) => r.map((x, j) => s[i] * x * s[j]));
}

const EPS = 2 ** -52, SWEEPS = 60;
/** Frobenius norm. */
const size = (m: Matrix) => Math.sqrt(m.reduce((s, r) => r.reduce((t, x) => t + x * x, s), 0));
/** A vector is defined up to its sign: -1 when the largest component (the first one, on a tie) is negative. */
function signOf(v: number[]): number {
  const top = v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return v.find((x) => Math.abs(x) >= top * (1 - 1e-9))! < 0 ? -1 : 1;
}
/** The rotation (cosine, sine) that brings to zero the product `g` of two directions with squared sizes `p` and `q`. */
function turn(p: number, q: number, g: number): [number, number] {
  const z = (q - p) / (2 * g), t = (z < 0 ? -1 : 1) / (Math.abs(z) + Math.hypot(1, z)), c = 1 / Math.hypot(1, t);
  return [c, c * t];
}
function rotate(x: number[], y: number[], c: number, s: number) {
  for (let k = 0; k < x.length; k++) { const a = x[k], b = y[k]; x[k] = c * a - s * b; y[k] = s * a + c * b; }
}

export interface Eigen {
  /** Largest first. */
  values: number[];
  /** `vectors[k]` goes with `values[k]`: one number per cube, length 1. */
  vectors: number[][];
}
/** Eigenvalues and eigenvectors of a symmetric matrix, by cyclic Jacobi rotations. */
export function eigen(input: Matrix): Eigen {
  const n = input.length, a = input.map((r) => r.slice()), tiny = EPS * size(a);
  // Written so that NaN fails too.
  if (!input.every((r, i) => r.length === n && r.every((x, j) => Math.abs(x - input[j][i]) <= 4 * tiny))) throw new Error('eigen: not a finite symmetric matrix');
  const v = a.map((_, i) => a.map((_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0, busy = n > 1; busy; sweep++) {
    if (sweep === SWEEPS) throw new Error('eigen: no convergence');
    busy = false;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) <= tiny) continue;
      busy = true;
      const [c, s] = turn(a[p][p], a[q][q], a[p][q]);
      rotate(a[p], a[q], c, s); // rows p and q
      for (const r of a) { const x = r[p], y = r[q]; r[p] = c * x - s * y; r[q] = s * x + c * y; } // columns p and q
      a[p][q] = a[q][p] = 0;
      rotate(v[p], v[q], c, s);
    }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => { const s = signOf(v[i]); return v[i].map((x) => x * s); }) };
}

/** For each value of a sorted list, whether it equals a neighbour. Equal eigenvalues have no vector of their own: any
 *  rotation of theirs is as good, so the page must not show one as if it meant something. Same for singular values. */
export function repeated(values: number[], eps = 1e-9): boolean[] {
  const near = eps * Math.max(...values.map(Math.abs), 0), same = (i: number, j: number) => j >= 0 && j < values.length && Math.abs(values[i] - values[j]) <= near;
  return values.map((_, i) => same(i, i - 1) || same(i, i + 1));
}

export interface Svd {
  /** Largest first, one per row or column (the fewer); exactly 0 past the rank. */
  values: number[];
  rank: number;
  /** One per non-zero singular value. `left[k]` weighs the rows (who calls), `right[k]` the columns (who is called). */
  left: number[][];
  right: number[][];
}
/** Singular value decomposition by one-sided Jacobi: turn the columns until they are all at right angles. */
export function svd(m: Matrix): Svd {
  const rows = m.length, cols = rows ? m[0].length : 0, norm = size(m), none = (Math.max(rows, cols) * EPS * norm) ** 2;
  if (!Number.isFinite(norm)) throw new Error('svd: not a finite matrix');
  const u = Array.from({ length: cols }, (_, j) => m.map((r) => r[j])), v = u.map((_, i) => u.map((_, j) => (i === j ? 1 : 0)));
  const dot = (x: number[], y: number[]) => { let s = 0; for (let k = 0; k < x.length; k++) s += x[k] * y[k]; return s; };
  for (let sweep = 0, busy = cols > 1; busy; sweep++) {
    if (sweep === SWEEPS) throw new Error('svd: no convergence');
    busy = false;
    for (let p = 0; p < cols - 1; p++) for (let q = p + 1; q < cols; q++) {
      const x = dot(u[p], u[p]), y = dot(u[q], u[q]);
      if (x <= none || y <= none) continue; // an empty column is at right angles with everything
      const g = dot(u[p], u[q]);
      if (Math.abs(g) <= rows * EPS * Math.sqrt(x * y)) continue;
      busy = true;
      const [c, s] = turn(x, y, g);
      rotate(u[p], u[q], c, s); rotate(v[p], v[q], c, s);
    }
  }
  const found = u.map((c, j) => ({ j, s2: dot(c, c) })).filter((x) => x.s2 > none).sort((x, y) => y.s2 - x.s2);
  const values: number[] = new Array(Math.min(rows, cols)).fill(0), left: number[][] = [], right: number[][] = [];
  found.forEach(({ j, s2 }, k) => {
    values[k] = Math.sqrt(s2);
    const sign = signOf(u[j]);
    left.push(u[j].map((x) => (x * sign) / values[k])); right.push(v[j].map((x) => x * sign));
  });
  return { values, rank: found.length, left, right };
}

/** Transitive closure (Warshall, 1962): `c[i][j]` says whether j can be reached from i by following links.
 *  `c[i][i]` is true only when a way out of i comes back to it. */
export function closure(m: Matrix): boolean[][] {
  const c = m.map((r) => r.map((x) => x > 0));
  c.forEach((through, k) => {
    for (const r of c) if (r[k]) for (let j = 0; j < r.length; j++) if (through[j]) r[j] = true;
  });
  return c;
}

const lists = (m: Matrix) => m.map((r) => r.flatMap((x, j) => (x > 0 ? [j] : [])));
/** Connected pieces of a symmetric matrix; an isolated cube is a piece. */
export function pieces(a: Matrix): number {
  const g = lists(a), seen = new Set<number>();
  let n = 0;
  g.forEach((_, s) => {
    if (seen.has(s)) return;
    n++; seen.add(s);
    for (const todo = [s]; todo.length;) for (const v of g[todo.pop()!]) if (!seen.has(v)) { seen.add(v); todo.push(v); }
  });
  return n;
}
/** Independent cycles of a symmetric matrix: links − cubes + pieces. */
export const independentCycles = (a: Matrix): number => lists(a).reduce((s, l) => s + l.length, 0) / 2 - a.length + pieces(a);
/** Triangles of a symmetric matrix: three cubes, all linked. */
export function triangles(a: Matrix): number {
  let t = 0;
  lists(a).forEach((l, i) => l.forEach((j) => { if (j > i) for (const k of l) if (k > j && a[j][k] > 0) t++; }));
  return t;
}

export interface CycleCount {
  count: number;
  /** False when the limit of steps came first: the page must then say «almeno». */
  exact: boolean;
}
/** Default limit of `simpleCycles`: the map of 2026-12-31 takes 264,088. The number of cycles can grow exponentially with the links (RV31E-D5). */
export const CYCLE_STEPS = 500_000;
/** Cycles that pass through no cube twice, by Johnson's algorithm, as described in arXiv:2301.01068, section 3.4. Directed: along the arrows, a <-> b is a cycle
 *  of two. Undirected (symmetric matrix): three cubes or more, each cycle counted once and not once per way round.
 *  A step is one link looked at. */
export function simpleCycles(m: Matrix, directed: boolean, limit = CYCLE_STEPS): CycleCount {
  const g = lists(m), n = g.length, back: number[][] = g.map(() => []);
  g.forEach((l, i) => l.forEach((j) => back[j].push(i)));
  let count = 0, steps = 0, over = false;
  /** Cubes from `s` on (in order) that `s` reaches through `links` without touching an earlier one. */
  const reach = (links: number[][], s: number) => {
    const seen = new Set([s]);
    for (const todo = [s]; todo.length;) for (const v of links[todo.pop()!]) if (v > s && !seen.has(v)) { seen.add(v); todo.push(v); }
    return seen;
  };
  // Every cycle is found from its first cube, inside the piece where all go and come back.
  for (let s = 0; s < n && !over; s++) {
    const back1 = reach(back, s), inside = new Set([...reach(g, s)].filter((v) => back1.has(v)));
    const next = g.map((l, i) => (inside.has(i) ? l.filter((v) => inside.has(v)) : []));
    // Johnson's idea: a cube that led nowhere stays blocked until one of the cubes ahead of it is free again.
    // Flags and lists, not Sets: this is the hot loop of the pane. `waits[v * n + u]` keeps `waiting[v]` without doubles.
    const blocked = new Uint8Array(n), waits = new Uint8Array(n * n), waiting: number[][] = g.map(() => []);
    const free = (v: number) => {
      blocked[v] = 0;
      for (const l = waiting[v]; l.length;) { const x = l.pop()!; waits[v * n + x] = 0; if (blocked[x]) free(x); }
    };
    let second = -1;
    const visit = (u: number, depth: number): boolean => {
      let found = false;
      blocked[u] = 1;
      for (const v of next[u]) {
        if (steps >= limit) { over = true; return found; }
        steps++;
        if (depth === 1 && !directed) {
          // Undirected, one second cube at a time, closing only from a later one: each cycle is walked one way round.
          // What was blocked under the previous second cube says nothing about this one.
          second = v; blocked.fill(0); blocked[s] = 1; waits.fill(0);
          for (const l of waiting) l.length = 0;
        }
        if (v === s) { if (u > second) { found = true; count++; } }
        else if (!blocked[v] && visit(v, depth + 1)) found = true;
        if (over) return found;
      }
      if (found) free(u); else for (const v of next[u]) if (!waits[v * n + u]) { waits[v * n + u] = 1; waiting[v].push(u); }
      return found;
    };
    visit(s, 1);
  }
  return { count, exact: !over };
}
