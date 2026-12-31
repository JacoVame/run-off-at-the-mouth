// Post-build rules for «Chi sono» (spec docs/spec/CHI-chi-sono.md: CHI-2, CHI-6, CHI-7, CHI-11, CHI3D-E).
// Pure: takes the built pages as { rel, html } and returns failure messages, so tests/chi-dist.test.ts can feed it
// negative fixtures without a build. scripts/check-dist.mjs calls it on dist/.

/** Contact data that must never appear on /chi/ (ADR-CHI-6, CHI-11). */
export const CHI_CONTACT_PATTERNS = [
  { what: 'an email address', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  { what: 'a mailto link', re: /mailto:/i, on: 'html' },
  { what: 'a tel link', re: /\btel:/i, on: 'html' },
  { what: 'a phone number', re: /(?:\+|00)\d{2}[\s.-]?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{2,4}|\b3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/ },
  { what: 'a postal address', re: /\b(?:[Vv]ia|[Vv]iale|[Pp]iazza|[Pp]iazzale|[Ll]argo|[Vv]icolo|[Cc]ontrada)\s+[A-ZÀ-Ü][\wÀ-ü'. ]{1,40}?,?\s+\d{1,4}\b/ },
  { what: 'a postal code', re: /\b\d{5}\s+[A-ZÀ-Ü][a-zà-ü]+\s+\([A-Z]{2}\)/ },
];

/** RV31A-4 (author 2026-12-31: the pen name alone): the surname may appear only as the site's address (`gagliano.dev`, or
 *  `gagliano-dev`, the id of the entry about the site), never as a name, on any page, markup included. */
const OTHER_NAME = /gagliano(?![.-]dev\b)/i;

const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const isChi = (rel) => rel === 'chi/index.html' || rel.startsWith('chi/');

/**
 * @param {{ rel: string, html: string }[]} pages built HTML pages, rel = path under dist with forward slashes
 * @param {{ approved: boolean, preview: boolean, baseline: string }} opts baseline = HTML of a page with the bare layout
 */
export function checkChiDist(pages, { approved, preview, baseline }) {
  const out = [];
  const allowed = approved || preview;
  const chi = pages.filter((p) => isChi(p.rel));
  const main = chi.find((p) => p.rel === 'chi/index.html');
  const examples = chi.filter((p) => p.rel.startsWith('chi/esempi/'));

  if (chi.length && !allowed) out.push(`chi: ${chi.map((p) => p.rel).join(', ')} built but the author has not approved /chi/ (CHI_APPROVED is false, CHI-6)`);
  if (examples.length && !preview) out.push(`chi: the 3D examples (${examples.map((p) => p.rel).join(', ')}) are preview-only and must not be in a production build`);
  if (allowed && !main) out.push('chi: CHI_PREVIEW=1 or approved, but chi/index.html is not built (CHI-6)');

  for (const p of pages) {
    if (OTHER_NAME.test(p.html)) out.push(`chi: ${p.rel} names the author otherwise than Jacob Vame (RV31A-4)`);
    if (!main && /href="\/chi\/(?:[#"?])/.test(p.html)) out.push(`chi: ${p.rel} links to /chi/, which is not built (CHI-6)`);
    if (main && !/<footer class="site">[\s\S]*?href="\/chi\/"[\s\S]*?<\/footer>/.test(p.html)) out.push(`chi: ${p.rel} has no footer link to /chi/ (CHI-D3)`);
    if (!isChi(p.rel) && /href="\/chi\/esempi\//.test(p.html)) out.push(`chi: ${p.rel} links to the preview-only examples`);
  }

  if (main) {
    const t = text(main.html);
    if (!preview && /data-status="da-verificare"/.test(main.html)) out.push('chi: a da-verificare entry is on the production page (CHI-2)');
    if (!preview && /\bdata-bozza\b/.test(main.html)) out.push('chi: a text still in BOZZA is on the production page (CHI-14)');
    for (const { what, re, on } of CHI_CONTACT_PATTERNS) {
      const m = (on === 'html' ? main.html : t).match(re);
      if (m) out.push(`chi: chi/index.html shows ${what}: «${m[0].trim()}» (CHI-11)`);
    }
    // CHI-7, amended by CHI3D (2026-12-18): beyond the layout's scripts, only the lens view may add its JSON data and
    // one bundled module of our own; amended by CHI4 (2026-12-26): plus one inline script marked data-cx-early, which
    // picks the wide 3D layout before the first paint. Nothing else.
    const extra = [...main.html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
    for (const b of [...baseline.matchAll(/<script\b[^>]*>/g)].map((m) => m[0])) { const i = extra.indexOf(b); if (i >= 0) extra.splice(i, 1); }
    const data = extra.filter((t) => /^<script type="application\/json" class="cx-data"/.test(t));
    const mods = extra.filter((t) => /^<script type="module" src="\/_astro\/[^"]+\.js"><\/?/.test(t + '<'));
    const early = extra.filter((t) => t === '<script data-cx-early>');
    if (extra.length !== data.length + mods.length + early.length || data.length > 1 || mods.length > 1 || early.length > 1) out.push(`chi: chi/index.html has script tags beyond the layout's and the lens view's (CHI-7, CHI3D): ${extra.join(' ')}`);
    const third = [...main.html.matchAll(/\bsrc="(https?:\/\/[^"]+)"|<link\b(?=[^>]*\brel="(?:stylesheet|preload|modulepreload|preconnect|dns-prefetch|icon)")[^>]*\bhref="(https?:\/\/[^"]+)"/g)].map((m) => m[1] ?? m[2]);
    if (third.length) out.push(`chi: chi/index.html requests third-party resources: ${third.join(', ')} (CHI-7)`);
  }
  return out;
}
