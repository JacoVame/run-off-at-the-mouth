import { test } from 'node:test';
import assert from 'node:assert/strict';
import rehypeRowHeaders from '../src/lib/markdown/rehype-row-headers.mjs';

// Minimal hast builders.
const t = (value: string) => ({ type: 'text', value });
const el = (tagName: string, children: unknown[] = [], properties: Record<string, unknown> = {}) => ({ type: 'element', tagName, properties, children });
const table = (corner: string) => el('table', [
  el('thead', [el('tr', [el('th', corner ? [t(corner)] : []), el('th', [t('A')]), el('th', [t('B')])])]),
  el('tbody', [el('tr', [el('td', [el('strong', [t('C#')])]), el('td', [t('x')]), el('td', [t('y')])]), el('tr', [el('td', [t('Python')]), el('td', [t('z')]), el('td', [t('w')])])]),
]);
const run = (tree: any) => { rehypeRowHeaders()(tree); return tree; };
type N = { tagName: string; properties: Record<string, unknown>; children: N[] };

test('empty corner: first-column body cells become row headers, header cells get scope=col, text unchanged', () => {
  const tb = run(el('root', [table('')])).children[0] as N;
  const [thead, tbody] = tb.children;
  assert.deepEqual(thead.children[0].children.map((c) => c.properties.scope), [undefined, 'col', 'col']);
  for (const tr of tbody.children) {
    assert.equal(tr.children[0].tagName, 'th');
    assert.equal(tr.children[0].properties.scope, 'row');
    assert.deepEqual(tr.children.slice(1).map((c) => c.tagName), ['td', 'td']);
  }
  assert.equal((tbody.children[0].children[0].children[0] as N).tagName, 'strong'); // content kept as is
});

test('non-empty corner: the table is left alone', () => {
  const tb = run(el('root', [table('Lingua')])).children[0] as N;
  assert.equal(tb.children[1].children[0].children[0].tagName, 'td');
  assert.equal(tb.children[0].children[0].children[1].properties.scope, undefined);
});

test('no thead: the table is left alone', () => {
  const tb = run(el('root', [el('table', [el('tbody', [el('tr', [el('td', [t('a')])])])])])).children[0] as N;
  assert.equal(tb.children[0].children[0].children[0].tagName, 'td');
});
