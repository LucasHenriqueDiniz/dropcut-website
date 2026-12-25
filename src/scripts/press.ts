// The first screen: a file, the right-click menu, the press and a chat.
// The whole scene is a function of one clock, so it can be paused, photographed
// (?t=seconds) and handed over to the visitor in the middle of a round.
import { crab } from '../scene/capybara.js';

const hero = document.querySelector<HTMLElement>('[data-press]')!;
const one = <T extends HTMLElement>(selector: string) => hero.querySelector<T>(selector)!;
const stage = one('[data-stage]');
const file = one<HTMLButtonElement>('[data-file]');
const added = one('[data-new]');
const short = one('[data-short]');
const full = one('[data-full]');
const more = one<HTMLButtonElement>('[data-more]');
const twenty = one<HTMLButtonElement>('[data-size-of="20"]');
const pointer = one('[data-pointer]');
const ring = one('[data-ring]');
const film = one('[data-film]');
const count = one('[data-count]');
const head = one('[data-head]');
const piston = one('[data-piston]');
const machine = one('[data-machine]');
const belt = one('.belt');
const slats = one('[data-belt]');
const slot = one('[data-slot]');
const sent = one('[data-sent]');
const answer = one('[data-answer]');
const says = one('[data-says]');
const status = one('[data-status]');
const again = one<HTMLButtonElement>('[data-try]');
const crew = hero.querySelector('canvas')!.getContext('2d')!;
const button = hero.parentElement!.querySelector<HTMLButtonElement>('.motion')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** When the size is chosen, when everything has settled, and when the loop starts over. */
const GO = 4.2;
const SETTLED = GO + 5.6;
const ROUND = GO + 8.8;

type Mode = 'auto' | 'waiting' | 'short' | 'full' | 'run' | 'done';
let mode: Mode = 'auto';
let clock = 0;
let size = 20;
let paused = false;
let visible = true;
let last = 0;
let alive = 0.4;
let request = 0;
let resume = 0;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (u: number) => u * u * (3 - 2 * u);
/** Goes past the end and comes back, for things that land. */
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 2.6) * (1 - u) ** 2.2);

interface Box { x: number; y: number; w: number; h: number }
/** Where something is on the stage, whatever its transform says. */
function box(node: HTMLElement): Box {
  let [x, y] = [0, 0];
  for (let at: HTMLElement | null = node; at && at !== stage; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft + (at === node ? 0 : at.clientLeft);
    y += at.offsetTop + (at === node ? 0 : at.clientTop);
  }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
}

function measure() {
  const unit = stage.offsetHeight / Number(getComputedStyle(hero).getPropertyValue('--tall'));
  const wide = matchMedia('(min-width: 1001px)').matches;
  return {
    unit, wide, width: stage.offsetWidth, height: stage.offsetHeight, side: stage.getBoundingClientRect().left,
    file: box(file), machine: box(machine), slot: box(slot), head: box(head), chat: box(one('.chat')),
    floor: stage.offsetHeight - belt.offsetHeight, film: { w: film.offsetWidth, h: film.offsetHeight },
  };
}
let m = measure();

/** Opens the menus next to a point of the stage, always inside of it. */
function anchor(x: number, y: number) {
  const place = (menu: HTMLElement) => {
    menu.style.setProperty('--mx', String(clamp(x, 4 * m.unit, m.width - menu.offsetWidth - 4 * m.unit) / m.unit));
    menu.style.setProperty('--my', String(clamp(y, 0, Math.max(0, m.height + 40 * m.unit - menu.offsetHeight)) / m.unit));
  };
  place(short);
  place(full);
}
const usual = () => anchor(m.file.x + m.file.w * (m.wide ? 0.3 : 0.12), m.file.y + m.file.h * 0.62);

function show(menu: HTMLElement, open: number) {
  menu.classList.toggle('open', open > 0);
  menu.style.transform = open > 0 && open < 1 ? `scale(${mix(0.8, 1, ease(open))})` : '';
  menu.style.opacity = open > 0 ? String(clamp(open * 2)) : '';
  if (mode === 'auto') menu.setAttribute('aria-hidden', 'true'); else menu.removeAttribute('aria-hidden');
}

