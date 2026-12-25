import { LATEST, megabytes, readRelease, type Release } from '../lib/release';

const KEY = 'dropcut.release';

function show(release: Release) {
  for (const node of document.querySelectorAll('[data-version]')) node.textContent = release.version;
  for (const node of document.querySelectorAll('[data-size]')) node.textContent = String(megabytes(release.bytes));
}

// The link never changes. This keeps the version and the size next to it true.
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
