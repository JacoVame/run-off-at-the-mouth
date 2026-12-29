// CON-4, CON-5 (spec docs/spec/CON-contatti.md): the one plug-in point for sending, and today's sender.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { normalize, notConnected, sender } from '../src/lib/contact/send.ts';

const ok = { nome: ' Ada ', cognome: 'Lovelace', email: 'ada@example.org', note: 'Ciao' };

test('CON-5 · today the page uses notConnected, which reports not-connected', async () => {
  assert.equal(sender, notConnected);
  assert.deepEqual(await notConnected.send(normalize(ok)!), { ok: false, reason: 'not-connected' });
});

test('CON-5 · notConnected has no side effects: no fetch, no storage', async () => {
  const g = globalThis as Record<string, unknown>;
  const saved = { fetch: g.fetch, localStorage: g.localStorage, sessionStorage: g.sessionStorage };
  let touched = 0;
  const trap = new Proxy({}, { get: () => { touched++; return () => undefined; } });
  g.fetch = () => { touched++; return Promise.reject(new Error('no')); };
  g.localStorage = trap; g.sessionStorage = trap;
  try { await notConnected.send(normalize(ok)!); } finally { Object.assign(g, saved); }
  assert.equal(touched, 0);
});

test('CON-5 · only src/scripts/contact.ts imports the sender', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const importers = walk('src').filter((f) => /^\s*import[^\n]*contact\/send['"]/m.test(readFileSync(f, 'utf8')));
  assert.deepEqual(importers.map((f) => f.replace(/\\/g, '/')), ['src/scripts/contact.ts']);
});

test('CON-4 · normalize trims and refuses empty or malformed fields', () => {
  assert.deepEqual(normalize(ok), { ...ok, nome: 'Ada' });
  for (const bad of [{ nome: '  ' }, { cognome: '' }, { note: ' ' }, { email: 'ada' }, { email: 'ada@x' }, { email: 'a b@x.it' }]) {
    assert.equal(normalize({ ...ok, ...bad }), null, JSON.stringify(bad));
  }
});
