import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[2];
const root = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  try { const b = await readFile(f); r.setHeader('content-type', types[path.extname(f)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end('x'); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const jpg = (page, name, more = {}) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80, ...more });
const problems = [];
const sizes = { pc: [1366, 650], cel: [390, 780] };
for (const [name, [width, height]] of Object.entries(sizes)) {
  const phone = name === 'cel';
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${name} ${e}`)); page.on('console', (m) => m.type() === 'error' && problems.push(`${name} ${m.text()}`));
  for (const t of [0, 1.9, 3.7, 4.45, 5.5, 6.2, 7.3, 8.1, 9.6]) { await page.goto(`${base}/?t=${t}`); await page.waitForTimeout(500); await jpg(page, `${name}-t${String(t).padStart(4, '0')}`); }
  await page.goto(`${base}/en/?t=3.7`); await page.waitForTimeout(500); await jpg(page, `${name}-en`);
  // The visitor does it.
  await page.goto(`${base}/`); await page.waitForTimeout(700);
  if (phone) { const b = await page.locator('[data-file]').boundingBox(); const s = await context.newCDPSession(page); await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + 90, y: b.y + 20 }] }); await page.waitForTimeout(600); await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else await page.locator('[data-file]').click({ button: 'right', position: { x: 210, y: 30 } });
  await page.waitForTimeout(300); await jpg(page, `${name}-user1`);
  await page.locator('[data-more]').click(); await page.waitForTimeout(200);
  await page.locator('[data-size-of="50"]').click(); await page.waitForTimeout(700); await jpg(page, `${name}-user2`);
  await page.locator('[data-size-of="20"]').click(); await page.waitForTimeout(6500); await jpg(page, `${name}-user3`);
  problems.push(`${name} status: ${await page.locator('[data-status]').textContent()}`);
  // Keyboard only.
  await page.goto(`${base}/`); await page.locator('[data-file]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter'); await page.waitForTimeout(6300);
  problems.push(`${name} keyboard: ${await page.locator('[data-status]').textContent()} focus ${await page.evaluate(() => document.activeElement.className)}`);
  await page.goto(`${base}/?t=9.6`);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await page.waitForTimeout(400); await jpg(page, `${name}-page`, { fullPage: true });
  problems.push(`${name} ${JSON.stringify(await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('a, button, summary, input[type=range]')].filter((n) => { const b = n.getBoundingClientRect(); return b.height && b.height < 43.5 && !n.closest('p, .menu') && !n.classList.contains('skip'); }).map((n) => n.textContent.trim().slice(0, 30)), hero: document.querySelector('.hero').offsetHeight, stage: document.querySelector('.stage').getBoundingClientRect().bottom })))}`);
  await context.close();
}
for (const [w, h] of [[360, 640], [768, 1024], [1024, 600], [1180, 820], [1920, 950], [2560, 1300]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${base}/?t=3.7`); await page.waitForTimeout(600); await jpg(page, `win-${w}x${h}`); await page.close();
}
{ const context = await browser.newContext({ viewport: { width: 1366, height: 650 }, reducedMotion: 'reduce' }); const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(700); await jpg(page, 'pc-still'); await context.close(); }
// One picture per row of moments, to look at them together.
const { readdir } = await import('node:fs/promises');
const sheet = async (name, files, width, columns) => { const page = await browser.newPage({ viewport: { width: columns * (width + 8), height: 600 } }); const parts = await Promise.all(files.map(async (f) => `<img width=${width} src="data:image/jpeg;base64,${(await readFile(`${out}/${f}`)).toString('base64')}">`)); await page.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:8px">${parts.join('')}`); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/_${name}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await page.close(); };
const all = (await readdir(out)).filter((f) => f.endsWith('.jpg')).sort();
await sheet('pc', all.filter((f) => /^pc-(t|user|en|still)/.test(f)), 900, 2);
await sheet('cel', all.filter((f) => /^cel-(t|user|en)/.test(f)), 320, 6);
await sheet('win', all.filter((f) => /^win/.test(f)), 640, 3);
await writeFile(`${out}/problems.txt`, problems.join('\n')); console.log(problems.join('\n'));
await browser.close(); server.close();
