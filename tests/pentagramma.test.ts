// CHI6-2, CHI6-5 (spec docs/spec/CHI6-seconda-pagina.md): the staff shows every entry of the five sections and
// encodes only section, time order and duration. Fixtures here; the real data is checked on the built page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStaff, splitCompetenza, splitInteressi, LINES } from '../src/lib/chi/pentagramma.ts';
import { views, type Entry } from '../src/lib/chi/timeline.ts';

const TODAY = new Date(Date.UTC(2026, 11, 12));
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
const staff = buildStaff(INPUT, TODAY);

test('D4 splitting: items of a competence line, a qualifier stays with its item, interests capitalised', () => {
  assert.deepEqual(splitCompetenza('Dati: SQL Server e T-SQL, SQLite'), { group: 'Dati', items: ['SQL Server e T-SQL', 'SQLite'] });
  assert.deepEqual(splitCompetenza('Automazione: PowerShell, più di dieci anni').items, ['PowerShell, più di dieci anni']);
  assert.deepEqual(splitInteressi(INPUT.fuori), ['Musica', 'Matematica', 'Astronomia', 'Varianti degli scacchi', 'Game design']);
});

test('CHI6-2 · every entry of the five sections is a note, and nothing else is', () => {
  const titles = (line: number) => staff.notes.filter((n) => n.line === line).map((n) => n.title);
  assert.deepEqual(titles(0), ['SQL Server e T-SQL', 'SQLite', 'PowerShell, più di dieci anni']);
  assert.deepEqual(titles(3), INPUT.lingue);
  assert.equal(titles(4).length, 5);
  assert.deepEqual([...new Set(titles(1))].sort(), ['A', 'B', 'C', 'mcps', 'visione']);
  assert.deepEqual([...new Set(titles(2))].sort(), ['proto', 'sito']);
  assert.ok(!staff.notes.some((n) => n.title === 'job'));
  assert.equal(LINES.length, 5);
});

test('CHI6-5 · undated notes only in the key signature; dated notes in time order after it', () => {
  for (const n of staff.notes) {
    if (n.role === 'undated') assert.ok(n.x < staff.keyEnd, n.title);
    else assert.ok(n.x > staff.keyEnd, n.title);
  }
  const dated = staff.notes.filter((n) => n.role !== 'undated').sort((a, b) => a.x - b.x);
  for (let i = 1; i < dated.length; i++) assert.ok(dated[i - 1].t! <= dated[i].t!, `${dated[i - 1].key} before ${dated[i].key}`);
});

test('CHI6-5 · one bar per year with notes, a tie only for entries with an end, open for «oggi», beams per day', () => {
  assert.deepEqual(staff.bars.map((b) => b.label), ['2003', '2007', '2011', '2025', '2026']);
  for (const n of staff.notes.filter((n) => n.role !== 'undated')) {
    const b = staff.bars.find((b) => n.x > b.x0 && n.x < b.x1)!;
    assert.equal(b.label, n.datetime!.slice(0, 4), n.key);
  }
  assert.equal(staff.ties.length, 3); // visione 2003→2007, proto 2025→2026-08, sito open to the end
  assert.equal(staff.ties.filter((t) => t.open).length, 1);
  assert.ok(!staff.notes.some((n) => n.key.startsWith('mcps') && n.role !== 'point'));
  assert.ok(!staff.notes.some((n) => n.key === 'sito-e'));
  assert.equal(staff.beams.length, 1); // B and C, same day
  assert.ok(staff.notes.filter((n) => n.role !== 'undated').every((n) => n.x < staff.width));
});
