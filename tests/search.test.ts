// F4-S1/S4: the search used on /leggi/ (src/lib/search.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, search, terms, type IndexEntry } from '../src/lib/search.ts';

const idx: IndexEntry[] = [
  { id: 'a', title: "L'università di Gödel", description: 'Un teorema sulla verità.', tags: ['logica', 'matematica'], group: 'Saggi', level: 'Tecnico' },
  { id: 'b', title: 'Il test che deve poter fallire', description: 'Mutation testing e Popper.', tags: ['il trucco sul tavolo', 'test'], group: 'Il trucco sul tavolo', level: 'Per chiunque' },
  { id: 'c', title: 'Lo stesso fiume', description: 'Eraclito e i flussi.', tags: ['filosofia'], group: 'Saggi', level: 'Per chi vuole scavare' },
];

test('fold: lower case, no accents, apostrophes and punctuation as spaces', () => {
  assert.equal(fold("L'Università  di Gödel!"), 'l universita di godel');
  assert.equal(fold('  '), '');
});

test('empty or blank query matches everything, in index order', () => {
  assert.deepEqual(search(idx, ''), ['a', 'b', 'c']);
  assert.deepEqual(search(idx, '   '), ['a', 'b', 'c']);
  assert.deepEqual(terms(' , '), []);
});

test('each field type is searchable: title, description, tag, series, level', () => {
  assert.deepEqual(search(idx, 'fiume'), ['c']); // title
  assert.deepEqual(search(idx, 'popper'), ['b']); // description
  assert.deepEqual(search(idx, 'logica'), ['a']); // tag
  assert.deepEqual(search(idx, 'trucco'), ['b']); // series
  assert.deepEqual(search(idx, 'per chiunque'), ['b']); // level
});

test('accents and case do not matter; every word must match; partial words match', () => {
  assert.deepEqual(search(idx, 'GODEL'), ['a']);
  assert.deepEqual(search(idx, 'università'), ['a']);
  assert.deepEqual(search(idx, 'saggi fiume'), ['c']);
  assert.deepEqual(search(idx, 'saggi popper'), []);
  assert.deepEqual(search(idx, 'mutat'), ['b']);
});

test('no match returns an empty list', () => {
  assert.deepEqual(search(idx, 'zzzz'), []);
});
