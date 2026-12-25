// A smooth film of the first screen: the page advances one frame at a time.
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[2]; const root = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'; try { r.setHeader('content-type', types[path.extname(f)] ?? 'application/octet-stream'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end('x'); } }).listen(0);
const browser = await chromium.launch({ channel: 'chrome' });
const FPS = 30;
for (const [name, options, seconds] of [['pc', { viewport: { width: 1366, height: 650 } }, 23], ['cel', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 23]]) {
  const context = await browser.newContext(options); const page = await context.newPage();
  await page.clock.install(); await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(500); await page.clock.runFor(300);
  await page.clock.pauseAt(new Date(Date.now() + 5000)).catch(() => {});
  const dir = `/tmp/${name}`; await mkdir(dir, { recursive: true });
  for (let i = 0; i < seconds * FPS; i++) {
    await page.clock.runFor(i % 3 ? 33 : 34);
    await page.evaluate((ms) => { for (const a of document.getAnimations()) { if (a.playState === 'finished') continue; a.pause(); a.currentTime = (a.currentTime ?? 0) + ms; const end = a.effect.getComputedTiming().endTime; if (a.currentTime >= end) a.finish(); } }, 1000 / FPS);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', `${out}/video-${name}.mp4`]);
  await context.close();
}
await browser.close(); server.close();
