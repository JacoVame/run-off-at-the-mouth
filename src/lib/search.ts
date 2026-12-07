// Search on /leggi/ (spec F4, F4-S1…S5; author decisions 2026-12-07): an in-house index of title, description, tags,
// series and level only (never the full text), written into the page at build time and filtered in the browser.
// Pure functions: shared by the page (build), the browser script and the tests.

export interface IndexEntry {
  /** Post id (`/p/{id}/`). */
  id: string;
  title: string;
  description: string;
  tags: string[];
  /** Series title, or «Saggi». */
  group: string;
  /** Level label as shown on the site. */
  level: string;
}

/** Lower case, accents removed, apostrophes and punctuation turned into spaces, spaces collapsed. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** The searchable text of an entry, folded once. */
export function haystack(e: IndexEntry): string {
  return ' ' + fold([e.title, e.description, e.tags.join(' '), e.group, e.level].join(' ')) + ' ';
}

/** Words of a query (folded). An empty query has no words and matches everything. */
export function terms(q: string): string[] {
  const f = fold(q);
  return f ? f.split(' ') : [];
}

/** Every word of the query must appear in the entry, as the start of a word or inside one. */
export function matches(hay: string, words: string[]): boolean {
  return words.every((w) => hay.includes(w));
}

/** Ids of the entries matching the query, in index order. */
export function search(index: IndexEntry[], q: string): string[] {
  const words = terms(q);
  return index.filter((e) => matches(haystack(e), words)).map((e) => e.id);
}
