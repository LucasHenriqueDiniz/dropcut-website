# DropCut website

<img src=".github/home.webp" alt="The site: a capybara at a press that squeezes a 409 MB video to 20 MB, beside a chat that refused the file" width="100%" />

The page at **[dropcut.lucashdo.com](https://dropcut.lucashdo.com)**, where you squeeze the video yourself. The app it is about lives in [dropcut](https://github.com/LucasHenriqueDiniz/dropcut).

Static [Astro](https://astro.build), in Portuguese (`/`) and English (`/en/`), with two guides in each language: the video limits of Discord, and how to compress a video on Windows.

## Running it

```bash
npm ci
npm run dev
npm test
npm run build
```

## Where things are

- `src/lib/copy.ts`: every text, in both languages.
- `src/lib/guides.ts`: the texts, the addresses and the numbers of the two guides. The limits were read on the pages of Discord linked there. When they change, change `LIMITS` and the date in `CHECKED`, and `public/sitemap.xml`.
- `src/scene/`: the capybara film, drawn in code. It is the sample video inside the app and the scenery of the page, so no image belongs to anyone else. `worker.js` is the capybara at the press.
- `src/lib/release.ts`: finds the newest installer and counts the downloads of every release (`.exe` and `.msi`). The build stores the address, version, size and count, and the browser asks GitHub again. A new release needs no change here.
- `src/lib/planner.ts`: the size planner of the app, ported from `quality.rs`. `tests/planner.json` holds answers recorded from the app, and the test compares both.
- `src/scripts/press.ts` and `chat.ts`: the first screen. `src/lib/chatter.ts` has the files of the folder and what the friends answer.
- `public/app/` and `public/fits/`: photos, recordings and files made by the real app on a Windows machine. When a screen of the app changes, these change too. The clips in `fits/` are five seconds of a game by the author of DropCut, saved with the bitrate of a longer video. The number in the name is how many seconds fit in 20 MB at that bitrate.

## Publishing

There is no automatic deploy. A preview goes to its own address:

```bash
npm run build
npx wrangler pages deploy dist --project-name dropcut --branch <name>
```

Cloudflare asks search engines to stay out of previews. The live site is the same build deployed with `--branch main`.

The address is `dropcut.lucashdo.com`. `functions/_middleware.js` sends `dropcut.pages.dev`, the address before it, to the same page there, and leaves the previews alone. Run the deploy from the root of the repository: from anywhere else wrangler doesn't find `functions/`, and the redirect is not published.
