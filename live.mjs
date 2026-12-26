// live.mjs <engine> <address> <version> <bytes> <sha256>: the site on the air, in one browser engine, both languages, phone and PC.
import fs from 'node:fs';
import * as pw from 'playwright';
const [engine, base, version, bytes, sha] = process.argv.slice(2); fs.mkdirSync('out', { recursive: true });
let failed = 0; const say = (ok, tag, name, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${tag}  ${name}${detail === '' ? '' : `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };
const browser = await pw[engine].launch();
const run = async ([lang, url, name, width, height, reducedMotion]) => {
  const phone = name === 'cel', calm = reducedMotion === 'reduce', tag = `${engine}-${lang}-${name}${calm ? '-parado' : ''}`;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, hasTouch: phone, ...(phone && engine !== 'firefox' ? { isMobile: true } : {}) }); const page = await context.newPage(); page.setDefaultTimeout(25_000);
  const bad = []; page.on('pageerror', (e) => bad.push(String(e))); page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|api\.github\.com/.test(m.text()) && bad.push(m.text())); page.on('response', (r) => { if (r.status() >= 400 && !r.url().startsWith('https://api.github.com/')) bad.push(`${r.status()} ${r.url()}`); });
  const jpg = (n) => page.screenshot({ path: `out/${tag}-${n}.jpg`, type: 'jpeg', quality: 85 });
  try {
    await page.goto(base + url, { waitUntil: 'load' }); await page.waitForTimeout(1200); await jpg('0-topo');
    const told = await page.evaluate(() => ({ lang: document.documentElement.lang, versions: [...document.querySelectorAll('[data-version]')].map((n) => n.textContent), sizes: [...document.querySelectorAll('[data-size]')].map((n) => n.textContent), sha: document.querySelector('[data-sha]')?.textContent, main: document.querySelector('[data-size-of="20"]')?.textContent.trim(), media: [...document.querySelectorAll('img, video, source')].map((n) => n.getAttribute('src') || n.getAttribute('poster') || '').filter((s) => /-(pt|en)\./.test(s)), links: [...document.querySelectorAll('a[href]')].map((a) => a.href), share: document.querySelector('meta[property="og:image"]')?.content, old: /Comprimir com o DropCut|Compress with DropCut/.test(document.body.innerText) }));
    say(told.lang.startsWith(lang), tag, 'language', told.lang);
    say(told.versions.length > 0 && told.versions.every((v) => v === version) && told.sizes.every((s) => Number(s) === Math.round(bytes / 1048576)) && told.sha === sha, tag, 'version, size and sha', `${told.versions} ${told.sizes} ${told.sha?.slice(0, 12)}`);
    say(told.main === (lang === 'pt' ? 'Comprimir para o Discord (20 MB)' : 'Compress for Discord (20 MB)') && !told.old, tag, 'the menu of 0.3.0', told.main);
    say(told.media.length >= 3 && told.media.every((s) => s.includes(`-${lang}.`)), tag, 'every picture and film in the language', told.media.map((s) => s.split('/').pop()));
    if (engine === 'chromium' && name === 'pc' && !calm) {
      for (const link of [...new Set(told.links.filter((l) => l.startsWith('http') && !l.includes('#')))]) { const r = await context.request.get(link, { headers: link.endsWith('.exe') ? { range: 'bytes=0-99' } : {} }).catch((e) => ({ status: () => String(e).slice(0, 80), url: () => '', headers: () => ({}) })); say([200, 206].includes(r.status()), tag, `link ${link.replace(/^https:\/\//, '')}`, `${r.status()} ${link.endsWith('.exe') ? `${r.headers()['content-range']}` : ''}`); if (link.endsWith('.exe')) say(r.headers()['content-range']?.endsWith(`/${bytes}`), tag, 'the download is the new installer', r.headers()['content-range']); }
      const share = await context.request.get(told.share); say(share.status() === 200 && told.share.includes(`-${lang}`), tag, 'share image', `${told.share} ${share.headers()['content-type']}`); fs.writeFileSync(`out/share-${lang}.jpg`, await share.body());
    }
    const file = page.locator('[data-file="capybara"]'); await file.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(250); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const others = page.locator('[data-others]'); await (phone ? others.tap() : others.hover()); await page.waitForTimeout(400); await jpg('1-menu');
    const ten = page.locator('[data-size-of="10"]'); await (phone ? ten.tap() : ten.click());
    await page.waitForFunction(() => document.querySelectorAll('.chat .card').length >= 1, null, { timeout: 60_000 }); await page.waitForTimeout(calm ? 200 : 2500); await jpg('2-chat'); say(true, tag, 'the factory sends the video to the chat');
    for (const [part, shot] of [['#menu', '3-onde'], ['#extras', '4-programa']]) {
      await page.locator(`${part} video[data-recording]`).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
      const film = await page.evaluate(async (s) => { const v = document.querySelector(`${s} video[data-recording]`), from = v.currentTime; await new Promise((r) => setTimeout(r, 1200)); return { moved: v.currentTime !== from, paused: v.paused, poster: v.poster.split('/').pop(), src: (v.currentSrc || v.src).split('/').pop() }; }, part);
      say(calm ? film.paused : film.moved, tag, `film of ${part}`, film); await page.locator(part).screenshot({ path: `out/${tag}-${shot}.jpg`, type: 'jpeg', quality: 85 });
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src));
    say(wide <= 0 && !broken.length && !bad.length, tag, 'fits the screen, nothing broken, clean console', { wide, broken, bad });
  } catch (error) { await jpg('erro').catch(() => {}); say(false, tag, 'stopped', `${String(error).slice(0, 300)} ${bad.join(' | ')}`); }
  await context.close();
};
const all = []; for (const [lang, url] of [['pt', '/'], ['en', '/en/']]) { all.push([lang, url, 'cel', 390, 780, 'no-preference'], [lang, url, 'pc', 1366, 768, 'no-preference']); } all.push(['pt', '/', 'pc', 1366, 768, 'reduce']);
for (const one of all) await run(one);
await browser.close(); console.log(failed ? `${failed} FAILED` : 'ALL PASSED'); process.exit(failed ? 1 : 0);
