// Safari (webkit), Firefox e Chrome: três vídeos seguidos, vários marcados, .docx, recomeçar e os dois vídeos de "Quanto cabe".
import fs from 'node:fs';
import { webkit, firefox, chromium } from 'playwright'; const lancar = (e) => (e === 'webkit' ? webkit : e === 'firefox' ? firefox : chromium).launch();
const base = process.argv[2] ?? 'https://fabrica.dropcut.pages.dev';
const out = process.argv[3] ?? 'navegadores';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const lines = [];
const say = (...a) => { lines.push(a.join(' ')); console.log(...a); fs.writeFileSync(`${out}/resultado.txt`, lines.join('\n')); };
for (const engine of ['webkit', 'firefox', 'chromium']) {
  const browser = await lancar(engine === 'chromium' ? undefined : engine);
  for (const [name, width, height] of [['cel', 390, 780], ['pc', 1366, 650]]) for (const reducedMotion of ['no-preference', 'reduce']) {
    const phone = name === 'cel'; const calm = reducedMotion === 'reduce';
    const options = { viewport: { width, height }, reducedMotion, hasTouch: phone };
    if (phone && engine !== 'firefox') options.isMobile = true;
    const context = await browser.newContext(options); const page = await context.newPage(); page.setDefaultTimeout(20000);
    const bad = []; page.on('pageerror', (e) => bad.push(String(e))); page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|api\.github\.com/.test(m.text()) && bad.push(m.text())); page.on('response', (r) => { if (r.status() >= 400 && !r.url().startsWith('https://api.github.com/')) bad.push(`${r.status()} ${r.url()}`); });
    const tag = `${engine}-${name}${calm ? '-parado' : ''}`;
    const jpg = (n) => page.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 80 });
    try {
      await page.goto(`${base}/`, { waitUntil: 'load' }); await page.waitForTimeout(900); await jpg('0');
      const menu = async (id) => {
        const file = page.locator(`[data-file="${id}"]`);
        if (!phone) return file.click({ button: 'right', position: { x: 150, y: 16 } });
        await file.evaluate(async (node) => { const b = node.getBoundingClientRect(); const at = { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: b.x + 110, clientY: b.y + 20 };
          node.dispatchEvent(new PointerEvent('pointerdown', at)); await new Promise((r) => setTimeout(r, 650)); node.dispatchEvent(new PointerEvent('pointerup', at)); node.dispatchEvent(new PointerEvent('click', { ...at, detail: 1 })); });
      };
      const send = async (id, size) => { await menu(id); await page.waitForTimeout(250); const m = page.locator('[data-more]'); await (phone ? m.tap() : m.click()); await page.waitForTimeout(250); const s = page.locator(`[data-size-of="${size}"]`); await (phone ? s.tap() : s.click()); await page.waitForTimeout(400); };
      const cards = (n) => page.waitForFunction((k) => document.querySelectorAll('.chat .card').length >= k, n, { timeout: 90000 });
      await send('capybara', 20); await send('zombie', 500); await send('cat', 20); await jpg('1-fila'); await cards(3); await page.waitForTimeout(calm ? 300 : 4000); await jpg('2-tres');
      for (const id of ['capybara', 'cat']) await page.locator(`[data-file="${id}"] .kind`).click();
      const marked = await page.locator('[data-file][aria-pressed="true"]').count(); await send('cat', 10); await cards(5);
      await menu('essay'); await page.waitForTimeout(200); await page.locator('[data-more]').click(); await page.waitForTimeout(200); const docx = await page.locator('.tool:visible').count(); await page.keyboard.press('Escape');
      await page.locator('[data-restart]').click(); await page.waitForTimeout(300); const after = await page.locator('.chat li').count();
      await page.locator('#fits .picture').scrollIntoViewIfNeeded(); await page.waitForTimeout(6000); await jpg('3-cabe');
      const fits = await page.evaluate(async () => { const [a, ...b] = document.querySelectorAll('#fits video'); const late = []; const from = a.currentTime; for (let i = 0; i < 30; i++) { const r = b.find((v) => v.classList.contains('ready')); if (r) late.push(Math.abs(a.currentTime - r.currentTime)); await new Promise((d) => setTimeout(d, 60)); } late.sort((x, y) => x - y); return { src: a.getAttribute('src'), moved: a.currentTime !== from, late: +(late[late.length >> 1] ?? -1).toFixed(3) }; });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const videos = calm ? fits.src === null : fits.moved && fits.late >= 0 && fits.late < 0.12;
      const ok = marked === 2 && docx === 0 && after === (calm ? after : 2) && videos && wide <= 0 && !bad.length;
      say(ok ? 'PASSOU' : 'FALHOU', tag, JSON.stringify({ marked, docx, after, fits, wide, bad }));
    } catch (error) { await jpg('erro').catch(() => {}); say('FALHOU', tag, String(error).slice(0, 400), bad.join(' | ')); }
    await context.close();
  }
  await browser.close();
}
