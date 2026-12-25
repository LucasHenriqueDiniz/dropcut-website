import { crab } from '../scene/capybara.js';

const hero = document.querySelector<HTMLElement>('[data-press]')!;
const video = hero.querySelector('video')!;
const button = hero.parentElement!.querySelector<HTMLButtonElement>('.motion')!;
const block = hero.querySelector<HTMLElement>('.block')!;
const crew = hero.querySelector('canvas')!.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let visible = true;
let paused = false;
let request = 0;

function paint(now: number) {
  const t = now / 1000;
  const loop = block.getAnimations()[0]?.currentTime;
  const moment = typeof loop === 'number' ? (loop / 1000) % 12 : 0;
  // It jumps when the small file goes through the gate.
  const jump = moment > 8 && moment < 9.8 ? Math.abs(Math.sin((moment - 8) * 3.5 * Math.PI)) * 34 : 0;
  crew.clearRect(0, 0, 260, 320);
  crew.save();
  crew.scale(1.5, 1.5);
  crab(crew, 86, 198 - jump, 0.72, t, moment > 8 && moment < 10.6 ? '10' : '');
  crew.restore();
}

function tick(now: number) {
  request = requestAnimationFrame(tick);
  paint(now);
}

function update() {
  const run = visible && !paused && !document.hidden;
  hero.classList.toggle('off', !run);
  button.classList.toggle('off', paused);
  cancelAnimationFrame(request);
  if (run) {
    request = requestAnimationFrame(tick);
    if (!video.ended) void video.play().catch(() => {});
  } else video.pause();
}

if (still) paint(400);
else {
  block.addEventListener('animationiteration', (event) => {
    if (event.target !== block) return;
    video.currentTime = 0;
    void video.play().catch(() => {});
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
  document.addEventListener('visibilitychange', update);
  button.addEventListener('click', () => {
    paused = !paused;
    button.setAttribute('aria-label', (paused ? button.dataset.play : button.dataset.pause)!);
    update();
  });
  const moment = new URLSearchParams(location.search).get('t');
  if (moment) {
    paused = true;
    for (const animation of hero.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = Number(moment) * 1000; }
    video.currentTime = Number(moment);
    paint(Number(moment) * 1000);
  }
  update();
}
