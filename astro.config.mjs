import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dropcut.pages.dev',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
