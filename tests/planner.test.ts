import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { plan } from '../src/lib/planner.ts';
import { readRelease } from '../src/lib/release.ts';

// Recorded from the app itself: size, seconds, source height and rate, answer.
type Row = [number, number, number, number, number, number, number, number, boolean];
const answers: Row[] = JSON.parse(readFileSync(new URL('./planner.json', import.meta.url), 'utf8'));

test('the page plans exactly like the app', () => {
  assert.ok(answers.length > 100);
  for (const [target, seconds, height, fps, videoKbps, audioKbps, outHeight, outFps, fits] of answers) {
    assert.deepEqual(plan(target, seconds, { height, fps, aspect: Math.round((height * 16) / 9) / height }), { videoKbps, audioKbps, height: outHeight, fps: outFps, fits }, `${target} MB, ${seconds} s, ${height}p${fps}`);
  }
});

test('the button always points to the installer of the newest release', () => {
  const release = (tag: string, name = 'DropCut-setup.exe') => ({ tag_name: tag, assets: [{ name: 'DropCut_9.9.9_x64-setup.exe', size: 1 }, { name, size: 60_000_000, digest: `sha256:${'a'.repeat(64)}` }] });
  assert.deepEqual(readRelease(release('v9.9.9')), { version: '9.9.9', url: 'https://github.com/LucasHenriqueDiniz/dropcut/releases/latest/download/DropCut-setup.exe', bytes: 60_000_000, sha: 'a'.repeat(64) });
  const silent = { tag_name: 'v9.9.9', assets: [{ name: 'DropCut-setup.exe', size: 1, digest: '<b>' }] };
  assert.equal(readRelease(silent)?.sha, '');
  // Strange answers change nothing on the page.
  for (const odd of [{}, { tag_name: 'v1.0.0', assets: [] }, release('v9.9.9', 'other.exe'), release('<img src=x>')]) assert.equal(readRelease(odd), null);
});
