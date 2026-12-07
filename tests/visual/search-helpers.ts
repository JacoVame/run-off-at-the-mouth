// Shared by leggi.spec.ts and leggi-fixture.spec.ts (F4-S1): the page's own index and one query per field type.
import type { Page } from '@playwright/test';

export const indexOf = (page: Page) => page.evaluate(() => JSON.parse(document.getElementById('l-index')!.textContent!) as { id: string; title: string; description: string; tags: string[]; group: string; level: string }[]);
export const shownIds = (page: Page) => page.evaluate(() => ({
  list: [...document.querySelectorAll<HTMLElement>('.l3d-list .l-item:not([hidden])')].map((e) => e.dataset.post!).sort(),
  keys: [...document.querySelectorAll<HTMLElement>('.l-cube:not([hidden])')].map((b) => b.dataset.url!.replace(/^\/p\/|\/$/g, '')).sort(),
  lit: [...document.querySelectorAll<HTMLElement>('.l3d-svg .x-cube:not(.off)')].length,
}));
export async function searchCases(page: Page) {
  const { search } = await import('../../src/lib/search');
  const idx = await indexOf(page);
  const e = idx[idx.length - 1], word = (s: string) => s.split(/\s+/).find((w) => w.length > 4) ?? s;
  return { idx, search, cases: [
    ['title', word(e.title)], ['description', word(e.description)], ['tag', e.tags.find((t) => !/trucco/.test(t)) ?? e.tags[0]],
    ['series', /Saggi/.test(e.group) ? 'saggi' : e.group], ['level', e.level], ['no match', 'qqqzzz'],
  ] as [string, string][] };
}

