import { LATEST, megabytes, readRelease, type Release } from '../lib/release';

const KEY = 'dropcut.release';

function show(release: Release) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-download]')) link.href = release.url;
  for (const node of document.querySelectorAll('[data-version]')) node.textContent = release.version;
  for (const node of document.querySelectorAll('[data-size]')) node.textContent = String(megabytes(release.bytes));
}

// The page already carries a working link. This only makes it newer.
async function refresh() {
  const saved = sessionStorage.getItem(KEY);
  if (saved) return show(JSON.parse(saved));
  const response = await fetch(LATEST);
  const release = response.ok ? readRelease(await response.json()) : null;
  if (!release) return;
  sessionStorage.setItem(KEY, JSON.stringify(release));
  show(release);
}

refresh().catch(() => {});
