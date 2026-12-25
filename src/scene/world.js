// The film used everywhere on this site: in the hero, as the video inside the
// app and in the before/after. It is drawn here, so nothing in it belongs to
// anyone else. Units: the scene is always 900 tall and `W` wide.

const TAU = Math.PI * 2;
export const HORIZON = 560;
export const GROUND = 800;

export const COLORS = {
  skyTop: '#e23f6b',
  skyMid: '#ff7448',
  skyLow: '#ffc062',
  sun: '#fff4cb',
  cloud: '#ff9a68',
  hillFar: '#c0425f',
  hillNear: '#86305c',
  hillRim: '#a63b5f',
  sea: '#17858c',
  seaDeep: '#0f6274',
  glint: '#ffdc93',
  sand: '#f8cf95',
  sandDark: '#eab274',
  pave: '#fff2d9',
  ink: '#2a1a3e',
  leaf: '#1f6b57',
  leafLight: '#2f8f6c',
  trunk: '#7a4330',
  violet: '#8b3df5',
  tomato: '#f2432f',
  sunny: '#ffc928',
  mint: '#4fd1a5',
};

const C = COLORS;
const mod = (a, n) => ((a % n) + n) % n;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };

function fill(g, color, draw) {
  g.fillStyle = color;
  g.beginPath();
  draw(g);
  g.fill();
}

function rounded(g, x, y, w, h, r) {
  g.roundRect(x, y, w, h, r);
}

/** How the evening looks: the film uses the default, the page has its own. */
const EVENING = {
  sky: [[0, C.skyTop], [0.55, C.skyMid], [1, C.skyLow]],
  slope: 0,
  sun: [0.6, 470],
  cloud: C.cloud,
  clouds: 1,
  // Palms, umbrellas and clouds only stand to the right of this, from 0 to 1.
  clear: -Infinity,
  halo: 1,
  cableCar: true,
};

function sky(g, W, t, mood) {
  const grad = g.createLinearGradient(0, 0, W * mood.slope, HORIZON);
  for (const [stop, color] of mood.sky) grad.addColorStop(stop, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, HORIZON + 2);

  const sx = W * mood.sun[0];
  const sy = mood.sun[1];
  for (const [radius, alpha] of [[430, 0.1], [310, 0.14], [215, 0.2]]) {
    g.globalAlpha = alpha + 0.02 * Math.sin(t * 0.7 + radius);
    fill(g, C.sun, () => g.arc(sx, sy, radius * mood.halo, 0, TAU));
  }
  g.globalAlpha = 1;
  fill(g, C.sun, () => g.arc(sx, sy, 140, 0, TAU));
}

function cloud(g, x, y, s, color) {
  fill(g, color, () => {
    rounded(g, x, y, 260 * s, 44 * s, 22 * s);
    rounded(g, x + 50 * s, y - 34 * s, 130 * s, 60 * s, 30 * s);
    rounded(g, x + 130 * s, y + 24 * s, 190 * s, 36 * s, 18 * s);
  });
}

function clouds(g, W, x, mood) {
  const span = 2400;
  for (const [cx, cy, s, depth] of [[120, 130, 1.1, 0.03], [900, 220, 0.8, 0.02], [1500, 90, 1.25, 0.03], [2050, 260, 0.7, 0.02]]) {
    const px = mod(cx - x * depth, span) - 380;
    if (px < W + 40 && px >= W * mood.clear) cloud(g, px, cy, s, mood.cloud);
  }
}

/** Domes standing in the sea, like the ones at the mouth of the bay in Rio. */
function dome(g, x, w, h) {
  g.moveTo(x, HORIZON + 4);
  g.bezierCurveTo(x + w * 0.08, HORIZON - h * 0.75, x + w * 0.24, HORIZON - h, x + w * 0.46, HORIZON - h);
  g.bezierCurveTo(x + w * 0.72, HORIZON - h, x + w * 0.8, HORIZON - h * 0.45, x + w, HORIZON + 4);
}

