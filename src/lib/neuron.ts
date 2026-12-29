// The neurons of the Leggi brain (spec LEGGI4): a schematic drawing, not a traced cell. Pure functions, no DOM.
// A soma, one long dendrite that points towards the brain's centre (so it stays inside the outer shape) and five short
// ones, each forking; the shape depends only on the article's number and place, so it never changes between visits.
import type { V3 } from './brain';

export const SOMA = 7.5; // radius of the cell body, world units at scale 1
export const REACH = 28; // reach of the short dendrites, world units at scale 1
/** Above this many articles the drawing gets lighter: discs while the view moves, no fine branches, far cells dimmed. */
export const CROWD = 40;
/** In a crowd, how many neurons keep their dendrites at most: the ones nearest to the reader. */
export const ARMED = 90;

/** One dendrite: its points relative to the cell's centre and its width class (0 thin … 2 thick). */
export interface Branch { p: V3[]; w: number }

export function growNeuron(at: V3, seed: number, scale = 1, forks = true): Branch[] {
  let x = Math.imul(seed, 2654435761) >>> 0;
  const rnd = () => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
  const out: Branch[] = [], N = 3;
  const grow = (from: V3, dir: V3, len: number, w: number, left: number) => {
    const p: V3[] = [from];
    let c = from, d = dir;
    for (let i = 0; i < N; i++) {
      d = [d[0] + (rnd() - 0.5) * 0.6, d[1] + (rnd() - 0.5) * 0.6, d[2] + (rnd() - 0.5) * 0.6];
      const l = Math.hypot(...d);
      d = [d[0] / l, d[1] / l, d[2] / l];
      c = [c[0] + (d[0] * len) / N, c[1] + (d[1] * len) / N, c[2] + (d[2] * len) / N];
      p.push(c);
    }
    out.push({ p, w });
    if (left > 0) for (const s of [-1, 1]) grow(c, [d[0] + s * (0.4 + rnd() * 0.5), d[1] + (rnd() - 0.5), d[2] + s * (rnd() - 0.3) * 0.9], len * 0.72, w - 1, left - 1);
  };
  const m = 6, turn = rnd() * 6, far = Math.hypot(...at) || 1, s = SOMA * 0.6 * scale;
  for (let i = 0; i < m; i++) {
    const z = 1 - (2 * (i + 0.5)) / m, r = Math.sqrt(1 - z * z), a = turn + i * 2.39996;
    const d: V3 = i ? [r * Math.cos(a), r * Math.sin(a), z] : [-at[0] / far, -at[1] / far, -at[2] / far + 0.3];
    grow([d[0] * s, d[1] * s, d[2] * s], d, (i ? 14 : 24) * scale, 2, forks ? (i ? 1 : 2) : i ? 0 : 1);
  }
  return out;
}

/** Size of the neurons for n articles in a volume: full size while the mean spacing (V/n)^(1/3) leaves room for the
 *  dendrites, then in proportion to the spacing, never under 0.45. */
export function cellScale(n: number, volume: number): number {
  return Math.max(0.45, Math.min(1, Math.cbrt(volume / Math.max(1, n)) / (1.8 * REACH)));
}
