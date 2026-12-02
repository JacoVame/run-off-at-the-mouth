import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { visibleText, wordCount } from '../src/lib/readability.ts';

test('inline SVG, style and script are not words', () => {
  const html = '<p>uno due</p><svg role="img"><text>asse x</text><path d="M0 0 L10 10"/></svg><style>.a{b:c}</style><script>x()</script><p>tre</p>';
  assert.equal(wordCount(html), 3);
  assert.doesNotMatch(visibleText(html), /asse|path|x\(\)/);
});

test('code text still counts (it is read)', () => {
  assert.ok(wordCount('Testo\n\n```js\nconst a = 1;\n```') >= 5); // whitespace tokens, fences included
});

test('imported essays: word count close to the visible-text fixture', () => {
  for (const slug of ['riemann-e-le-macchine', 'il-vuoto-ha-un-brutto-carattere', 'il-terzo-mondo']) {
    const md = readFileSync(`src/content/posts/${slug}.md`, 'utf8').split(/^---$/m).slice(2).join('---');
    const fixture = readFileSync(`tests/fixtures/essays/${slug}.txt`, 'utf8').split(/\s+/).filter(Boolean).length;
    const ratio = wordCount(md) / fixture;
    assert.ok(ratio > 0.9 && ratio < 1.1, `${slug}: ${wordCount(md)} words vs ${fixture} visible (ratio ${ratio.toFixed(2)})`);
  }
});