function hills(g, W, x, t, mood) {
  const far = 2300;
  const fx = mod(x * 0.045, far);
  for (let k = -1; k <= Math.ceil(W / far) + 1; k++) {
    const o = k * far - fx;
    fill(g, C.hillFar, () => {
      dome(g, o + 180, 300, 300);
      dome(g, o + 20, 330, 120);
      dome(g, o + 420, 380, 150);
      dome(g, o + 1200, 520, 130);
      dome(g, o + 1500, 360, 210);
      dome(g, o + 1760, 460, 110);
    });
    if (!mood.cableCar) continue;
    // Cable car between the two tops.
    const ax = o + 318; const ay = HORIZON - 298;
    const bx = o + 1665; const by = HORIZON - 208;
    g.strokeStyle = C.hillNear;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(ax, ay);
    g.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 70, bx, by);
    g.stroke();
    const u = 0.5 - 0.5 * Math.cos(t * 0.13);
    const mx = (ax + bx) / 2; const my = Math.max(ay, by) + 70;
    const cx = (1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u * u * bx;
    const cy = (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u * u * by;
    fill(g, C.sunny, () => rounded(g, cx - 17, cy + 8, 34, 22, 7));
    fill(g, C.ink, () => rounded(g, cx - 12, cy + 12, 24, 8, 3));
  }

  const near = 1900;
  const nx = mod(x * 0.1, near);
  for (let k = -1; k <= Math.ceil(W / near) + 1; k++) {
    const o = k * near - nx;
    fill(g, C.hillNear, () => {
      dome(g, o, 700, 96);
      dome(g, o + 560, 520, 62);
      dome(g, o + 960, 640, 118);
      dome(g, o + 1420, 560, 70);
    });
    // Windows lit at the foot of the hills.
    g.fillStyle = C.glint;
    for (let i = 0; i < 34; i++) {
      const wx = o + 90 + ((i * 197) % 1700);
      const wy = HORIZON - 12 - ((i * 37) % 26);
      g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.3 + i * 2.1);
      g.fillRect(wx, wy, 7, 7);
    }
    g.globalAlpha = 1;
  }
}

function sea(g, W, x, t, mood) {
  g.fillStyle = C.sea;
  g.fillRect(0, HORIZON, W, 110);
  g.fillStyle = C.seaDeep;
  g.fillRect(0, HORIZON, W, 16);

  const sx = W * 0.6;
  g.fillStyle = C.glint;
  for (let i = 0; i < 9; i++) {
    const y = HORIZON + 9 + i * 10.5;
    const w = 210 - i * 12 + 46 * Math.sin(t * 1.4 + i * 1.7);
    const off = 24 * Math.sin(t * 0.9 + i * 2.3);
    g.beginPath();
    rounded(g, sx - w / 2 + off, y, Math.max(20, w), 5, 3);
    g.fill();
  }
  g.fillStyle = 'rgb(255 255 255 / .35)';
  for (let i = 0; i < 22; i++) {
    const px = mod(i * 173 - x * (0.14 + (i % 4) * 0.03), W + 200) - 100;
    const y = HORIZON + 22 + ((i * 29) % 74);
    g.beginPath();
    rounded(g, px, y, 34 + (i % 3) * 16, 4, 2);
    g.fill();
  }
  // Little sailing boat.
  const bx = Math.max(mod(700 - x * 0.12, W + 500) - 200, W * mood.clear + 90);
  const by = HORIZON + 30 + 3 * Math.sin(t * 1.6);
  fill(g, C.pave, () => { g.moveTo(bx, by - 84); g.lineTo(bx + 46, by - 12); g.lineTo(bx, by - 12); });
  fill(g, C.tomato, () => { g.moveTo(bx - 6, by - 66); g.lineTo(bx - 36, by - 12); g.lineTo(bx - 6, by - 12); });
  fill(g, C.ink, () => { g.moveTo(bx - 46, by - 6); g.lineTo(bx + 54, by - 6); g.lineTo(bx + 36, by + 12); g.lineTo(bx - 30, by + 12); });

  // Foam on the sand.
  fill(g, C.pave, () => {
    g.moveTo(0, HORIZON + 104);
    for (let px = 0; px <= W + 40; px += 40) g.lineTo(px, HORIZON + 104 + 6 * Math.sin((px + x * 0.32) / 90 + t * 0.9));
    g.lineTo(W + 40, HORIZON + 130);
    g.lineTo(0, HORIZON + 130);
  });
}

