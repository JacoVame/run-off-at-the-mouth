// Rehype plugin (author 2026-12-07, Lighthouse `td-has-header` on «Lo stesso fiume»): in a table whose header row
// starts with an empty corner cell, the first column labels the rows, so its body cells become row headers
// (<th scope="row">) and the other header cells get scope="col". The visible text does not change.
// No dependencies: a plain walk over the hast tree.

const isEl = (n, tag) => n && n.type === 'element' && (!tag || n.tagName === tag);
const kids = (n, tag) => (n.children ?? []).filter((c) => isEl(c, tag));
const text = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(text).join(''));

/** Rows of a table, wherever they sit (thead / tbody / directly under table). */
function rows(table, section) {
  return kids(table, section).flatMap((s) => kids(s, 'tr'));
}

export function rowHeaders(table) {
  const head = rows(table, 'thead')[0];
  if (!head) return false;
  const hcells = (head.children ?? []).filter((c) => isEl(c, 'th') || isEl(c, 'td'));
  if (!hcells.length || !isEl(hcells[0], 'th') || text(hcells[0]).trim() !== '') return false;
  for (const c of hcells.slice(1)) if (isEl(c, 'th')) c.properties = { ...c.properties, scope: 'col' };
  for (const tr of rows(table, 'tbody')) {
    const first = (tr.children ?? []).find((c) => isEl(c, 'td') || isEl(c, 'th'));
    if (first && first.tagName === 'td') {
      first.tagName = 'th';
      first.properties = { ...first.properties, scope: 'row' };
    }
  }
  return true;
}

export default function rehypeRowHeaders() {
  return (tree) => {
    const walk = (n) => {
      if (isEl(n, 'table')) rowHeaders(n);
      for (const c of n.children ?? []) walk(c);
    };
    walk(tree);
  };
}
