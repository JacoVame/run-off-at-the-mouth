// Makes GSD hook commands portable: replaces an absolute node path with plain `node`.
// Usage: node scripts/portable-gsd-hooks.cjs [.claude/settings.json]
const fs = require('node:fs');
const f = process.argv[2] || '.claude/settings.json';
if (!fs.existsSync(f)) process.exit(0);
const s = JSON.parse(fs.readFileSync(f, 'utf8'));
let n = 0;
for (const entries of Object.values(s.hooks || {}))
  for (const e of entries)
    for (const h of e.hooks || []) {
      const c = h.command?.replace(/^"?[^"\s]*[\\/]node(\.exe)?"?(?=\s)/, 'node');
      if (c && c !== h.command) { h.command = c; n++; }
    }
fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
console.log(`portable hooks: ${n} command(s) rewritten`);
