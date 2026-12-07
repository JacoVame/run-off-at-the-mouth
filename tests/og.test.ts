// F4-O2/O3: preview images (src/lib/og/render.ts). Size, determinism, and loud failures instead of broken images.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ogPng, ogSvg, OG_WIDTH, OG_HEIGHT } from '../src/lib/og/render.ts';
import { postOg } from '../src/lib/og/inputs.ts';

const sample = postOg({ title: 'Lo stesso fiume, due volte', groupLabel: 'Il trucco sul tavolo', level: 'Tecnico', publishedAt: new Date('2026-11-20') });
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

test('meta line: series or «Saggio» highlighted, then level and short Italian date', () => {
  assert.deepEqual(sample, { lead: 'Il trucco sul tavolo', meta: 'Tecnico · 20 nov 2026', title: 'Lo stesso fiume, due volte' });
});

test('PNG of exactly 1200 × 627, same input → same bytes', async () => {
  const a = await ogPng(sample);
  const b = await ogPng(sample);
  assert.equal(a.subarray(1, 4).toString(), 'PNG');
  assert.equal(a.readUInt32BE(16), OG_WIDTH);
  assert.equal(a.readUInt32BE(20), OG_HEIGHT);
  assert.equal(sha(a), sha(b));
});

test('a different title gives a different image', async () => {
  assert.notEqual(sha(await ogPng(sample)), sha(await ogPng({ ...sample, title: 'Riemann e le macchine' })));
});

test('text is drawn as paths from the site fonts, never with system fonts', () => {
  const svg = ogSvg(sample);
  assert.ok(!/<text\b/.test(svg));
  assert.ok((svg.match(/<path /g) ?? []).length > 40);
});

test('a title too long for 4 lines, or a character missing from the fonts, fails the build', () => {
  assert.throws(() => ogSvg({ ...sample, title: 'parola '.repeat(60) }), /titolo troppo lungo/);
  assert.throws(() => ogSvg({ ...sample, title: 'Γödel' }), /senza glifo/);
});
