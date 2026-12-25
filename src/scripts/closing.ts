import { COLORS } from '../scene/world.js';
import { drawPasser } from '../scene/crossing.js';

const strip = document.querySelector<HTMLElement>('[data-closing]');
const canvas = strip?.querySelector('canvas');
if (strip && canvas) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = canvas.getContext('2d')!;
  let request = 0;
  let start = 0;

  const paint = (seconds: number) => {
    const density = Math.min(devicePixelRatio, 2);
    const { width, height } = strip.getBoundingClientRect();
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    }
    g.setTransform(density, 0, 0, density, 0, 0);
    g.clearRect(0, 0, width, height);
    // The promenade again, ending in the dark of the footer.
    g.fillStyle = COLORS.ink;
    for (const [level, swing] of [[0.72, 5], [0.84, 7]]) {
      g.beginPath();
      for (let x = 0; x <= width + 12; x += 12) g.lineTo(x, height * level + swing * Math.sin(x / 46 + level * 20));
      for (let x = width + 12; x >= 0; x -= 12) g.lineTo(x, height * level + 12 + swing * Math.sin(x / 46 + level * 20 + 0.6));
      g.fill();
    }
    g.fillRect(0, height - 6, width, 6);
    const k = height / 330;
    const span = width + 520 * k;
    drawPasser(g, still ? width * 0.7 : ((seconds * 210 * Math.max(k, 0.6)) % span) - 260 * k, height * 0.76, k, seconds, '19 MB');
  };

  const tick = (now: number) => {
    request = requestAnimationFrame(tick);
    start ||= now;
    paint((now - start) / 1000);
  };
  if (still) paint(0.4);
  else new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(request);
    if (entry.isIntersecting) request = requestAnimationFrame(tick);
  }).observe(strip);
}
