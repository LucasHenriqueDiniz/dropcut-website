import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { plan } from '../src/lib/planner.ts';
import { readRelease } from '../src/lib/release.ts';

// Recorded from the app itself: size, seconds, source height and rate, answer.
type Row = [number, number, number, number, number, number, number, number, boolean];
const answers: Row[] = JSON.parse(readFileSync(new URL('./planner.json', import.meta.url), 'utf8'));

test('the page plans exactly like the app', () => {
  assert.ok(answers.length > 100 || process.env.CI);
  for (const [target, seconds, height, fps, videoKbps, audioKbps, outHeight, outFps, fits] of answers) {
    assert.deepEqual(plan(target, seconds, { height, fps, aspect: Math.round((height * 16) / 9) / height }), { videoKbps, audioKbps, height: outHeight, fps: outFps, fits }, `${target} MB, ${seconds} s, ${height}p${fps}`);
  }
});

test('the download follows the newest installer and nothing else', () => {
  const release = (name: string, url = `https://github.com/LucasHenriqueDiniz/dropcut/releases/download/v9.9.9/${name}`) => ({ tag_name: 'v9.9.9', assets: [{ name: 'DropCut_9.9.9_x64_en-US.msi', size: 1, browser_download_url: 'x' }, { name, size: 60_000_000, browser_download_url: url }] });
  assert.deepEqual(readRelease(release('DropCut_9.9.9_x64-setup.exe')), { version: '9.9.9', url: 'https://github.com/LucasHenriqueDiniz/dropcut/releases/download/v9.9.9/DropCut_9.9.9_x64-setup.exe', bytes: 60_000_000 });
  assert.equal(readRelease(release('DropCut_9.9.9_x64-setup.exe', 'https://example.com/setup.exe')), null);
  assert.equal(readRelease({ tag_name: 'v1', assets: [] }), null);
});
