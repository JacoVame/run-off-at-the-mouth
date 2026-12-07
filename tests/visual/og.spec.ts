import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';

// F4-O3: a visual reference per preview image (each article shows its own title), compared with the PNG the build
// wrote. References are generated on the CI runner like the page screenshots.
const images = ['site.png', ...readdirSync('dist/og/p').map((f) => `p/${f}`)];

for (const img of images) {
  test(`F4-O3 · og image ${img}`, async ({ request }) => {
    const res = await request.get(`/og/${img}`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
    expect(await res.body()).toMatchSnapshot(`og-${img.replace('/', '-')}`);
  });
}
