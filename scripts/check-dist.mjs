// Post-build invariants for content protection (spec docs/spec/F4a-content-protection.md).
// Run after `npx astro build`: node scripts/check-dist.mjs
// Exits non-zero on the first category with failures; prints every failure found.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const SITE = 'https://www.gagliano.dev';
// Must match src/lib/license.ts (decision D-E).
const LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-nd/4.0/';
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
if (!feed.includes(`<copyright>`) || !feed.includes(LICENSE_URL)) fail('feed: missing <copyright> with the license URL');
if (/<content:encoded>/.test(feed)) fail('feed: contains <content:encoded> (full text)');

// 5. No client-side copy blocking (hurts accessibility; trivially bypassed).
for (const f of files.filter((f) => /\.(css|js|html)$/.test(f))) {
  const src = readFileSync(f, 'utf8');
  if (/user-select\s*:\s*none/i.test(src)) fail(`copy-block: ${f} uses user-select:none`);
  if (/oncopy=|oncontextmenu=|addEventListener\(\s*['"](copy|contextmenu)['"]/.test(src)) fail(`copy-block: ${f} intercepts copy/contextmenu`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} failure(s).`);
  process.exit(1);
}
console.log(`OK  ${html.length} HTML pages, license, robots (${TRAINING_BOTS.length} training bots), feed, no copy-blocking.`);