function drawPointer(t: number) {
  if (mode !== 'auto' || t > GO + 0.3) { pointer.style.opacity = '0'; return; }
  const start = { x: m.file.x + m.file.w * 0.8, y: m.height * 0.86 };
  const at = (node: HTMLElement, u = 0.42) => { const b = box(node); return { x: b.x + b.w * u, y: b.y + b.h * 0.45 }; };
  const first = { x: m.file.x + m.file.w * (m.wide ? 0.3 : 0.12), y: m.file.y + m.file.h * 0.6 };
  const path: [number, number, { x: number; y: number }, { x: number; y: number }][] = [
    [0.1, 0.95, start, first], [1.45, 2.15, first, at(more)], [2.8, 3.5, at(more), at(twenty, 0.6)],
  ];
  let place = start;
  for (const [from, to, a, b] of path) if (t >= from) { const u = ease(part(t, from, to)); place = { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) }; }
  pointer.style.opacity = String(part(t, 0, 0.25) * (1 - part(t, GO, GO + 0.3)));
  pointer.style.transform = `translate(${place.x}px, ${place.y}px)`;
  const click = [1.02, 2.38, 3.88].find((when) => t >= when && t < when + 0.4);
  ring.style.opacity = click === undefined ? '0' : String(1 - part(t, click, click + 0.4));
  ring.style.transform = click === undefined ? '' : `scale(${mix(0.4, 1.7, part(t, click, click + 0.4))})`;
}

function drawMenus(t: number) {
  if (mode === 'auto') {
    show(short, t < 2.45 ? part(t, 1.06, 1.22) : 0);
    show(full, t < GO - 0.16 ? part(t, 2.45, 2.6) : 0);
    more.classList.toggle('on', t > 2.05 && t < 2.45);
    twenty.classList.toggle('on', t > 3.35 && t < GO);
  } else {
    // For people who asked for less motion the menu is part of the picture.
    show(short, mode === 'short' ? 1 : 0);
    show(full, mode === 'full' || (still && mode === 'waiting') ? 1 : 0);
    more.classList.remove('on');
    twenty.classList.toggle('on', still && mode === 'waiting');
  }
}

