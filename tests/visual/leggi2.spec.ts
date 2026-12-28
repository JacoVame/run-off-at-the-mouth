import { test, expect, type Page } from '@playwright/test';

// LEGGI2 (spec docs/spec/LEGGI2-essay-sections.md): every section of every essay is reachable with ↓ and ↑, in order,
// one step each, also when several sections start on the same page (continuous flow, F4e-3); the heading of the current
// section is on the page shown; nothing of the text is lost (every h2 of the source is in the sections index).
const SIZES: [number, number][] = [[1920, 1080], [1440, 900], [1280, 720], [820, 1180], [390, 844], [360, 740]];

async function slugs(page: Page) {
  await page.goto('/leggi/');
  return page.evaluate(() => [...new Set([...document.querySelectorAll<HTMLAnchorElement>('a[href^="/p/"]')].map((a) => a.pathname.split('/')[2]).filter(Boolean))]);
}

test('LEGGI2-1/2 · every section reachable with ↓ and ↑, one step each, heading on the page shown', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch { /* none */ } });
  const all = await slugs(page);
  expect(all.length).toBeGreaterThan(5);
  const report: string[] = [];
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    for (const slug of all) {
      await page.goto(`/p/${slug}/`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const lab = (e: Element) => e.textContent!.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim();
        const view = document.querySelector('[data-reader-view]')!;
        const heads = [...document.querySelectorAll('.prose h2')].filter((x) => lab(x));
        const index = [...document.querySelectorAll('.reader-rail a')].map((a) => a.textContent!);
        const num = () => Number(/Sezione (\d+)\//.exec(document.querySelector('.st-long')!.textContent!)![1]);
        const headOnPage = () => {
          const cur = document.querySelector('.reader-rail a[aria-current]')!.textContent!;
          if (cur === 'Inizio' || cur === 'Altre letture') return true;
          const v = view.getBoundingClientRect();
          return heads.some((x) => lab(x) === cur && [...x.getClientRects()].some((q) => q.left >= v.left - 2 && q.right <= v.right + 2));
        };
        const fwd: number[] = [], back: number[] = [], lost: number[] = [];
        const next = document.querySelector<HTMLButtonElement>('[data-go="sec-next"]')!, prev = document.querySelector<HTMLButtonElement>('[data-go="sec-prev"]')!;
        for (let i = 0; i < 100; i++) { fwd.push(num()); if (!headOnPage()) lost.push(num()); if (next.disabled) break; next.click(); }
        for (let i = 0; i < 300; i++) { back.push(num()); if (prev.disabled) break; prev.click(); }
        return { heads: heads.map(lab), index, fwd, back: [...new Set(back)], lost };
      });
      const n = r.index.length;
      const seq = Array.from({ length: n }, (_, i) => i + 1);
      for (const hd of r.heads) expect(r.index, `${slug} ${w}: «${hd}» in the index`).toContain(hd);
      expect(r.fwd, `${slug} ${w}: ↓ visits every section in order`).toEqual(seq);
      expect(r.back, `${slug} ${w}: ↑ visits every section in order`).toEqual([...seq].reverse());
      expect(r.lost, `${slug} ${w}: current heading on the page shown`).toEqual([]);
      report.push(`${slug} ${w}×${h}: ${n} sections`);
    }
  }
  console.log('LEGGI2-1/2\n' + report.join('\n'));
});

test('LEGGI2-3 · an index click makes that section current, also on a shared page', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'off'); } catch { /* none */ } });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/p/migliore-di-chi/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const items = await page.locator('.reader-rail a').allTextContents();
  for (let i = 0; i < items.length; i++) {
    await page.locator('.reader-rail a').nth(i).click();
    await expect(page.locator('.reader-rail a[aria-current]')).toHaveText(items[i]);
    await expect(page.locator('.st-long')).toContainText(`Sezione ${i + 1}/${items.length}`);
  }
});
