// Renders the film to an MP4 or a few still frames.
//   node scripts/render-clip.mjs stills out/ 5 31.5 33
//   node scripts/render-clip.mjs video out/clip.mp4 [seconds]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer(async (request, response) => {
  try {
    const file = path.join(root, new URL(request.url, 'http://x').pathname);
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream');
    response.end(await readFile(file));
  } catch { response.statusCode = 404; response.end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`http://localhost:${server.address().port}/scripts/contact.html`);
await page.waitForFunction('window.ready');
const grab = (t, type = 'jpeg') => page.evaluate(([time, kind]) => {
  window.frame(time);
  return document.getElementById('c').toDataURL(`image/${kind}`, 0.97).split(',')[1];
}, [t, type]);

const [mode, target, ...rest] = process.argv.slice(2);
if (mode === 'stills') {
  await mkdir(target, { recursive: true });
  for (const t of rest.map(Number)) await writeFile(path.join(target, `${String(t).padStart(5, '0')}.jpg`), Buffer.from(await grab(t), 'base64'));
} else {
  await mkdir(path.dirname(target), { recursive: true });
  const seconds = Number(rest[0] ?? 69);
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', target], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < seconds * 60; i++) {
    if (!ffmpeg.stdin.write(Buffer.from(await grab(i / 60), 'base64'))) await new Promise((done) => ffmpeg.stdin.once('drain', done));
    if (i % 600 === 0) console.log(`${i / 60}s`);
  }
  ffmpeg.stdin.end();
  await new Promise((done) => ffmpeg.on('close', done));
}
await browser.close();
server.close();
