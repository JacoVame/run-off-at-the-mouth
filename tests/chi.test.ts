// CHI-3, CHI-4, CHI-5, CHI-16 (spec docs/spec/CHI-chi-sono.md): the timeline model is pure and its rules hold on
// small fixtures. The real data is validated by the build (content schema + entryProblems, CHI-1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, entryProblems, isDay, linear, monthIndex, overlapProblems, parseWhen, published, views, type Entry, type Era } from '../src/lib/chi/timeline.ts';

const TODAY = new Date(Date.UTC(2026, 11, 12)); // fixed: nothing may depend on the real build date
const e = (o: Partial<Entry> & Pick<Entry, 'id' | 'kind' | 'start'>): Entry => ({ title: o.id, source: 'test', status: 'da-verificare', ...o });
const ERAS: Era[] = [
  { id: 'a', title: 'A', start: '2000', end: '2009-12' },
  { id: 'b', title: 'B', start: '2010-01', end: 'oggi' },
];
const DATA: Entry[] = [
  e({ id: 'studio', kind: 'studio', start: '2000', end: '2003' }),
  e({ id: 'job1', kind: 'lavoro', org: 'X', start: '2008-05', end: '2010-09' }),
  e({ id: 'job2', kind: 'lavoro', org: 'Y', start: '2010-09', end: 'oggi', roles: [{ title: 'dev', start: '2010-09', end: '2020-06' }, { title: 'lead', start: '2020-06', end: 'oggi' }] }),
  e({ id: 'side', kind: 'progetto', start: '2025', end: '2026-08' }),
  e({ id: 'acad', kind: 'corso', start: '2026-10', end: '2026-11', items: [
    { title: 'C2', area: 'Prodotto', completed: '2026-11-03' }, { title: 'F1', area: 'Fondamenti', completed: '2026-10-21' },
    { title: 'C1', area: 'Prodotto', completed: '2026-10-27' }] }),
];

test('parseWhen keeps the precision given and resolves oggi to the build month', () => {
  assert.deepEqual(parseWhen('2008'), { year: 2008, precision: 'year' });
  assert.deepEqual(parseWhen('2008-05'), { year: 2008, month: 5, precision: 'month' });
  assert.deepEqual(parseWhen('oggi', TODAY), { year: 2026, month: 12, precision: 'month' });
  assert.throws(() => parseWhen('2008-13'));
  assert.throws(() => parseWhen('2008-05-01'));
  assert.equal(monthIndex('2003', 'end'), 2003 * 12 + 11);
});

test('CHI-1 rules: end before start, role and item outside their entry', () => {
  assert.equal(entryProblems(e({ id: 'x', kind: 'lavoro', start: '2010', end: '2009' })).length, 1);
  assert.equal(entryProblems(e({ id: 'x', kind: 'lavoro', start: '2010', end: '2012', roles: [{ title: 'r', start: '2009-12', end: '2011' }] })).length, 1);
  assert.equal(entryProblems(e({ id: 'x', kind: 'corso', start: '2026-10', end: '2026-11', items: [{ title: 'i', completed: '2026-12-01' }] })).length, 1);
  assert.deepEqual(entryProblems(DATA[2], TODAY), []);
});

test('CHI-1 rules: items only on corso/certificazione, completed must be a real calendar day (Copilot review, PR #45)', () => {
  const item = (completed: string) => [{ title: 'i', completed }];
  assert.equal(entryProblems(e({ id: 'x', kind: 'lavoro', start: '2026-10', end: '2026-11', items: item('2026-11-01') })).length, 1);
  assert.deepEqual(entryProblems(e({ id: 'x', kind: 'certificazione', start: '2026-10', end: '2026-11', items: item('2026-11-01') })), []);
  assert.equal(entryProblems(e({ id: 'x', kind: 'corso', start: '2026-01', end: '2026-12', items: item('2026-02-31') })).length, 1);
  assert.equal(entryProblems(e({ id: 'x', kind: 'corso', start: '2025-01', end: '2025-12', items: item('2025-02-29') })).length, 1);
  assert.ok(isDay('2024-02-29') && isDay('2026-11-30') && isDay('2000-02-29'));
  assert.ok(!isDay('1900-02-29') && !isDay('2026-04-31') && !isDay('2026-13-01') && !isDay('2026-11-5'));
});

