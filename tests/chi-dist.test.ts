// Negative tests for the «Chi sono» post-build rules (CHI-2, CHI-6, CHI-7, CHI-11): each rule fails on a fixture
// built to break it, and the clean fixture passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error plain ESM script without types
import { checkChiDist } from '../scripts/chi-dist.mjs';

const LAYOUT = '<html lang="it"><head><script>theme()</script><script type="module">a()</script></head><body>';
const END = '<footer class="site"><a href="/colophon/">Colophon</a></footer></body></html>';
const baseline = LAYOUT + '<h1>404</h1>' + END;
const home = { rel: 'index.html', html: LAYOUT + '<h1>Home</h1>' + END };
const chiLinked = { rel: 'index.html', html: LAYOUT + END.replace('</footer>', '<a href="/chi/">Chi sono</a></footer>') };
const unlinked = { rel: 'leggi/index.html', html: LAYOUT + END };
const END_CHI = END.replace('</footer>', '<a href="/chi/">Chi sono</a></footer>');
const page = (body: string, status = 'confermato') => ({ rel: 'chi/index.html', html: LAYOUT + `<h1>Chi sono</h1><li data-status="${status}">${body}</li>` + END_CHI });
const run = (pages: { rel: string; html: string }[], o: { approved?: boolean; preview?: boolean } = {}) =>
  checkChiDist(pages, { approved: false, preview: false, baseline, ...o }) as string[];
const one = (out: string[], re: RegExp) => assert.ok(out.some((m) => re.test(m)), `expected ${re} in ${JSON.stringify(out)}`);

test('clean: unapproved production build has no /chi/ and no link to it', () => {
  assert.deepEqual(run([home]), []);
});

test('clean: preview build with a da-verificare entry, approved build with confirmed entries', () => {
  assert.deepEqual(run([chiLinked, page('Euroged, 2019 – oggi', 'da-verificare')], { preview: true }), []);
  assert.deepEqual(run([chiLinked, page('Euroged, 2019 – oggi')], { approved: true }), []);
});

test('CHI-6: /chi/ built or linked without approval fails', () => {
  one(run([home, page('x')]), /not approved/);
  one(run([chiLinked]), /links to \/chi\/, which is not built/);
});

test('CHI3D-E: the examples page never reaches production, even approved', () => {
  one(run([chiLinked, page('x'), { rel: 'chi/esempi/index.html', html: baseline }], { approved: true }), /preview-only/);
  one(run([{ ...chiLinked, html: chiLinked.html.replace('/chi/"', '/chi/esempi/"') }, page('x')], { approved: true }), /links to the preview-only/);
});

test('RV31A-4: the other name fails on any page; the site\'s own address does not', () => {
  one(run([chiLinked, page('<b>Gagliano</b>')], { approved: true }), /chi\/index.*RV31A-4/);
  one(run([{ rel: 'index.html', html: chiLinked.html.replace('<body>', '<body><meta content="x GAGLIANO">') }, page('x')], { approved: true }), /index\.html.*RV31A-4/);
  assert.deepEqual(run([chiLinked, page('<a href="https://www.gagliano.dev/chi/" data-id="gagliano-dev">www.gagliano.dev</a>')], { approved: true }), []);
});

test('CHI-2: a da-verificare entry fails a production build', () => {
  one(run([chiLinked, page('x', 'da-verificare')], { approved: true }), /da-verificare/);
});

test('CHI-14: a text still in BOZZA fails a production build, not a preview', () => {
  const draft = { ...page('x'), html: page('x').html.replace('<h1>', '<p data-bozza>testo</p><h1>') };
  one(run([chiLinked, draft], { approved: true }), /BOZZA/);
  assert.deepEqual(run([chiLinked, draft], { preview: true }), []);
});

test('CHI-D3: once /chi/ is built, every page links to it from the footer', () => {
  one(run([chiLinked, unlinked, page('x')], { approved: true }), /leggi\/index.html has no footer link/);
});

test('CHI-11: email, mailto, tel, phone and postal address each fail', () => {
  for (const [body, re] of [
    ['scrivimi a nome.cognome@example.org', /email address/],
    ['<a href="mailto:x">scrivimi</a>', /mailto/],
    ['<a href="tel:123">chiama</a>', /tel link/],
    ['cell. 347 123 4567', /phone number/],
    ['tel. +39 091 123 4567', /phone number/],
    ['Via Roma 12, Palermo', /postal address/],
    ['90100 Palermo (PA)', /postal code/],
  ] as const) one(run([chiLinked, page(body)], { approved: true }), re);
  // Years, date ranges and the course count are not phone numbers.
  assert.deepEqual(run([chiLinked, page('2008 – 2013, 11 corsi, dal 2019-09 al 2025-05')], { approved: true }), []);
});

test('CHI-7 (amended by CHI3D): only the lens view\'s data and one own module may be added; else, or third-party, fails', () => {
  const add = (tags: string) => ({ ...page('x'), html: page('x').html.replace('<h1>', tags + '<h1>') });
  const lens = '<script type="application/json" class="cx-data">{}</script><script type="module" src="/_astro/ChiLenti.js"></script>';
  assert.deepEqual(run([chiLinked, add(lens)], { approved: true }), []);
  one(run([chiLinked, add(lens + '<script type="module" src="/_astro/other.js"></script>')], { approved: true }), /script tags beyond/);
  one(run([chiLinked, add('<script>track()</script>')], { approved: true }), /script tags beyond/);
  // CHI4: one early layout script is allowed, a second one is not.
  assert.deepEqual(run([chiLinked, add(lens + '<script data-cx-early>x()</script>')], { approved: true }), []);
  one(run([chiLinked, add(lens + '<script data-cx-early>x()</script><script data-cx-early>y()</script>')], { approved: true }), /script tags beyond/);
  one(run([chiLinked, add('<script type="module" src="https://cdn.example.com/x.js"></script>')], { approved: true }), /script tags beyond|third-party/);
  one(run([chiLinked, { ...page('x'), html: page('x').html.replace('<h1>', '<img src="https://cdn.example.com/p.jpg"><h1>') }], { approved: true }), /third-party/);
  one(run([chiLinked, { ...page('x'), html: page('x').html.replace('<h1>', '<link rel="stylesheet" href="https://fonts.example.com/a.css"><h1>') }], { approved: true }), /third-party/);
  // A plain outbound link (e.g. the GitHub profile, CHI-D4) is not a request.
  assert.deepEqual(run([chiLinked, page('<a href="https://github.com/JacoVame">GitHub</a>')], { approved: true }), []);
});
