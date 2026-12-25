import { COLORS as C, GROUND, clamp, drawWorld, lerp, smooth } from './world.js';
import { bird, confetti, crab, drawCapybara } from './capybara.js';

/** Length of the film, and the part of it worth keeping. */
export const CLIP_SECONDS = 69;
export const GOOD_PART = [27.5, 39.5];

const SPEED = 520;
const LIP = 31; // when the skater leaves the ramp
const LAND = 34.4;

/** Distance covered at `t`. Time slows down in the air, as in any good replay. */
function distance(t) {
  const slow = 0.42;
  const air = clamp(t - LIP, 0, LAND - LIP);
  return (t - air + air * slow) * SPEED;
}

function ramp(g, x) {
  g.fillStyle = '#6d28d9';
  g.beginPath();
  g.moveTo(x - 330, GROUND + 34);
  g.quadraticCurveTo(x - 90, GROUND + 26, x, GROUND - 120);
  g.lineTo(x + 26, GROUND - 120);
  g.lineTo(x + 26, GROUND + 34);
  g.fill();
  g.fillStyle = C.violet;
  g.beginPath();
  g.moveTo(x - 330, GROUND + 34);
  g.quadraticCurveTo(x - 90, GROUND + 26, x, GROUND - 120);
  g.lineTo(x, GROUND - 98);
  g.quadraticCurveTo(x - 84, GROUND + 44, x - 290, GROUND + 34);
  g.fill();
  g.fillStyle = C.sunny;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.roundRect(x + 4, GROUND - 100 + i * 42, 14, 24, 5);
    g.fill();
  }
}

function coolers(g, x) {
  const colors = [C.tomato, C.mint, C.sunny, C.tomato, C.mint];
  colors.forEach((color, i) => {
    const bx = x + i * 104;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(bx, GROUND - 48, 92, 76, 12);
    g.fill();
    g.fillStyle = C.pave;
    g.beginPath();
    g.roundRect(bx - 4, GROUND - 62, 100, 24, 10);
    g.fill();
    g.fillStyle = 'rgb(42 26 62 / .18)';
    g.beginPath();
    g.roundRect(bx, GROUND + 8, 92, 20, 10);
    g.fill();
  });
}

/** Draws one frame of the film on a canvas of `width` by `height` pixels. */
export function drawClip(g, width, height, t) {
  const scale = height / 900;
  const W = width / scale;
  g.save();
  g.scale(scale, scale);
  g.lineJoin = 'round';

  const x = distance(t);
  drawWorld(g, W, x, t);

  const hero = W * 0.36;
  const at = (moment) => hero + distance(moment) - x;

  const u = clamp((t - LIP) / (LAND - LIP));
  const flying = t > LIP && t < LAND;
  const climb = smooth((t - (LIP - 0.42)) / 0.42) * 120;
  const height0 = flying ? 120 * (1 - u) + 360 * 4 * u * (1 - u) : t <= LIP && t > LIP - 0.42 ? climb : 0;
  const rot = flying ? -Math.PI * 2 * smooth((u - 0.08) / 0.8) - 0.34 * (1 - u) : t <= LIP && t > LIP - 0.42 ? -0.42 * smooth((t - LIP + 0.42) / 0.42) : 0;
  const impact = Math.exp(-Math.max(0, t - LAND) * 5) * (t >= LAND ? 1 : 0);
  const ready = smooth((t - 29.6) / 0.7) * (1 - smooth((t - LIP + 0.1) / 0.2));

  if (Math.abs(t - LIP) < 6) {
    ramp(g, at(LIP) + 70);
    coolers(g, at(LIP) + 200);
  }
  for (const [i, moment] of [35.0, 35.35, 35.7].entries()) {
    const cx = at(moment);
    if (cx > -120 && cx < W + 120) crab(g, cx, GROUND - 28, 0.95, t + i * 0.2, t > LAND - 0.1 ? '10' : '');
  }

  // Shadow under the wheels.
  g.fillStyle = `rgb(42 26 62 / ${lerp(0.3, 0.1, clamp(height0 / 360))})`;
  g.beginPath();
  g.ellipse(hero, GROUND + 28, 128 * (1 - clamp(height0 / 900)), 11, 0, 0, Math.PI * 2);
  g.fill();

  const birdAway = t > LIP - 0.5 && t < 37.5;
  drawCapybara(g, {
    x: hero,
    y: GROUND + 14 - height0,
    scale: 1.12,
    t,
    rot,
    crouch: Math.max(ready, impact),
    joy: t > LIP + 0.2 && t < 40 ? 1 : 0,
    withBird: !birdAway,
    wheels: flying ? 0.5 : 1,
  });
  if (birdAway) {
    const out = smooth((t - LIP + 0.5) / 1.1) * (1 - smooth((t - 36.3) / 1.2));
    g.save();
    g.translate(hero - 46 - 150 * out, GROUND - 182 - 250 * out + Math.sin(t * 6) * 10 * out);
    g.scale(1.12, 1.12);
    bird(g, 0, 0, t, 1);
    g.restore();
  }
  confetti(g, hero + 60, GROUND - 60, t - LAND, 3);
  confetti(g, hero + 420, GROUND - 40, t - LAND - 0.35, 8);
  g.restore();
}
