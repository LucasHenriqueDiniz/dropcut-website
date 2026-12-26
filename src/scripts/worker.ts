// The capybara of the guides: it pulls the lever every few seconds, and whatever
// stands on the belt feels it. `--pull` and `--thump` go from 0 to 1 for the CSS.
import { WORKER, drawWorker } from '../scene/worker.js';

const scene = document.querySelector<HTMLElement>('[data-factory]')!;
const canvas = scene.querySelector<HTMLCanvasElement>('[data-worker]')!;
const button = scene.parentElement!.querySelector<HTMLButtonElement>('.motion')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const g = canvas.getContext('2d')!;
const ROUND = 5.2;
const ramp = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

let time = 0.6;
let last = 0;
let visible = true;
let paused = false;
let request = 0;

function draw() {
  const t = time % ROUND;
  const pull = ramp(t, 1.4, 1.75) - ramp(t, 2.7, 3.1);
  const down = ramp(t, 1.65, 1.85) - ramp(t, 2.6, 3);
  const thump = Math.sin(Math.PI * ramp(t, 1.8, 2.15));
  const joy = Math.max(0, ramp(t, 2.9, 3.2) - ramp(t, 4.3, 4.6));
  scene.style.setProperty('--down', down.toFixed(3));
  scene.style.setProperty('--thump', thump.toFixed(3));
  // How far the pressed film has gone along the belt, and the next one has come.
  scene.style.setProperty('--away', ramp(t, 3.1, 4.5).toFixed(3));
  scene.style.setProperty('--come', (1 - ramp(t, 0.1, 1.2)).toFixed(3));
  scene.classList.toggle('pressed', t > 1.82);
  const scale = canvas.width / WORKER.width;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, -WORKER.left * scale, -WORKER.top * scale);
  drawWorker(g, { t: time, pull, joy, look: joy ? 0 : -0.4 });
}

function frame(now: number) {
  time += Math.min(0.05, (now - last) / 1000);
  last = now;
  draw();
  request = requestAnimationFrame(frame);
}

function update() {
  const run = visible && !document.hidden && !still && !paused;
  if (run && !request) { last = performance.now(); request = requestAnimationFrame(frame); }
  if (!run && request) { cancelAnimationFrame(request); request = 0; }
}

button.addEventListener('click', () => {
  paused = !paused;
  scene.classList.toggle('off', paused);
  button.classList.toggle('off', paused);
  button.setAttribute('aria-label', (paused ? button.dataset.play : button.dataset.pause)!);
  update();
});
if (still) time = 2.2;
draw();
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(scene);
document.addEventListener('visibilitychange', update);
