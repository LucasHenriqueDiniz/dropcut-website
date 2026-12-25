// Every release carries the installer under a name without a version, so one
// address always gives the newest one. Only the version and the size shown next
// to it have to be asked for: once during the build and again in the browser.

export const REPO = 'LucasHenriqueDiniz/dropcut';
export const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
/** The installer of the newest release, whatever its version is. */
export const INSTALLER = `https://github.com/${REPO}/releases/latest/download/DropCut-setup.exe`;
export const RELEASES = `https://github.com/${REPO}/releases/latest`;

export interface Release { version: string; url: string; bytes: number }

interface GithubRelease { tag_name?: string; assets?: { name: string; size: number }[] }

export function readRelease(data: GithubRelease): Release | null {
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(data.tag_name ?? '')?.[1];
  const installer = data.assets?.find((asset) => asset.name === 'DropCut-setup.exe');
  return version && installer ? { version, url: INSTALLER, bytes: installer.size } : null;
}

export const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Used when GitHub does not answer during the build. */
const KNOWN: Release = { version: '0.2.1', url: INSTALLER, bytes: 58_000_000 };

let cached: Promise<Release> | undefined;
export const latestRelease = () => (cached ??= fetch(LATEST, { headers: { 'user-agent': 'dropcut-website' }, signal: AbortSignal.timeout(10_000) })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => (data && readRelease(data)) || KNOWN)
  .catch(() => KNOWN));
