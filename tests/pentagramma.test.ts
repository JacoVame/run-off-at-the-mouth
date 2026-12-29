// CHI6-2, CHI6-5 (spec docs/spec/CHI6-seconda-pagina.md): the piano bar holds every entry of the five sections, and
// is a well-formed 7/8 bar for two hands. Fixtures here; the real data is checked on the built page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bar, BPM, LEFT, pitch, RIGHT, SECTIONS, SIXTEENTHS, splitCompetenza, splitInteressi, streams, type Nota } from '../src/lib/chi/pentagramma.ts';
import { theremin, vibrafono } from '../src/lib/chi/timbri.ts';
import { readFileSync } from 'node:fs';
import { COMPETENZE, FUORI, LINGUE } from '../src/data/chi/testi.ts';
import { views, type Entry } from '../src/lib/chi/timeline.ts';

const e = (o: Partial<Entry> & Pick<Entry, 'id' | 'kind' | 'start'>): Entry => ({ title: o.id, source: 'test', status: 'confermato', ...o });
const DATA: Entry[] = [
  e({ id: 'visione', kind: 'corso', start: '2003', end: '2007' }),
  e({ id: 'mcps', kind: 'certificazione', start: '2011-09' }),
  e({ id: 'acad', kind: 'corso', org: 'Academy', start: '2026-10', end: '2026-11', items: [
    { title: 'B', area: 'X', completed: '2026-11-03' }, { title: 'A', area: 'X', completed: '2026-10-21' }, { title: 'C', area: 'Y', completed: '2026-11-03' }] }),
  e({ id: 'proto', kind: 'progetto', start: '2025', end: '2026-08' }),
  e({ id: 'sito', kind: 'progetto', start: '2026-11', end: 'oggi' }),
  e({ id: 'job', kind: 'lavoro', start: '2010', end: '2012' }), // not one of the five sections
];
const INPUT = {
  competenze: ['Dati: SQL Server e T-SQL, SQLite', 'Automazione: PowerShell, più di dieci anni'],
  lingue: ['Italiano (madrelingua)', 'Inglese (professionale)'],
  fuori: 'Musica, matematica e astronomia; varianti degli scacchi e game design.',
  views: views(DATA),
};

test('D4 splitting: items of a competence line, a qualifier stays with its item, interests capitalised', () => {
  assert.deepEqual(splitCompetenza('Dati: SQL Server e T-SQL, SQLite'), { group: 'Dati', items: ['SQL Server e T-SQL', 'SQLite'] });
  assert.deepEqual(splitCompetenza('Automazione: PowerShell, più di dieci anni').items, ['PowerShell, più di dieci anni']);
  assert.deepEqual(splitInteressi(INPUT.fuori), ['Musica', 'Matematica', 'Astronomia', 'Varianti degli scacchi', 'Game design']);
});

const real = { competenze: COMPETENZE.voci, lingue: LINGUE.voci, fuori: FUORI.paragrafi.join(' ') };
const flat = (ns: Nota[]) => ns.flatMap((n) => n.voci);

test('CHI6-2 · every entry of the five sections is in the bar once, and nothing else is', () => {
  const ns = bar(INPUT), s = streams(INPUT);
  const want = Object.values(s).flat().map((v) => v.title).sort();
  assert.deepEqual(flat(ns).map((v) => v.title).sort(), want);
  assert.ok(want.includes('A') && want.includes('mcps') && want.includes('sito') && !want.includes('job'));
  assert.equal(new Set(flat(ns).map((v) => v.section)).size, SECTIONS.length);
});

test('CHI6-2 · data that grows past the written notes joins the last note of its kind, nothing is lost', () => {
  const many = { ...INPUT, competenze: [`Tante: ${Array.from({ length: 40 }, (_, i) => `c${i}`).join(', ')}`] };
  const ns = bar(many);
  assert.equal(flat(ns).filter((v) => v.section === 'comp').length, 40);
  assert.equal(ns.filter((n) => n.voci.length > 1).length, 1);
});

