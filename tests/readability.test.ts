import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blocks, gulpease, gulpeaseRaw, mattr, measure, sentencesOf, wordsOf } from '../src/lib/readability.ts';

const body = (slug: string) => { const raw = readFileSync(`src/content/posts/${slug}.md`, 'utf8'); return raw.slice(raw.indexOf('\n---', 4) + 4); };
const flat = (t: string) => t.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();

// MIS-1, MIS-2. The fixture holds the paragraphs as the built page shows them; the sentences were counted by reading each
// one, the words are the runs between spaces minus the lone signs («=», «/»).
test('MIS-2: words and sentences agree with the count by hand on 4 passages (≤ 2%)', () => {
  const hand = JSON.parse(readFileSync('tests/fixtures/measures-by-hand.json', 'utf8')) as Record<string, { text: string; words: number; sentences: number }[]>;
  assert.equal(Object.keys(hand).length, 4);
  for (const [slug, ps] of Object.entries(hand)) {
    const mine = blocks(body(slug)).filter((b) => b.kind === 'prose').map((b) => flat(b.text));
    let w = 0, s = 0, hw = 0, hs = 0;
    for (const p of ps) {
      const b = mine.find((t) => t.startsWith(flat(p.text).slice(0, 30)));
      assert.ok(b, `${slug}: «${p.text.slice(0, 40)}» is prose`);
      w += wordsOf(b).length; s += sentencesOf(b).length; hw += p.words; hs += p.sentences;
    }
    assert.ok(hw >= 300, `${slug}: ${hw} words`);
    assert.ok(Math.abs(w / hw - 1) <= 0.02, `${slug}: ${w} words, by hand ${hw}`);
    assert.ok(Math.abs(s / hs - 1) <= 0.02, `${slug}: ${s} sentences, by hand ${hs}`);
  }
});

test('Gulpease: the formula, on numbers worked out by hand', () => {
  assert.equal(gulpeaseRaw(100, 5, 500), 89 + 15 - 50);
});

test('sentences: abbreviations, initials and questions inside a sentence do not end it', () => {
  const n = (t: string) => sentencesOf(t).length;
  assert.equal(n('Lo dice D. E. Knuth nel libro. Poi basta.'), 2);
  assert.equal(n('Pane, latte ecc. non bastano. Vedi pag. 3 e n. 4.'), 2);
  assert.equal(n('«Cosa?» chiese lui. Nessuno rispose.'), 2);
  assert.equal(n('Costa n log n. Il merge sort sta qui.'), 2);
  assert.equal(n('Oggi rompe il CAP. Nel 1997 no.'), 2);
  assert.equal(n('Vale 3.14 e 1.000 in tutto…'), 1);
  assert.equal(n('Perché? Boh!'), 2);
});

test('only prose is prose: headings, captions, tables, code, formulas and sources stay out', () => {
  const md = ['Uno due tre.', '## Titolo', '- primo punto', '- secondo punto', '| a | b |\n| --- | --- |\n| c | d |', '```js\nconst a = 1;\n\nb();\n```', '> **T(n) = a · T(n/b) + f(n)**',
    '<figure><svg><text>asse</text></svg><figcaption>Una didascalia.</figcaption></figure>', '## Nota sul metodo', 'Questo resta.', '## Fonti', 'Rossi, Libro.'].join('\n\n');
  const b = blocks(md), of = (k: string, src = false) => b.filter((x) => x.kind === k && x.source === src).map((x) => x.text);
  assert.deepEqual(of('prose'), ['Uno due tre.', 'primo punto', 'secondo punto', 'Questo resta.']);
  assert.deepEqual(of('prose', true), ['Rossi, Libro.']);
  assert.deepEqual([of('caption'), of('table'), of('formula')], [['Una didascalia.'], ['a b c d'], ['T(n) = a · T(n/b) + f(n)']]);
  assert.equal(b.find((x) => x.kind === 'code')!.lines, 2);
  assert.equal(b.filter((x) => x.kind === 'figure').length, 1);
});

test('MATTR does not depend on length, and falls when words repeat', () => {
  const t = Array.from({ length: 400 }, (_, i) => `p${i % 80}x`).join(' ');
  assert.ok(Math.abs(mattr([t])! - 0.8) < 1e-9);
  assert.ok(Math.abs(mattr([t + ' ' + t])! - mattr([t])!) < 1e-9);
  assert.equal(mattr(['troppo corto']), null);
});

test('the sources add no minutes, and the measures of a real essay are sane', () => {
  const src = body('riemann-e-le-macchine'), m = measure(src);
  assert.equal(measure(src.replace(/<h2>Fonti<\/h2>[\s\S]*$/, '')).minutes, m.minutes);
  assert.deepEqual(m.gulpease, gulpease(src));
  assert.ok(m.sections.length >= 8 && m.technical > 0 && m.technical < 0.5 && m.variety! > 0.5);
});
