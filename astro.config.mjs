// @ts-check
import { defineConfig } from 'astro/config';

// Custom domain on GitHub Pages: set `site`, do NOT set `base`.
export default defineConfig({
  site: 'https://www.gagliano.dev',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
