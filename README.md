# DropCut website

The page at [dropcut.pages.dev](https://dropcut.pages.dev). The app itself lives in [dropcut](https://github.com/LucasHenriqueDiniz/dropcut).

Static [Astro](https://astro.build), in Portuguese (`/`) and English (`/en/`).

```bash
npm ci
npm run dev
npm test
npm run build
```

## Where things are

- `src/lib/copy.ts`: every text, in both languages.
- `src/scene/`: the capybara film, drawn in code. It is the sample video inside the app and the scenery of the page, so no image belongs to anyone else.
- `src/lib/release.ts`: finds the newest installer. The build stores its address, version and size, and the browser asks GitHub again. A new release needs no change here.
- `src/lib/planner.ts`: the size planner of the app, ported from `quality.rs`. `tests/planner.json` holds answers recorded from the app, and the test compares both.
- `public/app/` and `public/frames/`: recordings and files made by the real app on a Windows machine.

## Publishing

There is no automatic deploy. A preview goes to its own address:

```bash
npm run build
npx wrangler pages deploy dist --project-name dropcut --branch <name>
```

Cloudflare asks search engines to stay out of previews. The live site is the same build deployed with `--branch main`.
