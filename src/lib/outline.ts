// The outer shape of the Leggi brain on screen (spec LEGGI4). Pure functions, no DOM.
//
// The hull mesh carries one lobe per face. On every frame its front faces are drawn into a small grid with a depth
// buffer, so each cell holds the lobe the reader sees there; then the edge of each lobe, and of the whole shape, is
// walked cell by cell and smoothed by a moving average into an SVG path. A silhouette test on the mesh edges would also
// return the inner contours (folds seen edge-on); the grid gives the outer one only, at a cost set by its size.
import { f1 } from './fmt.ts';

export interface Raster { g: Uint8Array; w: number; h: number; x0: number; y0: number; cell: number }

let bufG = new Uint8Array(0), bufZ = new Float32Array(0);

/** Lobe + 1 seen in each grid cell (0 = outside). `size` = cells along the longer side of the shape. */
export function rasterLobes(x: Float32Array, y: Float32Array, z: Float32Array, faces: Uint16Array, lobe: Uint8Array, size: number): Raster {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < x.length; i++) { if (x[i] < x0) x0 = x[i]; if (x[i] > x1) x1 = x[i]; if (y[i] < y0) y0 = y[i]; if (y[i] > y1) y1 = y[i]; }
  const cell = Math.max(x1 - x0, y1 - y0, 1) / size, w = Math.ceil((x1 - x0) / cell) + 5, h = Math.ceil((y1 - y0) / cell) + 5;
  x0 -= 2 * cell; y0 -= 2 * cell; // an empty margin, so the walk never leaves the grid
  if (bufG.length < w * h) { bufG = new Uint8Array(w * h); bufZ = new Float32Array(w * h); }
  const g = bufG.subarray(0, w * h), zb = bufZ.subarray(0, w * h);
  g.fill(0); zb.fill(-Infinity);
  for (let t = 0, i = 0; i < faces.length; t++, i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2];
    const ax = (x[a] - x0) / cell, ay = (y[a] - y0) / cell, bx = (x[b] - x0) / cell, by = (y[b] - y0) / cell, cx = (x[c] - x0) / cell, cy = (y[c] - y0) / cell;
    if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) <= 0) continue; // turned away: the far side, seen from inside
    const d = z[a] + z[b] + z[c], lab = lobe[t] + 1, end = Math.max(ay, by, cy);
    for (let r = Math.ceil(Math.min(ay, by, cy)); r <= end; r++) {
      let l = Infinity, e = -Infinity, q;
      if ((ay <= r) !== (by <= r)) { q = ax + ((r - ay) / (by - ay)) * (bx - ax); if (q < l) l = q; if (q > e) e = q; }
      if ((by <= r) !== (cy <= r)) { q = bx + ((r - by) / (cy - by)) * (cx - bx); if (q < l) l = q; if (q > e) e = q; }
      if ((cy <= r) !== (ay <= r)) { q = cx + ((r - cy) / (ay - cy)) * (ax - cx); if (q < l) l = q; if (q > e) e = q; }
      for (let u = Math.ceil(l), k = r * w + u; u <= e; u++, k++) if (d > zb[k]) { zb[k] = d; g[k] = lab; }
    }
  }
  return { g, w, h, x0, y0, cell };
}

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
/** Closed smoothed paths around the cells of one label (0 = all the filled ones); loops under `min` steps are dropped,
 *  holes are not drawn. `win` = half width of the moving average, in cells. */
export function traceLabel(r: Raster, label: number, win: number, min: number): string {
  const { g, w, h } = r, at = label ? (k: number) => g[k] === label : (k: number) => g[k] > 0;
  const seen = new Uint8Array(w * h), span = 2 * win + 1;
  let out = '';
  for (let s = w; s < w * h; s++) {
    if (seen[s] || !at(s) || at(s - w)) continue; // a top edge not walked yet
    const px: number[] = [], py: number[] = [];
    let x = s % w, y = (s / w) | 0, dir = 0, area = 0;
    const sx = x, sy = y;
    for (let n = 0; n < 8 * (w + h) * 4; n++) { // clockwise on the cell corners, the filled cells on the right
      px.push(x); py.push(y);
      if (dir === 0) { seen[y * w + x] = 1; area -= y; } else if (dir === 2) area += y;
      x += DX[dir]; y += DY[dir];
      const k = y * w + x, right = dir === 0 ? k : dir === 1 ? k - 1 : dir === 2 ? k - w - 1 : k - w, left = dir === 0 ? k - w : dir === 1 ? k : dir === 2 ? k - 1 : k - w - 1;
      if (at(left)) dir = (dir + 3) & 3; else if (!at(right)) dir = (dir + 1) & 3;
      if (x === sx && y === sy && dir === 0) break;
    }
    const n = px.length;
    if (n < min || area <= 0) continue; // too small, or a hole (walked the other way round)
    let u = 0, v = 0;
    for (let j = -win; j <= win; j++) { const q = (j + n) % n; u += px[q]; v += py[q]; }
    for (let i = 0; i < n; i++) {
      if (i % 3 === 0) out += (i ? 'L' : 'M') + f1(r.x0 + (u / span - 0.5) * r.cell) + ' ' + f1(r.y0 + (v / span - 0.5) * r.cell);
      const a = (i + win + 1) % n, b = (i - win + n) % n;
      u += px[a] - px[b]; v += py[a] - py[b];
    }
    out += 'Z';
  }
  return out;
}
