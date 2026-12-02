// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Canonical origin: needed by @astrojs/sitemap to write absolute URLs
  // (sitemap-index.xml, referenced from public/robots.txt).
  site: 'https://www.raydentec.com',
  output: 'static',
  integrations: [sitemap()],
});
