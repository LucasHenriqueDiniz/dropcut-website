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
// Is every word of the first screen easy to read, whatever is painted behind it?
const windows = [[360, 640], [390, 780], [761, 900], [821, 700], [900, 650], [1024, 600], [1024, 768], [1180, 820], [1280, 600], [1280, 720], [1366, 650], [1440, 780], [1536, 730], [1920, 950], [2560, 1300]];
await mkdir(`${out}/windows`, { recursive: true });
const legible = [];
for (const [name, url] of [['1-pt', '/'], ['1-en', '/en/'], ['2-pt', '/2/'], ['2-en', '/en/2/']]) {
  for (const [width, height] of windows) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(`${base}${url}?t=2.6`);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/windows/${name}-${width}x${height}.jpg`, type: 'jpeg', quality: 82 });
    const words = await page.evaluate(() => [...document.querySelectorAll('.top a, .hero h1, .hero .lead, .hero .fine, .hero .floor')].flatMap((node) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const rects = [];
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(text);
        rects.push(...range.getClientRects());
      }
      const style = getComputedStyle(node);
      return { text: node.textContent.trim().slice(0, 24), color: style.color, large: parseFloat(style.fontSize) >= 24, boxes: rects.filter((b) => b.width > 1 && b.bottom < innerHeight).map((b) => [b.left, b.top, b.width, b.height]) };
    }));
    const boxes = await page.evaluate(() => Object.fromEntries(['.top nav', '.awning', '.fine', '.tunnel'].map((selector) => {
      const b = document.querySelector(selector)?.getBoundingClientRect();
      return [selector, b && [b.left, b.top, b.right, b.bottom].map(Math.round)];
    })));
    await page.addStyleTag({ content: '.top *, .hero * { color: transparent !important; -webkit-text-stroke-color: transparent !important; text-decoration-color: transparent !important; } .top img { visibility: hidden; }' });
    const picture = (await page.screenshot({ type: 'png' })).toString('base64');
    const worst = await page.evaluate(async ({ picture, words }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.drawImage(image, 0, 0);
      const light = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
      return words.map(({ text, color, large, boxes }) => {
        const ink = light(color.match(/[\d.]+/g).slice(0, 3).map(Number));
        const values = boxes.flatMap(([x, y, w, h]) => {
          const { data } = g.getImageData(x, y, Math.max(1, w), Math.max(1, h));
          const found = [];
          for (let i = 0; i < data.length; i += 28) { const back = light([data[i], data[i + 1], data[i + 2]]); found.push((Math.max(ink, back) + 0.05) / (Math.min(ink, back) + 0.05)); }
          return found;
        }).sort((a, b) => a - b);
        return { text, large, contrast: Number((values[Math.floor(values.length * 0.02)] ?? 99).toFixed(2)) };
      }).filter(({ large, contrast }) => contrast < (large ? 3 : 4.5));
    }, { picture, words });
    legible.push({ name, window: `${width}x${height}`, worst, boxes });
    await context.close();
  }
}
await writeFile(`${out}/legible.json`, JSON.stringify(legible, null, 1));

// The picture that chats show next to a link to the site.
const pose = {
  beach: '.hero { --h: 630px !important; } .hero .words { top: 104px !important; } .hero h1 { font-size: 54px !important; } .hero .lead { margin-top: 18px !important; font-size: 24px !important; max-width: 20em !important; }',
  press: '.hero { --h: 630px !important; } .hero .words { top: 112px !important; } .hero .lead { font-size: 26px !important; max-width: 16em !important; } .hero .floor { font-size: 0 !important; }',
};
for (const [look, lang, url] of [['beach', 'pt', '/'], ['beach', 'en', '/en/'], ['press', 'pt', '/2/'], ['press', 'en', '/en/2/']]) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}${url}`);
  await page.addStyleTag({ content: `.motion, .hero .fine, .hero .get, .top nav { display: none !important; } ${pose[look]}` });
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/share-${look}-${lang}.jpg`, type: 'jpeg', quality: 88 });
  await context.close();
}
for (const [width, height] of [[1366, 650], [390, 780]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}/404.html`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/windows/404-${width}x${height}.jpg`, type: 'jpeg', quality: 84 });
  await page.close();
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
await browser.close();
server.close();
