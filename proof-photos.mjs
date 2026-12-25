import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[2];
const root = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  try {
    const b = await readFile(f); r.setHeader('content-type', types[path.extname(f)] ?? 'application/octet-stream'); r.setHeader('accept-ranges', 'bytes');
    const range = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    if (range) { const from = +range[1]; const to = range[2] ? +range[2] : b.length - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${from}-${to}/${b.length}`); r.end(b.subarray(from, to + 1)); } else r.end(b);
  } catch { r.statusCode = 404; r.end('x'); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const jpg = (page, name, more = {}) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80, ...more });
const problems = [];
const note = (...a) => problems.push(a.join(' '));
const sizes = { pc: [1366, 650], cel: [390, 780] };
const state = (page) => page.evaluate(() => ({ cards: document.querySelectorAll('.chat .card').length, items: document.querySelectorAll('.chat li').length, films: document.querySelectorAll('.film').length - 1, last: [...document.querySelectorAll('.chat .text')].slice(-3).map((n) => n.textContent), shelf: document.querySelector('[data-shelf]').textContent, news: document.querySelector('[data-news]').textContent, says: document.querySelector('[data-says]').textContent, focus: document.activeElement.dataset?.file ?? document.activeElement.className }));
const quiet = async (page, cards) => { try { await page.waitForFunction((n) => document.querySelectorAll('.chat .card').length >= n, cards, { timeout: 60000 }); await page.waitForTimeout(3200); } catch { note('  TIMEOUT waiting for', cards, 'cards'); } };
for (const [name, [width, height]] of Object.entries(sizes)) {
  const phone = name === 'cel';
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
  const page = await context.newPage();
  page.on('pageerror', (e) => note(name, e.stack)); page.on('console', (m) => m.type() === 'error' && note(name, m.text()));
  const menu = async (id) => {
    const row = page.locator(`[data-file="${id}"]`);
    if (!phone) return row.click({ button: 'right', position: { x: 150, y: 18 } });
    await row.scrollIntoViewIfNeeded();
    const b = await row.boundingBox(); const s = await context.newCDPSession(page);
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + 120, y: b.y + 20 }] }); await page.waitForTimeout(600); await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const send = async (id, size, shot) => { await menu(id); await page.waitForTimeout(200); if (shot) await jpg(page, `${name}-user-short`); await page.locator('[data-more]').click(); await page.waitForTimeout(180); if (shot) await jpg(page, `${name}-user-full`); await page.locator(`[data-size-of="${size}"]`).click(); if (phone) await page.waitForTimeout(500); };
  for (const t of [0.05, 1.7, 3.2, 4.4, 5.2, 6, 7, 7.6, 10.5, 13, 14.5, 16, 18.5, 22]) { await page.goto(`${base}/?t=${t}`); await page.waitForTimeout(450); await jpg(page, `${name}-t${t.toFixed(1).padStart(4, '0')}`); }
  if (!phone) for (const t of [1.7, 5.2, 6.4, 8.9, 24]) { await page.goto(`${base}/?t=${t}`); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/zoom-${String(t).padStart(4, '0')}.png`, clip: { x: 500, y: 260, width: 260, height: 330 } }); }
  await page.goto(`${base}/en/?t=20`); await page.waitForTimeout(500); await jpg(page, `${name}-en`);
  // The visitor sends three, one after the other, without waiting.
  await page.goto(`${base}/`); await page.waitForTimeout(700);
  await send('capybara', 20, true); await send('zombie', 500); await send('cat', 20);
  await page.waitForTimeout(500); await jpg(page, `${name}-user-queue`);
  await quiet(page, 3); await jpg(page, `${name}-user-three`); note(name, 'three:', JSON.stringify(await state(page)));
  // The same one again, then two at once with the ticks.
  await send('capybara', 20);
  for (const id of ['zombie', 'cat']) await page.locator(`[data-file="${id}"] .kind`).click();
  await jpg(page, `${name}-user-ticks`);
  await send('cat', 10); await quiet(page, 6); note(name, 'ticks:', JSON.stringify(await state(page))); await jpg(page, `${name}-user-six`);
  // Nervous fingers: everything many times.
  for (let i = 0; i < 6; i++) { await page.locator('[data-file="capybara"] .kind').click(); await page.locator('[data-file="zombie"] .kind').click(); await page.locator('[data-file="cat"] .kind').click(); await send('cat', i % 2 ? 20 : 50); }
  note(name, 'flood:', JSON.stringify(await state(page))); await jpg(page, `${name}-user-flood`);
  await page.waitForTimeout(9000); await jpg(page, `${name}-user-flood2`);
  await page.waitForFunction(() => document.querySelectorAll('.film').length === 1, null, { timeout: 90000 }).catch(() => note('  TIMEOUT flood')); await page.waitForTimeout(3500);
  note(name, 'after the flood:', JSON.stringify(await state(page))); await jpg(page, `${name}-user-flood3`);
  // The document.
  await menu('essay'); await page.waitForTimeout(200); await page.locator('[data-more]').click(); await page.waitForTimeout(250); await jpg(page, `${name}-user-docx`); note(name, 'docx sizes shown:', await page.locator('.tool:visible').count()); await page.keyboard.press('Escape');
  await page.locator('[data-restart]').click(); await page.waitForTimeout(400); note(name, 'restart:', JSON.stringify(await state(page)));
  // Keyboard only.
  await page.goto(`${base}/`); await page.waitForTimeout(400); await page.locator('[data-file="capybara"]').focus(); await page.keyboard.press('Space'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('Enter'); await quiet(page, 2);
  note(name, 'keyboard:', JSON.stringify(await state(page)));
  // The two videos.
  const loaded = []; page.on('response', async (r) => { if (/fits|thumbs/.test(r.url())) loaded.push(`${path.basename(r.url())}`); });
  await page.goto(`${base}/`); await page.waitForTimeout(600); note(name, 'before the section:', loaded.join(' '));
  await page.locator('#fits .picture').scrollIntoViewIfNeeded(); await page.waitForTimeout(3500);
  const sync = async (label) => note(name, label, JSON.stringify(await page.evaluate(async () => { const [a, ...b] = document.querySelectorAll('#fits video'); const worst = []; for (let i = 0; i < 40; i++) { const r = b.find((v) => v.classList.contains('ready')); if (r) worst.push(Math.abs(a.currentTime - r.currentTime)); await new Promise((d) => setTimeout(d, 50)); } worst.sort((x, y) => x - y); return { playing: !a.paused, at: a.currentTime, half: worst[20], worst: worst.at(-1), src: [a, ...b].map((v) => v.className + ' ' + v.getAttribute('src')) }; })));
  await sync('fits 20 MB:'); await jpg(page, `${name}-fits20`);
  await page.locator('#fits [data-length]').fill('8'); await page.waitForTimeout(1500); await sync('fits 5 min:'); await jpg(page, `${name}-fits5min`);
  await page.locator('#fits [data-length]').fill('13'); await page.waitForTimeout(1500); await sync('fits 30 min:'); await jpg(page, `${name}-fits30min`);
  await page.locator('#fits .pause').click(); await page.waitForTimeout(200); note(name, 'paused:', await page.evaluate(() => [...document.querySelectorAll('#fits video')].every((v) => v.paused)));
  await page.locator('#fits [data-length]').fill('5'); await page.waitForTimeout(1200); note(name, 'paused and changed:', await page.evaluate(() => JSON.stringify([...document.querySelectorAll('#fits video')].map((v) => [v.className, v.getAttribute('src'), v.paused, v.currentTime])))); await page.locator('#fits .pause').click(); await page.waitForTimeout(1500); await sync('fits again:');
  note(name, 'loaded:', loaded.join(' '));
  await page.goto(`${base}/?t=22`);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await page.waitForTimeout(400); await jpg(page, `${name}-page`, { fullPage: true });
  note(name, JSON.stringify(await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('a, button, summary, input[type=range]')].filter((n) => { const b = n.getBoundingClientRect(); return b.height && b.height < 43.5 && !n.closest('p, .menu') && !n.classList.contains('skip'); }).map((n) => n.textContent.trim().slice(0, 30)), hero: document.querySelector('.hero').offsetHeight, stage: document.querySelector('.stage').getBoundingClientRect().bottom }))));
  await context.close();
}
{ // Turning the tablet in the middle of a run.
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); await page.goto(base); await page.waitForTimeout(400);
  for (const id of ['capybara', 'zombie']) { await page.locator(`[data-file="${id}"]`).click({ button: 'right', position: { x: 150, y: 18 } }); await page.locator('[data-more]').click(); await page.locator('[data-size-of="20"]').click(); }
  await page.waitForTimeout(900); await page.setViewportSize({ width: 720, height: 1280 }); await quiet(page, 2); note('turned:', JSON.stringify(await state(page))); await page.close();
}
for (const [w, h] of [[360, 640], [768, 1024], [1024, 600], [1180, 820], [1920, 950], [2560, 1300]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${base}/?t=14.5`); await page.waitForTimeout(600); await jpg(page, `win-${w}x${h}`); await page.close();
}
for (const [name, [width, height]] of Object.entries(sizes)) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: name === 'cel', hasTouch: name === 'cel' }); const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(700); await jpg(page, `${name}-still`);
  await page.locator('[data-file="zombie"]').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); await page.keyboard.press('Enter'); await page.waitForTimeout(300); note(name, 'still:', JSON.stringify(await state(page))); await jpg(page, `${name}-still2`);
  await page.locator('#fits .picture').scrollIntoViewIfNeeded(); await page.waitForTimeout(800); note(name, 'still videos:', await page.evaluate(() => [...document.querySelectorAll('#fits video')].map((v) => v.getAttribute('src')).join())); await context.close();
}
const sheet = async (name, files, width, columns) => { const page = await browser.newPage({ viewport: { width: columns * (width + 8), height: 600 } }); const parts = await Promise.all(files.map(async (f) => `<div style="position:relative"><img width=${width} src="data:image/jpeg;base64,${(await readFile(`${out}/${f}`)).toString('base64')}"><b style="position:absolute;left:0;bottom:4px;background:#000;color:#fff;font:14px sans-serif;padding:2px 6px">${f}</b></div>`)); await page.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:8px">${parts.join('')}`); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/_${name}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await page.close(); };
const all = (await readdir(out)).filter((f) => f.endsWith('.jpg')).sort();
await sheet('pc', all.filter((f) => /^pc-t/.test(f)), 900, 2);
await sheet('pc2', all.filter((f) => /^pc-(user|en|still|fits)/.test(f)), 900, 2);
await sheet('cel', all.filter((f) => /^cel-t/.test(f)), 320, 7);
await sheet('cel2', all.filter((f) => /^cel-(user|en|still|fits)/.test(f)), 320, 7);
await sheet('win', all.filter((f) => /^win/.test(f)), 640, 3);
await writeFile(`${out}/problems.txt`, problems.join('\n')); console.log(problems.join('\n'));
await browser.close(); server.close();
