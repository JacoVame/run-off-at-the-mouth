// RV31A-6: the author's preview (scripts/build-preview.mjs) runs from a sub-folder: addresses, names, brain data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { build, patchBrain, relativise, rename, resolve } from '../scripts/build-preview.mjs';

const files = new Set(['index.html', 'leggi/index.html', 'p/uno/index.html', '_astro/a.css', '_astro/_x.js', 'audio/a.ogg', 'feed.xml']);
const has = (f: string) => files.has(f);

test('names and addresses', () => {
  assert.equal(rename('_astro/_x.js'), 'x_astro/x_x.js');
  assert.equal(rename('brain/cervello.bin'), 'brain/cervello.txt');
  assert.equal(resolve('/', has), 'index.html');
  assert.equal(resolve('/p/uno/#due', has), 'p/uno/index.html');
  assert.equal(resolve('/orders', has), null);
});

test('only addresses that exist are rewritten, wherever they are quoted', () => {
  const at = (s: string, from = 'p/uno/index.html') => relativise(s, from, has);
  assert.equal(at('<a href="/leggi/#saggi">'), '<a href="../../leggi/index.html#saggi">');
  assert.equal(at('<a href="/">'), '<a href="../../index.html">');
  assert.equal(at('data-x="[{&quot;src&quot;:&quot;/audio/a.ogg&quot;}]"'), 'data-x="[{&quot;src&quot;:&quot;../../audio/a.ogg&quot;}]"');
  assert.equal(at('url(/_astro/a.css)', 'x_astro/b.css'), 'url(a.css)');
  assert.equal(at('"/orders" "/feed.xml" "//cdn/x" "https://a/b"'), '"/orders" "/feed.xml" "//cdn/x" "https://a/b"');
});

test('the brain is read as text, and an unknown way of fetching it stops the build', () => {
  const js = 'fetch(`/brain/cervello.bin`).then(e=>e.ok?e.arrayBuffer():Promise.reject(1))';
  assert.match(patchBrain(js), /cervello\.txt.*atob/);
  assert.throws(() => patchBrain('load("/brain/cervello.bin")'));
});

test('a whole folder: every rewritten address exists in the preview', () => {
  const d = mkdtempSync(join(tmpdir(), 'pv-')), dist = join(d, 'dist'), out = join(d, 'out');
  const put = (f: string, t: string) => { mkdirSync(dirname(join(dist, f)), { recursive: true }); writeFileSync(join(dist, f), t); };
  put('index.html', '<link href="/_astro/a.css"><a href="/p/uno/">'); put('p/uno/index.html', '<a href="/">'); put('_astro/a.css', 'x'); put('CNAME', 'x'); put('brain/cervello.bin', 'BRN3');
  assert.equal(build(dist, out), 4);
  for (const f of ['index.html', 'p/uno/index.html']) for (const [, u] of readFileSync(join(out, f), 'utf8').matchAll(/href="([^"]+)"/g)) assert.ok(existsSync(join(out, dirname(f), u)), u);
  assert.ok(!existsSync(join(out, 'CNAME')));
  assert.equal(readFileSync(join(out, 'brain/cervello.txt'), 'utf8'), Buffer.from('BRN3').toString('base64'));
});
