// Rehype plugin for the «Come è fatto» pages (spec docs/spec/DOC-how-its-done.md, DOC-D7, DOC-3, DOC-4). In those
// Markdown files a source is written as a plain relative link to a repository file, optionally with a symbol after
// `#`: [`trackVolume`](src/lib/audio.ts#trackVolume), [la spec FA](docs/spec/FA-audio.md),
// [il reperto](docs/ROADMAP.md#2026-12-08). It becomes a link to the file on GitHub, marked with data-src (the path)
// and data-symbol (the symbol, if any), which scripts/doc-sources.mjs checks against the repository at build check
// time. A CI run link (…/actions/runs/<id>) is marked data-src="ci:<id>". Other files are left untouched.
// No dependencies: a plain walk over the hast tree.

const REPO_URL = 'https://github.com/JacoVame/run-off-at-the-mouth'; // = REPO_URL in src/lib/doc.ts
const REPO_PATH = /^(?:src|docs|scripts|tests|public|\.github)\/[^#?\s]+$/;
const CI_RUN = new RegExp(`^${REPO_URL.replace(/[.]/g, '\\.')}/actions/runs/(\\d+)`);

const isEl = (n, tag) => n && n.type === 'element' && (!tag || n.tagName === tag);
function walk(n, fn) {
  if (isEl(n)) fn(n);
  for (const c of n.children ?? []) walk(c, fn);
}

/** Rewrites one <a> element in place; returns true when it is a source. */
export function markSource(a) {
  const href = String(a.properties?.href ?? '');
  const ci = href.match(CI_RUN);
  if (ci) { a.properties = { ...a.properties, dataSrc: `ci:${ci[1]}` }; return true; }
  const [path, symbol] = href.split('#', 2);
  if (!REPO_PATH.test(path)) return false;
  const props = { ...a.properties, href: `${REPO_URL}/blob/main/${path}`, dataSrc: path };
  if (symbol) props.dataSymbol = decodeURIComponent(symbol);
  a.properties = props;
  return true;
}

export default function rehypeRepoSources() {
  return (tree, file) => {
    const where = String(file?.path ?? file?.history?.[0] ?? '').replace(/\\/g, '/');
    if (!where.includes('/src/content/come-e-fatto/')) return;
    walk(tree, (n) => { if (n.tagName === 'a') markSource(n); });
  };
}
