import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// F4d (docs/spec/F4d-colophon-3d.md): the colophon's layered view on the built site.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;
// S1 (author 2026-12-08): bottom to top.
const ORDER = ['Con cosa è costruito', 'Cosa viene controllato a ogni modifica', 'Dove vive', 'Caratteri', 'Musica', "Cosa non c'è", 'Licenza dei testi'];

async function open(page: Page, o: { theme?: string; motion?: 'on' | 'off'; view?: string; hash?: string } = {}) {
  await page.addInitScript(([t, m, v]) => {
    try { localStorage.setItem('theme', t); localStorage.setItem('motion', m); if (v) localStorage.setItem('colophon-view', v); } catch {}
  }, [o.theme ?? 'neon-viola', o.motion ?? 'off', o.view ?? ''] as const);
  await page.goto('/colophon/' + (o.hash ?? ''), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}
const ready = (page: Page) => expect(page.locator('[data-c3d]')).toHaveAttribute('data-ready', 'true');
const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
const noScroll = (page: Page) => page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));

test.describe('F4d-1 · default view, no scroll, no overflow', () => {
  for (const theme of THEMES) {
    test(`760–1600 px · ${theme}`, async ({ page }) => {
      for (let w = 760; w <= 1600; w += 80) {
        await page.setViewportSize({ width: w, height: 800 });
        await open(page, { theme });
        await ready(page);
        await expect(page.locator('html')).toHaveClass(/(^|\s)c3d(\s|$)/);
        let m = await noScroll(page);
        expect(m.sh, `${w} closed`).toBeLessThanOrEqual(m.ih);
        expect(m.sw, `${w} closed`).toBeLessThanOrEqual(m.iw);
        await page.locator('.c3d-layer[data-layer="5"]').click();
        m = await noScroll(page);
        expect(m.sh, `${w} open`).toBeLessThanOrEqual(m.ih);
        expect(m.sw, `${w} open`).toBeLessThanOrEqual(m.iw);
      }
    });
  }
});

test('F4d-2 · seven equal layers, one per section, in the order S1, labelled with the headings', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await ready(page);
  expect(await page.locator('.csec h2').count()).toBe(7);
  for (const [i, title] of ORDER.entries()) {
    await expect(page.locator(`[data-csec="${i + 1}"] h2`)).toHaveText(title);
    await expect(page.locator(`.c3d-layer[data-layer="${i + 1}"]`)).toHaveText(title);
  }
  // Labels read from the top of the stack: layer 7 first.
  await expect(page.locator('.c3d-layer')).toHaveText([...ORDER].reverse());
  const boxes = await page.locator('.c3d-slab').evaluateAll((els) => els.map((e) => { const b = (e as SVGGraphicsElement).getBBox(); return [b.width, b.height]; }));
  expect(boxes).toHaveLength(7);
  // CLW (author 2026-12-28): the layers are wavy meshes of different shapes, so their heights differ by shape; the
  // footprint (width) and the wave's amplitude stay the same for every layer: no size encodes a quantity.
  for (const b of boxes) expect(Math.abs(b[0] - boxes[0][0])).toBeLessThan(0.5);
  expect(await page.locator('.c3d-slab').evaluateAll((els) => els.map((e) => (e as SVGElement).dataset.amp))).toEqual(Array(7).fill('1.000'));
});

