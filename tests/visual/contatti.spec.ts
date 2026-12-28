import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page, type Browser } from '@playwright/test';

// /contatti/ on the built site (spec docs/spec/CON-contatti.md): CON-1 fields, CON-2 nothing leaves the browser,
// CON-3 the page never says «sent», CON-4 native validation, CON-6 /chi/ links here, CON-7 overflow and axe.
// The above-the-fold references (CON-9) are in visual.spec.ts with the other pages.
const PATH = '/contatti/';
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
const NOT_ACTIVE = 'Il modulo non è ancora attivo: il messaggio non è stato inviato e nessun dato è uscito dal browser.';

async function open(browser: Browser, js: boolean, theme = 'neon-viola', width = 1280) {
  const ctx = await browser.newContext({ javaScriptEnabled: js, viewport: { width, height: 900 } });
  await ctx.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('motion', 'off'); } catch { /* none */ } }, theme);
  const page = await ctx.newPage();
  await page.goto(PATH, { waitUntil: 'networkidle' });
  return { ctx, page };
}
const fill = async (page: Page) => {
  await page.fill('#con-nome', 'Ada');
  await page.fill('#con-cognome', 'Lovelace');
  await page.fill('#con-email', 'ada@example.org');
  await page.fill('#con-note', 'Una nota di prova.');
};
const storage = (page: Page) => page.evaluate(() => ({ l: JSON.stringify({ ...localStorage }), s: JSON.stringify({ ...sessionStorage }), c: document.cookie }));

test('CON-1 · the fields have visible labels and autocomplete tokens', async ({ browser }) => {
  const { ctx, page } = await open(browser, true);
  await expect(page.locator('main h1')).toHaveText('Contatti');
  for (const [label, ac] of [['Nome', 'given-name'], ['Cognome', 'family-name'], ['Email', 'email'], ['Note', null]] as const) {
    const field = page.getByLabel(label, { exact: true });
    await expect(field, label).toBeVisible();
    await expect(field, label).toHaveAttribute('required', '');
    if (ac) await expect(field, label).toHaveAttribute('autocomplete', ac);
  }
  await expect(page.locator('form[data-contact]')).toHaveAttribute('method', 'dialog');
  await expect(page.locator('form[data-contact]')).not.toHaveAttribute('action', /.*/);
  await expect(page.locator('.con-profili a[rel="me"]')).toHaveAttribute('href', 'https://github.com/JacoVame'); // CON-D1
  await ctx.close();
});

for (const js of [true, false]) {
  test(`CON-2/CON-3 · a valid submit sends nothing and stores nothing (JS ${js ? 'on' : 'off'})`, async ({ browser }) => {
    const { ctx, page } = await open(browser, js);
    const before = js ? await storage(page) : null;
    const url = page.url();
    const requests: string[] = [];
    page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`));
    await fill(page);
    await page.click('.con-send');
    await page.waitForTimeout(500);
    expect(requests, 'no request after submit').toEqual([]);
    expect(page.url()).toBe(url);
    if (js) {
      expect(await storage(page)).toEqual(before);
      await expect(page.locator('[data-contact-status]')).toHaveText(NOT_ACTIVE);
    }
    const text = await page.locator('main').innerText();
    expect(text.replace(/non è stato inviato/g, ''), 'never «inviato» without «non»').not.toMatch(/inviat[oa]/i);
    await ctx.close();
  });
}

test('CON-4 · empty or malformed fields are refused and nothing is said', async ({ browser }) => {
  const { ctx, page } = await open(browser, true);
  await page.click('.con-send');
  expect(await page.locator('#con-nome').evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
  await fill(page);
  await page.fill('#con-email', 'ada');
  await page.click('.con-send');
  expect(await page.locator('#con-email').evaluate((e: HTMLInputElement) => e.validity.typeMismatch)).toBe(true);
  await page.fill('#con-email', 'ada@example.org');
  await page.fill('#con-note', '   '); // passes `required`, refused by normalize()
  await page.click('.con-send');
  await page.waitForTimeout(200);
  await expect(page.locator('[data-contact-status]')).toHaveText('');
  await ctx.close();
});

test('CON-6 · /chi/ has no «Contatti» section and links /contatti/', async ({ page }) => {
  await page.goto('/chi/', { waitUntil: 'load' });
  expect(await page.locator('main h2').allInnerTexts()).not.toContain('Contatti');
  await expect(page.locator('main a[href="/contatti/"]')).toHaveCount(1);
  await expect(page.locator('footer a[href="/contatti/"]')).toHaveCount(1);
});

test('CON-7 · no overflow 320–1600 px and axe clean, 3 themes', async ({ browser }) => {
  for (const theme of THEMES) {
    for (const w of [320, 390, 768, 1024, 1280, 1600]) {
      const { ctx, page } = await open(browser, true, theme, w);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${theme} ${w}`).toBeLessThanOrEqual(0);
      if (w === 1280) expect((await new AxeBuilder({ page }).analyze()).violations, theme).toEqual([]);
      await ctx.close();
    }
  }
});

test('CON-12 · with motion on a few traces light up at random, at most 4 at once; with motion off none', async ({ browser }) => {
  for (const motion of ['on', 'off']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((m) => { try { localStorage.setItem('motion', m); } catch { /* none */ } }, motion);
    const page = await ctx.newPage();
    const requests: string[] = [];
    await page.goto(PATH, { waitUntil: 'networkidle' });
    page.on('request', (r) => requests.push(r.url()));
    await expect(page.locator('svg[data-circuit] .cb-traces path').first()).toBeAttached();
    let maxLit = 0;
    for (let i = 0; i < 20; i++) {
      maxLit = Math.max(maxLit, await page.locator('svg[data-circuit] .cb-pulses .core.on').count());
      await page.waitForTimeout(200);
    }
    if (motion === 'on') { expect(maxLit, 'some trace lit').toBeGreaterThan(0); expect(maxLit).toBeLessThanOrEqual(4); }
    else expect(maxLit, 'motion off').toBe(0);
    expect(requests, 'the pulses request nothing').toEqual([]);
    await ctx.close();
  }
});

test('CON-11 · the form sits on a raised card, the watermark is hidden from assistive technology', async ({ browser }) => {
  const { ctx, page } = await open(browser, true);
  expect(await page.locator('.con-card').evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
  await expect(page.locator('svg[data-circuit]')).toHaveAttribute('aria-hidden', 'true');
  await ctx.close();
});
