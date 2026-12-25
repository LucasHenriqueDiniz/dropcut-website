import { LATEST, megabytes, readRelease, type Release } from '../lib/release';

const KEY = 'dropcut.release.v2';

function show(release: Release) {
  for (const node of document.querySelectorAll('[data-version]')) node.textContent = release.version;
  for (const node of document.querySelectorAll('[data-size]')) node.textContent = String(megabytes(release.bytes));
  for (const node of document.querySelectorAll('[data-sha]')) node.textContent = release.sha;
  for (const node of document.querySelectorAll<HTMLElement>('[data-sha-block]')) node.hidden = !release.sha;
}

// The link never changes. This keeps what is said about the file true.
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
