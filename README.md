# DropCut Website

Landing page for DropCut, a local Windows video compressor and trimmer.

<p align="center">
  <img src="public/website.png" alt="DropCut website preview" width="100%" />
</p>

## Live Site

https://dropcut.pages.dev

## Product

- App repository: https://github.com/LucasHenriqueDiniz/dropcut
- Latest download: https://github.com/LucasHenriqueDiniz/dropcut/releases/latest
- Windows installer: https://github.com/LucasHenriqueDiniz/dropcut/releases/download/v0.1.3/DropCut_0.1.3_x64-setup.exe

## Tech Stack

- React
- Vite
- TypeScript
- Tailwind CSS
- Cloudflare Pages

## Development

```bash
pnpm install
pnpm dev
```

## Build

```bash
pnpm build
```

## Deploy

The production site is deployed to Cloudflare Pages.

```bash
pnpm dlx wrangler pages deploy dist --project-name dropcut
```

## Notes

The download button points to the installer of DropCut `0.1.3`. Change `DOWNLOAD_URL` in `src/App.tsx` at each release.
If the release asset name changes, update `DOWNLOAD_URL` in `src/App.tsx`.