function drawFilm(t: number) {
  const p = t - GO;
  const middle = m.machine.x + m.machine.w / 2;
  const small = 0.42;
  const down = m.floor - (m.head.y + m.head.h) - m.film.h * 0.34;
  // The head falls, hits three times and goes back up.
  const hit = p < 1.25 ? 0 : p < 1.43 ? part(p, 1.25, 1.43) ** 2 : p < 2.6 ? 1 - Math.abs(Math.sin((p - 1.43) * 8)) * 0.045 : 1 - ease(part(p, 2.6, 2.9));
  head.style.transform = `translateY(${down * hit}px)`;
  piston.style.transform = `scaleY(${1 + (down * hit) / piston.offsetHeight})`;
  const work = part(p, 1.43, 2.55);
  one('[data-bar]').style.transform = `scaleX(${p < 3.6 ? work : 0})`;
  one('[data-percent]').textContent = p > 1.43 && p < 2.6 ? `${Math.round(work * 100)}%` : `${size} MB`;
  const result = size - 1;
  count.textContent = `${Math.round(mix(409, result, ease(work)))} MB`;

  const [w, h] = [m.film.w, m.film.h];
  let [x, bottom, sx, sy, turn] = [0, 0, 1, 1, 0];
  let moved = 0;
  const from = { x: m.file.x + m.file.w * 0.18, y: m.file.y + m.file.h };
  const land = m.wide ? m.file.x + m.file.w * 0.58 : -m.side - w;
  const leave = m.wide ? m.chat.x - w * 0.36 : m.machine.x + m.machine.w - w * 0.1;
  if (p < 0.5) {
    const u = part(p, 0, 0.5);
    x = mix(from.x, land, u);
    bottom = m.wide ? mix(from.y, m.floor, u * u) - Math.sin(u * Math.PI) * 26 * m.unit : from.y;
    sx = sy = mix(0.25, 1, ease(clamp(u * 1.6)));
    turn = m.wide ? mix(-8, 0, u) : 0;
  } else if (p < 1.2) {
    const u = ease(part(p, 0.5, 1.2));
    x = mix(land, middle, u);
    bottom = m.floor;
    moved = x - land;
    const thud = m.wide ? Math.sin(part(p, 0.5, 0.72) * Math.PI) * 0.14 : 0;
    sx = 1 + thud; sy = 1 - thud;
  } else if (p < 2.6) {
    const flat = part(p, 1.36, 1.43);
    x = middle; bottom = m.floor; moved = middle - land;
    sx = mix(1, 1.14, flat); sy = mix(1, 0.34, flat);
  } else if (p < 3.55) {
    const pop = spring(part(p, 2.6, 3));
    const u = ease(part(p, 2.85, 3.55));
    x = mix(middle, leave, u); bottom = m.floor; moved = middle - land + (x - middle);
    sx = mix(1.14, small, pop); sy = mix(0.34, small, pop);
  } else {
    const u = part(p, 3.55, 4.2);
    const goal = m.slot.w / w;
    x = mix(leave, m.slot.x + m.slot.w / 2, u);
    bottom = mix(m.floor, m.slot.y + m.slot.h, u) - Math.sin(u * Math.PI) * (m.wide ? 210 : 120) * m.unit;
    moved = leave - land;
    sx = sy = mix(small, goal, ease(u));
    turn = 360 * ease(u);
  }
  film.style.opacity = p > 0.02 && p < 4.2 ? '1' : '0';
  // Turning happens around the middle, everything else stands on the belt.
  const lift = (h * sy) / 2;
  film.style.transform = `translate(${x - w / 2}px, ${bottom - h}px) translateY(${-lift}px) rotate(${turn}deg) translateY(${lift}px) scale(${sx}, ${sy})`;
  slats.style.transform = `translateX(${moved % (64 * m.unit)}px)`;

  const gone = mode === 'auto' ? 1 - part(t, ROUND - 0.35, ROUND) : 1;
  const saved = part(p, 2.6, 2.95);
  added.style.opacity = String(clamp(saved * 2) * gone);
  added.style.transform = saved < 1 ? `scale(${mix(0.9, 1, spring(saved))})` : '';
  const arrived = part(p, 4.18, 4.6);
  sent.style.opacity = String((p > 4.18 ? 1 : 0) * gone);
  sent.style.transform = arrived < 1 ? `scale(${mix(1.18, 1, spring(arrived))})` : '';
  const reply = part(p, 4.9, 5.3);
  answer.style.opacity = String(clamp(reply * 2) * gone);
  answer.style.transform = reply < 1 ? `translateY(${mix(14, 0, spring(reply))}px)` : '';
}

function drawCrew(t: number) {
  const p = t - GO;
  const happy = p > 4.2 && p < 6.6;
  const jump = happy ? Math.abs(Math.sin((p - 4.2) * 3.4 * Math.PI)) * 30 : 0;
  crew.clearRect(0, 0, 300, 300);
  crew.save();
  crew.scale(1.92, 1.92);
  crab(crew, 78, 150 - jump, 0.72, alive, p > 4.2 && (mode !== 'auto' || t < ROUND - 0.3) ? '10' : '');
  crew.restore();
}

function draw() {
  const t = mode === 'auto' || mode === 'run' || mode === 'done' ? clock : 0;
  drawPointer(t);
  drawMenus(t);
  drawFilm(still && mode === 'waiting' ? SETTLED : t);
  drawCrew(still && mode === 'waiting' ? SETTLED : t);
}

function tick(now: number) {
  const step = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused || mode === 'run') alive += step;
  if (mode === 'auto' && !paused) clock = (clock + step) % ROUND;
  if (mode === 'run') {
    clock += step;
    if (clock >= SETTLED) { clock = SETTLED; become('done'); status.textContent = status.dataset.text!.replace('{size}', String(size - 1)); }
  }
  draw();
  request = requestAnimationFrame(tick);
}

function become(next: Mode) {
  mode = next;
  hero.classList.toggle('done', mode === 'done');
  file.setAttribute('aria-expanded', String(mode === 'short' || mode === 'full'));
}

function update() {
  const run = visible && !document.hidden && !still;
  hero.classList.toggle('off', !run || paused);
  button.classList.toggle('off', paused);
  cancelAnimationFrame(request);
  if (run) { last = performance.now(); request = requestAnimationFrame(tick); } else draw();
}

