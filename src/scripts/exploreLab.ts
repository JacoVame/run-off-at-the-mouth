// Esplora, pane «Prova» (spec EX2a): the reader's experiments on the map. This file owns the controls, the address and
// the results as text; the measures are in lib/graph/lab.ts and the scene stays in explore3d.ts.
import { COLOURS, HEIGHTS, WEIGHT_KEYS, compute, defaults, dropLate, fromQuery, isLate, loss, ranking, solidity, toQuery, valuesOf, type Height, type LabEdge, type LabNode, type LabResult, type LabState } from '../lib/graph/lab';

/** [essay, essay, closeness of the words, the words that weigh most] (lib/graph/words.ts). */
export type LabWords = [string, string, number, string[]][];
export interface LabItem extends LabNode { kind: 'post' | 'concept'; title: string; label: string; publishedAt: number | null }
export interface Lab {
  state: LabState;
  res: LabResult;
  /** 0..1, how tall the cube stands; null = the measure says nothing about it. */
  tall(id: string): number | null;
  colour(id: string): string;
  changed(): boolean;
  /** The heights now show the propagation from this title, or the chosen measure again (null): the legend says which. */
  follows(source: string | null): void;
  /** Another pane decides heights and colours (height, colour, both signs named), or nobody (null). */
  lent(lines: [string, string] | null): void;
}

