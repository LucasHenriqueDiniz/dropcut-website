import { LATEST, megabytes, readRelease, type Release } from '../lib/release';

/** GitHub answers a visitor 60 times per hour. Ten minutes keep it far from that. */
const FRESH = 10 * 60_000;
const KEY = 'dropcut.release.v3';

function show(release: Release) {
  for (const node of document.querySelectorAll('[data-version]')) node.textContent = release.version;
  for (const node of document.querySelectorAll('[data-size]')) node.textContent = String(megabytes(release.bytes));
  for (const node of document.querySelectorAll('[data-sha]')) node.textContent = release.sha;
  for (const node of document.querySelectorAll<HTMLElement>('[data-sha-block]')) node.hidden = !release.sha;
}

// The link never changes. This keeps what is said about the file true.
async function refresh() {
  const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { at: number; release: Release } | null;
  if (saved && Date.now() - saved.at < FRESH) return show(saved.release);
  const response = await fetch(LATEST);
  const release = response.ok ? readRelease(await response.json()) : null;
  if (!release) throw new Error('GitHub did not say');
  sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), release }));
  show(release);
}

refresh().catch(() => {
  // The SHA-256 in the page may be of an older installer than the button gives.
  for (const node of document.querySelectorAll<HTMLElement>('[data-sha-block]')) node.hidden = true;
});
