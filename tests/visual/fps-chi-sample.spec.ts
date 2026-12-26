import { test, type Page } from '@playwright/test';

// TEMPORARY (CHI4-11, 2026-12-26): measurement only, no assertion. Repeats the CHI3D-9 scenario of fps.spec.ts five
// times per lens at CPU ×4 and ×6 and logs every run, so the runner's spread can be told apart from the effect of a
// change. Remove once the author has decided the threshold or the measure (spec docs/spec/CHI4-chi-layout.md).
const RUNS = 5;
function frames(page: Page, ms = 2000) {
  return page.evaluate((ms) => new Promise<number[]>((done) => {
    const t: number[] = [], t0 = performance.now();
    const f = (now: number) => { t.push(now); if (now - t0 < ms) requestAnimationFrame(f); else done(t); };
    requestAnimationFrame(f);
  }), ms);
}
const fpsOf = (t: number[]) => ((t.length - 1) / (t[t.length - 1] - t[0])) * 1000;
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
test('CHI4-11 sample · lenses at CPU ×4 and ×6, five runs each (log only)', async ({ browser }) => {
  test.setTimeout(10 * 60_000);
  const out: string[] = [];
  for (const rate of [4, 6]) for (const lens of ['elica', 'strati', 'sentiero'] as const) {
    const all: number[] = [];
    for (let k = 0; k < RUNS; k++) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await page.addInitScript((l) => { try { localStorage.setItem('theme', 'neon-viola'); localStorage.setItem('motion', 'on'); localStorage.setItem('chi-lente', l); } catch {} }, lens);
      await page.goto('/chi/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.locator(`figure.cx-form[data-form="${lens}"] .cx-svg`).focus();
      await page.waitForTimeout(1500);
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      const run = frames(page);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(1000);
      const next = lens === 'elica' ? 'strati' : lens === 'strati' ? 'sentiero' : 'elica';
      await page.locator(`.cx-lens[data-form="${next}"]`).click();
      const fps = fpsOf(await run);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      all.push(fps);
      console.log(`CHI4-11 sample ${lens} ×${rate} run ${k + 1}: ${fps.toFixed(1)} fps`);
      await context.close();
    }
    out.push(`CHI4-11 summary ${lens} ×${rate}: median ${med(all).toFixed(1)}, min ${Math.min(...all).toFixed(1)}, max ${Math.max(...all).toFixed(1)} (${all.map((x) => x.toFixed(1)).join(', ')})`);
  }
  for (const l of out) console.log(l);
});
