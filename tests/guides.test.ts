import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BITRATES, CHECKED, LIMITS, PATHS, guides, longest } from '../src/lib/guides.ts';

const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');

test('every guide is in the sitemap, with its two languages', () => {
  for (const paths of Object.values(PATHS)) {
    for (const path of Object.values(paths)) {
      assert.equal(sitemap.split(`<loc>https://dropcut.lucashdo.com${path}</loc>`).length, 2, path);
      assert.equal(sitemap.split(`href="https://dropcut.lucashdo.com${path}"`).length - 1 >= 2, true, path);
    }
  }
  assert.ok(sitemap.includes(`<lastmod>${CHECKED}</lastmod>`), 'the date of the sitemap follows the check');
});

test('titles and descriptions fit in a search result', () => {
  for (const words of Object.values(guides)) {
    for (const guide of [words.limits, words.howto]) {
      assert.ok(guide.title.length <= 62, `${guide.title.length}: ${guide.title}`);
      assert.ok(guide.description.length <= 170, `${guide.description.length}: ${guide.description}`);
    }
  }
});

test('a bigger limit takes a longer video, and a sharper picture a shorter one', () => {
  const minutes = (text: string) => { const [, h, m] = /(?:(\d+)\u00a0h )?(\d+)\u00a0min/.exec(text)!; return Number(h ?? 0) * 60 + Number(m); };
  const sizes = [...new Set(LIMITS.map((limit) => limit.mb))].sort((a, b) => a - b);
  for (let i = 1; i < sizes.length; i++) assert.ok(minutes(longest(sizes[i], 720)) > minutes(longest(sizes[i - 1], 720)));
  assert.ok(minutes(longest(20, 1080)) < minutes(longest(20, 720)));
});

test('the bitrates of the table stay under 20 MB with the sound', () => {
  for (const row of BITRATES) assert.ok(((row.kbps + 160) * row.seconds) / 8 / 1000 < 19.6 && row.made > 0 && row.made < 20, `${row.seconds}`);
});
