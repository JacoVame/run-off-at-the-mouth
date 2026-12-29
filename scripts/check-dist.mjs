// Post-build invariants for content protection (spec docs/spec/F4a-content-protection.md).
// Run after `npx astro build`: node scripts/check-dist.mjs
// Exits non-zero on the first category with failures; prints every failure found.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';
// Spec H1 (author 2026-12-12): canonical origin moved from www.gagliano.dev to the .me apex.
const SITE = 'https://run-off-at-the-mouth.me';
const OLD_ORIGIN = /gagliano\.dev/i;
// Must match src/lib/license.ts (decision D-E).
const LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-nd/4.0/';
const AUTHOR = 'Jacob Vame'; // must match src/lib/license.ts
// Training opt-out tokens; must stay in sync with public/robots.txt and the spec.
const TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot'];
// Search/user-facing crawlers that must never be disallowed.
const SEARCH_BOTS = ['*', 'Googlebot', 'Applebot', 'OAI-SearchBot', 'Bingbot'];

const failures = [];
const fail = (msg) => failures.push(msg);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(DIST);

// 1. Canonical: every HTML page has exactly one absolute canonical on SITE, matching its own path.
const html = files.filter((f) => f.endsWith('.html'));
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  const tags = [...src.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
  const rel = '/' + relative(DIST, f).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '/');
  if (tags.length !== 1) { fail(`canonical: ${f} has ${tags.length} canonical tags`); continue; }
  const expected = SITE + rel;
  if (tags[0] !== expected) fail(`canonical: ${f} -> ${tags[0]} (expected ${expected})`);
}

// 1b. License: declared in <head> and linked in the footer of every page.
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  if (!src.includes(`<link rel="license" href="${LICENSE_URL}"`)) fail(`license: ${f} lacks <link rel="license">`);
  const footer = src.slice(src.lastIndexOf('<footer'));
  if (!new RegExp(`<a rel="license" href="${LICENSE_URL}"`).test(footer)) fail(`license: ${f} footer lacks the license link`);
  if (!footer.includes(`© ${AUTHOR}`)) fail(`license: ${f} footer lacks the attribution name`); // footer wording: review 2026-12-02, F2
  if (!footer.includes('<p class="motto">…più potenti del continuo…</p>')) fail(`footer: ${f} lacks the motto «…più potenti del continuo…» (F4c-3)`);
}

// 2. Article pages carry a machine-readable publication date.
for (const f of html.filter((f) => /[\\/]p[\\/]/.test(f))) {
  if (!/<time datetime="\d{4}-\d{2}-\d{2}T[^"]+"/.test(readFileSync(f, 'utf8'))) fail(`date: ${f} lacks <time datetime>`);
}

