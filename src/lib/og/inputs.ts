// What each preview image says, and its alt text (spec F4-O; variant A, author 2026-12-07). Italian: reader-facing.
// The site-wide image reuses the site's own description; no new copy.
import type { OgInput } from './render.ts';

const SHORT_DATE = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' });

export const SITE_OG: OgInput = { meta: 'Voli pindarici, con metodo', title: 'Scrivo di numeri, suoni e programmi' };
export const SITE_OG_ALT = 'La frase «Scrivo di numeri, suoni e programmi» su fondo scuro, con il cubo a tre colori del sito.';

export interface PostFacts { title: string; groupLabel: string; level: string; publishedAt: Date }

export function postOg(p: PostFacts): OgInput {
  return { lead: p.groupLabel, meta: `${p.level} · ${SHORT_DATE.format(p.publishedAt)}`, title: p.title };
}

export function postOgAlt(p: PostFacts): string {
  return `Il titolo «${p.title}» su fondo scuro, con «${p.groupLabel} · ${p.level} · ${SHORT_DATE.format(p.publishedAt)}» e il cubo a tre colori del sito.`;
}
