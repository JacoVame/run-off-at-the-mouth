// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRowHeaders from './src/lib/markdown/rehype-row-headers.mjs';
import rehypeRepoSources from './src/lib/markdown/rehype-repo-sources.mjs';

// Spec H1: served by Cloudflare Workers at the .me apex; set `site`, do NOT set `base`.
export default defineConfig({
  site: 'https://run-off-at-the-mouth.me',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
  // Spec H1-C: inside Docker on a Windows/macOS bind mount file events do not arrive, so poll (compose sets DOCKER_POLL).
  vite: process.env.DOCKER_POLL ? { server: { watch: { usePolling: true, interval: 300 } } } : {},
  markdown: {
    // Math is rendered at build time: zero JS shipped to the reader.
    remarkPlugins: [remarkMath],
    // Row headers for tables with an empty corner cell (accessibility, see the plugin).
    // Repository sources on the «Come è fatto» pages only (spec DOC, DOC-D7; see the plugin).
    rehypePlugins: [rehypeKatex, rehypeRowHeaders, rehypeRepoSources],
    // Code colours come from the active theme via CSS variables (see src/styles/tokens.ts).
    shikiConfig: { theme: 'css-variables' },
  },
});
