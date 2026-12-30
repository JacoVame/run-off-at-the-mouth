// Esplora, pane «Prova» (spec EX2a): the reader's experiments on the map. This file owns the controls, the address and
// the results as text; the measures are in lib/graph/lab.ts and the scene stays in explore3d.ts.
import { COLOURS, HEIGHTS, WEIGHT_KEYS, compute, defaults, fromQuery, loss, ranking, solidity, toQuery, valuesOf, type Height, type LabEdge, type LabNode, type LabResult, type LabState } from '../lib/graph/lab';

export interface LabItem extends LabNode { kind: 'post' | 'concept'; title: string; label: string; publishedAt: number | null }
export interface Lab {
  state: LabState;
  res: LabResult;
  /** 0..1, how tall the cube stands; null = the measure says nothing about it. */
  tall(id: string): number | null;
  colour(id: string): string;
  changed(): boolean;
}

const GROUP = ['var(--face1)', 'var(--face2)', 'var(--face3)', 'var(--link)', 'var(--hi)', 'var(--struct)'];
const NAME: Record<Height, string> = { pagerank: 'PageRank', ponte: 'ponte', vicinanza: 'vicinanza', legami: 'numero di legami', gulpease: 'Gulpease', minuti: 'minuti di lettura' };
/** These never get near zero: they are drawn from the lowest to the highest, and the legend says so. */
const SPREAD: Height[] = ['vicinanza', 'gulpease'];
const it = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
const show: Record<Height, (x: number) => string> = {
  pagerank: (x) => it(x * 100) + '%', ponte: (x) => it(x), vicinanza: (x) => it(x, 2), legami: String, gulpease: String, minuti: (x) => x + ' min',
};
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export function attachLab(pane: HTMLElement, legend: HTMLElement | null, nodes: LabItem[], edges: LabEdge[], onChange: () => void): Lab {
  const ids = nodes.map((n) => n.id), byId = new Map(nodes.map((n) => [n.id, n]));
  const $ = <T extends HTMLElement>(s: string) => pane.querySelector(s) as T;
  const title = (id: string) => `«${byId.get(id)!.title}»`;
  const levels = [...new Set(nodes.filter((n) => n.kind === 'post').map((n) => n.label))].sort();
  const dates = nodes.filter((n) => n.publishedAt !== null).map((n) => n.publishedAt!), first = Math.min(...dates), span = Math.max(1, Math.max(...dates) - first);
  const byDate = (t: number) => `color-mix(in oklab, var(--hi) ${Math.round(((t - first) / span) * 100)}%, var(--struct))`;
  const ctl = (k: string) => $<HTMLInputElement & HTMLSelectElement>(`[data-lab="${k}"]`);

  const lab: Lab = {
    state: fromQuery(location.search, ids),
    res: null as unknown as LabResult,
    tall(id) {
      const x = lab.res.value.get(id);
      if (x === null || x === undefined) return null;
      const all = [...lab.res.value.values()].filter((v): v is number => v !== null), hi = Math.max(...all), lo = SPREAD.includes(lab.state.height) ? Math.min(...all) : 0;
      return hi > lo ? (x - lo) / (hi - lo) : 0;
    },
    colour(id) {
      const n = byId.get(id)!;
      if (lab.state.colour === 'gruppo') return GROUP[(lab.res.group.get(id) ?? 0) % GROUP.length];
      if (n.kind === 'concept') return 'var(--muted)';
      return lab.state.colour === 'livello' ? GROUP[levels.indexOf(n.label) % GROUP.length] : byDate(n.publishedAt!);
    },
    changed: () => toQuery(lab.state) !== '',
  };

  const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const dot = (c: string) => { const d = el('span', '', 'x3d-dot'); d.style.background = c; d.setAttribute('aria-hidden', 'true'); return d; };
  const colourText = (n: LabItem) => (lab.state.colour === 'gruppo' ? 'gruppo ' + ((lab.res.group.get(n.id) ?? 0) + 1) : n.kind === 'concept' ? 'concetto' : lab.state.colour === 'livello' ? n.label
    : new Date(n.publishedAt!).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' }));

  /** The controls say what the state is (first load, reset, or a control that switched another one). */
  function controls() {
    const s = lab.state;
    ctl('height').value = s.height; ctl('colour').value = s.colour;
    for (const k of WEIGHT_KEYS) { ctl('w-' + k).value = String(s.weights[k]); $(`[data-out="w-${k}"]`).textContent = String(s.weights[k]).replace('.', ','); }
    ctl('tags').checked = s.tags; ctl('from').value = s.from ?? ''; ctl('without').value = s.without ?? '';
    ctl('back').value = String(s.back); ctl('back').disabled = !s.from; $('[data-out="back"]').textContent = Math.round(s.back * 100) + '%';
    ctl('shake').value = String(s.shake); $('[data-out="shake"]').textContent = s.shake ? 'fino a × ' + it(1 + s.shake) : 'spento';
    pane.querySelectorAll<HTMLElement>('[data-of]').forEach((p) => { p.hidden = p.dataset.of !== s.height; });
    const on: Record<string, boolean> = { show: s.height !== 'pagerank' || s.colour !== 'gruppo', weights: !s.tags || WEIGHT_KEYS.some((k) => s.weights[k] !== defaults().weights[k]), from: !!s.from, without: !!s.without, shake: s.shake > 0 };
    pane.querySelectorAll<HTMLElement>('[data-on]').forEach((m) => { m.hidden = !on[m.dataset.on!]; });
    $<HTMLButtonElement>('[data-lab-reset]').disabled = !lab.changed();
  }

  const plainOf: Partial<Record<Height, Map<string, number | null>>> = {};
  function results() {
    const s = lab.state, r = lab.res;
    // Compared with the untouched map on the same measure, without the essay taken away.
    plainOf[s.height] ??= valuesOf(nodes, edges, { ...defaults(), height: s.height });
    const plain = new Map(plainOf[s.height]);
    if (s.without) plain.delete(s.without);
    const was = ranking(plain), list = [...r.rank].sort((a, b) => a[1] - b[1]);
    const moved = list.filter(([id, k]) => was.get(id) !== k).length, firsts = list.filter(([, k]) => k === 1).map(([id]) => title(id));
    const say = [`Altezza: ${NAME[s.height]}.`, `Al primo posto: ${firsts.slice(0, 3).join(', ')}${firsts.length > 3 ? ` e altri ${firsts.length - 3}` : ''}.`];
    if (toQuery({ ...s, shake: 0, height: 'pagerank', colour: 'gruppo' })) say.push(moved ? `${many(moved, 'cambia', 'cambiano')} posto, su ${list.length}.` : 'Nessuno cambia posto.');
    $('[data-lab-say]').textContent = say.join(' ');

    const gone = $('[data-lab-loss]'); gone.textContent = '';
    if (s.without) {
      const l = loss(nodes, edges, s), whole = loss(nodes, edges, { ...s, without: null }).pieces.length;
      const alone = l.pieces.slice(1).filter((p) => p.length === 1).map((p) => title(p[0]));
      gone.append(el('p', l.cut === 0 && !l.longer.length ? `Senza ${title(s.without)} non cambia nessun cammino.`
        : `Senza ${title(s.without)}: ${l.cut ? many(l.cut, 'coppia resta', 'coppie restano') : 'nessuna coppia resta'} senza cammino e ${l.longer.length ? many(l.longer.length, 'cammino si allunga', 'cammini si allungano') : 'nessun cammino si allunga'}, su ${l.pairs}.`));
      gone.append(el('p', `Pezzi separati: prima ${whole}, ora ${l.pieces.length}.${alone.length ? ` Da soli: ${alone.join(', ')}.` : ''}`));
      if (l.longer.length) {
        gone.append(el('p', 'Si allungano di più:'));
        const ul = el('ul');
        for (const x of l.longer.slice(0, 3)) ul.append(el('li', `${title(x.a)} – ${title(x.b)}: da ${it(x.before)} a ${it(x.after)}`));
        gone.append(ul);
      }
    }

    const fixed = s.height === 'gulpease' || s.height === 'minuti', hold = s.shake && !fixed ? solidity(nodes, edges, s) : null, held = $('[data-lab-hold]');
    held.textContent = '';
    if (s.shake && fixed) held.append(el('p', `${s.height === 'minuti' ? 'I minuti di lettura non dipendono' : 'Il Gulpease non dipende'} dai legami: niente da scuotere. Scegli un'altra altezza.`));
    if (hold) { const firm = [...hold.values()].filter((h) => h.same >= 0.8).length; held.append(el('p', `${firm} su ${hold.size} tengono il loro posto almeno 8 volte su 10. I dettagli sono nella classifica qui sotto.`)); }

    const t = $<HTMLTableElement>('[data-lab-table]'), head = el('tr'), body = el('tbody');
    for (const h of ['Posto', 'Articolo', NAME[s.height], hold ? 'Tiene il posto' : 'Prima era']) { const th = el('th', h); th.setAttribute('scope', 'col'); head.append(th); }
    for (const [id, k] of list) {
      const n = byId.get(id)!, tr = el('tr'), th = el('th'), h = hold?.get(id), old = was.get(id);
      th.setAttribute('scope', 'row');
      const c = el('span', '', 'x3d-sub'); c.append(dot(lab.colour(id)), colourText(n));
      th.append(el('span', n.title), c);
      tr.append(el('td', k + '°'), th, el('td', show[s.height](r.value.get(id)!)), el('td', h ? Math.round(h.same * 100) + '%' : old === k ? '=' : old + '°'));
      if (h && h.min !== h.max) tr.lastElementChild!.append(' ', el('span', `${h.min}°–${h.max}°`));
      body.append(tr);
    }
    const thead = el('thead'); thead.append(head);
    t.replaceChildren(t.caption!, thead, body);

    // The legend lies over the scene: written only when it says something new, or the whole scene is painted again.
    const key = [s.height, s.colour, s.from].join();
    if (legend && legend.dataset.key !== key) {
      legend.dataset.key = key;
      const [a, b] = legend.children;
      a.textContent = `altezza = ${NAME[s.height]}${s.from ? ' visto da un articolo' : ''}${SPREAD.includes(s.height) ? ' (dal più basso al più alto)' : ''}`;
      b.textContent = `colore = ${s.colour}`;
      if (s.colour === 'livello') levels.forEach((l, i) => b.append(' ', dot(GROUP[i % GROUP.length]), l));
      if (s.colour === 'data') b.append(' ', dot(byDate(first)), 'più vecchio ', dot(byDate(first + span)), 'più recente');
    }
  }

  // The map first, the text a moment later: a slider sends many changes, and only the last one needs its ranking (EX2-3).
  let later = 0;
  function update(first = false, redraw = true) {
    if (redraw) lab.res = compute(nodes, edges, lab.state);
    controls();
    if (first) return results();
    clearTimeout(later); later = window.setTimeout(results, redraw ? 120 : 0);
    const q = toQuery(lab.state);
    history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
    if (redraw) onChange();
  }

  pane.addEventListener('input', (ev) => {
    const c = ev.target as HTMLInputElement & HTMLSelectElement, k = c.dataset.lab, s = lab.state;
    if (!k) return;
    if (k === 'height') { s.height = HEIGHTS.find((h) => h === c.value)!; if (s.height !== 'pagerank') { s.from = null; s.back = defaults().back; } }
    else if (k === 'colour') s.colour = COLOURS.find((x) => x === c.value)!;
    else if (k === 'tags') s.tags = c.checked;
    else if (k === 'from') { s.from = c.value || null; if (s.from) s.height = 'pagerank'; else s.back = defaults().back; if (s.from === s.without) s.without = null; }
    else if (k === 'without') { s.without = c.value || null; if (s.without && s.from === s.without) { s.from = null; s.back = defaults().back; } }
    else if (k === 'back') s.back = +c.value;
    else if (k === 'shake') s.shake = +c.value;
    else s.weights[k.slice(2) as (typeof WEIGHT_KEYS)[number]] = +c.value;
    update(false, k !== 'shake'); // shaking the weights says how firm the ranking is: the map stays as it is
  });
  $('[data-lab-reset]').addEventListener('click', () => { lab.state = defaults(); update(); pane.querySelector<HTMLElement>('summary')!.focus(); });
  update(true);
  return lab;
}