test('CHI6-5 · one 7/8 bar: each hand is filled end to end, with no overlap', () => {
  const filled = { ...real, views: views(Array.from({ length: 21 }, (_, i) => e({ id: `p${String(i).padStart(2, '0')}`, kind: 'progetto', start: `20${String(i).padStart(2, '0')}` }))) };
  const ns = bar(filled);
  assert.equal(ns.length, 51);
  assert.ok(ns.every((n) => n.voci.length === 1)); // the texts of testi.ts fill their notes exactly
  for (const hand of ['dx', 'sx']) {
    const at = [...new Map(ns.filter((n) => n.hand === hand).map((n) => [n.at, n.dur]))].sort((a, b) => a[0] - b[0]);
    let t = 0;
    for (const [a, d] of at) { assert.equal(a, t, `${hand} ${a}`); t += d; }
    assert.equal(t, SIXTEENTHS);
  }
  assert.ok(BPM >= 90 && BPM <= 120);
});

test('CHI6-5 · each hand is playable: chords within a ninth, and the hands do not cross', () => {
  const filled = bar({ ...real, views: views(Array.from({ length: 21 }, (_, i) => e({ id: `p${i}`, kind: 'progetto', start: String(1990 + i) }))) });
  for (const n of filled) {
    const same = filled.filter((o) => o.hand === n.hand && o.at === n.at).map((o) => pitch(o.pitch).step);
    assert.ok(Math.max(...same) - Math.min(...same) <= 8, n.key);
  }
  const low = Math.min(...filled.filter((n) => n.hand === 'dx').map((n) => n.hz)), high = Math.max(...filled.filter((n) => n.hand === 'sx').map((n) => n.hz));
  assert.ok(low > high);
  assert.equal(pitch('A4').hz, 440);
  assert.equal(pitch('C#5').hz, 554.37);
});

test('CHI6-5 · dated entries in time order in the right hand; groups in the author’s order in the left', () => {
  const ns = bar(INPUT);
  const dated = ns.filter((n) => n.voci[0].t !== undefined);
  assert.ok(dated.every((n) => n.hand === 'dx'));
  for (let i = 1; i < dated.length; i++) assert.ok(dated[i - 1].voci[0].t! <= dated[i].voci[0].t! && dated[i - 1].at <= dated[i].at);
  assert.deepEqual(ns.filter((n) => n.voci[0].section === 'comp').map((n) => n.voci[0].title), ['SQL Server e T-SQL', 'SQLite', 'PowerShell, più di dieci anni']);
  assert.ok(ns.filter((n) => ['comp', 'lingue'].includes(n.voci[0].section)).every((n) => n.hand === 'sx'));
});

test('the rendered theme grows from this very bar: same first bar, same rhythm, same pace', () => {
  const py = readFileSync('scripts/tema-7-8.py', 'utf8');
  const first = (name: string) => new RegExp(`^${name}=\\["([^"]+)"`, 'm').exec(py)![1].split('|').map((c) => c.split(' ').sort());
  const times = (name: string) => [...new RegExp(`^${name}=\\[(.+)\\]$`, 'm').exec(py)![1].matchAll(/\(([\d.]+),([\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  for (const [chords, pitches, rhythm] of [[RIGHT, 'RH', 'RT'], [LEFT, 'LH', 'LT']] as const) {
    assert.deepEqual(first(pitches), chords.map((c) => c.notes.map(([p]) => p).sort()));
    assert.deepEqual(times(rhythm), chords.map((c) => [c.at, c.dur]));
  }
  assert.match(py, new RegExp(`BPM=${BPM};`));
});

test('the two voices: samples in range, no NaN, silent at both ends', () => {
  for (const voice of [theremin, vibrafono]) for (const hz of [73.42, 440, 880]) {
    const s = voice(hz, 32000, 1.1);
    assert.ok(s.every((v) => Number.isFinite(v) && Math.abs(v) <= 1), `${voice.name} ${hz}`);
    assert.ok(Math.abs(s[0]) < 0.01 && Math.abs(s[s.length - 1]) < 0.01, `${voice.name} ${hz}`);
    assert.ok(s.some((v) => Math.abs(v) > 0.99));
  }
});