test('F4d-3 · mouse and keyboard choose a layer; the move lasts at most 1.2 s', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { motion: 'on' });
  await ready(page);
  const panel = page.locator('#c3d-panel');
  await expect(panel).toBeHidden();
  // Mouse, on the slab itself.
  // The left face: the part of a slab that the slabs above never cover.
  // CLW: the left face follows the wave, so its box centre can fall on the mesh below; click inside its left end,
  // halfway between the mesh's left corner (first point) and the same corner one thickness lower (last point).
  const at = await page.locator('.c3d-slab[data-layer="3"] .l').evaluate((e) => {
    const pth = e as SVGPathElement, n = pth.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number), m = pth.getScreenCTM()!;
    const x = (n[0] + n[n.length - 2]) / 2 + 6, y = (n[1] + n[n.length - 1]) / 2 + 3, r = pth.getBoundingClientRect();
    return { x: m.a * x + m.e - r.left, y: m.d * y + m.f - r.top };
  });
  await page.locator('.c3d-slab[data-layer="3"] .l').click({ position: at });
  const ends = await page.evaluate(() => document.getAnimations().map((a) => { const t = a.effect!.getComputedTiming(); return Number(t.endTime); }));
  expect(ends.length).toBeGreaterThan(0);
  expect(Math.max(...ends)).toBeLessThanOrEqual(1200);
  await settle(page);
  await expect(panel).toBeVisible();
  await expect(page.locator('.c3d-ptitle')).toHaveText('Dove vive');
  await expect(page.locator('.c3d-page:not([hidden])')).toContainText('Su GitHub Pages');
  // Keyboard: Enter, Space, arrows.
  await page.locator('.c3d-layer[data-layer="1"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.c3d-ptitle')).toHaveText(ORDER[0]);
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.c3d-ptitle')).toHaveText(ORDER[1]);
  await expect(page.locator('.c3d-layer[data-layer="2"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.c3d-ptitle')).toHaveText(ORDER[0]);
  await page.locator('.c3d-layer[data-layer="6"]').focus();
  await page.keyboard.press(' ');
  await expect(page.locator('.c3d-ptitle')).toHaveText(ORDER[5]);
  await expect(page.locator('.c3d-layer[data-layer="6"]')).toHaveAttribute('aria-pressed', 'true');
});

test('F4d-15 · no panel without a choice; the layer becomes the panel, its slot stays lit and linked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await ready(page);
  const app = page.locator('[data-c3d]');
  await expect(page.locator('#c3d-panel')).toBeHidden();
  await expect(page.locator('[data-slot]')).toBeHidden();
  // The stack with its labels is centred in the whole stage.
  const centred = await page.evaluate(() => {
    const a = document.querySelector('[data-c3d]')!.getBoundingClientRect();
    const rs = [...document.querySelectorAll('.c3d-slab, .c3d-layer')].map((e) => e.getBoundingClientRect());
    const l = Math.min(...rs.map((r) => r.left)), r = Math.max(...rs.map((r) => r.right));
    return { comp: (l + r) / 2, stage: a.left + a.width / 2 };
  });
  expect(Math.abs(centred.comp - centred.stage)).toBeLessThan(6);
  await page.locator('.c3d-layer[data-layer="5"]').click();
  await expect(page.locator('#c3d-panel')).toBeVisible();
  await expect(app).toHaveAttribute('data-sel', '5');
  await expect(page.locator('[data-slot]')).toBeVisible();
  await expect(page.locator('[data-slot]')).toHaveAttribute('data-layer', '5');
  await expect(page.locator('.c3d-slab[data-layer="5"]')).toBeHidden();
  const m = await page.evaluate(() => {
    const a = document.querySelector('[data-c3d]')!.getBoundingClientRect();
    const p = document.querySelector('#c3d-panel')!.getBoundingClientRect();
    const k = (document.querySelector('[data-link]') as HTMLElement).dataset;
    const [t, b] = [...document.querySelectorAll('[data-slot] path')].map((e) => e.getBoundingClientRect());
    return { x1: Number(k.x1), x2: Number(k.x2), y2: Number(k.y2), edge: p.left - a.left, cx: (t.left + t.right + b.left + b.right) / 4 - a.left, cy: (t.top + t.bottom + b.top + b.bottom) / 4 - a.top };
  });
  expect(Math.abs(m.x1 - m.edge)).toBeLessThanOrEqual(2);
  expect(Math.abs(m.x2 - m.cx)).toBeLessThanOrEqual(2);
  expect(Math.abs(m.y2 - m.cy)).toBeLessThanOrEqual(2);
  await expect(page.locator('[data-link]')).toBeVisible();
  // Closing brings the layer back.
  await page.keyboard.press('Escape');
  await expect(page.locator('#c3d-panel')).toBeHidden();
  await expect(app).toHaveAttribute('data-sel', '');
  await expect(page.locator('.c3d-slab[data-layer="5"]')).toBeVisible();
  await expect(page.locator('[data-slot]')).toBeHidden();
  // Choosing the open layer again closes it too.
  await page.locator('.c3d-layer[data-layer="2"]').click();
  await page.locator('.c3d-layer[data-layer="2"]').click();
  await expect(page.locator('#c3d-panel')).toBeHidden();
});