function umbrella(g, x, y, s, a, b) {
  g.strokeStyle = C.ink;
  g.lineWidth = 6 * s;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x - 10 * s, y - 118 * s);
  g.stroke();
  g.save();
  g.translate(x - 10 * s, y - 104 * s);
  g.rotate(-0.09);
  g.beginPath();
  g.arc(0, 0, 82 * s, Math.PI, TAU);
  g.closePath();
  g.clip();
  g.fillStyle = a;
  g.fillRect(-90 * s, -90 * s, 180 * s, 90 * s);
  g.fillStyle = b;
  for (const k of [-58, 0, 58]) {
    g.beginPath();
    g.ellipse(k * s, 0, 15 * s, 84 * s, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

function palm(g, x, y, s, t, seed) {
  const sway = Math.sin(t * 0.9 + seed) * 7 * s;
  const tx = x + 54 * s + sway;
  const ty = y - 400 * s;
  fill(g, C.trunk, () => {
    g.moveTo(x - 17 * s, y);
    g.quadraticCurveTo(x - 14 * s, y - 220 * s, tx - 9 * s, ty);
    g.lineTo(tx + 9 * s, ty);
    g.quadraticCurveTo(x + 14 * s, y - 210 * s, x + 19 * s, y);
  });
  g.strokeStyle = 'rgb(42 26 62 / .22)';
  g.lineWidth = 4 * s;
  for (let i = 1; i < 9; i++) {
    const u = i / 9.5;
    const cx = lerp(lerp(x, x - 2 * s, u), lerp(x - 2 * s, tx, u), u);
    const cy = lerp(y, ty, u);
    g.beginPath();
    g.moveTo(cx - 12 * s, cy);
    g.quadraticCurveTo(cx, cy + 7 * s, cx + 12 * s, cy);
    g.stroke();
  }
  const fronds = [[-3.0, 190], [-2.55, 200], [-2.0, 170], [-1.2, 170], [-0.62, 200], [-0.12, 190], [0.28, 150], [-3.45, 150]];
  fronds.forEach(([angle, length], i) => {
    const a = angle + 0.035 * Math.sin(t * 1.3 + i + seed);
    const ex = tx + Math.cos(a) * length * s;
    const ey = ty + Math.sin(a) * length * 0.72 * s + 62 * s;
    const mx = tx + Math.cos(a) * length * 0.52 * s;
    const my = ty + Math.sin(a) * length * 0.95 * s - 26 * s;
    fill(g, i % 2 ? C.leaf : C.leafLight, () => {
      g.moveTo(tx, ty);
      g.quadraticCurveTo(mx, my - 24 * s, ex, ey);
      g.quadraticCurveTo(mx, my + 26 * s, tx, ty);
    });
  });
  for (const [dx, dy] of [[-13, 12], [9, 17], [-2, 25]]) fill(g, C.ink, () => g.arc(tx + dx * s, ty + dy * s, 11 * s, 0, TAU));
}

function beach(g, W, x, t, mood) {
  const from = W * mood.clear;
  g.fillStyle = C.sand;
  g.fillRect(0, HORIZON + 118, W, 90);
  fill(g, C.sandDark, () => {
    g.moveTo(0, HORIZON + 170);
    for (let px = 0; px <= W + 60; px += 60) g.lineTo(px, HORIZON + 162 + 9 * Math.sin((px + x * 0.55) / 170));
    g.lineTo(W + 60, HORIZON + 210);
    g.lineTo(0, HORIZON + 210);
  });

  const span = 1500;
  const o = -mod(x * 0.45, span);
  for (let k = 0; k <= Math.ceil(W / span) + 1; k++) {
    const b = o + k * span;
    if (b + 250 - 100 >= from) umbrella(g, b + 250, 712, 0.92, C.tomato, C.pave);
    if (b + 760 - 100 >= from) umbrella(g, b + 760, 720, 1.05, C.sunny, C.tomato);
    if (b + 1240 - 100 >= from) umbrella(g, b + 1240, 708, 0.86, C.violet, C.pave);
    fill(g, C.mint, () => rounded(g, b + 312, 696, 84, 13, 6));
    fill(g, C.pave, () => rounded(g, b + 850, 704, 92, 13, 6));
  }

  const palms = 1150;
  const p = -mod(x * 0.72, palms);
  for (let k = 0; k <= Math.ceil(W / palms) + 1; k++) {
    if (p + k * palms + 60 - 200 >= from) palm(g, p + k * palms + 60, 762, 1.22, t, k * 1.7);
    if (p + k * palms + 690 - 200 >= from) palm(g, p + k * palms + 690, 756, 0.98, t, k * 2.9 + 1);
  }
}

/** The black and white waves of the Copacabana promenade, in fake perspective. */
function promenade(g, W, x) {
  g.fillStyle = C.sandDark;
  g.fillRect(0, 752, W, 12);
  g.fillStyle = C.pave;
  g.fillRect(0, 762, W, 140);
  g.fillStyle = C.ink;
  const rows = [[770, 7, 5, 150], [790, 11, 8, 205], [820, 17, 12, 285], [864, 26, 18, 400]];
  for (const [y, thick, amp, wave] of rows) {
    const scroll = (x * wave) / 285;
    g.beginPath();
    for (let px = -20; px <= W + 20; px += 10) g.lineTo(px, y + amp * Math.sin(((px + scroll) / wave) * TAU));
    for (let px = W + 20; px >= -20; px -= 10) g.lineTo(px, y + thick + amp * Math.sin(((px + scroll) / wave) * TAU + 0.5));
    g.closePath();
    g.fill();
  }
}

export function drawWorld(g, W, x, t, look = {}) {
  const mood = { ...EVENING, ...look };
  sky(g, W, t, mood);
  clouds(g, W, x + t * 160 * mood.clouds, mood);
  hills(g, W, x, t, mood);
  sea(g, W, x, t, mood);
  beach(g, W, x, t, mood);
  promenade(g, W, x);
}
