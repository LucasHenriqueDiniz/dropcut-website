// One recording, three chapters. The steps follow the video, and pressing a
// step moves the video to it.
const root = document.querySelector<HTMLElement>('[data-how]')!;
const video = root.querySelector('video')!;
const steps = [...root.querySelectorAll<HTMLButtonElement>('button[data-from]')].map((button) => ({
  button,
  from: Number(button.dataset.from),
  until: Number(button.dataset.until),
}));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = false;

function follow() {
  const now = video.currentTime;
  for (const { button, from, until } of steps) {
    const active = now >= from && now < until;
    if (active && button.getAttribute('aria-pressed') !== 'true') {
      for (const name of ['--s', '--fx', '--fy']) video.style.setProperty(name, button.style.getPropertyValue(name));
    }
    button.setAttribute('aria-pressed', String(active));
    button.style.setProperty('--done', String(active ? Math.min(1, (now - from) / (until - from)) : 0));
  }
}

function tick() {
  if (!visible || video.paused) return;
  follow();
  requestAnimationFrame(tick);
}

for (const { button, from } of steps) {
  button.addEventListener('click', () => {
    video.currentTime = from + 0.01;
    if (still) video.addEventListener('seeked', follow, { once: true });
    else void video.play().catch(() => {});
  });
}

video.addEventListener('play', tick);
video.addEventListener('seeked', follow);
video.addEventListener('ended', () => {
  setTimeout(() => {
    if (!visible) return;
    video.currentTime = 0;
    void video.play().catch(() => {});
  }, 900);
});

if (!still) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) void video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.35 }).observe(video);
}
