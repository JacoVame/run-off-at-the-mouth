import { test, expect, type Page } from '@playwright/test';

// /leggi/ (spec F4c, second revision, block R): F4c-52 hexagon background with readable text.
const THEMES = ['neon-viola', 'neon-corallo', 'ambra'] as const;

async function open(page: Page, theme: string, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch {} }, theme);
  await page.goto('/leggi/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

// Contrast of every visible text run against the darkest/lightest background pixel actually behind it: the text is
// made transparent, the page is captured, and each text box is scanned pixel by pixel.
async function worstContrast(page: Page) {
  const boxes = await page.evaluate(() => {
    const out: { x: number; y: number; w: number; h: number; c: string; t: string }[] = [];
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent!.trim()) continue;
      const el = n.parentElement!, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"], svg')) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue;
        out.push({ x: r.left, y: r.top, w: r.width, h: r.height, c: cs.color, t: n.textContent!.trim().slice(0, 30) });
      }
    }
    return out;
  });
  await page.addStyleTag({ content: '* { color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }' });
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ png, boxes }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d')!; g.drawImage(img, 0, 0);
    const k = img.width / innerWidth;
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    let worst = { ratio: Infinity, t: '' };
    for (const b of boxes) {
      const [r, gg, bb] = b.c.match(/[\d.]+/g)!.map(Number);
      const lt = L(r, gg, bb);
      const x0 = Math.max(0, Math.round(b.x * k)), y0 = Math.max(0, Math.round(b.y * k));
      const w = Math.min(cv.width - x0, Math.round(b.w * k)), h = Math.min(cv.height - y0, Math.round(b.h * k));
      if (w <= 0 || h <= 0) continue;
      const d = g.getImageData(x0, y0, w, h).data;
      for (let i = 0; i < d.length; i += 4) {
        const lb = L(d[i], d[i + 1], d[i + 2]), ratio = (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05);
        if (ratio < worst.ratio) worst = { ratio, t: b.t };
      }
    }
    return { ...worst, runs: boxes.length };
  }, { png, boxes });
}

for (const theme of THEMES) for (const [w, h] of [[1280, 800], [390, 844]] as const) {
  test(`F4c-52 · /leggi/ has the hexagon background; text ≥ 4.5:1 on it · ${theme} · ${w}`, async ({ page }) => {
    await open(page, theme, w, h);
    const bg = await page.evaluate(() => {
      const e = document.querySelector('.page-bg'), r = e?.getBoundingClientRect();
      return e && { tiles: [...e.querySelectorAll('path')].reduce((t, p) => t + (p.getAttribute('d')?.match(/M/g)?.length ?? 0), 0), w: r!.width, h: r!.height, op: Number(getComputedStyle(e).opacity) };
    });
    expect(bg).not.toBeNull();
    expect(bg!.tiles).toBeGreaterThan(20); // rhombi (subpaths), grouped by face colour
    expect(bg!.w).toBe(w); // covers the viewport
    expect(bg!.h).toBe(h);
    const c = await worstContrast(page);
    console.log(`F4c-52 ${theme} ${w}: worst text contrast ${c.ratio.toFixed(2)}:1 on "${c.t}" (${c.runs} text runs)`);
    expect(c.runs).toBeGreaterThan(10);
    expect(c.ratio).toBeGreaterThanOrEqual(4.5);
  });
}
