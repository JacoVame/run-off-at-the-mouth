// Source checks for the «Come è fatto» pages (spec docs/spec/DOC-how-its-done.md, DOC-3, DOC-4, DOC-14), used by
// scripts/check-dist.mjs on the built pages and by tests/doc-sources.test.ts on fixtures. Sources are the links that
// src/lib/markdown/rehype-repo-sources.mjs marks with data-src (a repository path, or ci:<run id>) and data-symbol.
// Rules: every paragraph and list item of the page body cites at least one source; every repository source exists
// and, when it names a symbol, the symbol occurs in that file. Nested lists are refused, so that each list item is
// checked on its own text.
import { existsSync, readFileSync, statSync } from 'node:fs';

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");

/** The page body: the content of <article class="doc-body">, or null. */
export function docBody(html) {
  const m = html.match(/<article class="doc-body"[^>]*>([\s\S]*?)<\/article>/);
  return m ? m[1] : null;
}

/** Sources (data-src, data-symbol) found in a fragment of HTML. */
export function sourcesIn(fragment) {
  return [...fragment.matchAll(/<a\b([^>]*)>/g)]
    .map(([, attrs]) => ({ src: attrs.match(/\bdata-src="([^"]*)"/)?.[1], symbol: attrs.match(/\bdata-symbol="([^"]*)"/)?.[1] }))
    .filter((s) => s.src)
    .map((s) => ({ src: decode(s.src), symbol: s.symbol === undefined ? undefined : decode(s.symbol) }));
}

/** Checks one built page; `root` is the repository root. Returns a list of failures (empty when the page passes). */
export function checkDocPage(html, root = '.') {
  const errors = [];
  const body = docBody(html);
  if (body === null) return ['no <article class="doc-body">'];
  if (/<li\b[^>]*>(?:(?!<\/li>)[\s\S])*<(?:ul|ol)\b/.test(body)) errors.push('nested list (each list item must stand alone)');
  const blocks = [...body.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)];
  if (!blocks.length) errors.push('no paragraph or list item');
  for (const [, tag, inner] of blocks) {
    if (!sourcesIn(inner).length) errors.push(`${tag} without a source: «${decode(inner.replace(/<[^>]+>/g, '')).trim().slice(0, 60)}»`);
  }
  for (const { src, symbol } of sourcesIn(body)) {
    if (/^ci:\d+$/.test(src)) continue;
    const path = `${root}/${src}`;
    if (!existsSync(path) || !statSync(path).isFile()) { errors.push(`source ${src} does not exist`); continue; }
    if (symbol && !readFileSync(path, 'utf8').includes(symbol)) errors.push(`source ${src} has no «${symbol}»`);
  }
  return errors;
}