const GROUP = ['var(--face1)', 'var(--face2)', 'var(--face3)', 'var(--link)', 'var(--hi)', 'var(--struct)'];
const NAME: Record<Height, string> = { pagerank: 'PageRank', ponte: 'ponte', vicinanza: 'vicinanza', legami: 'numero di legami', gulpease: 'Gulpease', minuti: 'minuti di lettura' };
const it = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
const show: Record<Height, (x: number) => string> = {
  pagerank: (x) => it(x * 100) + '%', ponte: (x) => it(x), vicinanza: (x) => it(x, 2), legami: String, gulpease: String, minuti: (x) => x + ' min',
};
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export function attachLab(pane: HTMLElement, legend: HTMLElement | null, nodes: LabItem[], edges: LabEdge[], words: LabWords, onChange: () => void): Lab {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const $ = <T extends HTMLElement>(s: string) => pane.querySelector(s) as T;
  const title = (id: string) => `«${byId.get(id)!.title}»`;
  const levels = [...new Set(nodes.filter((n) => n.kind === 'post').map((n) => n.label))].sort();
  const dates = [...new Set(nodes.filter((n) => n.publishedAt !== null).map((n) => n.publishedAt!))].sort((a, b) => a - b), first = Math.min(...dates), span = Math.max(1, Math.max(...dates) - first);
  const byDate = (t: number) => `color-mix(in oklab, var(--hi) ${Math.round(((t - first) / span) * 100)}%, var(--struct))`;
  const ctl = (k: string) => $<HTMLInputElement & HTMLSelectElement>(`[data-lab="${k}"]`);

  let spreads: string | null = null, lent: [string, string] | null = null;
  const lab: Lab = {
    state: fromQuery(location.search, nodes),
    res: null as unknown as LabResult,
    tall(id) {
      const x = lab.res.value.get(id);
      if (x === null || x === undefined) return null;
      // From the lowest to the highest value, for every measure: a small change must show (RV31D-D3). The legend says so.
      const all = [...lab.res.value.values()].filter((v): v is number => v !== null), hi = Math.max(...all), lo = Math.min(...all);
      return hi > lo ? (x - lo) / (hi - lo) : 0;
    },
    colour(id) {
      const n = byId.get(id)!;
      if (lab.state.colour === 'gruppo') return GROUP[(lab.res.group.get(id) ?? 0) % GROUP.length];
      if (n.kind === 'concept') return 'var(--muted)';
      return lab.state.colour === 'livello' ? GROUP[levels.indexOf(n.label) % GROUP.length] : byDate(n.publishedAt!);
    },
    changed: () => toQuery(lab.state) !== '',
    follows(source) { if (source !== spreads) { spreads = source; legendText(); } },
    lent(lines) { lent = lines; legendText(); },
  };

  const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const dot = (c: string) => { const d = el('span', '', 'x3d-dot'); d.style.background = c; d.setAttribute('aria-hidden', 'true'); return d; };
  const day = (t: number) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' });
  const colourText = (n: LabItem) => (lab.state.colour === 'gruppo' ? 'gruppo ' + ((lab.res.group.get(n.id) ?? 0) + 1) : n.kind === 'concept' ? 'concetto' : lab.state.colour === 'livello' ? n.label
    : day(n.publishedAt!));

  /** The controls say what the state is (first load, reset, or a control that switched another one). */
  function controls() {
    const s = lab.state;
    ctl('height').value = s.height; ctl('colour').value = s.colour;
    for (const k of WEIGHT_KEYS) { ctl('w-' + k).value = String(s.weights[k]); $(`[data-out="w-${k}"]`).textContent = String(s.weights[k]).replace('.', ','); }
    ctl('tags').checked = s.tags; ctl('from').value = s.from ?? ''; ctl('without').value = s.without ?? '';
    ctl('back').value = String(s.back); ctl('back').disabled = !s.from; $('[data-out="back"]').textContent = Math.round(s.back * 100) + '%';
    ctl('resolution').value = String(s.resolution); $('[data-out="resolution"]').textContent = String(s.resolution).replace('.', ',');
    const at = ctl('until'); at.max = String(dates.length); at.value = String(s.until === null ? dates.length : dates.indexOf(s.until) + 1);
    const when = s.until === null ? 'oggi' : day(s.until); $('[data-out="until"]').textContent = when; at.setAttribute('aria-valuetext', when);
    for (const k of ['from', 'without']) for (const o of pane.querySelectorAll<HTMLOptionElement>(`[data-lab="${k}"] option`)) o.disabled = isLate(s, byId.get(o.value));
    ctl('words').value = String(s.words); $('[data-out="words"]').textContent = it(s.words, 2);
    ctl('shake').value = String(s.shake); $('[data-out="shake"]').textContent = s.shake ? 'fino a × ' + it(1 + s.shake) : 'spento';
    pane.querySelectorAll<HTMLElement>('[data-of]').forEach((p) => { p.hidden = p.dataset.of !== s.height; });
    const on: Record<string, boolean> = { show: s.height !== 'pagerank' || s.colour !== 'gruppo', weights: !s.tags || WEIGHT_KEYS.some((k) => s.weights[k] !== defaults().weights[k]), from: !!s.from, without: !!s.without, shake: s.shake > 0, groups: s.resolution !== 1, until: s.until !== null, words: s.words !== defaults().words };
    pane.querySelectorAll<HTMLElement>('[data-on]').forEach((m) => { m.hidden = !on[m.dataset.on!]; });
    $<HTMLButtonElement>('[data-lab-reset]').disabled = !lab.changed();
  }

  const plainOf: Partial<Record<Height, Map<string, number | null>>> = {};
  function results() {
    const s = lab.state, r = lab.res;
    // Compared with the untouched map on the same measure, without the essay taken away.
    plainOf[s.height] ??= valuesOf(nodes, edges, { ...defaults(), height: s.height });
    const plain = new Map(plainOf[s.height]);
    for (const id of plain.keys()) if (!r.value.has(id)) plain.delete(id);
    const was = ranking(plain), list = [...r.rank].sort((a, b) => a[1] - b[1]);
    const moved = list.filter(([id, k]) => was.get(id) !== k).length, firsts = list.filter(([, k]) => k === 1).map(([id]) => title(id));
    const say = [`Altezza: ${NAME[s.height]}.`, `Al primo posto: ${firsts.slice(0, 3).join(', ')}${firsts.length > 3 ? ` e altri ${firsts.length - 3}` : ''}.`];
    if (toQuery({ ...s, shake: 0, height: 'pagerank', colour: 'gruppo', resolution: 1, words: defaults().words })) say.push(moved ? `${many(moved, 'cambia', 'cambiano')} posto, su ${list.length}.` : 'Nessuno cambia posto.');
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

    const teams = $('[data-lab-groups]'), by = new Map<number, string[]>(); teams.textContent = '';
    for (const [id, g] of r.group) by.set(g, [...(by.get(g) ?? []), byId.get(id)!.title]);
    teams.append(el('p', `${many(by.size, 'gruppo', 'gruppi')}:`));
    const ol = el('ol');
    for (const [g, names] of [...by].sort((a, b) => a[0] - b[0])) { const li = el('li'); li.append(dot(GROUP[g % GROUP.length]), names.join(', ')); ol.append(li); }
    teams.append(ol);

    const count = $('[data-lab-until]'), posts = [...r.value.keys()].filter((id) => byId.get(id)!.kind === 'post').length;
    count.textContent = `${many(posts, 'articolo', 'articoli')}, ${many(r.edges.length, 'legame', 'legami')}, ${many(by.size, 'gruppo', 'gruppi')}.`;

    const pairs = $('[data-lab-words]'); pairs.textContent = '';
    const linked = new Map(edges.map((e) => [[e.a, e.b].sort().join('|'), e])), of = (p: LabWords[number]) => linked.get([p[0], p[1]].sort().join('|'));
    const onMap = words.filter((p) => r.value.has(p[0]) && r.value.has(p[1]));
    const list3 = (head: string, none: string, all: LabWords) => {
      pairs.append(el('h3', head));
      if (!all.length) { pairs.append(el('p', none)); return; }
      const ul = el('ul');
      for (const p of all.slice(0, 6)) ul.append(el('li', `${title(p[0])} – ${title(p[1])}: ${it(p[2], 2)}${of(p)?.derived ? ', con tag in comune' : ''}${p[3].length ? ` (${p[3].join(', ')})` : ''}`));
      pairs.append(ul);
      if (all.length > 6) pairs.append(el('p', `E ${many(all.length - 6, 'altra coppia', 'altre coppie')}.`));
    };
    list3('Parole simili, nessun legame scritto da me', 'Nessuna coppia, a questa soglia.', onMap.filter((p) => p[2] >= s.words && (of(p)?.derived ?? true)));
    list3('Legame scritto da me, parole diverse', 'Nessuna coppia, a questa soglia.', onMap.filter((p) => p[2] < s.words && of(p)?.derived === false).reverse());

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

    legendText();
  }
  // The legend lies over the scene: written only when it says something new, or the whole scene is painted again.
  function legendText() {
    const s = lab.state, key = lent ? lent.join() : [s.height, s.colour, s.from, spreads].join();
    if (legend && legend.dataset.key !== key) {
      legend.dataset.key = key;
      const [a, b] = legend.children;
      if (lent) { a.textContent = lent[0]; b.textContent = lent[1]; b.append(' ', dot('var(--mk-up)'), 'più ', dot('var(--mk-down)'), 'meno'); return; }
      a.textContent = spreads ? `altezza = propagazione da «${spreads}»` : `altezza = ${NAME[s.height]}${s.from ? ' visto da un articolo' : ''} (dal più basso al più alto)`;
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
    else if (k === 'resolution') { s.resolution = +c.value; s.colour = 'gruppo'; }
    else if (k === 'until') { s.until = +c.value >= dates.length ? null : dates[+c.value - 1]; dropLate(s, nodes); }
    else if (k === 'words') s.words = +c.value;
    else s.weights[k.slice(2) as (typeof WEIGHT_KEYS)[number]] = +c.value;
    update(false, k !== 'shake' && k !== 'words'); // these two only write text: the map stays as it is
  });
  $('[data-lab-reset]').addEventListener('click', () => { lab.state = defaults(); update(); pane.querySelector<HTMLElement>('summary')!.focus(); });
  update(true);
  return lab;
}
