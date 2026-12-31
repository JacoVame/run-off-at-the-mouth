// Esplora, what a change moved (spec RV31D-D4): after a lever or an experiment, each cube that rose or fell keeps for a
// moment the outline of its old top, with ▲ or ▼ over it. The sign carries the meaning, the colour repeats it.
// Four paths in all, whatever the number of cubes (F1f-F8: what is drawn in every frame must not grow with the map).
import { CELL, MOVED, prism } from '../lib/graph/stage';
import { f1, type CubeView, type Engine, type PathOf, type Project } from './engine3d';

const STAY = 2600;
export type MovedCube = CubeView & { n: { id: string; title: string } };

export function attachMoved(eng: Engine, cubes: MovedCube[], say: HTMLElement) {
  const g = eng.mk('g', { class: 'x-moved' }, eng.gFront);
  const line = { up: eng.mk('path', { class: 'x-was up' }, g), down: eng.mk('path', { class: 'x-was down' }, g) };
  const sign = { up: eng.mk('path', { class: 'x-sign up' }, g), down: eng.mk('path', { class: 'x-sign down' }, g) };
  const was = new Map<MovedCube, number>();
  let on: [MovedCube, number, 'up' | 'down'][] = [], timer = 0;

  function clear() {
    clearTimeout(timer); was.clear(); on = [];
    for (const c of cubes) delete c.g.dataset.moved;
    for (const p of [line.up, line.down, sign.up, sign.down]) p.removeAttribute('d');
  }
  /** Runs `apply`, which sets the new heights, and marks what it moved. A slider sends many changes: until the marks go,
   *  the comparison stays with the heights of before the first one. */
  function around(apply: () => void) {
    for (const c of cubes) if (!was.has(c)) was.set(c, c.to);
    apply();
    on = [];
    for (const c of cubes) {
      const from = was.get(c)!, dir = c.to > from ? 'up' : 'down', yes = Math.abs(c.to - from) >= MOVED && c.g.style.visibility !== 'hidden';
      if (yes) { on.push([c, from, dir]); c.g.dataset.moved = dir; } else delete c.g.dataset.moved;
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      // The same news as text, once the hand is still.
      const names = (d: 'up' | 'down') => on.filter((m) => m[2] === d).map(([c]) => `«${c.n.title}»`).join(', ');
      say.textContent = on.length ? [names('up') && `Si alzano: ${names('up')}.`, names('down') && `Si abbassano: ${names('down')}.`].filter(Boolean).join(' ') : 'Nessun cubo cambia altezza.';
      clear();
    }, STAY);
  }
  function front(P: Project, d: PathOf) {
    if (!on.length) return;
    const lines = { up: '', down: '' }, signs = { up: '', down: '' };
    for (const [c, from, dir] of on) {
      const old = prism(c.cell[0], c.cell[1], from, eng.ground).top, now = prism(c.cell[0], c.cell[1], Math.max(1, c.h), eng.ground).top;
      lines[dir] += d(old, true);
      old.forEach((p, i) => { lines[dir] += d([p, now[i]]); });
      const x = (c.cell[0] + 0.5) * CELL, y = (c.cell[1] + 0.5) * CELL, [sx, sy] = P([x, y, eng.stand(c.cell[0], c.cell[1]) + Math.max(from, c.h)]), k = dir === 'up' ? 1 : -1;
      // Above both tops, wherever the camera is: the top's own half height on screen, then a gap.
      const half = Math.max(...old.map((p) => P(p)[1])) - Math.min(...old.map((p) => P(p)[1])), cy = sy - half / 2 - 9;
      signs[dir] += `M${f1(sx - 6)} ${f1(cy + 5 * k)}L${f1(sx + 6)} ${f1(cy + 5 * k)}L${f1(sx)} ${f1(cy - 5 * k)}Z`;
    }
    for (const dir of ['up', 'down'] as const) { line[dir].setAttribute('d', lines[dir]); sign[dir].setAttribute('d', signs[dir]); }
  }
  return { around, front, clear };
}
