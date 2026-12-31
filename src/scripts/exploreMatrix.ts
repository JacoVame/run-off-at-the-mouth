// Esplora, pane «Matrice» (spec RV31E): the map as a matrix, and what its closure, cycles, eigenvalues and singular
// values say, in words written from the numbers just computed. This file owns the pane and the choice (a pair, or an
// eigenvector on the map); the calculations are in lib/graph/spectral.ts and the scene stays in explore3d.ts.
import { dijkstra, pathTo, type Adj } from '../lib/graph/algo';
import { adjacency, closure, eigen, independentCycles, normalize, pieces, repeated, simpleCycles, svd, triangles, type Eigen, type Matrix } from '../lib/graph/spectral';
import type { LabEdge } from '../lib/graph/lab';

interface Item { id: string; title: string }
/** What the map shows for this pane: a chosen pair with the way between its cubes, or an eigenvector (-1..1 per cube). */
export type MatrixView = { way: string[] } | { of(id: string): number; legend: [string, string] };

const ZERO = 1e-9;
const num = (x: number, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−');
const whole = (n: number) => n.toLocaleString('it-IT');
const many = (n: number, one: string, more: string) => `${whole(n)} ${n === 1 ? one : more}`;
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const el = (tag: string, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };

export function attachMatrix(o: {
  pane: HTMLElement; nodes: Item[];
  /** The links that count now, with their distances, the cubes on the map, and the group of each. */
  now(): { edges: LabEdge[]; group: Map<string, number> };
  /** The choice changed from the pane: the scene follows. */
  onChange(): void;
}) {
  const byId = new Map(o.nodes.map((n) => [n.id, n])), title = (id: string) => `«${byId.get(id)!.title}»`;
  const $ = <T extends HTMLElement>(s: string) => o.pane.querySelector(s) as T;
  const say = (k: string, ...lines: string[]) => $(`[data-mx-${k}]`).replaceChildren(...lines.filter(Boolean).map((l) => el('p', l)));
  const which = $<HTMLSelectElement>('[data-mx="links"]'), norm = $<HTMLInputElement>('[data-mx="norm"]'), onMap = $<HTMLInputElement>('[data-mx="show"]');
  const row = $<HTMLSelectElement>('[data-mx="row"]'), col = $<HTMLSelectElement>('[data-mx="col"]'), grid = $<HTMLTableElement>('[data-mx-grid]');

  let ids: string[] = [], edges: LabEdge[] = [], all: Matrix = [], hand: Matrix = [], reach: boolean[][] = [];
  let pair: [number, number] | null = null, focus: [number, number] = [0, 0], spec: Eigen = { values: [], vectors: [] }, twin: boolean[] = [], k = 1;
  const directed = () => which.value === 'hand';

  // ---- The matrix and the pair.
  // By pair, for the two matrices: every cell asks for its link.
  let byPair: { all: Map<string, LabEdge>; hand: Map<string, LabEdge> } = { all: new Map(), hand: new Map() };
  const linkOf = (a: string, b: string) => byPair[directed() ? 'hand' : 'all'].get(a + '|' + b);
  function pairText(i: number, j: number): string {
    const a = title(ids[i]), b = title(ids[j]), e = linkOf(ids[i], ids[j]);
    if (i === j) return `${a} con sé stesso: vuota.`;
    if (e) return `${a} ${directed() ? '→' : '–'} ${b}: ${e.derived ? 'tag in comune' : e.type === 'about' ? 'parla di' : e.type}, distanza ${num(e.distance, e.distance % 1 ? 2 : 0)}.`;
    return `${a} ${directed() ? '→' : '–'} ${b}: nessun legame diretto${reach[i][j] ? ', ma ci si arriva passando da altri' : ''}.`;
  }
  /** The link itself, or the shortest way when there is none; the two cubes alone when there is no way either. */
  function way([i, j]: [number, number]): string[] {
    const a = ids[i], b = ids[j];
    if (i === j) return [a];
    if (linkOf(a, b)) return [a, b];
    const adj: Adj = new Map(ids.map((id) => [id, []]));
    for (const e of edges) {
      if (directed() && e.derived) continue;
      adj.get(e.a)!.push({ to: e.b, w: e.distance });
      if (!directed()) adj.get(e.b)!.push({ to: e.a, w: e.distance });
    }
    return pathTo(dijkstra(adj, a, b), a, b) ?? [a, b];
  }
  function drawGrid() {
    const m = directed() ? hand : all, top = Math.max(ZERO, ...m.flat()), head = el('tr'), body = el('tbody'), thead = el('thead');
    const th = (i: number, scope: string) => { const e = el('th', String(i + 1)); e.setAttribute('scope', scope); e.setAttribute('aria-label', byId.get(ids[i])!.title); e.title = byId.get(ids[i])!.title; return e; };
    head.append(el('td'), ...ids.map((_, j) => th(j, 'col'))); thead.append(head);
    m.forEach((r, i) => {
      const tr = el('tr'); tr.append(th(i, 'row'));
      r.forEach((x, j) => {
        const td = el('td'); td.tabIndex = -1; td.dataset.i = String(i); td.dataset.j = String(j); td.setAttribute('aria-label', pairText(i, j));
        // The square's area is the strength of the link; an empty square = reached only through others (hand-written links).
        if (x) { const s = el('i'); s.style.setProperty('--s', Math.sqrt(x / top).toFixed(3)); td.append(s); }
        else if (directed() && reach[i][j]) td.append(Object.assign(el('i'), { className: 'via' }));
        else if (i === j) td.className = 'diag';
        tr.append(td);
      });
      body.append(tr);
    });
    grid.style.setProperty('--n', String(ids.length));
    grid.replaceChildren(grid.caption!, thead, body);
    $('[data-mx-key]').replaceChildren(...ids.map((id) => el('li', byId.get(id)!.title)));
    focus = pair ?? [0, 0];
    mark();
  }
  const cell = ([i, j]: [number, number]) => grid.tBodies[0]?.rows[i]?.cells[j + 1];
  /** The chosen pair, on the matrix, in the two selects and in words. */
  function mark() {
    for (const c of grid.querySelectorAll('[aria-selected], .on')) { c.removeAttribute('aria-selected'); c.classList.remove('on'); }
    grid.querySelector('[tabindex="0"]')?.setAttribute('tabindex', '-1');
    cell(focus)?.setAttribute('tabindex', '0');
    row.value = pair ? ids[pair[0]] : ''; col.value = pair ? ids[pair[1]] : '';
    if (pair) {
      cell(pair)!.setAttribute('aria-selected', 'true');
      grid.tBodies[0].rows[pair[0]].cells[0].classList.add('on'); grid.tHead!.rows[0].cells[pair[1] + 1].classList.add('on');
    }
    const w = pair && way(pair);
    $('[data-mx-pair]').textContent = !pair ? 'Scegli una casella: la mappa accende il legame.' : pairText(...pair) + (w!.length > 2 ? ` Il cammino più breve: ${w!.map((id) => byId.get(id)!.title).join(' → ')}.` : '');
  }
  function choose(p: [number, number] | null) {
    pair = p; if (p) { focus = p; onMap.checked = false; }
    mark(); o.onChange();
  }
  const cellOf = (t: EventTarget | null) => { const c = (t as Element).closest<HTMLElement>('td[data-i]'); return c && ([+c.dataset.i!, +c.dataset.j!] as [number, number]); };
  grid.addEventListener('click', (ev) => { const p = cellOf(ev.target); if (p) { choose(p); cell(p)!.focus(); } });
  grid.addEventListener('keydown', (ev) => {
    const p = cellOf(ev.target), n = ids.length - 1;
    if (!p) return;
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(p); return; }
    const to = ({ ArrowUp: [p[0] - 1, p[1]], ArrowDown: [p[0] + 1, p[1]], ArrowLeft: [p[0], p[1] - 1], ArrowRight: [p[0], p[1] + 1], Home: [p[0], 0], End: [p[0], n] } as Record<string, [number, number]>)[ev.key];
    if (!to) return;
    ev.preventDefault();
    focus = [Math.min(n, Math.max(0, to[0])), Math.min(n, Math.max(0, to[1]))];
    cell(p)!.tabIndex = -1; cell(focus)!.tabIndex = 0; cell(focus)!.focus();
  });
  for (const s of [row, col]) s.addEventListener('change', () => { const i = ids.indexOf(row.value), j = ids.indexOf(col.value); if (i >= 0 && j >= 0) choose([i, j]); else if (pair) { const keep = s.value; choose(null); s.value = keep; } });

  // ---- Closure and cycles.
  function links() {
    const n = ids.length, pairs = (n * (n - 1)) / 2, p = pieces(all), c = closure(all), joined = sum(c.map((r, i) => r.filter((x, j) => x && j > i).length));
    const d = closure(hand), direct = sum(hand.map((r) => r.filter(Boolean).length)), far = sum(d.map((r, i) => r.filter((x, j) => x && j !== i).length));
    say('closure',
      n < 2 ? 'Un cubo solo: non c\'è niente da collegare.' : p === 1 ? `Con tutti i legami, senza direzione: un pezzo solo. Da ogni cubo si arriva a ogni altro, ${many(pairs, 'coppia', 'coppie')} su ${whole(pairs)}.`
        : `Con tutti i legami, senza direzione: ${p} pezzi separati. Sono collegate ${many(joined, 'coppia', 'coppie')} su ${whole(pairs)}.`,
      !direct ? 'Nessun legame scritto da me, qui.'
        : `Con i soli legami scritti da me, nel loro verso: ${many(direct, 'coppia ha', 'coppie hanno')} un legame diretto e ${many(far, 'è raggiungibile', 'sono raggiungibili')}. ${far === direct ? 'Nessuna passa solo da altri cubi.' : `${far - direct === 1 ? 'Una passa' : `${whole(far - direct)} passano`} solo da altri cubi: nella matrice dei soli legami scritti da me ${far - direct === 1 ? 'è il quadrato vuoto' : 'sono i quadrati vuoti'}.`}`);
    const m = sum(all.map((r) => r.filter(Boolean).length)) / 2, free = independentCycles(all), t = triangles(all);
    say('cycles', free ? `Senza direzione: ${many(free, 'ciclo indipendente', 'cicli indipendenti')}, cioè ${many(m, 'legame', 'legami')} − ${many(n, 'cubo', 'cubi')} + ${many(p, 'pezzo', 'pezzi')}. Sono i legami da togliere perché non resti nessun giro. I triangoli sono ${whole(t)}.` : 'Senza direzione: nessun ciclo.');
  }
  function walks() {
    const d = simpleCycles(hand, true), u = simpleCycles(all, false), least = (c: { exact: boolean }) => (c.exact ? '' : 'almeno ');
    const p = $('[data-mx-walks]');
    p.textContent = '';
    p.append(el('p', d.count || !d.exact ? `Con i legami scritti da me, nel loro verso: ${least(d)}${many(d.count, 'ciclo', 'cicli')}.` : 'Con i legami scritti da me, nel loro verso: nessun ciclo. Seguendo le frecce non si torna mai al punto di partenza.'));
    if (u.count || !u.exact) p.append(el('p', `Una curiosità: i giri che non passano due volte dallo stesso cubo sono ${least(u)}${whole(u.count)}. Crescono in fretta con i legami, e non dicono se la mappa è migliore.`));
  }

  // ---- Eigenvalues, eigenvectors, singular values.
  function spectrum() {
    spec = eigen(norm.checked ? normalize(all) : all); twin = repeated(spec.values);
    const v = spec.values, n = ids.length, p = pieces(all), alone = all.filter((r) => !r.some(Boolean)).length;
    k = Math.min(k, n - 1);
    $('[data-mx-values]').textContent = v.map((x) => num(x)).join(' · ');
    say('spectrum',
      norm.checked ? `Con la normalizzazione stanno tutti fra −1 e 1, e chi ha molti legami non pesa di più solo per questo. Gli 1 sono tanti quanti i pezzi con almeno un legame: qui ${p - alone}.`
        : `Il più grande, ${num(v[0])}, dice quanto è fitto il nucleo più collegato. Da solo non ha un'unità che si possa leggere.`,
      norm.checked && p > alone ? (v[n - 1] > -1 + ZERO ? `Il più piccolo è ${num(v[n - 1])}. Se fosse −1, un pezzo si dividerebbe in due lati con legami solo da un lato all'altro: qui non succede.` : 'Il più piccolo è −1: almeno un pezzo si divide in due lati, con legami solo da un lato all\'altro.') : '',
      sides());
    vector();
  }
  /** Fiedler (1975): on a map in one piece, with no cube at zero, the signs of the second eigenvector give two connected parts. */
  function sides(): string {
    if (ids.length < 2) return '';
    if (pieces(all) > 1) return 'La mappa non è in un pezzo solo: i segni del secondo autovettore non la dividono in due parti unite.';
    const v = spec.vectors[1], up = v.filter((x) => x > ZERO).length, down = v.filter((x) => x < -ZERO).length;
    if (twin[1] || up + down < v.length) return '';
    return `I segni del secondo autovettore dividono la mappa in due parti, ${many(up, 'cubo', 'cubi')} e ${many(down, 'cubo', 'cubi')}, e ciascuna resta unita al suo interno.`;
  }
  function vector() {
    const n = ids.length, v = spec.vectors[k], own = !!v && !twin[k];
    $('[data-mx-n]').textContent = n ? `${k + 1} di ${n}` : '—';
    onMap.disabled = !own; if (!own) onMap.checked = false;
    const same = own || !v ? 0 : spec.values.filter((x) => Math.abs(x - spec.values[k]) < ZERO * Math.max(1, Math.abs(spec.values[0]))).length;
    $('[data-mx-vector]').textContent = !v ? '' : own ? `Autovalore ${num(spec.values[k])}. Ogni cubo ha un numero: conta quanto è grande e da che parte sta, più o meno. Il segno da solo è una convenzione: scambiare tutti i più con i meno non cambia nulla.`
      : `Autovalore ${num(spec.values[k])}, che compare ${same} volte: valori uguali non hanno un autovettore proprio, e qui non lo mostro.`;
    const body = $<HTMLTableElement>('[data-mx-parts]').tBodies[0];
    body.replaceChildren(...(own ? ids.map((id, i) => [id, v[i]] as const).sort((a, b) => b[1] - a[1]).map(([id, x]) => { const tr = el('tr'), th = el('th', byId.get(id)!.title); th.setAttribute('scope', 'row'); tr.append(th, el('td', (num(x) !== '0,00' && x > 0 ? '+' : '') + num(x))); return tr; }) : []));
    $('[data-mx-parts]').hidden = !own;
  }
  /** The names with the largest weight, or null when equal singular values leave no first (Kleinberg's assumption). */
  function calls() {
    const s = svd(hand), q = s.values.map((x) => x * x), tot = sum(q), h = s.values.slice(0, s.rank);
    if (!s.rank) return say('svd', 'Nessun legame scritto da me, qui: niente da leggere.');
    const first = (v: number[]) => { const t = Math.max(...v), l = ids.filter((_, i) => v[i] > t - 1e-6); return `${l.slice(0, 3).map(title).join(', ')}${l.length > 3 ? ` e altri ${l.length - 3}` : ''} (${num(t)}${l.length > 1 ? ' ciascuno' : ''})`; };
    const top = Math.min(3, s.rank);
    say('svd',
      `Valori singolari diversi da zero: ${s.rank}. ${h.map((x) => num(x)).join(' · ')}.`,
      top < s.rank ? `I primi ${top} bastano per il ${Math.round((100 * sum(q.slice(0, top))) / tot)}% della somma dei quadrati: il resto aggiunge poco.` : '',
      repeated(s.values)[0] ? 'I primi due sono uguali: non c\'è un primo posto da indicare.'
        : `Richiama di più: ${first(s.left[0])}. È richiamato di più: ${first(s.right[0])}.`);
  }

  // ---- When it runs: only while the pane is open. The matrix first, the counts and the spectra in their own tasks.
  let stale = true, turn = 0;
  function render() {
    stale = false;
    const { edges: e, group } = o.now(), keep = pair && pair.map((i) => ids[i]), mine = ++turn;
    edges = e;
    byPair = { all: new Map(e.flatMap((x) => [[x.a + '|' + x.b, x], [x.b + '|' + x.a, x]] as const)), hand: new Map(e.filter((x) => !x.derived).map((x) => [x.a + '|' + x.b, x])) };
    ids = o.nodes.filter((n) => group.has(n.id)).sort((a, b) => group.get(a.id)! - group.get(b.id)! || a.title.localeCompare(b.title, 'it')).map((n) => n.id);
    const at = keep?.map((id) => ids.indexOf(id));
    pair = at && at.every((i) => i >= 0) ? (at as [number, number]) : null;
    all = adjacency(ids, edges); hand = adjacency(ids, edges, true); reach = closure(directed() ? hand : all);
    for (const s of [row, col]) for (const x of s.options) x.disabled = !!x.value && !group.has(x.value);
    drawGrid();
    delete o.pane.dataset.done; $('[data-mx-walks]').replaceChildren(el('p', 'Conto i giri…'));
    const task = (f: () => void, then?: () => void) => setTimeout(() => { if (mine !== turn) return; f(); then?.(); });
    task(links, () => task(spectrum, () => task(calls, () => task(walks, () => { o.pane.dataset.done = 'true'; }))));
  }
  which.addEventListener('change', () => { reach = closure(directed() ? hand : all); drawGrid(); if (pair) o.onChange(); });
  norm.addEventListener('change', () => { const was = onMap.checked; spectrum(); if (was) o.onChange(); });
  onMap.addEventListener('change', () => { if (onMap.checked) pair = null; mark(); o.onChange(); });
  o.pane.addEventListener('click', (ev) => {
    const by = (ev.target as Element).closest<HTMLElement>('[data-mx-go]')?.dataset.mxGo;
    if (!by || !ids.length) return;
    k = (k + +by + ids.length) % ids.length;
    const was = onMap.checked; vector(); if (was) o.onChange();
  });

  return {
    /** The pane was just shown. */
    shown() { if (stale && !o.pane.hidden) render(); },
    view(): MatrixView | null {
      if (pair) return { way: way(pair) };
      if (!onMap.checked) return null;
      const v = spec.vectors[k], top = Math.max(...v.map(Math.abs)), of = new Map(ids.map((id, i) => [id, Math.abs(v[i]) < ZERO ? 0 : v[i] / top]));
      return { of: (id) => of.get(id) ?? 0, legend: [`altezza = peso nell'autovettore ${k + 1}`, 'colore = segno'] };
    },
    /** The map shows something else now. */
    clear() { if (!pair && !onMap.checked) return; pair = null; onMap.checked = false; mark(); },
    /** The links changed: the numbers are written again when the pane is seen. */
    relab() { pair = null; onMap.checked = false; stale = true; turn++; this.shown(); },
  };
}
