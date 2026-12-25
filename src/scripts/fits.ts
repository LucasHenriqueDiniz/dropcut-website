import type { Lang } from '../lib/copy';
import { LENGTHS, describe } from '../lib/fits';

const root = document.querySelector<HTMLElement>('[data-fits]')!;
const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const picture = find('.picture');
const original = find<HTMLVideoElement>('[data-original]');
const results = [...root.querySelectorAll<HTMLVideoElement>('[data-result]')];
let result = results[0];
const poster = find<HTMLImageElement>('[data-after]');
const split = find<HTMLInputElement>('[data-split]');
const length = find<HTMLInputElement>('[data-length]');
const pause = find<HTMLButtonElement>('[data-pause]');
const lang = root.dataset.lang as Lang;

/** The moment of the still pictures, so that the video starts where they stop. */
const STILL = 1.6;
const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches && !connection?.saveData;
let near = false;
let level = '';
let request = 0;

const refused = (error: DOMException) => { if (error.name === 'NotAllowedError') stop(); };

/** Brings a file and calls back when its picture is on the screen. */
function load(video: HTMLVideoElement, source: string, at: () => number, ready = () => {}) {
  const arrived = () => {
    video.onseeked = () => { video.onseeked = null; video.classList.add('ready'); ready(); };
    if (!playing) video.pause();
    video.currentTime = at();
  };
  video.onloadeddata = arrived;
  if (video.getAttribute('src') === source) { if (video.readyState > 1) arrived(); return; }
  video.classList.remove('ready');
  video.preload = 'auto';
  video.src = source;
  // An iPhone only downloads what is playing.
  void video.play().catch(refused);
}

/** The new file loads behind the one on the screen, which leaves only then. */
function change() {
  const source = `/fits/${level}.mp4`;
  const next = results.find((video) => video !== result)!;
  if (result.getAttribute('src') === source) { next.onloadeddata = next.onseeked = null; return; }
  load(next, source, now, () => {
    result.classList.remove('ready');
    result.pause();
    result = next;
  });
}
const now = () => (original.readyState > 1 ? original.currentTime : STILL);

/** Two videos never keep the same pace alone: the second one follows the first. */
function follow() {
  request = requestAnimationFrame(follow);
  const both = [original, result];
  const busy = (video: HTMLVideoElement) => video.readyState < 2 || video.seeking;
  if (both.some(busy)) {
    // The side that is ready waits for the other one.
    for (const video of both) if (!busy(video) && !video.paused) video.pause();
    return;
  }
  if (original.ended || result.ended) { for (const video of both) { video.pause(); video.currentTime = 0; } return; }
  const late = original.currentTime - result.currentTime;
  if (Math.abs(late) > 0.25) { result.currentTime = original.currentTime; return; }
  const pace = Math.abs(late) < 0.02 ? 1 : late > 0 ? 1.15 : 0.85;
  if (result.playbackRate !== pace) result.playbackRate = pace;
  for (const video of both) if (video.paused) void video.play().catch(refused);
}

function stop() {
  playing = false;
  run();
}

function run() {
  cancelAnimationFrame(request);
  pause.classList.toggle('off', !playing);
  pause.setAttribute('aria-label', (playing ? pause.dataset.pause : pause.dataset.play)!);
  const seen = near && !document.hidden;
  if (!seen || !playing) for (const video of [original, result]) video.pause();
  // Paused, the moment stays and only the file changes. Without a first play there are only pictures.
  if (seen && !playing && original.src) change();
  if (!seen || !playing) return;
  // Phones get the small copy of the original: their picture is that small.
  const copy = `/fits/original-${picture.offsetWidth * Math.min(2, devicePixelRatio) > 900 ? 720 : 480}.mp4`;
  if (!original.src) load(original, copy, () => STILL);
  change();
  request = requestAnimationFrame(follow);
}

function update() {
  const size = Number(find<HTMLInputElement>('input[name=size]:checked').value);
  const answer = describe(lang, size, LENGTHS[Number(length.value)]);
  find('[data-size-name]').textContent = `${size} MB`;
  find('[data-length-name]').textContent = answer.length;
  find('[data-words]').textContent = answer.words;
  find('[data-detail]').textContent = answer.detail;
  length.setAttribute('aria-valuetext', answer.length);
  if (answer.level === level) return;
  level = answer.level;
  poster.src = `/fits/${level}.jpg`;
  run();
}

split.addEventListener('input', () => picture.style.setProperty('--cut', `${split.value}%`));
// Dragging goes over many lengths; only the one where it rests is worth a download.
let wait = 0;
length.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(update, 120); find('[data-length-name]').textContent = describe(lang, 20, LENGTHS[Number(length.value)]).length; });
for (const radio of root.querySelectorAll('input[name=size]')) radio.addEventListener('change', update);
pause.addEventListener('click', () => { playing = !playing; run(); });
document.addEventListener('visibilitychange', run);
new IntersectionObserver(([entry]) => { near = entry.isIntersecting; run(); }).observe(picture);
// Browsers restore the sliders when someone comes back to the page.
picture.style.setProperty('--cut', `${split.value}%`);
update();
