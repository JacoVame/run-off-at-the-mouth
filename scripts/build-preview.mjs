// Builds the author's preview of the site from dist/ (spec RV31, RV31-P1): the same pages, able to run from a folder
// that is not the root of a domain and on a host that serves neither names starting with «_» nor binary data files.
// It rewrites, and never changes anything else:
//   - root-relative addresses («/p/x/») that exist in dist/ become relative ones ending in a file («../p/x/index.html»);
//   - a name that starts with «_» gets an «x» in front («_astro» → «x_astro»);
//   - brain/cervello.bin becomes brain/cervello.txt (base64) and the page script decodes it.
// Files the host does not need stay out: CNAME, feed, sitemaps, robots.txt.
// Run after `npx astro build`: node scripts/build-preview.mjs [out, default dist-preview]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKIP = /^(CNAME|feed\.xml|robots\.txt|sitemap.*\.xml)$/;
const BRAIN = 'brain/cervello.bin', BRAIN_TXT = 'brain/cervello.txt';
/** Path in dist → path in the preview. */
export const rename = (p) => (p === BRAIN ? BRAIN_TXT : p.split('/').map((s) => (s.startsWith('_') ? 'x' + s : s)).join('/'));

/** Root-relative address → file in dist, or null when nothing is there. */
export function resolve(url, has) {
  const [path] = url.split(/[?#]/), p = path.replace(/^\//, '');
  for (const f of p === '' ? ['index.html'] : p.endsWith('/') ? [p + 'index.html'] : [p, p + '/index.html']) if (has(f)) return f;
  return null;
}

/** Rewrites every quoted (or url(…)) root-relative address of a page or stylesheet at `from` (its path in the preview). */
export function relativise(text, from, has) {
  return text.replace(/(["'(`]|&quot;)(\/(?!\/)[^"'()`<>\s&]*)(?=["')`]|&quot;)/g, (all, q, url) => {
    const file = resolve(url, has);
    if (!file || SKIP.test(file)) return all;
    return q + posix.relative(posix.dirname(from), rename(file)) + url.slice(url.split(/[?#]/)[0].length);
  });
}

const FETCH = /fetch\((["'`])\/brain\/cervello\.bin\1\)\.then\((\w+)=>\2\.ok\?\2\.arrayBuffer\(\)/;
export function patchBrain(js) {
  if (!js.includes('/' + BRAIN)) return js;
  if (!FETCH.test(js)) throw new Error('build-preview: the brain is fetched in a way this script does not know');
  return js.replace(FETCH, (_a, _q, v) => `fetch(new URL("../${BRAIN_TXT}",import.meta.url)).then(${v}=>${v}.ok?${v}.text().then(t=>Uint8Array.from(atob(t.trim()),c=>c.charCodeAt(0)).buffer)`);
}

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

export function build(dist, out) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('build-preview: run `npx astro build` first');
  rmSync(out, { recursive: true, force: true });
  const files = walk(dist).map((f) => relative(dist, f).split('\\').join('/')), set = new Set(files), has = (f) => set.has(f);
  let n = 0;
  for (const f of files) {
    if (SKIP.test(f)) continue;
    const to = rename(f), dst = join(out, to);
    mkdirSync(dirname(dst), { recursive: true });
    n++;
    if (f === BRAIN) writeFileSync(dst, readFileSync(join(dist, f)).toString('base64'));
    else if (/\.(html|css)$/.test(f)) writeFileSync(dst, relativise(readFileSync(join(dist, f), 'utf8'), to, has));
    else if (f.endsWith('.js')) writeFileSync(dst, patchBrain(readFileSync(join(dist, f), 'utf8')));
    else cpSync(join(dist, f), dst);
  }
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? 'dist-preview';
  console.log(`OK  ${build('dist', out)} files in ${out}/`);
}
