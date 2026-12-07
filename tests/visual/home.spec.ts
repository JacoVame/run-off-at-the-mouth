import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Home behaviour on the built site (spec F4c-b): F4c-1, F4c-2, F4c-4 (≤ 6 posts), F4c-20, F4c-21.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, theme: string, width = 1280) {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'on'); } catch {} }, theme);
  await page.goto('/', { waitUntil: 'networkidle' });
}
const camOf = (page: Page) => page.locator('.cam').evaluate((el) => getComputedStyle(el).transform);
const viewOf = (page: Page) => page.locator('[data-scene]').getAttribute('data-view');

for (const theme of THEMES) {
  test(`F4c-1 · cubes select by click and keyboard · ${theme}`, async ({ page }) => {
    await open(page, theme);
    const cubes = page.locator('.cube');
    const n = await cubes.count();
    expect(n).toBeGreaterThan(0);
    const views = new Set<string>();
    for (let i = 0; i < n; i++) {
      const c = cubes.nth(i);
      // Even cubes by mouse, odd ones by keyboard. The mouse clicks a point where the cube is actually visible
      // (its bounding-box centre may sit behind a taller neighbour), as a reader would.
      if (i % 2 === 0) {
        const pt = await c.evaluate((el) => {
          const r = el.querySelector('.top')!.getBoundingClientRect();
          for (let fy = 0.5; fy < 1; fy += 0.1) for (const fy2 of [fy, 1 - fy]) for (let fx = 0.5; fx < 1; fx += 0.1) for (const fx2 of [fx, 1 - fx]) {
            const x = r.left + r.width * fx2, y = r.top + r.height * fy2;
            if (document.elementFromPoint(x, y)?.closest('.cube') === el) return { x, y };
          }
          return null;
        });
        expect(pt, `cube ${i} has no visible point`).not.toBeNull();
        await page.mouse.click(pt!.x, pt!.y);
      }
      else await c.press('Enter'); // focus + Enter
      await expect(c).toHaveAttribute('aria-pressed', 'true');
      expect(await viewOf(page)).toBe('article');
      await expect(page.locator('[data-f="link"]')).toHaveText((await c.getAttribute('data-title'))!);
      await page.waitForTimeout(1300); // camera transition 1.2 s
      views.add(await camOf(page));
      // Faces render in 3D: the top face is lifted off the floor plane.
      expect(await c.locator('.top').evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
    }
    expect(views.size).toBe(n); // one camera per article
    await page.locator('[data-scene-reset]').click();
    expect(await viewOf(page)).toBe('iso');
  });
}

test('F4c-2 · card keeps its styling; content swap ≤ 2000 ms', async ({ page }) => {
  await open(page, 'neon-viola');
  const styleOf = () => page.locator('[data-feature]').evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.borderTopColor, s.borderTopWidth, s.borderRadius, s.paddingTop, s.paddingLeft, s.marginTop].join('|');
  });
  const before = await styleOf();
  const target = page.locator('.cube').nth(2);
  const title = (await target.getAttribute('data-title'))!;
  const ms = await page.evaluate(async () => {
    const body = document.querySelector('.feature-body')!;
    const t0 = performance.now();
    (document.querySelectorAll<HTMLButtonElement>('.cube')[2]).click();
    // Wait until the swap sequence is over: no running animation left on the card body.
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      if (body.getAnimations().length === 0 && performance.now() - t0 > 50) return performance.now() - t0;
      if (performance.now() - t0 > 5000) return Infinity;
    }
  });
  expect(ms).toBeLessThanOrEqual(2000);
  await expect(page.locator('[data-f="link"]')).toHaveText(title);
  expect(await page.locator('.feature-body').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await styleOf()).toBe(before);
});

test('F4c-4 · up to 6 posts: one page, no arrows, no inner scrollbar, axe clean', async ({ page }) => {
  await open(page, 'neon-viola');
  const items = page.getByRole('list').filter({ has: page.locator('.tile') }).getByRole('listitem');
  const n = await items.count();
  test.skip(n > 6, 'covered by the dev fixture');
  await expect(page.locator('[data-pager-next]')).toBeHidden();
  await expect(page.locator('[data-pager-prev]')).toBeHidden();
  const ov = await page.locator('.tiles').evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(ov).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).include('main').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

for (const width of [390, 820, 1280]) {
  test(`F4c-20 · order title → scene → card at ${width}px`, async ({ page }) => {
    await open(page, 'neon-viola', width);
    const t = (await page.locator('.hero-text').boundingBox())!;
    const s = (await page.locator('[data-scene]').boundingBox())!;
    const c = (await page.locator('[data-feature]').boundingBox())!;
    if (width >= 1008) { // 56rem at 18px root: scene beside the title block
      expect(s.x).toBeGreaterThanOrEqual(t.x + t.width - 1);
      expect(s.y).toBeLessThan(t.y + t.height); // vertical overlap = side by side
    } else {
      expect(s.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
    }
    expect(c.y).toBeGreaterThanOrEqual(s.y + s.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('F4c-21 · watermark cubes = 49 − posts, inert, hidden from assistive tech', async ({ page }) => {
  await open(page, 'neon-viola');
  const posts = await page.locator('.cube').count();
  await expect(page.locator('.gh')).toHaveCount(49 - posts);
  expect(await page.locator('.decor').getAttribute('aria-hidden')).toBe('true');
  expect(await page.locator('.gh').evaluateAll((els) => els.every((e) => e.tagName === 'SPAN' && (e as HTMLElement).tabIndex < 0))).toBe(true);
});

test('no JS: scene is decoration, all posts listed, no arrows', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4329' });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.locator('[data-scene]').getAttribute('aria-hidden')).toBe('true');
  expect(await page.locator('.cube').evaluateAll((els) => els.every((e) => (e as HTMLElement).tabIndex === -1))).toBe(true);
  const tiles = page.locator('.tile');
  for (let i = 0; i < (await tiles.count()); i++) await expect(tiles.nth(i)).toBeVisible();
  await ctx.close();
});

// F4c-38 (author 2026-12-07): with a column selected, the walls of the other columns no longer sink into the background
// on the dark themes. Contrast against the page background, read from the rendered colours: ≥ 1.5:1 (before: 1.12–1.25).
// Ambra is unchanged by this decision; its values are logged.
const lum = (c: number[]) => { const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const theme of THEMES) {
  test(`F4c-38 · unselected columns keep visible walls · ${theme}`, async ({ page }) => {
    await open(page, theme);
    await page.locator('.cube').nth(1).press('Enter');
    await expect(page.locator('[data-scene]')).toHaveAttribute('data-view', 'article');
    await page.waitForTimeout(1400); // background-color transition 1.2 s
    const r = await page.evaluate(() => {
      // Resolve any CSS colour to sRGB 0..1 through a canvas.
      const cx = document.createElement('canvas').getContext('2d')!;
      const rgb = (c: string) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255); };
      const bg = rgb(getComputedStyle(document.body).backgroundColor);
      const walls = [...document.querySelectorAll('.scene .cube:not([aria-pressed="true"]):not([inert]) :is(.sl, .sr)')]
        .map((w) => rgb(getComputedStyle(w).backgroundColor));
      return { bg, walls };
    });
    expect(r.walls.length).toBeGreaterThan(0);
    const min = Math.min(...r.walls.map((w) => ratio(w, r.bg)));
    console.log(`F4c-38 ${theme} min wall contrast vs background:`, min.toFixed(2), `(${r.walls.length} walls)`);
    if (theme !== 'ambra') expect(min).toBeGreaterThanOrEqual(1.5);
  });
}
