// The download never points to "latest" plus a file name: that address breaks
// as soon as the version in the name changes. The page is built with the newest
// release, and asks again in the browser in case one came out since then.

export const REPO = 'LucasHenriqueDiniz/dropcut';
export const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
export const RELEASES = `https://github.com/${REPO}/releases/latest`;

export interface Release { version: string; url: string; bytes: number }

interface GithubRelease { tag_name?: string; assets?: { name: string; size: number; browser_download_url: string }[] }

export function readRelease(data: GithubRelease): Release | null {
  const installer = data.assets?.find((asset) => /setup\.exe$/i.test(asset.name));
  if (!installer || !data.tag_name) return null;
  if (!installer.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) return null;
  return { version: data.tag_name.replace(/^v/, ''), url: installer.browser_download_url, bytes: installer.size };
}

export const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Used when GitHub does not answer during the build. */
const KNOWN: Release = {
  version: '0.1.3',
  url: `https://github.com/${REPO}/releases/download/v0.1.3/DropCut_0.1.3_x64-setup.exe`,
  bytes: 58276822,
};

let cached: Promise<Release> | undefined;
export const latestRelease = () => (cached ??= fetch(LATEST, { headers: { 'user-agent': 'dropcut-website' }, signal: AbortSignal.timeout(10_000) })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => (data && readRelease(data)) || KNOWN)
  .catch(() => KNOWN));
