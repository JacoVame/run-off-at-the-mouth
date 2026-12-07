// Search on /leggi/ (spec F4, F4-S1…S3): filters the list and tells the sphere (leggi3d.ts) which articles to keep,
// through an `l:filter` event on the document with the matching post ids. The index is in the page (#l-index); the
// field is shown only here, with JS: without JS the whole list stays and there is nothing to filter.
import { haystack, matches, terms, type IndexEntry } from '../lib/search';

export interface FilterDetail { ids: Set<string>; query: string }

const form = document.querySelector<HTMLFormElement>('[data-l-search]');
const raw = document.getElementById('l-index');
if (form && raw) init(form, JSON.parse(raw.textContent || '[]') as IndexEntry[]);

function init(form: HTMLFormElement, index: IndexEntry[]) {
  const field = form.querySelector<HTMLInputElement>('input[type="search"]')!;
  const status = form.querySelector<HTMLElement>('.l-status')!;
  const hays = index.map((e) => ({ id: e.id, hay: haystack(e) }));
  const items = [...document.querySelectorAll<HTMLElement>('.l3d-list .l-item')];
  const groups = [...document.querySelectorAll<HTMLElement>('.l3d-list .group')];
  form.hidden = false;
  form.addEventListener('submit', (ev) => ev.preventDefault()); // Enter keeps the filter; nothing to send

  let last: string | null = null;
  function apply() {
    const query = field.value;
    if (query === last) return;
    last = query;
    const words = terms(query);
    const ids = new Set(hays.filter((h) => matches(h.hay, words)).map((h) => h.id));
    for (const it of items) it.hidden = !ids.has(it.dataset.post!);
    for (const g of groups) {
      const shown = g.querySelectorAll('.l-item:not([hidden])').length;
      g.hidden = shown === 0;
      const c = g.querySelector('.count');
      if (c) c.textContent = String(shown);
    }
    const n = ids.size, all = index.length;
    status.textContent = !words.length ? ''
      : n === 0 ? `Nessun articolo corrisponde a «${query.trim()}». Prova con un'altra parola.`
      : n === all ? `Tutti i ${all} articoli corrispondono.`
      : `${n} ${n === 1 ? 'articolo' : 'articoli'} su ${all}.`;
    document.dispatchEvent(new CustomEvent<FilterDetail>('l:filter', { detail: { ids, query } }));
  }
  field.addEventListener('input', apply);
  field.addEventListener('search', apply); // the clear button of type=search
  field.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && field.value) { ev.stopPropagation(); field.value = ''; apply(); } });
  // A value restored by the browser (back/forward) filters as soon as both scripts are ready.
  requestAnimationFrame(() => { if (field.value) apply(); });
  addEventListener('pageshow', () => { last = null; if (field.value) apply(); });
}
