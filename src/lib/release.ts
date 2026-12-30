// Every release carries the installer under a name without a version, so one
// address always gives the newest one. The version, the size and the SHA-256 shown
// next to it, and how often DropCut was downloaded, have to be asked for: once
// during the build and again in the browser.

export const REPO = 'LucasHenriqueDiniz/dropcut';
export const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
/** Every release, for the download count. It can't stand in for LATEST: it doesn't say which release is marked as the latest. */
export const ALL_RELEASES = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
/** The installer of the newest release, whatever its version is. */
export const INSTALLER = `https://github.com/${REPO}/releases/latest/download/DropCut-setup.exe`;
export const RELEASES = `https://github.com/${REPO}/releases/latest`;

/** `sha` is empty while GitHub has not said it. */
export interface Release { version: string; url: string; bytes: number; sha: string }

interface GithubRelease { tag_name?: string; assets?: { name: string; size: number; digest?: string | null }[] }

export function readRelease(data: GithubRelease): Release | null {
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(data.tag_name ?? '')?.[1];
  const installer = data.assets?.find((asset) => asset.name === 'DropCut-setup.exe');
  const sha = /^sha256:([0-9a-f]{64})$/.exec(installer?.digest ?? '')?.[1] ?? '';
  return version && installer ? { version, url: INSTALLER, bytes: installer.size, sha } : null;
}

interface ListedRelease { draft?: boolean; assets?: { name?: string; download_count?: number }[] }

/** How often the installers of every published release were downloaded. */
export function countDownloads(data: unknown): number | null {
  if (!Array.isArray(data)) return null;
  let total = 0;
  for (const release of data as ListedRelease[]) {
    if (release.draft) continue;
    for (const asset of release.assets ?? []) {
      if (/\.(exe|msi)$/i.test(asset.name ?? '')) total += asset.download_count ?? 0;
    }
  }
  return total || null;
}

/** The number as the language of the page writes it. */
export const formatCount = (count: number, locale: string) => new Intl.NumberFormat(locale).format(count);

export const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Used when GitHub does not answer during the build. */
const KNOWN: Release = { version: '0.3.0', url: INSTALLER, bytes: 33_311_014, sha: '04ddba1615fc6f740c4c03e66708f30648eecf5ac5b28f4c580031f98fe8bbbf' };

const KNOWN_DOWNLOADS = 324;

const ask = (url: string) => fetch(url, { headers: { 'user-agent': 'dropcut-website' }, signal: AbortSignal.timeout(10_000) })
  .then((response) => (response.ok ? response.json() : null))
  .catch(() => null);

let cached: Promise<Release> | undefined;
export const latestRelease = () => (cached ??= ask(LATEST).then((data) => (data && readRelease(data)) || KNOWN));

let counted: Promise<number> | undefined;
export const downloadCount = () => (counted ??= ask(ALL_RELEASES).then((data) => countDownloads(data) ?? KNOWN_DOWNLOADS));
