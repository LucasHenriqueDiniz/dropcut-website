// Every release carries the installer under a name without a version, so one
// address always gives the newest one. Only the version, the size and the SHA-256
// shown next to it have to be asked for: once during the build and again in the browser.

export const REPO = 'LucasHenriqueDiniz/dropcut';
export const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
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

export const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Used when GitHub does not answer during the build. */
const KNOWN: Release = { version: '0.3.0', url: INSTALLER, bytes: 33_311_014, sha: '04ddba1615fc6f740c4c03e66708f30648eecf5ac5b28f4c580031f98fe8bbbf' };

let cached: Promise<Release> | undefined;
export const latestRelease = () => (cached ??= fetch(LATEST, { headers: { 'user-agent': 'dropcut-website' }, signal: AbortSignal.timeout(10_000) })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => (data && readRelease(data)) || KNOWN)
  .catch(() => KNOWN));
