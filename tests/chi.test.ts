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

test('CHI5-1…4: the «Strati» block keeps the model: bands, durations, gaps, veins, outcrops, scars by date', async () => {
  const { blocco, MIN_VEIN, W, D } = await import('../src/lib/chi/blocco.ts');
  // A fixture with the scars' anchor entries (the real ids) and a gap between eras.
  const eras: Era[] = [{ id: 'a', title: 'A', start: '2000', end: '2007-12' }, { id: 'b', title: 'B', start: '2009-01', end: 'oggi' }];
  const data: Entry[] = [
    e({ id: 'laurea-informatica', kind: 'studio', start: '2000', end: '2003' }),
    e({ id: 'italtel', kind: 'lavoro', start: '2008-05', end: '2010-09', roles: [{ title: 'dev', start: '2008-05', end: '2010-01' }, { title: 'pausa', start: '2010-01', end: '2010-09' }] }),
    e({ id: 'firstel', kind: 'lavoro', start: '2010-09', end: '2011-06' }),
    e({ id: 'pub', kind: 'ricerca', start: '2006-03' }),
    e({ id: 'job', kind: 'lavoro', start: '2011-06', end: 'oggi' }),
  ];
  const m = buildModel(data, eras, TODAY);
  const b = blocco(m);
  // CHI5-1: one band per era, in order, and one vein per segment.
  assert.deepEqual(b.bands.filter((x) => x.era).map((x) => x.era), m.eras.map((x) => x.id));
  assert.deepEqual(b.veins.map((v) => v.id), m.segments.map((s) => s.id));
  // CHI5-3: the bands cover [0, 1] with no hole; a gap is its own band, never a neighbouring era.
  assert.equal(b.bands[0].t0, 0);
  assert.equal(b.bands.at(-1)!.t1, 1);
  for (let i = 1; i < b.bands.length; i++) assert.ok(Math.abs(b.bands[i].t0 - b.bands[i - 1].t1) < 1e-12);
  const gaps = b.bands.filter((x) => !x.era);
  assert.equal(gaps.length, 1);
  const ea = m.eras[0], eb = m.eras[1];
  assert.ok(Math.abs(gaps[0].t0 - ea.t1) < 1e-12 && Math.abs(gaps[0].t1 - eb.t0) < 1e-12);
  // Scars by date only: at the end of the degree, at the start of the second Italtel role, at the end of Firstel.
  const seg = new Map(m.segments.map((s) => [s.id, s]));
  assert.deepEqual(b.scars.map((s) => [s.key, s.kind, s.T]), [
    ['laurea', 'faglia', seg.get('laurea-informatica')!.t1], ['cassa', 'piega', seg.get('italtel#1')!.t0], ['firstel', 'faglia', seg.get('firstel')!.t1],
  ]);
  // CHI5-2: at the corner (0, 0) every scar is zero, so each band is exactly as thick as its time.
  for (const s of b.scars) assert.ok(Math.abs(s.f(0, 0)) < 1e-9, s.key);
  const ratio = b.bands.map((x) => (b.Z(x.t1, 0, 0) - b.Z(x.t0, 0, 0)) / (x.t1 - x.t0));
  for (const r of ratio) assert.ok(Math.abs(r / ratio[0] - 1) < 0.01, `ratio ${r} vs ${ratio[0]}`);
  // Boundaries never cross anywhere on the block: z rises with t at every sampled point.
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
    const x = (W * i) / 10, y = (D * j) / 10;
    let prev = -Infinity;
    for (let k = 0; k <= 200; k++) { const z = b.Z(k / 200, x, y); assert.ok(z > prev, `z rises at ${x},${y},${k}`); prev = z; }
  }
  // CHI5-2: at its centre a vein fills exactly its own time span (MIN_VEIN at least); elsewhere it stays inside it.
  for (const v of b.veins) for (const y of [0, D]) {
    const q = b.vein(v, y, 44), c = q[22];
    const lo = b.Z(v.t0, v.x, y), hi = b.Z(v.t1, v.x, y);
    if (!v.open) assert.ok(Math.abs(c[1] - c[2] - Math.max(hi - lo, MIN_VEIN)) < 1e-6, `${v.id} centre height`);
    else assert.ok(Math.abs(c[1] - b.Z(1, v.x, y)) < 1e-9 && c[2] <= lo + 1e-6, `${v.id} reaches the top`);
    if (hi - lo >= MIN_VEIN && !v.open) for (const r of q) {
      assert.ok(r[1] <= b.Z(v.t1, r[0], y) + 1e-6 && r[2] >= b.Z(v.t0, r[0], y) - 1e-6, `${v.id} inside its span`);
    }
  }
  // CHI5-4: the veins that crop out on the top are exactly the entries still going (end «oggi»); a single-date entry
  // (no end) is not one of them.
  assert.deepEqual(b.veins.filter((v) => v.open).map((v) => v.id), m.segments.filter((s) => s.end === 'oggi').map((s) => s.id));
  assert.ok(!b.veins.find((v) => v.id === 'pub')!.open);
});

