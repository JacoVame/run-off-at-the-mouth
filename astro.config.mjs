// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Custom domain on GitHub Pages: set `site`, do NOT set `base`.
export default defineConfig({
  site: 'https://www.gagliano.dev',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
  markdown: {
    // Math is rendered at build time: zero JS shipped to the reader.
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    // Code colours come from the active theme via CSS variables (see src/styles/tokens.ts).
    shikiConfig: { theme: 'css-variables' },
  },
});
