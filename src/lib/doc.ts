// «Come è fatto» (spec docs/spec/DOC-how-its-done.md). Like the colophon, the section is NOT published automatically
// (DOC-2): it stays out of the built site, and out of the footer and the colophon, until the author approves the copy
// by setting DOC_APPROVED to true. Until then it is visible only in `astro dev` and in builds with DOC_PREVIEW=1
// (tests and author previews; never set it in a production workflow). scripts/check-dist.mjs enforces this.
// Plain TypeScript, no Astro imports: check-dist.mjs imports this file directly.

export const DOC_APPROVED = false;

export const DOC_BASE = '/come-e-fatto/';

/** The public repository: file sources in the pages link here (DOC-D7). */
export const REPO_URL = 'https://github.com/JacoVame/run-off-at-the-mouth';

/** Whether the section is built and linked. */
export function docVisible(dev: boolean, preview: string | undefined): boolean {
  return DOC_APPROVED || dev || preview === '1';
}

/** The seven questions, in the order of the outline (DOC-D5, revised 2026-12-08). Slugs and wording await DOC-13. */
export const DOC_PAGES = [
  { slug: 'parti', question: 'Di quali parti è fatto il sito?' },
  { slug: 'pagine', question: 'Come nasce una pagina?' },
  { slug: 'pubblicazione', question: 'Come va online un articolo?' },
  { slug: 'controlli', question: 'Che cosa impedisce che qualcosa si rompa?' },
  { slug: 'musica', question: 'Come funziona la musica?' },
  { slug: 'metodo', question: 'Con quale metodo si lavora?' },
  { slug: 'decisioni', question: 'Perché è fatto così?' },
] as const;

/** Words that must never appear on these pages (DOC-14: internal details kept out, author decision 2026-12-08). */
export const DOC_FORBIDDEN = [/linkedin/i, /\bGSD\b/, /get-shit-done/i, /\bccr-[0-9a-z-]+/i, /session_[0-9A-Za-z]+/];
