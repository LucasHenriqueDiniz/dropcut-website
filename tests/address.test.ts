import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';

const ASSET = new Response('the page');
const ask = (url: string) => onRequest({ request: new Request(url), next: () => ASSET });

function sent(url: string) {
  const response = ask(url);
  assert.equal(response.status, 301, url);
  return response.headers.get('location');
}

test('the old address sends each page to the same page of the new one', () => {
  assert.equal(sent('https://dropcut.pages.dev/'), 'https://dropcut.lucashdo.com/');
  assert.equal(sent('https://dropcut.pages.dev/en/discord-video-size-limit/'), 'https://dropcut.lucashdo.com/en/discord-video-size-limit/');
});

test('the query goes along, and a page without its slash gets it in the same step', () => {
  assert.equal(sent('https://dropcut.pages.dev/en?from=reddit&a=1'), 'https://dropcut.lucashdo.com/en/?from=reddit&a=1');
  assert.equal(sent('https://dropcut.pages.dev/limite-de-video-do-discord'), 'https://dropcut.lucashdo.com/limite-de-video-do-discord/');
  assert.equal(sent('https://dropcut.pages.dev/?q=20+MB'), 'https://dropcut.lucashdo.com/?q=20+MB');
});

test('a file with an extension gets no slash', () => {
  assert.equal(sent('https://dropcut.pages.dev/sitemap.xml'), 'https://dropcut.lucashdo.com/sitemap.xml');
  assert.equal(sent('https://dropcut.pages.dev/share-pt.jpg?v=2'), 'https://dropcut.lucashdo.com/share-pt.jpg?v=2');
});

test('the new address and the previews are served as they are', () => {
  for (const url of ['https://dropcut.lucashdo.com/en/?a=1', 'https://dropcut.lucashdo.com/', 'https://branch.dropcut.pages.dev/', 'https://1a2b3c4d.dropcut.pages.dev/en']) {
    assert.equal(ask(url), ASSET, url);
  }
});

test('only files that no one opens on their own skip the function', () => {
  const { exclude } = JSON.parse(readFileSync(new URL('../public/_routes.json', import.meta.url), 'utf8'));
  assert.deepEqual(exclude, ['/_astro/*', '/app/*', '/fits/*', '/thumbs/*']);
});