test('CHI-3: segments ordered, t monotonic in [0, 1], one segment per role, one per programme', () => {
  const m = buildModel(DATA, ERAS, TODAY);
  assert.deepEqual(m.segments.map((s) => s.id), ['studio', 'job1', 'job2#0', 'job2#1', 'side', 'acad']);
  for (const s of m.segments) {
    assert.ok(s.t0 >= 0 && s.t1 <= 1 && s.t0 < s.t1, `${s.id} t in [0,1]`);
  }
  const t0 = m.segments.map((s) => s.t0);
  assert.deepEqual(t0, [...t0].sort((a, b) => a - b));
  assert.equal(m.segments.filter((s) => s.entry === 'acad').length, 1, 'eleven courses are one segment');
});

test('CHI-3: concurrent segments get distinct lanes', () => {
  const m = buildModel(DATA, ERAS, TODAY);
  for (const a of m.segments) for (const b of m.segments) {
    if (a === b) continue;
    const overlap = a.m0 <= b.m1 && b.m0 <= a.m1;
    if (overlap) assert.notEqual(a.lane, b.lane, `${a.id} and ${b.id} share lane ${a.lane}`);
  }
  assert.ok(m.lanes >= 2);
});

test('CHI-3: each segment belongs to exactly the era containing its start', () => {
  const m = buildModel(DATA, ERAS, TODAY);
  assert.deepEqual(Object.fromEntries(m.segments.map((s) => [s.id, s.era])), { studio: 'a', job1: 'a', 'job2#0': 'b', 'job2#1': 'b', side: 'b', acad: 'b' });
  assert.throws(() => buildModel(DATA, [...ERAS, { id: 'c', title: 'C', start: '2009', end: '2011' }], TODAY), /overlap/);
});

test('CHI-3: two overlapping jobs at different organisations need an overlapNote', () => {
  const a = e({ id: 'ktb', kind: 'lavoro', org: 'KTB', start: '2011-06', end: '2013-12' });
  const b = e({ id: 'hp', kind: 'lavoro', org: 'HP', start: '2012-07', end: '2013-06' });
  assert.equal(overlapProblems([a, b]).length, 1);
  assert.throws(() => buildModel([a, b], ERAS, TODAY), /overlapNote/);
  assert.equal(overlapProblems([a, { ...b, overlapNote: 'consulenza tramite KTB' }]).length, 0);
  // A shared boundary month is not an overlap to explain.
  assert.equal(overlapProblems([DATA[1], DATA[2]]).length, 0);
});

test('CHI-4, CHI-16: CV sections are views of the entries, newest first; course items grouped by area', () => {
  const v = views(DATA);
  assert.deepEqual(v.esperienza.map((x) => x.id), ['job2', 'job1']);
  assert.deepEqual(v.formazione.map((x) => x.id), ['studio']);
  assert.deepEqual(v.progetti.map((x) => x.id), ['side']);
  assert.equal(v.certificazioni.length, 1);
  assert.deepEqual(v.certificazioni[0].areas.map((a) => [a.area, a.items.map((i) => i.title)]), [['Fondamenti', ['F1']], ['Prodotto', ['C1', 'C2']]]);
  const count = v.certificazioni[0].areas.reduce((n, a) => n + a.items.length, 0);
  assert.equal(count, DATA[4].items!.length);
});

test('CHI-2: production keeps only confirmed entries', () => {
  const mixed = [DATA[0], { ...DATA[1], status: 'confermato' as const }];
  assert.deepEqual(published(mixed, false).map((x) => x.id), ['job1']);
  assert.equal(published(mixed, true).length, 2);
});

test('CHI-5: the linear shape maps every segment to finite points in chronological order', () => {
  const m = buildModel(DATA, ERAS, TODAY);
  const xs = m.segments.map((s) => linear.place(s));
  for (const p of xs) assert.ok(p.every(Number.isFinite));
  const spine = [0, 0.25, 0.5, 1].map((t) => linear.spine(t)[0]);
  assert.deepEqual(spine, [...spine].sort((a, b) => a - b));
});

test('CHI3D-E: the three example forms map every segment to finite points; their time axis is monotonic', async () => {
  const { elica, strati, sentiero, serpentine } = await import('../src/lib/chi/shapes.ts');
  const m = buildModel(DATA, ERAS, TODAY);
  const ts = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];
  // Elica and Stratigrafia: time is height, oldest lowest.
  for (const sh of [elica(m), strati(m)]) {
    for (const s of m.segments) assert.ok(sh.place(s).every(Number.isFinite), `${sh.id} ${s.id}`);
    const z = ts.map((t) => sh.spine(t)[2]);
    assert.deepEqual(z, [...z].sort((a, b) => a - b), `${sh.id} spine rises with time`);
  }
  // Elica: concurrent segments sit on different radii.
  const e = elica(m), r = (p: number[]) => Math.hypot(p[0] - 270, p[1] - 270);
  assert.notEqual(r(e.place(m.segments[1])), r(e.place(m.segments[2])));
  // Sentiero: distinct cells, in chronological order along the path; height grows with duration.
  const se = sentiero(m), path = serpentine().map((c) => c.join());
  const idx = m.segments.map((s) => path.indexOf(se.cells.get(s.id)!.join()));
  assert.equal(new Set(idx).size, idx.length);
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  const byLen = [...m.segments].sort((a, b) => (a.m1 - a.m0) - (b.m1 - b.m0));
  assert.ok(se.height(byLen[0]) < se.height(byLen[byLen.length - 1]));
});

