import { CROSSING_SECONDS, drawBeach, drawCrossing, drawCrossingStill, phaseOf } from '../scene/crossing.js';

const hero = document.querySelector<HTMLElement>('[data-crossing]')!;
const [beach, actors] = hero.querySelectorAll('canvas');
const video = hero.querySelector('video')!;
const tunnel = hero.querySelector<HTMLElement>('.tunnel')!;
const notice = hero.querySelector<HTMLElement>('.fine')!;
const button = hero.parentElement!.querySelector<HTMLButtonElement>('.motion')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels = ['409 MB', '19 MB'];

let width = 0;
let height = 0;
let ground = 0;
let gate = { left: 0, right: 0 };
let actor = 1;

function measure() {
  const box = hero.getBoundingClientRect();
  const strip = tunnel.getBoundingClientRect();
  [width, height] = [box.width, box.height];
  ground = strip.bottom - box.top - 4;
  gate = { left: strip.left - box.left, right: strip.right - box.left };
  actor = strip.height / 292;
  // The cargo passes under the notice about Windows: on a low window it gets smaller.
  if (width > 960) actor = Math.min(actor, Math.max(0.2, (ground - (notice.getBoundingClientRect().bottom - box.top) - 16) / 268));
  const density = Math.min(devicePixelRatio, 2);
  for (const canvas of [beach, actors]) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.getContext('2d')!.setTransform(density, 0, 0, density, 0, 0);
  }
}

const paintBeach = (t: number) => drawBeach(beach.getContext('2d')!, width, height, ground, t, width < 961);

function paintActors(t: number) {
  const g = actors.getContext('2d')!;
  g.clearRect(0, 0, width, height);
  if (still) drawCrossingStill(g, width, ground, gate, actor, labels);
  else drawCrossing(g, width, ground, gate, actor, t, labels);
}

let clock = 0;
let last = 0;
let frame = 0;
let request = 0;
let visible = true;
let paused = false;

function tick(now: number) {
  request = requestAnimationFrame(tick);
  const step = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += step;
  if (clock >= CROSSING_SECONDS) {
    clock = 0;
    video.currentTime = 0;
    void video.play().catch(() => {});
  }
  // The sea is slow: painting it five times less often looks the same.
  if (frame++ % 5 === 0) paintBeach(now / 1000);
  paintActors(clock);
  hero.dataset.phase = phaseOf(clock);
}

function update() {
  const run = visible && !paused && !document.hidden;
  if (run === Boolean(request)) return;
  if (run) {
    last = performance.now();
    request = requestAnimationFrame(tick);
    if (!video.ended) void video.play().catch(() => {});
  } else {
    cancelAnimationFrame(request);
    request = 0;
    video.pause();
  }
}

const repaint = () => { measure(); paintBeach(1); paintActors(clock); };
// Before the first frame: it can come sooner than the first size does.
repaint();
new ResizeObserver(repaint).observe(hero);
void document.fonts.ready.then(repaint);

if (still) {
  hero.dataset.phase = 'still';
} else {
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
  document.addEventListener('visibilitychange', update);
  button.addEventListener('click', () => {
    paused = !paused;
    button.classList.toggle('off', paused);
    button.setAttribute('aria-label', (paused ? button.dataset.play : button.dataset.pause)!);
    update();
  });
  // Lets a camera ask for one exact moment of the scene.
  const moment = new URLSearchParams(location.search).get('t');
  if (moment) { clock = Number(moment); paused = true; repaint(); hero.dataset.phase = phaseOf(clock); video.currentTime = clock; }
  update();
}
