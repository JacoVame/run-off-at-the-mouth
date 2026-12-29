import { test, expect, type Page } from '@playwright/test';

// Spec LEGGI3: the Leggi brain. LEGGI3-7 light drawing while the view moves, full at rest; D2 region names on hover;
// D4 copy; D5 attribution; LEGGI3-10 reduced motion still draws the scene. The geometry is checked in tests/brain.test.ts.
async function open(page: Page, w = 1280, h = 800, motion = 'on', theme = 'neon-viola') {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([t, m]) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); } catch {} }, [theme, motion]);
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('.l3d-stage')?.dataset.brain) > 0);
  // The opening framing moves the view: wait for the rest drawing (LEGGI3-7).
  await page.waitForFunction(() => document.querySelector<HTMLElement>('.l3d-stage')?.dataset.detail === 'full');
}
const detail = (page: Page) => page.locator('.l3d-stage').getAttribute('data-detail');
const drawn = (page: Page, cls: string) => page.evaluate((c) => [...document.querySelectorAll(`.l3d-svg .l3d-wire.${c}`)].reduce((t, p) => t + (p.getAttribute('d')?.length ?? 0), 0), cls);

test('LEGGI3-7 · while the view is dragged only the coarse borders are drawn; at rest the wire and the fine borders', async ({ page }) => {
  await open(page);
  expect(await detail(page)).toBe('full');
  expect(await drawn(page, 'wire')).toBeGreaterThan(1000);
  expect(await drawn(page, 'fine')).toBeGreaterThan(1000);
  expect(await drawn(page, 'coarse')).toBe(0);
  const b = (await page.locator('.l3d-stage').boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.3, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width * 0.3 + i * 12, b.y + b.height / 2 + i * 4);
  expect(await detail(page)).toBe('coarse');
  expect(await drawn(page, 'coarse')).toBeGreaterThan(500);
  expect(await drawn(page, 'wire')).toBe(0);
  await page.mouse.up();
  await page.waitForTimeout(400);
  expect(await detail(page)).toBe('full');
  expect(await drawn(page, 'coarse')).toBe(0);
  expect(await drawn(page, 'wire')).toBeGreaterThan(1000);
});

test('D2 · with a mouse, the Italian name of the region under the pointer; hidden from assistive technologies', async ({ page }) => {
  await open(page);
  const tip = page.locator('.l3d-tip');
  await expect(tip).toHaveAttribute('aria-hidden', 'true');
  // A point drawn in front of the centre: the first vertex of a near fine border, read from the path data.
  const pt = await page.evaluate(() => {
    const st = document.querySelector('.l3d-stage')!.getBoundingClientRect();
    for (const p of document.querySelectorAll('.x-front .l3d-wire.fine')) {
      const m = (p.getAttribute('d') ?? '').match(/^M([\d.]+) ([\d.]+)/);
      if (!m) continue;
      const x = st.left + Number(m[1]), y = st.top + Number(m[2]), hit = document.elementFromPoint(x, y);
      if (hit && !hit.closest('.x-cube, .l3d-card, .x3d-pad, .l3d-credit')) return { x, y };
    }
    return null;
  });
  expect(pt).not.toBeNull();
  await page.mouse.move(pt!.x, pt!.y);
  await expect(tip).toBeVisible();
  const [name, lobe] = await tip.locator('span').allTextContents();
  console.log(`D2 hover: ${name} · ${lobe}`);
  expect(name).toMatch(/^(giro|lobo|lobulo|insula|cervelletto|ponte|midollo|mesencefalo|sottocorteccia|ippocampo|collicolo|ipotalamo|regione|abenula|corpo|terzo|quarto|ventricolo|capsula|acquedotto)/);
  expect(lobe).toMatch(/^(Lobo|Insula|Sistema|Cervelletto|Tronco|Diencefalo|Sostanza)/);
  await page.mouse.move(2, 2);
  await expect(tip).toBeHidden();
});

test('D4, D5 · copy and attribution: «Cervello», the stage label, the BodyParts3D credit with its links', async ({ page }) => {
  await open(page);
  await expect(page.locator('.l3d-stage')).toHaveAttribute('aria-label', 'Gli articoli come neuroni dentro un cervello: scegline uno');
  await page.click('[data-l3d-mode]');
  await expect(page.locator('[data-l3d-mode]')).toHaveText('Cervello');
  await page.click('[data-l3d-mode]');
  const credit = page.locator('.l3d-credit');
  await expect(credit).toBeVisible();
  await expect(credit).toHaveText('Modello anatomico: BodyParts3D, © The Database Center for Life Science, CC BY 4.0, semplificato');
  await expect(credit.locator('a').first()).toHaveAttribute('href', 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/');
  await expect(credit.locator('a[rel="license"]')).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/deed.it');
});

test('LEGGI3-9 · the lines come from the site itself, nothing from another origin', async ({ page }) => {
  const other: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') other.push(r.url()); });
  const bin = page.waitForResponse((r) => r.url().endsWith('/brain/cervello.bin'));
  await open(page);
  expect((await bin).status()).toBe(200);
  expect(other).toEqual([]);
});

for (const how of ['motion-off', 'reduced-motion'] as const) {
  test(`LEGGI3-10 · ${how}: the brain is drawn in full, no animation runs`, async ({ page }) => {
    if (how === 'reduced-motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 1280, 800, how === 'motion-off' ? 'off' : 'on');
    expect(await detail(page)).toBe('full');
    expect(await drawn(page, 'wire')).toBeGreaterThan(1000);
    const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    expect(anims).toBe(0);
  });
}