for (const vp of [{ width: 1280, height: 800 }, { width: 820, height: 1180 }]) {
  test(`F4d-4 · pages fit and split nothing · ${vp.width}×${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await open(page);
    await ready(page);
    for (let n = 1; n <= 7; n++) {
      await page.locator(`.c3d-layer[data-layer="${n}"]`).click();
      const r = await page.evaluate((n) => {
        const norm = (s: string) => s.replace(/\s+/g, ''); // blocks are compared without the whitespace between them
        const sec = document.querySelector(`[data-csec="${n}"]`)!;
        const want = norm([...sec.children].filter((c) => c.tagName !== 'H2').map((c) => c.textContent).join(' '));
        const pages = [...document.querySelectorAll<HTMLElement>('.c3d-page')];
        const out = { pages: pages.length, text: '', bad: [] as string[] };
        const texts: string[] = [];
        pages.forEach((p, i) => {
          p.hidden = false;
          pages.forEach((q, k) => { if (k !== i) q.hidden = true; });
          const pr = p.getBoundingClientRect();
          if (p.scrollHeight > p.clientHeight + 1 && p.querySelectorAll('p, li, h3').length > 1) out.bad.push(`page ${i + 1} overflows`);
          for (const e of p.querySelectorAll('p, li, h3')) { const b = e.getBoundingClientRect(); if (b.bottom > pr.bottom + 1) out.bad.push(`page ${i + 1}: ${e.tagName} cut`); }
          const last = p.lastElementChild;
          if (last?.tagName === 'H3') out.bad.push(`page ${i + 1} ends with a heading`);
          texts.push(p.textContent ?? '');
        });
        pages.forEach((q, k) => { q.hidden = k !== 0; });
        out.text = norm(texts.join(' ')) === want ? 'same' : `differs: ${norm(texts.join(' ')).slice(0, 80)} / ${want.slice(0, 80)}`;
        return out;
      }, n);
      expect(r.bad, `layer ${n}`).toEqual([]);
      expect(r.text, `layer ${n}`).toBe('same');
      if (n === 5) expect(r.pages, 'Musica').toBeGreaterThanOrEqual(2);
    }
  });
}

test('F4d-4 · pages turn with the reader\'s curl', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { motion: 'on', hash: '#musica' });
  await ready(page);
  await settle(page);
  const leaf = page.locator('.c3d-panel .c3d-leaf');
  await expect(leaf).toHaveAttribute('data-page', '0');
  await page.locator('[data-go="next"]').click();
  await expect(page.locator('.reader-curl')).toHaveCount(1);
  await expect(page.locator('.reader-curl')).toHaveCount(0, { timeout: 3000 });
  await expect(leaf).toHaveAttribute('data-page', '1');
  await page.locator('[data-go="prev"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(leaf).toHaveAttribute('data-page', '2', { timeout: 3000 });
});

test('F4d-5 · «Leggi come testo» and back, kept across reloads; storage failures keep the 3D default', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/colophon/', { waitUntil: 'networkidle' });
  await ready(page);
  const toggle = page.locator('[data-c3d-toggle]');
  await expect(toggle).toHaveText('Leggi come testo');
  await toggle.click();
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)c3d(\s|$)/);
  await expect(toggle).toHaveText('Vista a strati');
  await expect(page.locator('.csec').first()).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(toggle).toHaveText('Vista a strati');
  await expect(page.locator('[data-c3d]')).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveText('Leggi come testo');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveClass(/(^|\s)c3d(\s|$)/);
  const p2 = await context.newPage();
  await p2.setViewportSize({ width: 1280, height: 800 });
  await p2.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('blocked'); };
    Storage.prototype.setItem = () => { throw new Error('blocked'); };
  });
  const errors: string[] = [];
  p2.on('pageerror', (e) => errors.push(String(e)));
  await p2.goto('/colophon/', { waitUntil: 'networkidle' });
  await expect(p2.locator('[data-c3d]')).toHaveAttribute('data-ready', 'true');
  await expect(p2.locator('html')).toHaveClass(/(^|\s)c3d(\s|$)/);
  await p2.locator('[data-c3d-toggle]').click();
  await expect(p2.locator('[data-c3d-toggle]')).toHaveText('Vista a strati');
  expect(errors).toEqual([]);
});

test.describe('F4d-6 · the scrolling page where the 3D view does not apply', () => {
  // RV31B-D1 (author 2026-12-31): the threshold is 20em × 26em, as in every scene; phones have the layers (rv31.spec.ts).
  for (const vp of [{ width: 300, height: 700 }, { width: 390, height: 410 }, { width: 640, height: 400 } /* 1280×800 at 200% */]) {
    test(`${vp.width}×${vp.height}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await open(page);
      await expect(page.locator('html')).not.toHaveClass(/(^|\s)c3d(\s|$)/);
      await expect(page.locator('[data-c3d]')).toBeHidden();
      await expect(page.locator('[data-c3d-toggle]')).toBeHidden();
      for (const s of await page.locator('.csec').all()) await expect(s).toBeVisible();
    });
  }
  test('without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto('/colophon/');
    await expect(page.locator('[data-c3d]')).toBeHidden();
    await expect(page.locator('[data-c3d-toggle]')).toBeHidden();
    for (const s of await page.locator('.csec').all()) await expect(s).toBeVisible();
    await ctx.close();
  });
});

