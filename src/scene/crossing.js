import { COLORS as C, GROUND, clamp, drawWorld, lerp } from './world.js';
import { bird, confetti, drawCapybara } from './capybara.js';

/** One crossing: a huge video goes in on one side, a small one comes out. */
export const CROSSING_SECONDS = 12;
const IN = 4.4;
const OUT = 7;
export const SENT = 8.7;

const DUSK = {
  sky: [[0, '#3a1147'], [0.34, '#7a1b57'], [0.62, '#e2456a'], [0.8, '#ff7a48'], [1, '#ffc062']],
  slope: 0.86,
  sun: [0.79, 430],
  cloud: '#b8386a',
  clouds: 0.4,
  clear: 0.5,
  cableCar: false,
};
/** On a phone the words come first and the horizon is right under them. */
const DUSK_PHONE = { ...DUSK, slope: 0.2, sun: [0.5, 520], halo: 0.55, clear: 0.86 };

export const phaseOf = (t) => (t < IN ? 'in' : t < OUT ? 'work' : t < SENT ? 'out' : 'sent');

/** The beach behind everything. `ground` is where the wheels touch, in pixels. */
export function drawBeach(g, width, height, ground, t, portrait) {
  const s = ground / (GROUND + 14);
  g.save();
  g.scale(s, s);
  drawWorld(g, width / s, portrait ? 1330 : 1500, t, portrait ? DUSK_PHONE : DUSK);
  const bottom = 900 * s;
  g.restore();
  if (bottom < height) {
    g.fillStyle = C.ink;
    g.fillRect(0, bottom - 1, width, height - bottom + 1);
  }
}

/** A video, drawn as a block of film. The same shape at any size. */
export function film(g, w, h, label, t) {
  const r = Math.min(w, h) * 0.14;
  g.fillStyle = C.ink;
  g.beginPath(); g.roundRect(-w / 2, -h, w, h, r); g.fill();
  const band = h * 0.15;
  g.fillStyle = C.pave;
  const holes = Math.max(4, Math.round(w / (band * 1.5)));
  for (let i = 0; i < holes; i++) {
    const hx = -w / 2 + (w / holes) * (i + 0.5);
    for (const hy of [-h + band * 0.28, -band * 0.72]) {
      g.beginPath(); g.roundRect(hx - band * 0.22, hy, band * 0.44, band * 0.44, band * 0.1); g.fill();
    }
  }
  g.save();
  g.beginPath(); g.roundRect(-w / 2 + band * 0.5, -h + band, w - band, h - band * 2, r * 0.4); g.clip();
  g.fillStyle = C.sunny; g.fillRect(-w / 2, -h, w, h);
  g.fillStyle = C.tomato;
  g.beginPath(); g.arc(w * 0.22, -h * 0.34, h * (0.36 + 0.012 * Math.sin(t * 3)), 0, Math.PI * 2); g.fill();
  g.fillStyle = C.sea; g.fillRect(-w / 2, -h * 0.34, w, h);
  g.restore();
  if (label) {
    g.fillStyle = C.pave;
    g.strokeStyle = C.ink;
    g.lineWidth = h * 0.07;
    g.lineJoin = 'round';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.31}px "Bricolage Grotesque Variable", sans-serif`;
    g.strokeText(label, 0, -h * 0.5, w * 0.86);
    g.fillText(label, 0, -h * 0.5, w * 0.86);
  }
}

function wheel(g, x, y, r, turn) {
  g.fillStyle = C.ink;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = C.sunny;
  g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = r * 0.22;
  g.beginPath(); g.moveTo(x - Math.cos(turn) * r * 0.5, y - Math.sin(turn) * r * 0.5); g.lineTo(x + Math.cos(turn) * r * 0.5, y + Math.sin(turn) * r * 0.5); g.stroke();
}

function haul(g, x, y, k, t, big, effort) {
  const jolt = Math.abs(Math.sin(t * 9)) * 5 * effort;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = 'rgb(42 26 62 / .28)';
  g.beginPath(); g.ellipse(-330, 14, 190, 10, 0, 0, Math.PI * 2); g.ellipse(0, 14, 124, 10, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = C.pave; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-84, -104); g.quadraticCurveTo(-140, -70 + jolt, -196, -72); g.stroke();
  g.fillStyle = C.tomato;
  g.beginPath(); g.roundRect(-512, -44, 326, 24, 12); g.fill();
  wheel(g, -462, -8, 24, t * 5); wheel(g, -236, -8, 24, t * 5);
  g.save();
  g.translate(-350, -44 - jolt * 0.5);
  g.rotate(Math.sin(t * 9) * 0.014 * effort);
  film(g, 310, 214, big, t);
  g.restore();
  g.restore();
  drawCapybara(g, { x, y, scale: k * 1.08, t, crouch: 0.5 + 0.22 * Math.sin(t * 9), rot: 0.05, wheels: 0.5 });
}

function leave(g, x, y, k, t, small, hop) {
  g.fillStyle = 'rgb(42 26 62 / .28)';
  g.beginPath(); g.ellipse(x, y + 14 * k, 124 * k * (1 - hop * 0.4), 10 * k, 0, 0, Math.PI * 2); g.fill();
  const top = y - hop * 74 * k;
  g.save();
  g.translate(x - 44 * k, top - 182 * k);
  g.scale(k, k);
  film(g, 158, 108, small, t);
  g.restore();
  drawCapybara(g, { x, y: top, scale: k * 1.08, t, joy: 1, rot: -0.12 * hop, withBird: false, wheels: 1 });
  g.save();
  g.translate(x + (92 + 46 * hop) * k, top - (236 + 46 * hop) * k + Math.sin(t * 7) * 6 * k);
  g.scale(k, k);
  bird(g, 0, 0, t, 1);
  g.restore();
}

/** Capybara and cargo at `t`. `tunnel` is the strip of the page that hides them. */
export function drawCrossing(g, width, ground, tunnel, k, t, labels) {
  g.save();
  g.beginPath(); g.rect(0, 0, width, ground + 40 * k); g.clip();
  const middle = (tunnel.left + tunnel.right) / 2;
  if (t < OUT - 0.2) {
    const u = clamp(t / IN);
    // Three pulls and a rest: something heavy never moves at a steady pace.
    const tug = u + Math.sin(u * Math.PI * 6) * 0.018;
    haul(g, lerp(-150 * k, middle + 480 * k, tug), ground, k, t, labels[0], 1);
  } else {
    const u = clamp((t - OUT + 0.2) / 3.9);
    const x = lerp(middle, width + 420 * k, u * u * 0.4 + u * 0.6);
    const jump = clamp((x - tunnel.right - 90 * k) / (330 * k));
    leave(g, x, ground, k, t, labels[1], Math.sin(jump * Math.PI));
    g.save();
    g.translate(tunnel.right + 40 * k, ground - 40 * k);
    g.scale(k * 1.3, k * 1.3);
    confetti(g, 0, 0, t - OUT - 0.55, 5);
    g.restore();
  }
  g.restore();
}

/** For people who asked for less motion: before and after in the same picture. */
export function drawCrossingStill(g, width, ground, tunnel, k, labels) {
  haul(g, Math.max(tunnel.left - 30 * k, 200 * k), ground, k, 0.35, labels[0], 0);
  leave(g, Math.min(tunnel.right + 170 * k, width - 100 * k), ground, k, 0.4, labels[1], 0);
}

/** The small video on its way, for the end of the page. */
export const drawPasser = (g, x, y, k, t, label) => leave(g, x, y, k, t, label, Math.max(0, Math.sin(t * 1.3)) ** 6 * 0.7);
