import assert from 'node:assert/strict';
import test from 'node:test';
import { copy } from '../src/lib/copy.ts';
import { countDownloads, formatCount } from '../src/lib/release.ts';

const asset = (name: string, download_count: number) => ({ name, download_count });

test('the count adds the installers of every published release', () => {
  assert.equal(countDownloads([
    { draft: false, assets: [asset('DropCut-setup.exe', 3), asset('DropCut_1.0.0_x64-setup.exe', 4), asset('DropCut.msi', 5), asset('latest.json', 900)] },
    { draft: false, prerelease: true, assets: [asset('DropCut-setup.exe', 2)] },
    { draft: true, assets: [asset('DropCut-setup.exe', 100)] },
  ]), 14);
});

test('no count when GitHub says something else', () => {
  for (const data of [null, { message: 'API rate limit exceeded' }, [], [{ draft: false, assets: [] }]]) {
    assert.equal(countDownloads(data), null, JSON.stringify(data));
  }
});

test('the number is written as the language writes it', () => {
  assert.equal(formatCount(12345, copy.pt.html), '12.345');
  assert.equal(formatCount(12345, copy.en.html), '12,345');
});

test('both languages say where the number goes', () => {
  for (const words of Object.values(copy)) assert.equal(words.hero.downloads.split('{n}').length, 2);
});
