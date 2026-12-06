import { test, expect } from '@playwright/test';

// F4c-16 at 6+ nodes: `astro dev` on tests/fixtures/home-posts (8 synthetic posts in a chain of relations).
test('F4c-16 · 6+ nodes: height = PageRank, top colour = group, the bridge is marked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => { try { localStorage.setItem('motion', 'on'); } catch {} });
  await page.goto('/esplora/', { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-x3d][data-ready]', { timeout: 30_000 });
  const d = await page.evaluate(() => JSON.parse(document.getElementById('map-data')!.textContent!)) as { nodes: { id: string; pagerank: number; betweenness: number; community: number }[]; meaningful: boolean };
  expect(d.nodes.length).toBeGreaterThanOrEqual(6);
  expect(d.meaningful).toBe(true);
  const cubes = await page.$$eval('.x-cube', (els) => els.map((e) => ({ id: (e as HTMLElement).dataset.id!, h: Number((e as HTMLElement).dataset.h), top: getComputedStyle(e.querySelector('.x-top')!).fill })));
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  for (const a of cubes) for (const b of cubes) {
    const pa = byId.get(a.id)!.pagerank, pb = byId.get(b.id)!.pagerank;
    if (pa > pb + 1e-9) expect(a.h, `${a.id} vs ${b.id}`).toBeGreaterThan(b.h);
  }
  // Same group ⇒ same top colour; different groups ⇒ different colours (up to the 6 available).
  for (const a of cubes) for (const b of cubes) {
    const same = byId.get(a.id)!.community === byId.get(b.id)!.community;
    if (same) expect(a.top).toBe(b.top);
    else if (byId.get(a.id)!.community % 6 !== byId.get(b.id)!.community % 6) expect(a.top).not.toBe(b.top);
  }
  const top = d.nodes.reduce((x, n) => (n.betweenness > x.betweenness ? n : x));
  expect(top.betweenness).toBeGreaterThan(0);
  await expect(page.locator('.x-bridge')).toHaveCount(1);
  await expect(page.locator(`.x-cube[data-id="${top.id}"] .x-bridge`)).toHaveCount(1);
  const anim = await page.locator('.x-bridge').evaluate((e) => getComputedStyle(e).animationName);
  expect(anim).toBe('x-jit');
  // F4c-19: Movimento off stops the bridge's continuous animation.
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length);
  expect(await running()).toBeGreaterThan(0);
  await page.locator('.motion-switch').click();
  await expect.poll(running, { timeout: 500 }).toBe(0);
});
