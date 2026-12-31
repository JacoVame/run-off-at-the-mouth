// RV31F part 1: softening and cut-off measured with the proposed masses, on the real cubes and the law of gravity.ts.
// Run from the repository root after `npx astro build`: node docs/spec/reference/RV31F-gravity-measure.ts
import { readFileSync } from 'node:fs';
const { snapToLattice, relief, XGRID, CELL, MARGIN } = await import(process.cwd() + '/src/lib/graph/stage.ts');
const G = await import(process.cwd() + '/src/lib/graph/gravity.ts');
type B = { x: number; y: number; m: number };
type Law = { eps: number; cut: number };
const d = JSON.parse(readFileSync('dist/esplora/index.html', 'utf8').match(/id="map-data"[^>]*>(.*?)<\/script>/s)![1]);
const cells = snapToLattice(d.nodes, d.view, XGRID);
const at = (mass: (n: any) => number): B[] => d.nodes.map((n: any) => G.bodyAt(cells.get(n.id), mass(n)));
// As the page does since RV31D-D3: from the lowest value (0) to the highest (1).
const pr = d.nodes.map((n: any) => n.pagerank), lo0 = Math.min(...pr), hi0 = Math.max(...pr);
const real = at((n) => G.massOf((n.pagerank - lo0) / (hi0 - lo0)));
const dist = (a: B, b: B) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = real.map((p) => real.filter((q) => q !== p).sort((a, b) => dist(a, p) - dist(b, p))[0]);
console.log('distance to the nearest cube, cells:', real.map((p, i) => dist(p, nearest[i]).toFixed(2)).sort().join(' '));

