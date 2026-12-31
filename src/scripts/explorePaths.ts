// Esplora, pane «Cammini» (spec RV31D-D5, D6): the shortest paths from a fixed start, one by one, their tree on the map,
// and the three things «longest» can mean. This file owns the choice (start, arrival), the pane and the branches in the
// air; the calculations are in lib/graph/paths.ts and the scene stays in explore3d.ts.
import type { Adj } from '../lib/graph/algo';
import { CELL } from '../lib/graph/stage';
import { WALK_LIMIT, branches, farthest, farthestPairs, longestWalk, nearness, treeFrom, wayTo, type Tree } from '../lib/graph/paths';
import type { CubeView, Engine, P3, PathOf, Project } from './engine3d';

export type Role = 'start' | 'end' | 'path';
interface Item { id: string; title: string; href: string }
const SAMPLES = 8;
const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export function attachPaths(o: {
  pane: HTMLElement; eng: Engine; nodes: Item[]; adj: Adj;
  cube(id: string): CubeView;
  /** On the map now (an experiment can take essays away). */
  here(id: string): boolean;
  /** The choice changed from the pane: the scene follows. */
  onChange(): void;
}) {
  const byId = new Map(o.nodes.map((n) => [n.id, n])), title = (id: string) => `«${byId.get(id)!.title}»`;
  const $ = <T extends HTMLElement>(s: string) => o.pane.querySelector(s) as T;
  const from = $<HTMLSelectElement>('[data-pt="start"]'), show = $<HTMLInputElement>('[data-pt="tree"]');
  let on = false, tree: Tree | null = null, end: string | null = null, walk: string[] | null = null;
  const el = (tag: string, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };

  const start = () => (walk ? walk[0] : tree?.root ?? null);
  const arrival = () => (walk ? walk[walk.length - 1] : end);
  const path = () => walk ?? (tree && end ? wayTo(tree, end) : []);
  /** The branches are drawn only with a start, and not under the long walk, which does not follow them. */
  const air = () => on && !!tree && !walk && show.checked;

  // ---- The scene's side: heights, roles, branches from top to top.
  const g = o.eng.mk('g', { class: 'x-air' }, o.eng.gFront);
  const all = o.eng.mk('path', { class: 'x-branches' }, g), under = o.eng.mk('path', { class: 'x-way-under' }, g);
  let lit = o.eng.mk('path', { class: 'x-way', pathLength: 1 }, g), drawn = false;
  let twigs: [string, string][] = [], way: [string, string][] = [];
  function top(id: string): P3 {
    const c = o.cube(id), x = (c.cell[0] + 0.5) * CELL, y = (c.cell[1] + 0.5) * CELL;
    return [x, y, o.eng.stand(c.cell[0], c.cell[1]) + Math.max(1, c.h)];
  }
  function arc([a, b]: [string, string]): P3[] {
    const p = top(a), q = top(b), lift = 10 + Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.12;
    return Array.from({ length: SAMPLES + 1 }, (_, i) => { const t = i / SAMPLES; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + lift * 4 * t * (1 - t)]; });
  }
  function front(_P: Project, d: PathOf) {
    if (!air()) { if (drawn) { for (const p of [all, under, lit]) p.removeAttribute('d'); drawn = false; } return; }
    drawn = true;
    all.setAttribute('d', twigs.map((b) => d(arc(b))).join(''));
    const s = way.length ? d(way.flatMap((b, i) => (i ? arc(b).slice(1) : arc(b)))) : '';
    under.setAttribute('d', s); lit.setAttribute('d', s);
  }

  // ---- The pane.
  function steps(list: HTMLElement, ids: string[]) {
    list.replaceChildren(...ids.map((id) => { const li = el('li'), a = el('a', byId.get(id)!.title) as HTMLAnchorElement; a.href = byId.get(id)!.href; li.append(a); return li; }));
    list.hidden = !ids.length;
  }
  let stale = false;
  function render() {
    // Hidden (another pane is open): written when it is shown, so an experiment's slider does not pay for it.
    stale = !!o.pane.hidden;
    if (stale) return;
    const root = tree?.root ?? null, p = path();
    from.value = root ?? '';
    for (const x of from.options) x.disabled = !!x.value && !o.here(x.value);
    const n = tree?.order.length ?? 0, at = tree && end ? tree.order.indexOf(end) : -1;
    $('[data-pt-n]').textContent = !tree ? '—' : walk || at < 0 ? `${many(n, 'cammino', 'cammini')}` : `${at + 1} di ${n}`;
    for (const b of o.pane.querySelectorAll<HTMLButtonElement>('[data-pt-go="-1"], [data-pt-go="1"]')) b.disabled = !n;
    $('[data-pt-say]').textContent = !tree ? 'Scegli il cubo di partenza, qui o sulla mappa.'
      : walk ? `Il più lungo senza ripassare: distanza ${num(walkDist)}, ${many(walk.length - 1, 'passo', 'passi')}, ${walk.length} cubi. Da ${title(walk[0])} a ${title(walk[walk.length - 1])}.`
      : !n ? `${title(tree.root)} non è collegato a nulla: da qui non parte nessun cammino.`
      : p.length ? `Fino a ${title(end!)}: distanza ${num(tree.dist.get(end!)!)}, ${many(p.length - 1, 'passo', 'passi')}.`
      : end ? `Nessun cammino fino a ${title(end)}: i due cubi non sono collegati, nemmeno indirettamente.`
      : `Da ${title(tree.root)} parte un cammino verso ${n === 1 ? 'un altro cubo' : `altri ${n} cubi`}. Guardali uno per uno con ◀ e ▶, dal più vicino al più lontano.`;
    steps($('[data-pt-way]'), p);

    // The three «longest». The first two are cheap; the third is computed only when asked for.
    const f = tree ? farthest(tree) : null, far = $('[data-pt-far]');
    far.textContent = !f ? 'Prima scegli la partenza.' : !f.to.length ? 'Da qui non si arriva a nessun cubo.' : `${f.to.map(title).join(' e ')}, a distanza ${num(f.dist)}.`;
    $<HTMLButtonElement>('[data-pt-go="far"]').disabled = !f?.to.length;
    const pairs = farthestPairs(o.adj);
    $('[data-pt-pair]').textContent = !pairs.pairs.length ? 'Nessun cubo è collegato a un altro.'
      : `Distanza ${num(pairs.dist)}${pairs.pairs.length > 1 ? `, ${pairs.pairs.length} coppie a pari merito` : ''}: ${pairs.pairs.map(([a, b]) => `${title(a)} e ${title(b)}`).join('; ')}.`;
    $<HTMLButtonElement>('[data-pt-go="pair"]').disabled = !pairs.pairs.length;

    const body = $('[data-pt-all] tbody');
    body.replaceChildren(...(tree?.order ?? []).map((id) => {
      const tr = el('tr'), th = el('th', byId.get(id)!.title), w = wayTo(tree!, id);
      th.setAttribute('scope', 'row');
      tr.append(th, el('td', num(tree!.dist.get(id)!)), el('td', String(w.length - 1)), el('td', w.length > 2 ? byId.get(w[w.length - 2])!.title : 'nessuno'));
      return tr;
    }));
    $('[data-pt-all]').hidden = !n;
  }
  let walkDist = 0;

  /** New branches and a new light after every change of choice or of links. */
  function settle() {
    twigs = tree ? branches(tree) : [];
    const p = path();
    way = p.slice(1).map((id, i) => [p[i], id]);
    const next = lit.cloneNode() as SVGPathElement; // a new element walks its light again from the start
    next.removeAttribute('d'); lit.replaceWith(next); lit = next;
    render();
  }
  function choose(root: string | null, to: string | null = null) {
    walk = null; tree = root ? treeFrom(o.adj, root) : null; end = root ? to : null;
    settle();
  }
  function go(by: number) {
    if (!tree?.order.length) return;
    const n = tree.order.length, at = end && !walk ? tree.order.indexOf(end) : -1;
    choose(tree.root, tree.order[at < 0 ? (by > 0 ? 0 : n - 1) : (at + by + n) % n]);
  }
  const fromPane = (change: () => void) => { on = true; change(); o.onChange(); };
  from.addEventListener('change', () => fromPane(() => choose(from.value || null)));
  show.addEventListener('change', () => o.onChange());
  o.pane.addEventListener('click', (ev) => {
    const what = (ev.target as Element).closest<HTMLElement>('[data-pt-go]')?.dataset.ptGo;
    if (!what) return;
    if (what === 'far') fromPane(() => choose(tree!.root, farthest(tree!).to[0]));
    else if (what === 'pair') fromPane(() => choose(...farthestPairs(o.adj).pairs[0]));
    else if (what === 'walk') {
      const w = longestWalk(o.adj), out = $('[data-pt-walk]');
      if (!w) out.textContent = `Qui ci sono più di ${WALK_LIMIT} cubi collegati: il calcolo esatto sarebbe troppo lungo, e non lo faccio.`;
      else if (w.path.length < 2) out.textContent = 'Nessun cubo è collegato a un altro.';
      else {
        out.textContent = `Distanza ${num(w.dist)}, ${w.path.length} cubi su ${o.nodes.filter((n) => o.here(n.id)).length}.`;
        fromPane(() => { choose(w.path[0]); walk = w.path; walkDist = w.dist; settle(); });
      }
    } else fromPane(() => go(+what));
  });

  render();
  return {
    /** The pane was just shown. */
    shown() { if (stale) render(); },
    get on() { return on; }, get start() { return start(); }, get end() { return arrival(); }, get path() { return path(); }, air, front,
    /** «Cammino» on or off; the cube already chosen becomes the start. */
    toggle(first: string | null) { on = !on; choose(on ? first : null); },
    clear() { choose(null); },
    /** A cube pressed on the map: the start, then any arrival; the start stays until it is pressed again. */
    pick(id: string) { if (!tree) choose(id); else if (id === tree.root) choose(null); else choose(tree.root, id); },
    /** The links changed: same start and arrival, new paths. */
    relab() {
      const keep = tree && o.here(tree.root) ? tree.root : null;
      $('[data-pt-walk]').textContent = '';
      choose(keep, end && o.here(end) ? end : null);
    },
    /** 1 = the start, 0 = the farthest, null = no path; for the heights while the tree is on. */
    near: (id: string) => (tree ? nearness(tree, id) : null),
    role(id: string): Role | null { return !on ? null : id === start() ? 'start' : id === arrival() ? 'end' : path().includes(id) ? 'path' : null; },
  };
}
