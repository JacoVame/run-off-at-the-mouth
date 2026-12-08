// Verifies the imported posts: every /img/posts/... reference exists in public/, draft is an explicit boolean
// (the author decides publication: F1d finding 2026-12-08),
// descriptions fit the schema, and relates/concepts are empty (author-only fields).
// Usage: node scripts/check-post-assets.mjs slug1 slug2 ...   (no args = all posts)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'src/content/posts';
const only = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
let bad = 0;
for (const f of files) {
  const slug = f.replace(/\.md$/, '');
  if (only.length && !only.includes(slug)) continue;
  const t = readFileSync(join(dir, f), 'utf8');
  const fm = t.split('---')[1] ?? '';
  const errs = [];
  if (!/^draft:\s*(true|false)\s*$/m.test(fm)) errs.push('draft is not an explicit boolean');
  const d = /^description:\s*"(.*)"\s*$/m.exec(fm)?.[1] ?? '';
  if (d.length < 10 || d.length > 200) errs.push(`description length ${d.length}`);
  if (!/^relates:\s*\[\]\s*$/m.test(fm)) errs.push('relates not empty');
  if (!/^concepts:\s*\[\]\s*$/m.test(fm)) errs.push('concepts not empty');
  for (const m of t.matchAll(/(?:\]\(|src=")(\/img\/posts\/[^)"\s]+)/g)) {
    if (!existsSync(join('public', m[1]))) errs.push(`missing image ${m[1]}`);
  }
  console.log(`${errs.length ? 'FAIL' : 'OK  '} ${slug}${errs.length ? ' :: ' + errs.join('; ') : ''}`);
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
