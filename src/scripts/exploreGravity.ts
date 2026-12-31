// Esplora, pane «Gravità» (spec RV31F): each cube can weigh, and its mass bends the floor. This file owns the pane, the
// masses and the arrows on the floor; the law is in lib/graph/gravity.ts, the bent floor in the engine. Cubes never move.
import { CELL, relief, type Height } from '../lib/graph/stage';
import { bodyAt, forces, gravityFloor, massOf, type Body } from '../lib/graph/gravity';
import type { Engine, P3, PathOf, Project } from './engine3d';

interface Item { id: string; title: string }
/** What bends the floor: the share of the decorative relief left, and one body per cube, always in the same order. */
interface Load { relief: number; bodies: Body[] }

const num = (x: number, d = 2) => x.toFixed(d).replace('.', ',');
const el = (tag: string, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };
/** Arrow on the floor, in cells: it leaves the cube's outline; its length grows with the square root of the pull. */
const LEAVE = 0.62, LENGTH = 4.5, LONGEST = 1.7, HEAD = 0.2;
/** Each arrow keeps to its own left, or two cubes that pull each other would share one arrow with two heads. */
const LANE = 0.13;
/** A pull weaker than this has no arrow and reads as none. */
const NONE = 5e-4;

export function attachGravity(o: {
  pane: HTMLElement; eng: Engine; nodes: Item[];
  cell(id: string): [number, number];
  /** The measure chosen for the heights, 0..1; null = it says nothing about this cube. */
  measure(id: string): number | null;
  /** On the map now, and not taken away by an experiment. */
  here(id: string): boolean;
  /** The floor changed: the scene follows. */
  onChange(): void;
}) {
  const $ = <T extends HTMLElement>(s: string) => o.pane.querySelector(s) as T;
  const main = $<HTMLInputElement>('[data-gv="on"]'), who = $<HTMLSelectElement>('[data-gv="who"]'), slide = $<HTMLInputElement>('[data-gv="mass"]');
  const out = $('[data-gv-mass]'), say = $('[data-gv-say]'), undo = $<HTMLButtonElement>('[data-gv-reset]'), body = $('[data-gv-all] tbody');
  let on = false, all = 1;
  const own = new Map(o.nodes.map((n) => [n.id, 1])), off = new Set<string>();
  const title = (id: string) => `«${o.nodes.find((n) => n.id === id)!.title}»`;

  const bodies = () => o.nodes.map((n) => bodyAt(o.cell(n.id), massOf(o.here(n.id) ? o.measure(n.id) : null, all * own.get(n.id)!, on && !off.has(n.id))));
  const flat = (): Load => ({ relief: 1, bodies: bodies().map((b) => ({ ...b, m: 0 })) });
  let from = flat(), to = flat(), pulls: [number, number][] = [];
  const heightOf = (l: Load): Height => {
    if (l.relief === 1) return relief;
    const z = gravityFloor(l.bodies);
    return l.relief ? (x, y) => l.relief * relief(x, y) + z(x, y) : z;
  };
  // Height is linear in the masses and in the share of relief: the floor halfway through a change is the floor of the
  // loads halfway, so a change that arrives during another one starts from a plain load.
  function settle() {
    const k = o.eng.mix, next: Load = { relief: on ? 0 : 1, bodies: bodies() };
    from = { relief: from.relief + (to.relief - from.relief) * k, bodies: from.bodies.map((b, i) => ({ ...b, m: b.m + (to.bodies[i].m - b.m) * k })) };
    to = next; pulls = forces(to.bodies);
    o.eng.bend(heightOf(to), heightOf(from));
  }

  // ---- The arrows: they lie on the floor but are drawn over the cubes, or on the opening view the cubes hide half of them.
  const g = o.eng.mk('g', { class: 'x-pull' }, o.eng.gFront);
  const edge = o.eng.mk('path', { class: 'x-pull-edge' }, g), line = o.eng.mk('path', { class: 'x-pull-line' }, g);
  let drawn = false;
  function front(_P: Project, d: PathOf) {
    if (!on) { if (drawn) { edge.removeAttribute('d'); line.removeAttribute('d'); drawn = false; } return; }
    let s = '';
    to.bodies.forEach((b, i) => {
      const [fx, fy] = pulls[i], f = Math.hypot(fx, fy);
      if (f < NONE) return;
      const ux = fx / f, uy = fy / f, len = Math.min(LONGEST, LENGTH * Math.sqrt(f)), end = LEAVE + len;
      const at = (along: number, off = 0): P3 => { const side = LANE + off; const x = (b.x + ux * along - uy * side) * CELL, y = (b.y + uy * along + ux * side) * CELL; return [x, y, o.eng.ground(x, y) + 2]; };
      s += d([0, 0.25, 0.5, 0.75, 1].map((t) => at(LEAVE + len * t))) + d([at(end - HEAD, HEAD * 0.75), at(end), at(end - HEAD, -HEAD * 0.75)]);
    });
    edge.setAttribute('d', s); line.setAttribute('d', s); drawn = true;
  }

  // ---- The pane.
  const rows = new Map(o.nodes.map((n) => [n.id, null as unknown as { box: HTMLInputElement; mass: HTMLElement; pull: HTMLElement; to: HTMLElement; tr: HTMLElement }]));
  for (const x of [...who.options].filter((x) => x.value)) {
    const id = x.value, tr = el('tr'), th = el('th'), lb = el('label'), box = document.createElement('input');
    box.type = 'checkbox'; box.dataset.gvCube = id;
    th.setAttribute('scope', 'row'); lb.append(box, el('span', x.text)); th.append(lb);
    const mass = el('td'), pull = el('td'), towards = el('td');
    tr.append(th, mass, pull, towards); body.append(tr);
    rows.set(id, { box, mass, pull, to: towards, tr });
  }
  let stale = false;
  function render() {
    stale = !!o.pane.hidden;
    if (stale) return;
    main.checked = on;
    slide.value = String(who.value ? own.get(who.value)! : all);
    const text = '× ' + num(+slide.value, 1);
    out.textContent = text; slide.setAttribute('aria-valuetext', text);
    undo.disabled = all === 1 && !off.size && [...own.values()].every((x) => x === 1);
    for (const x of who.options) x.disabled = !!x.value && !o.here(x.value);
    const f = pulls.map((p) => Math.hypot(...p)), weighs = to.bodies.map((b) => b.m > 0);
    /** The cube whose own pull on i is the strongest. */
    const strongest = (i: number) => {
      let best = -1, top = NONE;
      to.bodies.forEach((b, j) => { if (j === i || !b.m) return; const v = Math.hypot(...forces([to.bodies[i], b])[0]); if (v > top) { top = v; best = j; } });
      return best;
    };
    o.nodes.forEach((n, i) => {
      const r = rows.get(n.id)!, says = o.here(n.id) && o.measure(n.id) !== null;
      r.tr.hidden = !o.here(n.id);
      r.box.checked = !off.has(n.id); r.box.disabled = !says;
      r.mass.textContent = !says ? 'nessuna' : on ? num(to.bodies[i].m) : '—';
      r.pull.textContent = on ? num(f[i] * 100, 1) : '—';
      const j = on ? strongest(i) : -1;
      r.to.textContent = j < 0 ? '—' : o.nodes[j].title;
    });
    if (!on) say.textContent = 'La gravità è spenta: il pavimento è quello di sempre.';
    else if (!weighs.some(Boolean)) say.textContent = 'Nessun cubo pesa: il pavimento è piano.';
    else {
      const n = weighs.filter(Boolean).length, z = gravityFloor(to.bodies), depth = to.bodies.map((b, i) => (weighs[i] ? z(b.x * CELL, b.y * CELL) : 0));
      const low = depth.indexOf(Math.min(...depth)), hard = f.indexOf(Math.max(...f)), tow = strongest(hard);
      say.textContent = `${n === 1 ? 'Pesa un cubo solo' : `Pesano ${n} cubi`}. La conca più profonda è sotto ${title(o.nodes[low].id)}. `
        + (f[hard] < NONE ? 'Nessun cubo ne attira un altro.' : `L'attrazione più forte la sente ${title(o.nodes[hard].id)}${tow < 0 ? '' : `, soprattutto da ${title(o.nodes[tow].id)}`}.`);
    }
  }
  const change = (what: () => void) => { what(); settle(); render(); o.onChange(); };
  main.addEventListener('change', () => change(() => { on = main.checked; }));
  who.addEventListener('change', render);
  // The slider and the boxes say what they do: moving one with gravity off switches it on.
  slide.addEventListener('input', () => change(() => { on = true; if (who.value) own.set(who.value, +slide.value); else all = +slide.value; }));
  body.addEventListener('change', (ev) => {
    const b = ev.target as HTMLInputElement, id = b.dataset.gvCube;
    if (id) change(() => { on = true; if (b.checked) off.delete(id); else off.add(id); });
  });
  undo.addEventListener('click', () => { change(() => { all = 1; off.clear(); for (const id of own.keys()) own.set(id, 1); }); slide.focus(); });

  render();
  return {
    front,
    get on() { return on; },
    /** The pane was just shown. */
    shown() { if (stale) render(); },
    /** An experiment changed the measure or the cubes on the map; the caller redraws. */
    relab() { if (who.value && !o.here(who.value)) who.value = ''; if (on) settle(); render(); },
    /** A cube pressed on the map while this pane is open: its mass is the one the slider changes. */
    pick(id: string) { who.value = id; render(); },
  };
}
