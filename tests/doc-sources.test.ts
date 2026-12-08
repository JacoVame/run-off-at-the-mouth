// DOC-3, DOC-4 (spec docs/spec/DOC-how-its-done.md): the source checker accepts a page whose every paragraph and list
// item cites an existing file and symbol, and fails on each kind of broken source. Also the rehype plugin's marking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDocPage } from '../scripts/doc-sources.mjs';
import { markSource } from '../src/lib/markdown/rehype-repo-sources.mjs';

const src = (path: string, symbol?: string) =>
  `<a href="https://github.com/JacoVame/run-off-at-the-mouth/blob/main/${path}" data-src="${path}"${symbol ? ` data-symbol="${symbol}"` : ''}><code>${symbol ?? path}</code></a>`;
const page = (body: string) => `<html lang="it"><body><main><article class="doc-body">${body}</article></main></body></html>`;

test('DOC-3/DOC-4 · a page with a source in every block passes', () => {
  const html = page(`<p>Il volume si calcola in ${src('src/lib/audio.ts', 'trackVolume')}.</p><ul><li>Vedi ${src('docs/spec/FA-audio.md')}.</li><li>Verde in <a href="x" data-src="ci:47991177250">CI</a>.</li></ul>`);
  assert.deepEqual(checkDocPage(html), []);
});

test('DOC-3 · a paragraph without a source fails', () => {
  assert.match(checkDocPage(page(`<p>Una frase senza fonte.</p>`)).join(), /p without a source/);
});

test('DOC-4 · a missing file fails', () => {
  assert.match(checkDocPage(page(`<p>${src('src/lib/non-esiste.ts')}</p>`)).join(), /does not exist/);
});

test('DOC-4 · a missing symbol fails', () => {
  assert.match(checkDocPage(page(`<p>${src('src/lib/audio.ts', 'nonEsisteQuestoNome')}</p>`)).join(), /has no «nonEsisteQuestoNome»/);
});

test('DOC-3 · nested lists and a missing body fail', () => {
  assert.match(checkDocPage(page(`<ul><li>${src('src/lib/audio.ts')}<ul><li>${src('src/lib/audio.ts')}</li></ul></li></ul>`)).join(), /nested list/);
  assert.deepEqual(checkDocPage('<html></html>'), ['no <article class="doc-body">']);
});

test('DOC-D7 · the rehype plugin marks repository paths and CI runs, and leaves other links alone', () => {
  const a = (href: string) => ({ type: 'element', tagName: 'a', properties: { href }, children: [] });
  const file = a('src/lib/audio.ts#trackVolume');
  assert.equal(markSource(file), true);
  assert.deepEqual(file.properties, { href: 'https://github.com/JacoVame/run-off-at-the-mouth/blob/main/src/lib/audio.ts', dataSrc: 'src/lib/audio.ts', dataSymbol: 'trackVolume' });
  const ci = a('https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250');
  assert.equal(markSource(ci), true);
  assert.equal((ci.properties as { dataSrc: string }).dataSrc, 'ci:47991177250');
  for (const other of ['https://example.org/', '/colophon/', '#sopra', 'node_modules/x.js']) assert.equal(markSource(a(other)), false, other);
});