const SIDES = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]], CORNERS = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
// `hard` = the reference script's law: depth shifted to zero at the cut, slope left as it is.
const wellOf = (hard: boolean, law: Law) => (r: number) => hard ? (r < law.cut ? 1 / Math.hypot(r, law.eps) - 1 / Math.hypot(law.cut, law.eps) : 0) : G.well(r, law);
function measure(bodies: B[], law: Law, hard = false) {
  const w = wellOf(hard, law), phi = (x: number, y: number) => -bodies.reduce((t, b) => t + b.m * w(Math.hypot(x - b.x, y - b.y)), 0);
  const centre = bodies.map((b) => phi(b.x, b.y)), deep = -Math.min(...centre);
  // What the reader sees starts at the cube's own outline: the bottom of the dent is under the cube.
  const seen = -Math.min(...bodies.flatMap((b) => SIDES.map(([u, v]) => phi(b.x + u, b.y + v))));
  let sep = 0, vis = 0, gap = 0, edge = 0;
  bodies.forEach((p, i) => {
    const q = bodies[real.indexOf(nearest[i])], dx = q.x - p.x, dy = q.y - p.y, out = 0.5 / Math.max(Math.abs(dx), Math.abs(dy));
    let top = -Infinity;
    for (let t = 0; t <= 1; t += 0.01) top = Math.max(top, phi(p.x + dx * t, p.y + dy * t));
    if (top - centre[i] >= 0.1 * deep) sep++;
    if (top - phi(p.x + dx * out, p.y + dy * out) >= 0.1 * seen) vis++;
    const c = CORNERS.map(([u, v]) => phi(p.x + u, p.y + v));
    SIDES.forEach(([u, v], k) => { gap = Math.max(gap, (c[k] + c[(k + 1) % 4]) / 2 - phi(p.x + u, p.y + v)); });
  });
  const lo = -MARGIN, hi = XGRID + MARGIN;
  for (let k = lo; k <= hi; k += 0.1) edge = Math.max(edge, -phi(k, lo), -phi(k, hi), -phi(lo, k), -phi(hi, k));
  return { sep, vis, edge: (100 * edge) / deep, alone: real.filter((p, i) => dist(p, nearest[i]) >= law.cut).length, deep, seen, gap };
}
const n = real.length;
console.log('| cut | eps | reach | separate | separate as seen | edge, before the fade | cubes with no pull | seen / deepest |');
for (const hard of [true, false]) for (const eps of [0.35, 0.4, 0.45, 0.5, 0.6]) for (const cut of [2.5, 3, 3.5, 4, 6]) {
  const m = measure(real, { eps, cut }, hard);
  console.log(`| ${hard ? 'depth only' : 'depth and pull'} | ${eps} | ${cut} | ${m.sep}/${n} | ${m.vis}/${n} | ${m.edge.toFixed(1)}% | ${m.alone} | ${(100 * m.seen / m.deep).toFixed(0)}% |`);
}
const LAW = { eps: G.EPS, cut: G.CUT };
// Any other measure can be chosen for the masses: 2000 random draws in 0.4..1 on the same cells.
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const draws = Array.from({ length: 2000 }, () => measure(at(() => G.massOf(rnd())), LAW));
console.log('chosen law, 2000 random mass draws: fewest separate', Math.min(...draws.map((m) => m.sep)), 'fewest as seen', Math.min(...draws.map((m) => m.vis)), 'mean as seen', (draws.reduce((t, m) => t + m.vis, 0) / draws.length).toFixed(2));
const m = measure(real, LAW), D = G.DEPTH;
console.log(`chosen law in world units: under a cube ${(m.deep * D).toFixed(0)}, at a cube's outline ${(m.seen * D).toFixed(0)}, lightest cube alone at its outline ${(0.4 * G.well(0.5) * D).toFixed(0)}, base corner above the floor at mid side up to ${(m.gap * D).toFixed(1)}`);
const f = G.forces(real).map((v: number[]) => Math.hypot(...v)).sort((a: number, b: number) => a - b);
console.log('forces, weakest to strongest:', f.map((v: number) => v.toFixed(3)).join(' '));
// Does the decorative relief turn the slope away from the arrow?
const z = G.gravityFloor(real), F = G.forces(real), h = 0.01;
for (const share of [1, 0.5, 0.25, 0]) {
  const a = real.map((b, i) => {
    const x = b.x * CELL, y = b.y * CELL, g = (u: number, v: number) => z(u, v) + share * relief(u, v);
    const sx = -(g(x + h, y) - g(x - h, y)), sy = -(g(x, y + h) - g(x, y - h));
    return (Math.acos(Math.min(1, (sx * F[i][0] + sy * F[i][1]) / (Math.hypot(sx, sy) * Math.hypot(...F[i])))) * 180) / Math.PI;
  }).sort((p, q) => p - q);
  console.log(`relief at ${100 * share}%: angle between downhill and arrow, median ${a[n / 2].toFixed(1)}, largest ${a[n - 1].toFixed(1)} degrees`);
}
// How far a grid line drawn with straight pieces strays from the floor.
for (const sub of [1, 2, 3, 4]) {
  let err = 0;
  for (let k = 0; k <= XGRID; k++) for (let s = 0; s < XGRID * sub; s++) for (let t = 0.1; t < 1; t += 0.1) for (const turn of [false, true]) {
    const p = (u: number) => turn ? z(k * CELL, (u / sub) * CELL) : z((u / sub) * CELL, k * CELL);
    err = Math.max(err, Math.abs(p(s) * (1 - t) + p(s + 1) * t - p(s + t)));
  }
  console.log(`grid lines with ${sub} pieces per cell stray up to ${err.toFixed(1)} world units`);
}
// The near wall of a dent folds behind its rim on screen where the floor is steeper than the line of sight.
const steep = (r: number, depth: number) => (depth * G.pull(r)) / CELL, sight = 1 / Math.tan((54.7356 * Math.PI) / 180);
for (const depth of [30, 45, 60, 75]) {
  let r = 0; for (let q = 0.5; q < G.CUT; q += 0.01) if (steep(q, depth) > sight) r = q;
  console.log(`depth ${depth}: slope at the outline of a cube of mass 1 ${steep(0.5, depth).toFixed(2)}, line of sight ${sight.toFixed(2)}, folds out to ${r ? r.toFixed(2) + ' cells from the centre' : 'nowhere'}`);
}
const { buildFloor, floorAlpha } = await import(process.cwd() + '/src/lib/graph/stage.ts');
for (const sub of [1, 2, 3]) {
  const fl = buildFloor(sub, XGRID), seen = new Set<string>(); let quads = 0;
  for (let k = 0; k < fl.v.length; k += 3) seen.add(`${fl.v[k].toFixed(2)},${fl.v[k + 1].toFixed(2)}`);
  for (let j = -MARGIN * sub; j < (XGRID + MARGIN) * sub; j++) for (let i = -MARGIN * sub; i < (XGRID + MARGIN) * sub; i++) {
    if (floorAlpha(((i + 0.5) / sub) * CELL, ((j + 0.5) / sub) * CELL, XGRID) <= 0.01) continue;
    quads++; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) seen.add(`${(((i + u) / sub) * CELL).toFixed(2)},${(((j + v) / sub) * CELL).toFixed(2)}`);
  }
  console.log(`floor with ${sub} pieces per cell: ${fl.v.length / 3} vertices with today's 2 x 2 shading, ${seen.size} vertices and ${quads} shaded pieces if the shading is as fine as the lines`);
}
export {};
