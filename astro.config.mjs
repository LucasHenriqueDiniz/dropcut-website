import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dropcut.lucashdo.com',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