test('CHI3D-E (2026-12-13): the helicoid grows with time and every segment is a patch of its own lane', async () => {
  const { elicoide } = await import('../src/lib/chi/shapes.ts');
  const m = buildModel(DATA, ERAS, TODAY);
  const h = elicoide(m);
  const r = (p: number[]) => Math.hypot(p[0] - 270, p[1] - 270);
  const ts = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const z = ts.map((t) => h.at(t, 0)[2]), rad = ts.map((t) => r(h.at(t, 0)));
  assert.deepEqual(z, [...z].sort((a, b) => a - b), 'height rises with time');
  assert.deepEqual(rad, [...rad].sort((a, b) => a - b), 'radius grows with time');
  assert.ok(r(h.at(0.5, h.lanes)) > r(h.at(0.5, 0)), 'lanes run across the ribbon');
  for (const s of m.segments) {
    const own = h.pieces.filter((p) => p.owner === s.id);
    assert.ok(own.length > 0, `${s.id} has a patch`);
    assert.ok(own.every((p) => p.lane === s.lane), `${s.id} stays in its lane`);
    const [a, b] = h.spans.get(s.id)!;
    assert.ok(a === s.t0 && b >= s.t1 - 1e-9 || b - a >= 0.006 - 1e-9, `${s.id} span is its duration (or the minimum)`);
    for (const p of own) for (const q of p.pts) assert.ok(q.every(Number.isFinite));
  }
  // No two segments of one lane overlap on the surface.
  for (let l = 0; l < h.lanes; l++) {
    const sp = m.segments.filter((s) => s.lane === l).map((s) => h.spans.get(s.id)!).sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < sp.length; i++) assert.ok(sp[i][0] >= sp[i - 1][1] - 1e-9);
  }
});

test('CHI3D-E (2026-12-13, round 2): soft forms keep time honest', async () => {
  const { elicoide, strataMorbidi, sentieroCurvo } = await import('../src/lib/chi/shapes.ts');
  const m = buildModel(DATA, ERAS, TODAY);
  // A: the decorative swell never reverses time: the inner edge rises strictly with t.
  const h = elicoide(m);
  let prev = -Infinity;
  for (let k = 0; k <= 400; k++) { const z = h.at(k / 400, 0)[2]; assert.ok(z > prev, `z rises at t=${k / 400}`); prev = z; }
  assert.ok(h.rims.length > 0 && h.years.length > 0);
  // B: layers in time order, never crossing, each as thick as its era (mean).
  const b = strataMorbidi(m);
  for (let i = 1; i < b.layers.length; i++) {
    const lo = b.layers[i - 1], hi = b.layers[i];
    for (const [x, y] of [[b.x0, b.y0], [b.x0 + b.w, b.y0 + b.d], [270, 270]]) assert.ok(lo.top(x, y)[2] <= hi.bottom(x, y)[2] + 1e-9, `${lo.era} under ${hi.era}`);
  }
  // C: arc-length time: trail points spaced by time are spaced by distance; cubes of concurrent segments do not collide.
  const c = sentieroCurvo(m);
  const d = (a: number[], q: number[]) => Math.hypot(a[0] - q[0], a[1] - q[1]);
  const d1 = d(c.spine(0.2), c.spine(0.25)), d2 = d(c.spine(0.7), c.spine(0.75));
  assert.ok(Math.abs(d1 - d2) / d1 < 0.1, 'equal times, equal distances');
  for (const s of m.segments) assert.ok(c.place(s).every(Number.isFinite));
  for (let i = 0; i < m.segments.length; i++) for (let j = i + 1; j < m.segments.length; j++) {
    const a = m.segments[i], q = m.segments[j];
    if (a.m1 >= q.m0 && q.m1 >= a.m0 && a.lane !== q.lane) assert.ok(d(c.place(a), c.place(q)) >= c.cube * 0.9, `${a.id} vs ${q.id}`);
  }
});