test.describe('F4d-7 · no animation with Movimento off or reduced motion', () => {
  test('Movimento off', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, { motion: 'off', hash: '#musica' });
    await ready(page);
    await page.locator('.c3d-layer[data-layer="2"]').click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.locator('.c3d-layer[data-layer="5"]').click();
    await page.locator('[data-go="next"]').click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.locator('.reader-curl')).toHaveCount(0);
    await expect(page.locator('.c3d-leaf')).toHaveAttribute('data-page', '1');
  });
  test('reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => { try { localStorage.removeItem('motion'); } catch {} });
    await page.goto('/colophon/', { waitUntil: 'networkidle' });
    await ready(page);
    await page.locator('.c3d-layer[data-layer="4"]').click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});

test('F4d-8 · /colophon/#musica opens the Musica layer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { hash: '#musica' });
  await ready(page);
  await expect(page.locator('[data-c3d]')).toHaveAttribute('data-sel', '5');
  await expect(page.locator('.c3d-ptitle')).toHaveText('Musica');
  await expect(page.locator('#c3d-panel')).toBeVisible();
});

test.describe('F4d-9 · accessibility', () => {
  for (const theme of THEMES) {
    test(`axe, closed and open · ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, { theme });
      await ready(page);
      let axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), 'closed').toEqual([]);
      await page.locator('.c3d-layer[data-layer="5"]').click();
      axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), 'open').toEqual([]);
    });
  }
  test('focus order: stack, then panel, then page controls', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, { hash: '#musica' });
    await ready(page);
    await page.locator('[data-c3d-toggle]').focus();
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const k = await page.evaluate(() => {
        const e = document.activeElement!;
        if (e.classList.contains('c3d-layer')) return 'layer';
        if (e.closest('.c3d-pnav')) return 'nav';
        if (e.closest('#c3d-panel')) return 'panel';
        return 'other';
      });
      if (k === 'other' && seen.length) break;
      if (seen[seen.length - 1] !== k) seen.push(k);
    }
    expect(seen).toEqual(['layer', 'panel', 'nav']);
  });
});

test('F4d-11 · no third-party request from the layered view', async ({ page }) => {
  const hosts = new Set<string>();
  page.on('request', (r) => hosts.add(new URL(r.url()).host));
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { motion: 'on' });
  await ready(page);
  await page.locator('.c3d-layer[data-layer="5"]').click();
  await settle(page);
  await page.locator('[data-go="next"]').click();
  await settle(page);
  expect([...hosts]).toEqual(['localhost:4329']);
});

// F4d-13: references of the layered view, 3 themes at 1280 px, with the bottom layer and with Musica chosen.
for (const theme of THEMES) {
  test(`F4d-13 · references · ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, { theme });
    await ready(page);
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot(`colophon3d-${theme}-1280.png`);
    await page.locator('.c3d-layer[data-layer="1"]').click();
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot(`colophon3d-${theme}-1280-layer1.png`);
    await page.locator('.c3d-layer[data-layer="5"]').click();
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot(`colophon3d-${theme}-1280-musica.png`);
  });
}
