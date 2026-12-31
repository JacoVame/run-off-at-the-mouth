// Colophon (spec F4, F4-C1/C2). Author decision 2026-12-07: the page is technical only and is NOT published
// automatically: it stays out of the built site, and out of the footer, until the author approves it by setting
// COLOPHON_APPROVED to true. Until then it is visible only in `astro dev` and in builds with COLOPHON_PREVIEW=1
// (tests and author previews; never set it in a production workflow). scripts/check-dist.mjs enforces this.
// Plain TypeScript, no Astro imports: check-dist.mjs imports this file directly.

// Approved by the author on 2026-12-07 («Colophon Ok»).
export const COLOPHON_APPROVED = true;

/** Whether `/colophon/` is built and linked from the footer. */
export function colophonVisible(dev: boolean, preview: string | undefined): boolean {
  return COLOPHON_APPROVED || dev || preview === '1';
}

/** Packages whose versions the colophon shows: read from package-lock.json at build time, never typed by hand. */
export const STACK = [
  { pkg: 'astro', role: 'generatore del sito' },
  { pkg: '@astrojs/markdown-remark', role: 'articoli, da Markdown a pagina' },
  { pkg: 'remark-math', role: 'formule, riconosciute nel testo degli articoli' },
  { pkg: 'rehype-katex', role: 'formule, messe al loro posto nella pagina' },
  { pkg: 'katex', role: 'formule, composte durante la costruzione' },
  { pkg: 'shiki', role: 'colori del codice' },
  { pkg: 'graphology', role: 'grafo dei legami fra articoli, solo durante la costruzione' },
  { pkg: 'graphology-layout-forceatlas2', role: 'posto di ogni cubo nella mappa dei legami' },
  { pkg: 'fontkitten', role: 'immagini di anteprima per la condivisione: le lettere diventano tracciati' },
  { pkg: 'sharp', role: 'immagini di anteprima: dal disegno vettoriale al PNG' },
  { pkg: '@astrojs/rss', role: 'feed' },
  { pkg: '@astrojs/sitemap', role: 'mappa del sito per i motori di ricerca' },
] as const;

export const FONTS = [
  { pkg: '@fontsource-variable/fraunces', name: 'Fraunces', role: 'per i titoli' },
  { pkg: '@fontsource-variable/source-serif-4', name: 'Source Serif 4', role: 'per il testo' },
  { pkg: '@fontsource-variable/jetbrains-mono', name: 'JetBrains Mono', role: 'per il codice e i dettagli' },
] as const;

export const CHECKS = [
  { pkg: '@playwright/test', role: 'prove nel browser' },
  { pkg: '@axe-core/playwright', role: 'controlli di accessibilità' },
] as const;

/** The frame-rate limit the colophon states; tests/visual/rv31.spec.ts checks it against tests/visual/fps-median.ts. */
export const FPS = { min: 45, rate: 6 } as const;

/** Installed version of a package, from a parsed package-lock.json (lockfileVersion ≥ 2). */
export function lockedVersion(lock: { packages?: Record<string, { version?: string }> }, pkg: string): string {
  const v = lock.packages?.[`node_modules/${pkg}`]?.version;
  if (!v) throw new Error(`[colophon] "${pkg}" non è in package-lock.json.`);
  return v;
}
