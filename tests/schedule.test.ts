import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDay, isPublished, postDay, publicationState, romeDay } from '../src/lib/schedule.ts';

const post = (publishedAt: string, draft = false) => ({ draft, publishedAt: new Date(publishedAt) });

test('F1c-1 draft: never published, whatever the date', () => {
  assert.equal(isPublished(post('2020-01-01', true), '2026-12-02'), false);
  assert.equal(publicationState(post('2020-01-01', true), '2026-12-02'), 'draft');
});

test('F1c-1 future date: scheduled, not published', () => {
  assert.equal(isPublished(post('2026-12-07'), '2026-12-06'), false);
  assert.equal(publicationState(post('2026-12-07'), '2026-12-06'), 'scheduled');
});

test('F1c-1 same day: published', () => {
  assert.equal(isPublished(post('2026-12-07'), '2026-12-07'), true);
});

test('F1c-1 past date: published', () => {
  assert.equal(isPublished(post('2026-11-13'), '2026-12-07'), true);
});

test('F1c-1 bare frontmatter date stays on its own day in Rome', () => {
  // z.coerce.date('2026-12-07') -> 2026-12-07T00:00:00Z = 01:00 in Rome (winter)
  assert.equal(postDay(new Date('2026-12-07')), '2026-12-07');
  assert.equal(postDay(new Date('2026-07-07')), '2026-07-07'); // 02:00 in Rome (summer)
});

test('F1c-1 Rome midnight boundary, winter (UTC+1)', () => {
  assert.equal(romeDay(new Date('2026-12-06T22:59:59Z')), '2026-12-06'); // 23:59:59 Rome
  assert.equal(romeDay(new Date('2026-12-06T23:00:00Z')), '2026-12-07'); // 00:00 Rome
  assert.equal(buildDay(undefined, new Date('2026-12-06T23:00:00Z')), '2026-12-07');
  assert.equal(isPublished(post('2026-12-07'), buildDay(undefined, new Date('2026-12-06T22:59:59Z'))), false);
  assert.equal(isPublished(post('2026-12-07'), buildDay(undefined, new Date('2026-12-06T23:00:00Z'))), true);
});

test('F1c-1 Rome midnight boundary, summer (UTC+2)', () => {
  assert.equal(romeDay(new Date('2026-07-06T21:59:59Z')), '2026-07-06'); // 23:59:59 Rome
  assert.equal(romeDay(new Date('2026-07-06T22:00:00Z')), '2026-07-07'); // 00:00 Rome
  assert.equal(isPublished(post('2026-07-07'), buildDay(undefined, new Date('2026-07-06T21:59:59Z'))), false);
  assert.equal(isPublished(post('2026-07-07'), buildDay(undefined, new Date('2026-07-06T22:00:00Z'))), true);
});

test('F1c-1 timestamp in frontmatter is read in Rome, not UTC', () => {
  // 23:30Z on the 6th is 00:30 on the 7th in Rome
  assert.equal(postDay(new Date('2026-12-06T23:30:00Z')), '2026-12-07');
});

test('F1c-1 PUBLISH_AS_OF override wins over the clock', () => {
  const now = new Date('2026-12-02T10:00:00Z');
  assert.equal(buildDay('2026-12-21', now), '2026-12-21');
  assert.equal(buildDay(undefined, now), '2026-12-02');
  assert.equal(buildDay('', now), '2026-12-02');
});

test('F1c-1 invalid PUBLISH_AS_OF fails loudly', () => {
  for (const bad of ['2026-13-01', '2026-02-30', '7/12/2026', '2026-12-7', 'oggi']) {
    assert.throws(() => buildDay(bad), /PUBLISH_AS_OF/, bad);
  }
});
