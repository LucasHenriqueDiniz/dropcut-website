// Photographs the built site and checks what a photo does not show.
//   node scripts/photos.mjs <folder>
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const out = process.argv[2];
const root = path.resolve(import.meta.dirname, '../dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  let file = path.join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (file.endsWith('/')) file += 'index.html';
  try {
    const body = await readFile(file);
    const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream');
    response.setHeader('accept-ranges', 'bytes');
    if (!range) return response.end(body);
    const [from, to] = [Number(range[1]), range[2] ? Number(range[2]) : body.length - 1];
    response.statusCode = 206;
    response.setHeader('content-range', `bytes ${from}-${to}/${body.length}`);
    response.end(body.subarray(from, to + 1));
  } catch { response.statusCode = 404; response.end('missing'); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const report = [];
const sections = [['como', '#how'], ['menu', '#menu'], ['cabe', '#fits'], ['baixar', '#download']];
await mkdir(`${out}/compare`, { recursive: true });
const scrollThrough = (page) => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 140)); }
  scrollTo(0, 0);
});

// The site as it is live, for the comparison.
for (const [size, width, height] of [['1366', 1366, 768], ['390', 390, 780]]) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: size === '390' ? 2 : 1, isMobile: width < 821, hasTouch: width < 821 });
  const page = await context.newPage();
  await page.goto('https://dropcut.pages.dev/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/compare/hoje-topo-${size}.jpg`, type: 'jpeg', quality: 84 });
  await scrollThrough(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/compare/hoje-pagina-${size}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
  await context.close();
}

for (const [name, url] of [['1-pt', '/'], ['2-pt', '/2/'], ['1-en', '/en/'], ['2-en', '/en/2/']]) {
  for (const [size, width, height] of [['1366', 1366, 650], ['390', 390, 780], ['1920', 1920, 950], ['360', 360, 640], ['820', 820, 1100]]) {
    const full = size === '1366' || size === '390';
    if (!full && name.endsWith('en')) continue;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: size === '390' ? 2 : 1, isMobile: width < 821, hasTouch: width < 821, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    const problems = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('pageerror', (error) => problems.push(String(error)));
    page.on('requestfailed', (request) => !/mp4/.test(request.url()) && problems.push(`failed ${request.url()}`));
    page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
    for (const t of name.endsWith('pt') ? [5.4, 8.2, 9.2, 2.6] : [2.6]) {
      await page.goto(`${base}${url}?t=${t}`);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/${name}-${size}-hero-${t}.jpg`, type: 'jpeg', quality: 86 });
    }
    if (full) {
      await scrollThrough(page);
      await page.evaluate(() => {
        const step = document.querySelectorAll('[data-how] button')[1];
        step.click();
      });
      await page.waitForTimeout(1300);
      await page.evaluate(() => document.querySelector('[data-how] video').pause());
      const option = { '1-pt': 'um', '2-pt': 'dois' }[name];
      if (option) {
        for (const [id, selector] of sections) {
          await page.locator(selector).scrollIntoViewIfNeeded();
          await page.waitForTimeout(id === 'como' ? 100 : 500);
          await page.locator(selector).screenshot({ path: `${out}/compare/${option}-${id}-${size}.jpg`, type: 'jpeg', quality: 86 });
        }
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${out}/compare/${option}-topo-${size}.jpg`, type: 'jpeg', quality: 88 });
      }
      await page.screenshot({ path: `${out}/${name}-${size}-page.jpg`, type: 'jpeg', quality: 84, fullPage: true });
      if (option) await page.screenshot({ path: `${out}/compare/${option}-pagina-${size}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
    }
    const facts = await page.evaluate(() => {
      const wide = [...document.querySelectorAll('body *')].filter((node) => {
        const box = node.getBoundingClientRect();
        return box.width && box.right > innerWidth + 1 && !node.closest('.hero, svg, .picture') ;
      }).slice(0, 4).map((node) => node.className || node.tagName);
      const small = [...document.querySelectorAll('a, button, summary, input[type=range]')].filter((node) => {
        const box = node.getBoundingClientRect();
        return box.height && box.height < 43.5 && !node.closest('p') && !node.classList.contains('skip');
      }).map((node) => node.textContent.trim().slice(0, 30));
      const box = (selector) => { const b = document.querySelector(selector)?.getBoundingClientRect(); return b && [b.left, b.top, b.right, b.bottom].map(Math.round); };
      return { scroll: document.documentElement.scrollWidth - innerWidth, wide, small, title: document.title, button: box('.words .get'), words: box('.words'), window: box('.hero .window'), hero: box('.hero') };
    });
    report.push({ name, size, ...facts, problems });
    await context.close();
  }
}
// The picture that chats show next to a link to the site.
for (const lang of ['pt', 'en']) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}${lang === 'pt' ? '/' : '/en/'}`);
  await page.addStyleTag({ content: '.motion, .hero .fine, .hero .get, body > header { display: none !important; } .hero { --h: 630px !important; } .hero .words { top: 150px !important; } .hero h1 { font-size: 53px !important; } .hero .lead { font-size: 27px !important; max-width: 17em !important; }' });
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/share-${lang}.jpg`, type: 'jpeg', quality: 88 });
  await context.close();
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
await browser.close();
server.close();
