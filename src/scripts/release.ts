import { ALL_RELEASES, LATEST, countDownloads, formatCount, megabytes, readRelease, type Release } from '../lib/release';

/** GitHub answers a visitor 60 times per hour. Ten minutes keep it far from that. */
const FRESH = 10 * 60_000;
const KEY = 'dropcut.release.v3';
const COUNT_KEY = 'dropcut.downloads.v1';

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
  // It goes out of sight but keeps its place, so nothing on the screen moves.
  for (const node of document.querySelectorAll<HTMLElement>('[data-sha-block]')) node.style.visibility = 'hidden';
});

// The count only goes up: a smaller answer is an old one, and the page keeps its own.
function showCount(count: number) {
  for (const node of document.querySelectorAll<HTMLElement>('[data-downloads]')) {
    if (count < Number(node.dataset.downloads)) continue;
    node.dataset.downloads = String(count);
    node.textContent = formatCount(count, document.documentElement.lang);
  }
}

async function recount() {
  // The guides have the download button, but not the count.
  if (!document.querySelector('[data-downloads]')) return;
  const saved = JSON.parse(sessionStorage.getItem(COUNT_KEY) ?? 'null') as { at: number; count: number } | null;
  if (saved && Date.now() - saved.at < FRESH) return showCount(saved.count);
  const response = await fetch(ALL_RELEASES);
  const count = response.ok ? countDownloads(await response.json()) : null;
  if (count === null) return;
  sessionStorage.setItem(COUNT_KEY, JSON.stringify({ at: Date.now(), count }));
  showCount(count);
}

// Without an answer, the number of the build stays.
recount().catch(() => {});
