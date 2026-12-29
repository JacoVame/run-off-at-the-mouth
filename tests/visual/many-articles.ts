// LEGGI4: the Leggi page as it will be with n articles. The built page is served with its article buttons repeated n
// times (order, address and level changed); nothing in the site knows about the test.
import type { Page } from '@playwright/test';

const LEVELS = ['tecnico', 'per-chiunque', 'scavare'];
export async function manyArticles(page: Page, n: number) {
  await page.route('**/leggi/', async (route) => {
    const res = await route.fetch(), html = await res.text();
    const real = [...html.matchAll(/<button type="button" class="l-cube"[\s\S]*?<\/button>/g)];
    const from = real[0].index, last = real[real.length - 1], to = last.index + last[0].length;
    const many = Array.from({ length: n }, (_, k) => {
      const i = n - 1 - k; // newest first, as the page lists them
      return real[i % real.length][0].replace(/data-n="\d+"/, `data-n="${i}"`).replace(/data-url="\/p\/([^"]*)\/"/, `data-url="/p/$1-${i}/"`)
        .replace(/data-lv="[^"]*"/, `data-lv="${LEVELS[i % 3]}"`);
    });
    await route.fulfill({ response: res, body: html.slice(0, from) + many.join('') + html.slice(to) });
  });
}