test('CHI7-8: Orbite, the solar system: one tilted ellipse per era, all different; length along it is time', async () => {
  const { sistema } = await import('../src/lib/chi/shapes.ts');
  const eras: Era[] = [{ id: 'a', title: 'A', start: '2000', end: '2003' }, { id: 'b', title: 'B', start: '2004', end: '2009' }, { id: 'c', title: 'C', start: '2010', end: 'oggi' }];
  const data: Entry[] = [
    e({ id: 'inside', kind: 'studio', start: '2000', end: '2001' }),
    e({ id: 'across', kind: 'corso', start: '2002', end: '2006' }), // runs on into the next era
    e({ id: 'beside', kind: 'studio', start: '2003', end: '2005' }), // concurrent with «across»
    e({ id: 'month', kind: 'ricerca', start: '2008-03' }),
    e({ id: 'job', kind: 'lavoro', start: '2010', end: 'oggi' }),
  ];
  const m = buildModel(data, eras, TODAY), s = sistema(m);
  const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const len = (ps: number[][]) => ps.slice(1).reduce((n, p, i) => n + dist(p, ps[i]), 0);
  assert.deepEqual(s.orbits.map((o) => o.era), m.eras.map((x) => x.id));
  // Elliptical (distance from the sun varies), outwards with time, on planes of their own: at least 15° apart (CHI8, author 2026-12-30: «aumenta il tilt tra loro»).
  const far = s.orbits.map((o) => Math.max(...o.lanes[0].map((p) => dist(p, s.centre)))), near = s.orbits.map((o) => Math.min(...o.lanes[0].map((p) => dist(p, s.centre))));
  s.orbits.forEach((_, k) => assert.ok(far[k] > near[k] * 1.2, `orbit ${k} is an ellipse with the sun at a focus`));
  assert.deepEqual(far, [...far].sort((x, y) => x - y));
  const normal = (o: (typeof s.orbits)[number]) => {
    const u = o.lanes[0][0].map((v, i) => v - s.centre[i]), w = o.lanes[0][20].map((v, i) => v - s.centre[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    return n.map((v) => v / l);
  };
  const ns = s.orbits.map(normal);
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) assert.ok(Math.abs(ns[i].reduce((t, v, k) => t + v * ns[j][k], 0)) < Math.cos(Math.PI / 12), `orbits ${i} and ${j} are not coplanar`);
  // Equal times, equal lengths along an orbit.
  const o = s.orbits[1], arc = (f0: number, f1: number) => len(Array.from({ length: 41 }, (_, j) => o.at(f0 + ((f1 - f0) * j) / 40, 0)));
  assert.ok(Math.abs(arc(0.05, 0.15) / arc(0.6, 0.7) - 1) < 0.01);
  // Every entry has a trail exactly as long as its time in each era, and the planet at its end.
  for (const g of m.segments) {
    const parts = s.trails.get(g.id)!;
    const months = parts.reduce((t, p) => t + (p.f1 - p.f0) * (m.eras[p.k].t1 - m.eras[p.k].t0), 0);
    assert.ok(Math.abs(months - (g.t1 - g.t0)) < 1e-9, `${g.id}: trail = duration`);
    assert.deepEqual(s.place(g), parts.at(-1)!.pts.at(-1));
  }
  assert.deepEqual(s.trails.get('across')!.map((p) => p.era), ['a', 'b'], 'an entry that runs on follows the next orbit');
  // Concurrent entries never share a lane of an orbit.
  for (const p of s.trails.get('across')!) for (const q of s.trails.get('beside')!) if (p.era === q.era) assert.notEqual(p.lane, q.lane);
});

test('CHI8-8: Orbite, one planet per entry; opening an orbit or moving planets apart never changes time or trails', async () => {
  const { sistema, SISTEMA } = await import('../src/lib/chi/shapes.ts');
  const { perEntry } = await import('../src/lib/chi/timeline.ts');
  const eras: Era[] = [{ id: 'a', title: 'A', start: '2000', end: '2009' }, { id: 'b', title: 'B', start: '2010', end: 'oggi' }];
  const data: Entry[] = [
    e({ id: 'job', kind: 'lavoro', start: '2001', end: '2012', roles: [{ title: 'r1', start: '2001', end: '2005' }, { title: 'r2', start: '2006', end: '2012' }] }),
    ...['p', 'q'].map((id) => e({ id, kind: 'studio', start: '2003', end: '2008' })), // two planets at the same instant
    e({ id: 'sun', kind: 'studio', start: '2000', end: '2001' }),
  ];
  const full = buildModel(data, eras, TODAY), m = perEntry(full, data, ['sun']);
  assert.deepEqual(m.segments.map((g) => g.id).sort(), ['job', 'p', 'q']);
  assert.deepEqual([m.first, m.last], [2000 * 12, full.last], 'the same span of time');
  const job = m.segments.find((g) => g.id === 'job')!, roles = full.segments.filter((g) => g.entry === 'job');
  assert.equal(job.t0, roles[0].t0); assert.equal(job.t1, roles[1].t1);
  const closed = sistema(m), dist = (p: number[], q: number[]) => Math.hypot(...p.map((v, i) => v - q[i]));
  for (const s of [closed, sistema(m, 0), sistema(m, 1)]) {
    for (const g of m.segments) {
      const now = s.trails.get(g.id)!, was = closed.trails.get(g.id)!;
      assert.deepEqual(now.map((p) => [p.era, p.f0, p.f1]), was.map((p) => [p.era, p.f0, p.f1]), `${g.id}: same stretch of time`);
      const at = s.planets.get(g.id)!;
      assert.equal(at.f, now.at(-1)!.f1, `${g.id}: the planet stands at the end of its trail`);
      assert.deepEqual(at.p, s.orbits[at.k].at(at.f, at.lane + at.off), 'moved across the lanes only');
    }
    const ps = [...s.planets.values()];
    for (const [i, a] of ps.entries()) for (const b of ps.slice(0, i)) if (a.k === b.k) assert.ok(dist(a.p, b.p) >= SISTEMA.apart - 1e-9, 'planets do not touch');
  }
  assert.equal(closed.suns.length, 2);
});

test('CHI8-11: the orbits turn as one, the farther the slower (Kepler), and time never changes', async () => {
  const { sistema, ORBITS } = await import('../src/lib/chi/shapes.ts');
  const eras: Era[] = ORBITS.map((_, k) => ({ id: `e${k}`, title: `E${k}`, start: String(1990 + 5 * k), end: k === ORBITS.length - 1 ? 'oggi' : String(1994 + 5 * k) }));
  const m = buildModel(eras.map((q, k) => e({ id: `v${k}`, kind: 'lavoro', start: String(1991 + 5 * k), end: String(1993 + 5 * k) })), eras, TODAY);
  const s = sistema(m);
  s.rate.forEach((r, k) => { assert.ok(Math.abs(r * r * (ORBITS[k].a / ORBITS[0].a) ** 3 - 1) < 1e-9, `orbit ${k}`); if (k) assert.ok(r < s.rate[k - 1]); });
  const long = (p: number[][]) => p.slice(1).reduce((n, q, i) => n + Math.hypot(...q.map((v, j) => v - p[i][j])), 0);
  const before = [...s.trails.values()].map((t) => t.map((p) => [p.f0, p.f1, long(p.pts)])), at = [...s.planets.values()].map((p) => p.p);
  s.turn(s.rate.map((r) => 0.3 * r));
  [...s.trails.values()].forEach((t, i) => t.forEach((p, j) => { assert.deepEqual([p.f0, p.f1], before[i][j].slice(0, 2)); assert.ok(Math.abs(long(p.pts) / before[i][j][2] - 1) < 0.02, 'same length'); }));
  [...s.planets.values()].forEach((p, i) => assert.ok(Math.hypot(...p.p.map((v, j) => v - at[i][j])) > 5));
  s.turn(s.rate.map(() => 0));
  [...s.planets.values()].forEach((p, i) => assert.ok(Math.hypot(...p.p.map((v, j) => v - at[i][j])) < 1e-6, 'back to the start'));
});