/** The visitor takes over: the menu opens where they asked for it. */
function open(event?: { clientX: number; clientY: number }) {
  clearTimeout(resume);
  says.textContent = '';
  status.textContent = '';
  m = measure();
  const edge = stage.getBoundingClientRect();
  if (event && (event.clientX || event.clientY)) anchor(event.clientX - edge.left, event.clientY - edge.top);
  else usual();
  clock = 0;
  become('short');
  draw();
  more.focus({ preventScroll: true });
}

function close(focus = false) {
  become('waiting');
  says.textContent = '';
  if (focus) file.focus({ preventScroll: true });
  draw();
  if (!still) resume = window.setTimeout(() => { if (mode === 'waiting') { usual(); clock = 0; become('auto'); } }, 6000);
}

function choose(chosen: number, from: HTMLElement) {
  if (chosen > 20) {
    clearTimeout(resume);
    become('full');
    says.textContent = says.dataset.tooBig!.replace('{size}', String(chosen));
    from.classList.remove('nudge');
    void from.offsetWidth;
    from.classList.add('nudge');
    return;
  }
  size = chosen;
  one('[data-prefix]').textContent = String(size);
  for (const node of hero.querySelectorAll('[data-new-size], [data-sent-size]')) node.textContent = `${size - 1} MB`;
  says.textContent = '';
  clock = still ? SETTLED : GO;
  become(still ? 'done' : 'run');
  if (still) draw();
  file.focus({ preventScroll: true });
}

file.addEventListener('contextmenu', (event) => { event.preventDefault(); if (mode !== 'short' && mode !== 'full') open(event); });
// iPhones have no such event: a finger that stays down counts as the right button.
let hold = 0;
let held = false;
file.addEventListener('pointerdown', (event) => {
  held = false;
  if (event.pointerType === 'mouse') return;
  hold = window.setTimeout(() => { held = true; open(event); }, 420);
});
for (const name of ['pointerup', 'pointercancel', 'pointerleave']) file.addEventListener(name, () => clearTimeout(hold));
file.addEventListener('click', (event) => {
  if (held) { held = false; return; }
  // Enter opens the menu. A plain click only selects a file, so point at the hint.
  if (event.detail === 0 || (event as PointerEvent).pointerType === 'touch') return open(event.detail ? event : undefined);
  again.classList.remove('nudge');
  void again.offsetWidth;
  again.classList.add('nudge');
});
again.addEventListener('click', () => open());
more.addEventListener('click', () => {
  clearTimeout(resume);
  become('full');
  draw();
  twenty.focus({ preventScroll: true });
});
for (const item of full.querySelectorAll<HTMLButtonElement>('[data-size-of]')) item.addEventListener('click', () => choose(Number(item.dataset.sizeOf), item));

stage.addEventListener('keydown', (event) => {
  if (mode !== 'short' && mode !== 'full') return;
  if (event.key === 'Escape' || event.key === 'Tab') { if (event.key === 'Escape') event.preventDefault(); return close(event.key === 'Escape'); }
  const items = [...(mode === 'short' ? short : full).querySelectorAll<HTMLButtonElement>('button')];
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  items[(items.indexOf(document.activeElement as HTMLButtonElement) + step + items.length) % items.length].focus();
});
document.addEventListener('pointerdown', (event) => {
  if ((mode === 'short' || mode === 'full') && !(event.target as Element).closest('.menu')) close();
});
for (const menu of [short, full]) menu.addEventListener('contextmenu', (event) => event.preventDefault());

button.addEventListener('click', () => {
  paused = !paused;
  button.setAttribute('aria-label', (paused ? button.dataset.play : button.dataset.pause)!);
  update();
});
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
document.addEventListener('visibilitychange', update);
new ResizeObserver(() => { m = measure(); if (mode === 'auto' || mode === 'waiting') usual(); if (paused || still) draw(); }).observe(stage);

usual();
const moment = new URLSearchParams(location.search).get('t');
if (still) become('waiting');
if (moment) { paused = true; clock = Number(moment); }
void document.fonts.ready.then(() => { m = measure(); if (mode === 'auto' || mode === 'waiting') usual(); update(); });
update();