// 3. robots.txt: training bots disallowed site-wide, search bots not.
const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
const groups = new Map(); // agent -> rules[]
let current = [];
for (const raw of robots.split('\n')) {
  const line = raw.replace(/#.*/, '').trim();
  if (!line) continue;
  const [k, ...v] = line.split(':');
  const key = k.trim().toLowerCase();
  const val = v.join(':').trim();
  if (key === 'user-agent') {
    if (current.rulesSeen) current = [];
    current.push(val);
    groups.set(val, groups.get(val) ?? []);
  } else if (key === 'allow' || key === 'disallow') {
    current.rulesSeen = true;
    for (const a of current) groups.get(a).push(`${key}:${val}`);
  }
}
for (const b of TRAINING_BOTS) {
  if (!(groups.get(b) ?? []).includes('disallow:/')) fail(`robots: ${b} is not disallowed site-wide`);
}
for (const b of SEARCH_BOTS) {
  if ((groups.get(b) ?? []).some((r) => r.startsWith('disallow:') && r !== 'disallow:')) fail(`robots: search agent ${b} is disallowed`);
}

// 4. Feed carries summaries only, never full article bodies.
const feed = readFileSync(join(DIST, 'feed.xml'), 'utf8');
if (!feed.includes(`<copyright>Testi di ${AUTHOR}`) || !feed.includes(LICENSE_URL)) fail('feed: missing <copyright> with the license URL');
if (/<content:encoded>/.test(feed)) fail('feed: contains <content:encoded> (full text)');

// 5. No client-side copy blocking (hurts accessibility; trivially bypassed).
for (const f of files.filter((f) => /\.(css|js|html)$/.test(f))) {
  const src = readFileSync(f, 'utf8');
  // RV28A-6 (author 2026-12-28, option «solo scene e pannelli», superseding F4a-7 there only): user-select:none is
  // allowed in the one [data-noselect] rule; the marker never sits on a page-level or text container.
  const rest = src.replace(/\[data-noselect\]\s*\{[^{}]*\}/g, '');
  if (/user-select\s*:\s*none/i.test(rest)) fail(`copy-block: ${f} uses user-select:none outside [data-noselect]`);
  if (/<(html|body|main|article class="(?!cx-card)[^"]*"|section class="(?!x3d-)[^"]*"|div class="(wrap|prose|measure|essay|reader)[^"]*")[^>]*\sdata-noselect/.test(src)) fail(`copy-block: ${f} marks a text container [data-noselect]`);
  if (/oncopy=|oncontextmenu=|addEventListener\(\s*['"]copy['"]/.test(src)) fail(`copy-block: ${f} intercepts copy`);
  // F4f-1 (author 2026-12-11): the context menu may be held back only by the one guarded listener (scenes and zoom
  // modal marked [data-nomenu]); the marker never sits on a page-level or text container.
  const ctx = src.match(/addEventListener\(\s*['"]contextmenu['"][^]{0,200}/g) ?? [];
  for (const m of ctx) if (!m.includes("closest('[data-nomenu]')")) fail(`copy-block: ${f} intercepts contextmenu outside [data-nomenu]`);
  if (/<(html|body|main|article|section|p|div class="(wrap|prose|measure)[^"]*")[^>]*\sdata-nomenu/.test(src)) fail(`copy-block: ${f} marks a text container [data-nomenu]`);
}

// 6. Imported essays (spec docs/spec/F1b-essay-import.md): published text identical to the author's bundle,
//    expected media, no third-party font CDN, no injected script.
const ESSAYS = {
  'riemann-e-le-macchine': { svg: 10, img: 0 },
  'il-vuoto-ha-un-brutto-carattere': { svg: 3, img: 1 },
  'il-terzo-mondo': { svg: 0, img: 7 },
};
const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&nbsp;/g, '\u00a0').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const visible = (s) => decode(s.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
// Site baseline = the scripts every page has: read from the 404 page, which adds none of its own (/leggi/ was the
// baseline until it got its sphere script, F4c-54; both had 3).
const baselineScripts = (readFileSync(join(DIST, '404.html'), 'utf8').match(/<script\b/g) ?? []).length;
let essaysChecked = 0;
for (const [slug, want] of Object.entries(ESSAYS)) {
  const page = join(DIST, 'p', slug, 'index.html');
  let src;
  try { src = readFileSync(page, 'utf8'); } catch { continue; } // draft: not published, nothing to check
  essaysChecked++;
  const start = src.indexOf('<div class="essay');
  const endRel = src.slice(start).search(/<section class="related"|<p class="post-tags"|<\/article>/); // page furniture after the essay is not author text
  const essay = src.slice(start, start + endRel);
  const expected = readFileSync(join('tests', 'fixtures', 'essays', `${slug}.txt`), 'utf8').trim();
  const got = visible(essay);
  if (got !== expected) {
    let i = 0; while (i < got.length && got[i] === expected[i]) i++;
    fail(`essay text: ${slug} differs from bundle at char ${i}: got "${got.slice(i, i + 60)}" expected "${expected.slice(i, i + 60)}"`);
  }
  const count = (re) => (essay.match(re) ?? []).length;
  if (count(/<svg\b/g) !== want.svg) fail(`essay media: ${slug} has ${count(/<svg\b/g)} svg (expected ${want.svg})`);
  if (count(/<img\b/g) !== want.img) fail(`essay media: ${slug} has ${count(/<img\b/g)} img (expected ${want.img})`);
  for (const svg of essay.match(/<svg\b[^>]*>/g) ?? []) if (!/role="img"/.test(svg) || !/aria-label="[^"]+"/.test(svg)) fail(`essay a11y: ${slug} svg without role/aria-label`);
  for (const img of essay.match(/<img\b[^>]*>/g) ?? []) if (!/\balt="[^"]+"/.test(img) || !/width="\d+"/.test(img) || !/height="\d+"/.test(img)) fail(`essay a11y: ${slug} img without alt/width/height`);
  if (/fonts\.(googleapis|gstatic)\.com/.test(src)) fail(`essay: ${slug} references Google Fonts`);
  if (/Agency\/|navigator\s*,\s*['"]plugins['"]/.test(src)) fail(`essay: ${slug} contains the injected script pattern`);
  // The reading-margin script (review F4b, A7) is one of the two scripts article pages add to the site baseline.
  // The paged reader (spec F4c-c) is the second one: since F4c-46 it is the page's own bundled module (it imports the
  // curl shared with Esplora), recognised by its Astro bundle name.
  const pageScripts = (src.match(/<script\b(?![^>]*(?:data-reading-aside|src="\/_astro\/_\.\.\.slug_\.astro_astro_type_script_index_0_lang\.[\w-]+\.js"))/g) ?? []).length;
  if (count(/<script\b/g) !== 0 || pageScripts !== baselineScripts) fail(`essay: ${slug} script count differs from site baseline (${baselineScripts})`);
}

// 7. Audio (spec docs/spec/FA-audio.md). dist/audio holds exactly the playlist files, byte-identical to the manifest
// (FA-1), same-origin only (FA-10); every page carries the control with that playlist; the Playwright test tracks
// (AUDIO_FIXTURE) never reach a build; the colophon credits every track with its licence and source (FA-3).
const { PLAYLIST, licenseUrl } = await import('../src/lib/audio.ts');
const { createHash } = await import('node:crypto');
const audioFiles = files.filter((f) => /^dist[\\/]audio[\\/]/.test(f)).map((f) => '/' + relative(DIST, f).split(/[\\/]/).join('/')).sort();
const wanted = PLAYLIST.map((t) => t.src).sort();
if (JSON.stringify(audioFiles) !== JSON.stringify(wanted)) fail(`audio: dist/audio ${JSON.stringify(audioFiles)} differs from the playlist`);
let audioBytes = 0;
for (const t of PLAYLIST) {
  if (!/^\/audio\/[a-z0-9-]+\.ogg$/.test(t.src)) fail(`audio: ${t.src} is not a same-origin OGG under /audio/`);
  const f = join(DIST, t.src);
  if (!files.includes(f)) continue;
  const buf = readFileSync(f);
  audioBytes += buf.length;
  if (buf.length !== t.bytes) fail(`audio: ${t.src} is ${buf.length} bytes, manifest says ${t.bytes}`);
  if (createHash('sha256').update(buf).digest('hex') !== t.sha256Ogg) fail(`audio: ${t.src} sha256 differs from the manifest`);
}
const playlistAttr = JSON.stringify(PLAYLIST.map((t) => t.src));
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  if (/__fixture__/.test(src)) fail(`audio: ${relative(DIST, f)} carries the test track`);
  const m = src.match(/data-audio-playlist="([^"]*)"/);
  if (!m) { fail(`audio: ${relative(DIST, f)} has no audio control`); continue; }
  const list = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  if (JSON.stringify(list.map((x) => x.src)) !== playlistAttr) fail(`audio: ${relative(DIST, f)} playlist differs from the manifest`);
}
if (colophonFileForAudio()) {
  const col = readFileSync(join(DIST, 'colophon', 'index.html'), 'utf8');
  for (const t of PLAYLIST) {
    const li = col.match(new RegExp(`<li[^>]*data-track="${t.src}"[^>]*>([\\s\\S]*?)</li>`));
    if (!li) { fail(`audio: /colophon/ does not credit ${t.src}`); continue; }
    if (!li[1].includes(`href="${licenseUrl(t.license)}"`) || !li[1].includes(`href="${t.page}"`)) fail(`audio: /colophon/ credit for ${t.src} lacks the licence or source link`);
  }
} else fail('audio: /colophon/ is not built, so the music is not credited (FA-3)');
function colophonFileForAudio() { return files.includes(join(DIST, 'colophon', 'index.html')); }

// 8. Per-page JS budgets (spec F4c, D6 / F4c-12), gzip level 9: inline scripts plus external modules and the chunks
// they import. JSON data blocks are not code and are not counted.
const KB = 1024;
const budgetOf = (f) => (/^dist[\\/]index\.html$/.test(f) ? 25 : /[\\/]p[\\/]/.test(f) ? 35 : 40);
const gz = (s) => gzipSync(s, { level: 9 }).length;
const chunksOf = (file, seen) => {
  if (seen.has(file)) return;
  seen.add(file);
  for (const m of readFileSync(file, 'utf8').matchAll(/(?:import|from)\s*["']([^"']+\.js)["']/g)) chunksOf(resolve(dirname(file), m[1]), seen);
};
const jsSizes = [];
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  let bytes = 0;
  const seen = new Set();
  for (const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/(?:ld\+)?json"/.test(m[1])) continue;
    const ext = /\bsrc="([^"]+)"/.exec(m[1]);
    if (ext) chunksOf(join(DIST, ext[1]), seen);
    else bytes += gz(m[2]);
  }
  for (const c of seen) bytes += gz(readFileSync(c));
  jsSizes.push(bytes);
  if (bytes > budgetOf(f) * KB) fail(`js budget: ${f} ships ${(bytes / KB).toFixed(2)} KB gzip (budget ${budgetOf(f)} KB)`);
}

// 9. Search index on /leggi/ (spec F4, F4-S4; author 2026-12-07): only title, description, tags, series and level, never
// the text, and exactly the published posts (no drafts, no post scheduled after the build day).
const INDEX_KEYS = ['description', 'group', 'id', 'level', 'tags', 'title'];
const published = readdirSync(join(DIST, 'p'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const leggi = readFileSync(join(DIST, 'leggi', 'index.html'), 'utf8');
const idxSrc = leggi.match(/<script type="application\/json" id="l-index">([\s\S]*?)<\/script>/);
let indexed = 0;
if (!idxSrc) { if (published.length) fail('search: /leggi/ has no #l-index'); }
else {
  const idx = JSON.parse(idxSrc[1]);
  indexed = idx.length;
  for (const e of idx) if (Object.keys(e).sort().join() !== INDEX_KEYS.join()) fail(`search: entry ${e.id} has fields ${Object.keys(e).sort().join()} (allowed: ${INDEX_KEYS.join()})`);
  const ids = idx.map((e) => e.id).sort();
  if (ids.join() !== published.join()) fail(`search: index ids ${ids.join()} differ from published posts ${published.join()}`);
}

// 10. Colophon (spec F4-C1; author decision 2026-12-07: technical only, never published automatically). Unless the
// author has approved it (COLOPHON_APPROVED in src/lib/colophon.ts) or this is a preview build (COLOPHON_PREVIEW=1),
// /colophon/ must not exist and no page may link to it. When it is built: linked from every page's footer, and every
// version it shows equals package-lock.json.
const { COLOPHON_APPROVED, lockedVersion } = await import('../src/lib/colophon.ts');
const colophonFile = join(DIST, 'colophon', 'index.html');
const colophonBuilt = files.includes(colophonFile);
const colophonAllowed = COLOPHON_APPROVED || process.env.COLOPHON_PREVIEW === '1';
let colophonVersions = 0;
if (colophonBuilt && !colophonAllowed) fail('colophon: /colophon/ is built but the author has not approved it (COLOPHON_APPROVED is false)');
for (const f of html) {
  const linked = /<footer class="site">[\s\S]*?href="\/colophon\/"[\s\S]*?<\/footer>/.test(readFileSync(f, 'utf8'));
  if (colophonBuilt && !linked) fail(`colophon: ${relative(DIST, f)} has no footer link to /colophon/`);
  if (!colophonBuilt && linked) fail(`colophon: ${relative(DIST, f)} links to /colophon/, which is not built`);
}
if (colophonBuilt) {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  for (const [, pkg, ver] of readFileSync(colophonFile, 'utf8').matchAll(/data-pkg="([^"]+)" data-version="([^"]+)"/g)) {
    colophonVersions++;
    const want = lockedVersion(lock, pkg);
    if (ver !== want) fail(`colophon: ${pkg} shown as ${ver}, package-lock.json has ${want}`);
  }
  if (!colophonVersions) fail('colophon: no versions found on /colophon/');
}

// 11. Open Graph preview images (spec F4-O1, O2, O4; sources: ogp.me and LinkedIn's help page, fetched 2026-12-07).
// O1: every page has og:url = its canonical, an absolute og:image on SITE, og:image:alt, width and height; articles
// have og:type article, article:published_time and their own image /og/p/{id}.png. O2: the image is in dist, a PNG of
// exactly OG_WIDTH × OG_HEIGHT, under LinkedIn's 5 MB. O4: the title ink, measured on the pixels, is ≥ 4.5:1 on the
// background (ink = the most frequent non-background colour in the title area: glyph interiors).
const { OG_WIDTH, OG_HEIGHT } = await import('../src/lib/og/size.ts');
const { createRequire } = await import('node:module');
const sharp = createRequire(import.meta.url)('sharp');
const meta = (src, prop) => [...src.matchAll(new RegExp(`<meta property="${prop}" content="([^"]*)"`, 'g'))].map((m) => m[1]);
const ogImages = new Set();
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  const rel = '/' + relative(DIST, f).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '/');
  const one = (prop) => { const v = meta(src, prop); if (v.length !== 1) fail(`og: ${rel} has ${v.length} ${prop}`); return v[0] ?? ''; };
  if (one('og:url') !== SITE + rel) fail(`og: ${rel} og:url is not its canonical`);
  const img = one('og:image');
  if (!img.startsWith(SITE + '/og/') || !img.endsWith('.png')) fail(`og: ${rel} og:image ${img} is not an absolute /og/*.png on ${SITE}`);
  else ogImages.add(img.slice(SITE.length));
  if (!one('og:image:alt').trim()) fail(`og: ${rel} has an empty og:image:alt`);
  if (one('og:image:width') !== String(OG_WIDTH) || one('og:image:height') !== String(OG_HEIGHT)) fail(`og: ${rel} declares a size other than ${OG_WIDTH}×${OG_HEIGHT}`);
  if (one('og:image:type') !== 'image/png') fail(`og: ${rel} og:image:type is not image/png`);
  const post = rel.match(/^\/p\/([^/]+)\/$/);
  if (post) {
    if (one('og:type') !== 'article') fail(`og: ${rel} og:type is not article`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(one('article:published_time'))) fail(`og: ${rel} article:published_time is not a date`);
    if (img !== `${SITE}/og/p/${post[1]}.png`) fail(`og: ${rel} does not use its own image (${img})`);
  } else {
    if (one('og:type') !== 'website') fail(`og: ${rel} og:type is not website`);
    if (meta(src, 'article:published_time').length) fail(`og: ${rel} is not an article but has article:published_time`);
  }
}
const hexOf = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const lumRgb = (r, g, b) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
let worstOg = Infinity;
for (const path of ogImages) {
  const file = join(DIST, path);
  let buf;
  try { buf = readFileSync(file); } catch { fail(`og: ${path} is referenced but not in dist`); continue; }
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || buf.subarray(12, 16).toString() !== 'IHDR') { fail(`og: ${path} is not a PNG`); continue; }
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  if (w !== OG_WIDTH || h !== OG_HEIGHT) fail(`og: ${path} is ${w}×${h}, expected ${OG_WIDTH}×${OG_HEIGHT}`);
  if (buf.length >= 5 * 1024 * 1024) fail(`og: ${path} is ${buf.length} bytes (LinkedIn max 5 MB)`);
  const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { const i = (y * info.width + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const bg = px(4, 4);
  const lb = lumRgb(...bg);
  const counts = new Map();
  for (let y = 110; y < 420; y++) for (let x = 72; x < 800; x++) {
    const k = hexOf(...px(x, y));
    if (k === hexOf(...bg)) continue; // background; anti-aliased edges are many colours, each rare
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const ink = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (!ink) { fail(`og: ${path} has no title ink in the title area`); continue; }
  const n = parseInt(ink[0].slice(1), 16);
  const li = lumRgb((n >> 16) & 255, (n >> 8) & 255, n & 255);
  const ratio = (Math.max(li, lb) + 0.05) / (Math.min(li, lb) + 0.05);
  worstOg = Math.min(worstOg, ratio);
  if (ratio < 4.5) fail(`og: ${path} title ${ink[0]} on ${hexOf(...bg)} is ${ratio.toFixed(2)}:1 (< 4.5)`);
}
const ogPosts = published.filter((id) => !ogImages.has(`/og/p/${id}.png`));
if (ogPosts.length) fail(`og: published posts without their own image: ${ogPosts.join(', ')}`);

// 12. «Come è fatto» (spec docs/spec/DOC-how-its-done.md). DOC-2: unless the author has approved the copy
// (DOC_APPROVED in src/lib/doc.ts) or this is a preview build (DOC_PREVIEW=1), no page of the section exists and no page
// links to it. When it is built: the index lists the seven questions in order (DOC-1), every page is in Italian
// (DOC-6), every paragraph and list item cites a source that exists (DOC-3, DOC-4, scripts/doc-sources.mjs), no page
// shows a colophon version (DOC-5) or an internal detail kept out by the author (DOC-14), and the footer of every page
// and the colophon link to the section (DOC-8).
const { DOC_APPROVED, DOC_BASE, DOC_PAGES, DOC_FORBIDDEN } = await import('../src/lib/doc.ts');
const { checkDocPage } = await import('./doc-sources.mjs');
const docDir = join(DIST, ...DOC_BASE.split('/').filter(Boolean));
const docFiles = html.filter((f) => f.startsWith(docDir + '/') || f.startsWith(docDir + '\\'));
const docBuilt = docFiles.length > 0;
const docAllowed = DOC_APPROVED || process.env.DOC_PREVIEW === '1';
if (docBuilt && !docAllowed) fail(`doc: ${DOC_BASE} is built but the author has not approved it (DOC_APPROVED is false)`);
for (const f of html) {
  const linked = new RegExp(`<footer class="site">[\\s\\S]*?href="${DOC_BASE}"[\\s\\S]*?</footer>`).test(readFileSync(f, 'utf8'));
  if (docBuilt && !linked) fail(`doc: ${relative(DIST, f)} has no footer link to ${DOC_BASE}`);
  if (!docBuilt && readFileSync(f, 'utf8').includes(`href="${DOC_BASE}`)) fail(`doc: ${relative(DIST, f)} links to ${DOC_BASE}, which is not built`);
}
if (docBuilt) {
  const want = [join(docDir, 'index.html'), ...DOC_PAGES.map((p) => join(docDir, p.slug, 'index.html'))];
  if (docFiles.slice().sort().join() !== want.slice().sort().join()) fail(`doc: built pages ${docFiles.map((f) => relative(DIST, f)).join(', ')} ≠ index + ${DOC_PAGES.length} questions`);
  const index = files.includes(want[0]) ? readFileSync(want[0], 'utf8') : '';
  const listed = [...(index.match(/<ol class="doc-index"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? '').matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  if (listed.join() !== DOC_PAGES.map((p) => `${DOC_BASE}${p.slug}/`).join()) fail(`doc: the index lists ${listed.join(', ') || 'nothing'}, not the ${DOC_PAGES.length} questions in order`);
  const versions = colophonBuilt ? [...readFileSync(colophonFile, 'utf8').matchAll(/data-version="([^"]+)"/g)].map((m) => m[1]) : [];
  for (const f of want.filter((w) => files.includes(w))) {
    const page = readFileSync(f, 'utf8');
    const rel = relative(DIST, f);
    if (!/<html lang="it"/.test(page)) fail(`doc: ${rel} is not lang="it"`);
    const text = visible(page);
    for (const re of DOC_FORBIDDEN) if (re.test(text)) fail(`doc: ${rel} mentions ${re} (kept out by the author, DOC-14)`);
    for (const v of versions) if (text.includes(v)) fail(`doc: ${rel} shows the version ${v}, which belongs to the colophon (DOC-5)`);
    if (f !== want[0]) for (const e of checkDocPage(page)) fail(`doc: ${rel}: ${e}`);
  }
  if (colophonBuilt && !/data-doc-link[\s\S]*?href="\/come-e-fatto\/"/.test(readFileSync(colophonFile, 'utf8'))) fail('doc: /colophon/ does not link to the section (DOC-8)');
}

// 13. «Chi sono» (spec docs/spec/CHI-chi-sono.md). CHI-6: /chi/ is built and linked only once the author approves it
// (CHI_APPROVED in src/lib/chi.ts) or in a preview build (CHI_PREVIEW=1); the 3D examples only in a preview build.
// CHI-2: no da-verificare entry in production. CHI-7: no script beyond the layout's, no third-party request. CHI-11: no
// email, phone or postal address. The rules live in scripts/chi-dist.mjs, with negative tests in tests/chi-dist.test.ts.
const { CHI_APPROVED } = await import('../src/lib/chi.ts');
const { checkChiDist } = await import('./chi-dist.mjs');
const chiPages = html.map((f) => ({ rel: relative(DIST, f).replace(/\\/g, '/'), html: readFileSync(f, 'utf8') }));
const chiBuilt = chiPages.some((p) => p.rel === 'chi/index.html');
for (const m of checkChiDist(chiPages, { approved: CHI_APPROVED, preview: process.env.CHI_PREVIEW === '1', baseline: readFileSync(join(DIST, '404.html'), 'utf8') })) fail(m);

// 14. Leggi brain (spec LEGGI3). LEGGI3-2: the BodyParts3D attribution (title, author, source and licence links,
// «semplificato») on /leggi/ and, when built, on the colophon. LEGGI3-9: the lines asset ≤ 100 KB gzip and same-origin.
const BP3D = { src: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/', lic: 'https://creativecommons.org/licenses/by/4.0/deed.it' };
const credit = (page, where) => {
  const text = page.replace(/<[^>]+>/g, '');
  if (!page.includes(`href="${BP3D.src}"`) || !page.includes(`href="${BP3D.lic}"`)) fail(`brain: ${where} lacks the BodyParts3D source or licence link`);
  if (!/BodyParts3D, © The Database Center for Life Science/.test(text) || !/CC BY 4\.0/.test(text) || !/semplificato/.test(text)) fail(`brain: ${where} lacks the BodyParts3D attribution text`);
};
let brainKB = 0;
if (published.length) {
  credit(leggi, '/leggi/');
  const bin = join(DIST, 'brain', 'cervello.bin');
  if (!files.includes(bin)) fail('brain: dist/brain/cervello.bin is missing');
  else {
    brainKB = gzipSync(readFileSync(bin), { level: 9 }).length / KB;
    if (brainKB > 100) fail(`brain: cervello.bin is ${brainKB.toFixed(1)} KB gzip (budget 100 KB)`);
  }
}
if (colophonBuilt) credit(readFileSync(colophonFile, 'utf8'), '/colophon/');

// 15. Hosting (spec docs/spec/H1-cloudflare-hosting.md). H1-6: no built file names the old origin, and nothing in
// dist/ is GitHub Pages-only. Static asset headers (_headers) carry the HSTS policy chosen in H1-D6 and nothing stronger.
for (const f of files) {
  if (!/\.(html|xml|txt|json|webmanifest|css|js|svg)$/.test(f)) continue;
  if (OLD_ORIGIN.test(readFileSync(f, 'utf8'))) fail(`hosting: ${relative(DIST, f)} still names gagliano.dev (H1-6)`);
}
if (files.some((f) => relative(DIST, f) === 'CNAME')) fail('hosting: dist/CNAME is a GitHub Pages file (H1)');
{
  const headersFile = join(DIST, '_headers');
  let hdr = '';
  try { hdr = readFileSync(headersFile, 'utf8'); } catch { fail('hosting: dist/_headers missing (H1)'); }
  const hsts = hdr.match(/^\s*Strict-Transport-Security:\s*(.+)$/im);
  if (!hsts) fail('hosting: _headers has no Strict-Transport-Security (H1-D6)');
  else if (hsts[1].trim() !== 'max-age=31536000') fail(`hosting: HSTS must be exactly max-age=31536000 (H1-D6), got "${hsts[1].trim()}"`);
  const rules = hdr.split('\n').filter((l) => /^\S/.test(l) && !l.startsWith('#')).length;
  if (rules > 100) fail(`hosting: _headers has ${rules} rules, Free plan limit is 100 (H1)`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} failure(s).`);
  process.exit(1);
}
console.log(`OK  ${html.length} HTML pages, license, robots (${TRAINING_BOTS.length} training bots), feed, no copy-blocking, ${essaysChecked} essay(s) identical to bundle, JS ≤ budget (max ${(Math.max(...jsSizes) / KB).toFixed(2)} KB gzip), search index = ${indexed} published posts, allowed fields only, og images ${ogImages.size} (${OG_WIDTH}×${OG_HEIGHT}, title ≥ ${worstOg.toFixed(2)}:1), colophon ${colophonBuilt ? `built (${colophonVersions} versions = lockfile)` : 'not published (awaiting the author)'}, come-e-fatto ${docBuilt ? `built (${DOC_PAGES.length} questions, sources checked)` : 'not published (awaiting the author)'}, chi ${chiBuilt ? (process.env.CHI_PREVIEW === '1' ? 'built (preview)' : 'built (approved)') : 'not published (awaiting the author)'}, hosting ${SITE} (no old origin, HSTS 1y), audio ${PLAYLIST.length} tracks (${(audioBytes / 1e6).toFixed(1)} MB, sha256 = manifest), brain ${brainKB.toFixed(1)} KB gzip with attribution.`);
