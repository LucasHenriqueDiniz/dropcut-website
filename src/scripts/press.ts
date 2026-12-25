// The first screen: a folder, the right-click menu, the press and a chat.
// Every video that is sent becomes a job on the belt. One clock moves all of
// them, so the scene can be paused, or photographed at any moment (?t=seconds).
import { FILES, Friends, REACTIONS, alreadyFits, outcome, type FileId, type Reply, type VideoId } from '../lib/chatter';
import { WORKER, drawWorker } from '../scene/worker.js';
import { Chat } from './chat';

const hero = document.querySelector<HTMLElement>('[data-press]')!;
const one = <T extends HTMLElement>(selector: string) => hero.querySelector<T>(selector)!;
const stage = one('[data-stage]');
const rows = new Map([...hero.querySelectorAll<HTMLButtonElement>('[data-file]')].map((row) => [row.dataset.file as FileId, row]));
const short = one('[data-short]');
const full = one('[data-full]');
const more = one<HTMLButtonElement>('[data-more]');
const others = one<HTMLButtonElement>('[data-others]');
const inner = one('[data-inner]');
const sizeButton = (size: number) => one<HTMLButtonElement>(`[data-size-of="${size}"]`);
const pointer = one('[data-pointer]');
const ring = one('[data-ring]');
const firstFilm = one('[data-film]');
const head = one('[data-head]');
const piston = one('[data-piston]');
const machine = one('[data-machine]');
const percent = one('[data-percent]');
const bar = one('[data-bar]');
const belt = one('.belt');
const slats = one('[data-belt]');
const shelf = one('[data-shelf]');
const queue = one('[data-line]');
const says = one('[data-says]');
const status = one('[data-news]');
const hint = one<HTMLButtonElement>('[data-try]');
const worker = one<HTMLCanvasElement>('[data-worker]');
const brush = worker.getContext('2d')!;
const button = hero.parentElement!.querySelector<HTMLButtonElement>('.motion')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const words = hero.dataset;
const lang = document.documentElement.lang.startsWith('pt') ? 'pt' : 'en';

/** How long each part takes, in seconds. */
const DROP = 0.5;
const SQUEEZE = 1.95;
const CHECK = 0.75;
const LEAVE = 0.65;
const FLY = 0.6;
/** More than this is a joke, not a queue. */
const FULL = 14;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (u: number) => u * u * (3 - 2 * u);
/** Goes past the end and comes back, for things that land. */
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 2.6) * (1 - u) ** 2.2);
/** Moves a value towards a goal at the same pace on any screen. */
const toward = (value: number, goal: number, pace: number, dt: number) => goal + (value - goal) * Math.exp(-pace * dt);

interface Point { x: number; y: number }
interface Box extends Point { w: number; h: number }

let unit = 1;
/** Where something is on the stage, in units, whatever its transform says. */
function box(node: HTMLElement): Box {
  let [x, y] = [0, 0];
  for (let at: HTMLElement | null = node; at && at !== stage; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft + (at === node ? 0 : at.clientLeft);
    y += at.offsetTop + (at === node ? 0 : at.clientTop);
  }
  return { x: x / unit, y: y / unit, w: node.offsetWidth / unit, h: node.offsetHeight / unit };
}

function measure() {
  const height = Number(getComputedStyle(hero).getPropertyValue('--tall'));
  unit = stage.offsetHeight / height;
  const press = box(machine);
  const film = box(firstFilm);
  const wide = matchMedia('(min-width: 1001px)').matches;
  const side = stage.getBoundingClientRect().left / unit;
  return {
    wide, height, width: stage.offsetWidth / unit, press, film, middle: press.x + press.w / 2, head: box(head),
    folder: box(one('.folder')), rows: new Map([...rows].map(([id, row]) => [id, box(row)])), composer: box(one('[data-composer]')),
    floor: height - belt.offsetHeight / unit, piston: piston.offsetHeight / unit,
    /** Where films may land on the belt. On a phone they come in from the side. */
    land: wide ? [film.w * 0.55, box(one('.folder')).w * 0.84] : [-side - film.w, -side - film.w],
    exit: wide ? press.x + press.w + film.w * 0.12 : press.x + press.w - film.w * 0.05,
  };
}
let m = measure();
const pitch = () => m.film.w * 1.12;

/* ---------- The line of videos ---------- */

type Phase = 'wait' | 'drop' | 'belt' | 'press' | 'leave' | 'fly';
interface Job { id: VideoId; target: number; out: number; fits: boolean; film: HTMLElement; count: HTMLElement; phase: Phase; t: number; x: number; from: Point; start: number }
let jobs: Job[] = [];
let press: { t: number; job: Job } | null = null;
let time = 0;
let rolled = 0;
let made = 0;
let shelfAge = 9;

const chat = new Chat(one('[data-chat]'), still);
let friends = new Friends(lang);
let answers: (Reply & { at: number })[] = [];
let later: { at: number; run: () => void }[] = [];

const mood = { pull: 0, joy: 0, fright: 0, look: 0, bored: 0 };
let cheer = 0;
let scare = 0;

const name = (id: FileId) => rows.get(id)!.querySelector('span')!.textContent!;

function enqueue(id: VideoId, target: number) {
  if (jobs.length >= FULL) { says.textContent = words.busy!; return; }
  const film = firstFilm.cloneNode(true) as HTMLElement;
  film.classList.add(`thumb-${id}`);
  const count = film.querySelector('b')!;
  count.textContent = `${FILES[id].mb} MB`;
  firstFilm.after(film);
  const row = m.rows.get(id)!;
  jobs.push({ id, target, out: outcome(id, target), fits: alreadyFits(id, target), film, count, phase: 'wait', t: 0, x: 0, start: 0, from: { x: row.x + row.w * 0.12, y: row.y + row.h } });
}

/** The video is ready: a new file in the folder and a new message in the chat. */
function deliver(job: Job) {
  made += 1;
  shelfAge = still ? 9 : 0;
  const label = job.fits ? name(job.id) : `${job.target}mb_${name(job.id)}`;
  shelf.hidden = false;
  shelf.className = `shelf thumb-${job.id}`;
  shelf.querySelector('span')!.textContent = label;
  shelf.querySelector('b')!.textContent = `${job.out} MB`;
  one('[data-made]').textContent = made > 1 ? `+${made - 1}` : '';
  const react = chat.send(job.id, label, `${job.out} MB`);
  const waiting = jobs.length;
  const replies = friends.answer(job.id, job.target, waiting);
  const emoji = REACTIONS[job.id];
  if (still) {
    react(emoji); react(emoji);
    for (const { from, text } of replies) chat.say(from, text);
  } else {
    for (const wait of [0.7, 1.3]) later.push({ at: time + wait, run: () => react(emoji) });
    let at = Math.max(time + 0.5, answers.at(-1)?.at ?? 0);
    for (const reply of replies) { at += waiting ? 0.75 : 1.15; answers.push({ ...reply, at }); }
    // Nobody types that fast: with a long line, only the latest answers matter.
    if (answers.length > 3) answers = answers.slice(-3);
  }
  if (mode === 'visitor') status.textContent = words.status!.replace('{file}', name(job.id)).replace('{size}', String(job.out));
}

function moveJobs(dt: number) {
  const line = jobs.filter((job) => job.phase !== 'leave' && job.phase !== 'fly');
  const d = dt * (line.length >= 5 ? 2.1 : line.length >= 3 ? 1.5 : 1);
  let moved = 0;

  if (press) {
    press.t += d;
    if (press.t >= (press.job.fits ? CHECK : SQUEEZE)) press = null;
  }

  line.forEach((job, i) => {
    const ahead = line[i - 1];
    const goal = m.middle - i * pitch();
    if (job.phase === 'wait') {
      const room = ahead ? (ahead.phase === 'wait' ? -Infinity : ahead.x - pitch()) : Infinity;
      if (room >= m.land[0] - 1 && !(ahead?.phase === 'drop' && ahead.t < 0.22)) {
        job.phase = 'drop';
        job.t = 0;
        job.start = Math.min(m.land[1], Math.max(m.land[0], Math.min(room, goal)));
        job.x = job.start;
      }
    } else if (job.phase === 'drop') {
      job.t += d / DROP;
      if (job.t >= 1) {
        job.phase = 'belt';
        job.t = 0;
        if (FILES[job.id].mb > 400) scare = 1.15;
      }
    } else if (job.phase === 'belt') {
      job.t += d;
      const limit = ahead ? Math.min(goal, ahead.x - pitch()) : goal;
      // The press can also be behind: turning a phone moves it.
      const next = Math.min(job.x + 760 * d, toward(job.x, limit, 8, d));
      moved = Math.max(moved, next - job.x);
      job.x = next;
      if (i === 0 && !press && Math.abs(goal - job.x) < 1.5) { job.phase = 'press'; job.t = 0; job.x = goal; press = { t: 0, job }; }
    } else if (job.phase === 'press') {
      job.t += d;
      job.x = goal;
      if (job.t >= (job.fits ? CHECK * 0.7 : 1.62)) { job.phase = 'leave'; job.t = 0; job.start = job.x; }
    }
  });

  for (const job of [...jobs]) {
    if (job.phase === 'leave') {
      job.t += d / LEAVE;
      const x = mix(job.start, m.exit, ease(clamp(job.t)));
      moved = Math.max(moved, x - job.x);
      job.x = x;
      if (job.t >= 1) { job.phase = 'fly'; job.t = 0; }
    } else if (job.phase === 'fly') {
      job.t += d / FLY;
      if (job.t >= 1) {
        jobs.splice(jobs.indexOf(job), 1);
        job.film.remove();
        cheer = 1.5;
        deliver(job);
      }
    }
  }
  rolled = (rolled + moved) % 64;
}

function step(dt: number) {
  time += dt;
  shelfAge += dt;
  if (mode === 'auto') playDemo(dt);
  moveJobs(dt);

  for (const event of later.filter(({ at }) => at <= time)) event.run();
  later = later.filter(({ at }) => at > time);
  while (answers.length && answers[0].at <= time) { const { from, text } = answers.shift()!; chat.say(from, text); }
  chat.typing([...new Set(answers.filter(({ at }) => at - time < 1.3).map(({ from }) => from))]);

  cheer = Math.max(0, cheer - dt);
  scare = Math.max(0, scare - dt);
  const pressing = press && !press.job.fits && press.t < 1.55;
  mood.fright = toward(mood.fright, scare > 0 && !pressing ? 1 : 0, 9, dt);
  mood.pull = toward(mood.pull, pressing ? 1 : 0, 13, dt);
  mood.joy = toward(mood.joy, cheer > 0 && !pressing && scare <= 0 ? 1 : 0, 9, dt);
  mood.bored = toward(mood.bored, jobs.length || cheer > 0 ? 0 : 1, 3, dt);
  mood.look = toward(mood.look, jobs.some(({ phase }) => phase === 'belt' || phase === 'press') ? 0.7 : 0, 5, dt);
}

/* ---------- Drawing ---------- */

function drawPress() {
  const t = press?.t ?? 0;
  const pressing = press && !press.job.fits;
  const hit = !pressing || t < 0.2 ? 0 : t < 0.38 ? part(t, 0.2, 0.38) ** 2 : t < 1.55 ? 1 - Math.abs(Math.sin((t - 0.38) * 8)) * 0.045 : 1 - ease(part(t, 1.55, 1.9));
  const down = m.floor - (m.head.y + m.head.h) - m.film.h * 0.34;
  head.style.transform = `translateY(${down * hit * unit}px)`;
  piston.style.transform = `scaleY(${1 + (down * hit) / m.piston})`;
  const work = part(t, 0.38, 1.5);
  bar.style.transform = `scaleX(${pressing ? work : press ? 1 : 0})`;
  const next = press?.job ?? jobs[0];
  percent.textContent = press?.job.fits ? words.allowed! : pressing && t > 0.38 && t < 1.55 ? `${Math.round(work * 100)}%` : `${next?.target ?? 20} MB`;
  machine.classList.toggle('ok', !!press?.job.fits);
}

function drawFilm(job: Job) {
  const { film, phase, t } = job;
  const [w, h] = [m.film.w, m.film.h];
  const small = job.fits ? 0.62 : 0.42;
  let [x, bottom, sx, sy, turn, size] = [job.x, m.floor, 1, 1, 0, FILES[job.id].mb as number];
  if (phase === 'drop') {
    x = mix(job.from.x, job.start, t);
    bottom = m.wide ? mix(job.from.y, m.floor, t * t) - Math.sin(t * Math.PI) * 30 : mix(job.from.y, job.from.y + 14, t);
    sx = sy = mix(0.25, 1, ease(clamp(t * 1.6)));
    turn = m.wide ? mix(-8, 0, t) : 0;
  } else if (phase === 'belt') {
    const thud = m.wide ? Math.sin(part(t, 0, 0.24) * Math.PI) * 0.15 : 0;
    sx = 1 + thud; sy = 1 - thud;
  } else if (phase === 'press' && !job.fits) {
    const flat = part(t, 0.31, 0.38);
    sx = mix(1, 1.14, flat); sy = mix(1, 0.34, flat);
    size = mix(size, job.out, ease(part(t, 0.38, 1.5)));
  } else if (phase === 'leave' || phase === 'fly') {
    const pop = phase === 'leave' ? spring(part(t, 0, 0.62)) : 1;
    sx = mix(job.fits ? 1 : 1.14, small, pop); sy = mix(job.fits ? 1 : 0.34, small, pop);
    size = job.out;
    if (phase === 'fly') {
      const goal = { x: m.composer.x + m.composer.w * 0.42, y: m.composer.y + m.composer.h };
      x = mix(m.exit, goal.x, t);
      bottom = mix(m.floor, goal.y, t) - Math.sin(t * Math.PI) * (m.wide ? 190 : 110);
      turn = 360 * ease(t);
    }
  }
  film.style.opacity = phase === 'wait' ? '0' : '1';
  job.count.textContent = `${Math.round(size)} MB`;
  // Turning happens around the middle, everything else stands on the belt.
  const lift = (h * sy) / 2;
  film.style.transform = `translate(${(x - w / 2) * unit}px, ${(bottom - h) * unit}px) translateY(${-lift * unit}px) rotate(${turn}deg) translateY(${lift * unit}px) scale(${sx}, ${sy})`;
}

function drawWorkerNow() {
  const scale = worker.width / WORKER.width;
  brush.setTransform(1, 0, 0, 1, 0, 0);
  brush.clearRect(0, 0, worker.width, worker.height);
  brush.setTransform(scale, 0, 0, scale, -WORKER.left * scale, -WORKER.top * scale);
  drawWorker(brush, { t: time, ...mood });
}

let frame = 0;
function draw() {
  drawPress();
  jobs.forEach(drawFilm);
  slats.style.transform = `translateX(${rolled * unit}px)`;
  shelf.style.transform = shelfAge < 0.4 ? `scale(${mix(0.9, 1, spring(shelfAge / 0.4))})` : '';
  const behind = jobs.filter(({ phase }) => phase === 'wait' || phase === 'drop' || phase === 'belt').length;
  queue.textContent = behind > 1 ? words.queue!.replace('{n}', String(behind)) : '';
  // Breathing does not need sixty pictures per second.
  if (frame++ % 2 === 0 || still || paused) drawWorkerNow();
}

/* ---------- The menus ---------- */

type Open = 'short' | 'full' | null;
let menu: Open = null;
let mode: 'auto' | 'visitor' = still ? 'visitor' : 'auto';
let picked = new Set<FileId>();
let lastPicked: FileId = 'capybara';
const isVideo = (id: FileId): id is VideoId => FILES[id].video;
const shown = () => [...rows].filter(([, row]) => row.offsetParent).map(([id]) => id);

function pick(ids: Iterable<FileId>) {
  picked = new Set(ids);
  for (const [id, row] of rows) row.setAttribute('aria-pressed', String(picked.has(id)));
}

/** The menu inside "DropCut", with the other sizes. */
function unfold(open: boolean) {
  full.classList.toggle('unfolded', open);
  others.setAttribute('aria-expanded', String(open));
}

function show(next: Open, at?: Point) {
  menu = next;
  unfold(false);
  const video = [...picked].some(isVideo);
  full.classList.toggle('plain', !video);
  for (const [node, open] of [[short, next === 'short'], [full, next === 'full']] as const) {
    node.classList.toggle('open', open);
    node.setAttribute('aria-hidden', String(mode === 'auto' || !open));
    if (at) {
      node.style.setProperty('--mx', String(clamp(at.x, 4, m.width - node.offsetWidth / unit - 4)));
      node.style.setProperty('--my', String(clamp(at.y, 0, Math.max(0, m.height + 40 - node.offsetHeight / unit))));
    }
    if (open && !still) node.animate([{ transform: 'scale(0.82)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: 'ease-out' });
  }
  for (const [id, row] of rows) row.setAttribute('aria-expanded', String(!!next && picked.has(id)));
  for (const item of hero.querySelectorAll('.menu .on')) item.classList.remove('on');
}

/* ---------- The demonstration ---------- */

const at = { x: 0, y: 0 };
let glide: { from: Point; to: Point; t: number; length: number } | null = null;
let click = 9;
let script: Generator<number> | null = null;
let rest = 0;

function* move(target: () => Point, length = 0.7) {
  glide = { from: { ...at }, to: target(), t: 0, length };
  yield length + 0.08;
}
const onRow = (id: FileId, across = 0.42) => () => { const b = m.rows.get(id)!; return { x: b.x + b.w * across, y: b.y + b.h * 0.6 }; };
const onItem = (node: HTMLElement) => () => { const b = box(node); return { x: b.x + b.w * 0.46, y: b.y + b.h * 0.5 }; };

function* rightClick(size: number, pace: number) {
  click = 0;
  show('short', { ...at });
  yield 0.45 * pace;
  yield* move(onItem(more), 0.6 * pace);
  more.classList.add('on');
  yield 0.2 * pace;
  click = 0;
  show('full');
  yield 0.4 * pace;
  yield* move(onItem(sizeButton(size)), 0.6 * pace);
  sizeButton(size).classList.add('on');
  yield 0.35 * pace;
  click = 0;
  for (const id of picked) if (isVideo(id)) enqueue(id, size);
  show(null);
}

/** One video first. Then two at once, the way people do in a folder. */
function* demo(): Generator<number> {
  const [first, ...others] = shown().filter(isVideo);
  Object.assign(at, { x: m.folder.w * 0.86, y: m.height * 0.86 });
  yield 0.5;
  yield* move(onRow(first), 0.8);
  pick([first]);
  yield* rightClick(20, 1);
  pick([]);
  yield 1.6;
  yield* move(onRow(others[0], 0.3), 0.7);
  click = 0;
  pick([others[0]]);
  yield 0.3;
  yield* move(onRow(others[1], 0.36), 0.45);
  click = 0;
  pick(others.slice(0, 2));
  yield 0.4;
  yield* rightClick(20, 0.8);
  yield* move(() => ({ x: m.folder.w * 0.86, y: m.height * 0.8 }), 0.7);
  pick([]);
  while (jobs.length || answers.length || later.length) yield 0.2;
  yield 4;
}

function playDemo(dt: number) {
  rest -= dt;
  click += dt;
  if (glide) {
    glide.t += dt / glide.length;
    const u = ease(clamp(glide.t));
    at.x = mix(glide.from.x, glide.to.x, u);
    at.y = mix(glide.from.y, glide.to.y, u);
    if (glide.t >= 1) glide = null;
  }
  while (rest <= 0) {
    const next = (script ??= demo()).next();
    if (next.done) { clear(); return; }
    rest += next.value;
  }
  pointer.style.opacity = menu || picked.size || glide ? '1' : '0';
  pointer.style.transform = `translate(${at.x * unit}px, ${at.y * unit}px)`;
  ring.style.opacity = String(1 - part(click, 0, 0.4));
  ring.style.transform = `scale(${mix(0.4, 1.7, part(click, 0, 0.4))})`;
}

/** Back to the beginning: empty belt, empty shelf, the first two messages. */
function clear() {
  for (const { film } of jobs) film.remove();
  jobs = [];
  press = null;
  answers = [];
  later = [];
  script = null;
  glide = null;
  rest = cheer = scare = made = 0;
  shelf.hidden = true;
  says.textContent = status.textContent = '';
  friends = new Friends(lang);
  chat.reset();
  pick([]);
  show(null);
}

/** The visitor takes over. What is already on the belt goes on. */
function takeOver() {
  says.textContent = '';
  if (mode === 'visitor') return;
  mode = 'visitor';
  hero.classList.add('mine');
  script = null;
  glide = null;
  pointer.style.opacity = '0';
  pick([]);
  show(null);
}

/* ---------- The visitor ---------- */

function resume() {
  if (!paused) return;
  paused = false;
  update();
}

function open(id: FileId, event?: { clientX: number; clientY: number }) {
  takeOver();
  m = measure();
  if (!picked.has(id)) pick([id]);
  lastPicked = id;
  const edge = stage.getBoundingClientRect();
  const row = m.rows.get(id)!;
  const point = event && (event.clientX || event.clientY) ? { x: (event.clientX - edge.left) / unit, y: (event.clientY - edge.top) / unit } : { x: row.x + row.w * 0.3, y: row.y + row.h * 0.7 };
  show('short', point);
  more.focus({ preventScroll: true });
}

function close(focus = false) {
  show(null);
  if (focus) rows.get(lastPicked)!.focus({ preventScroll: true });
}

function choose(size: number) {
  const chosen = shown().filter((id): id is VideoId => picked.has(id) && isVideo(id));
  close(true);
  pick([]);
  m = measure();
  if (!still) resume();
  for (const id of chosen) enqueue(id, size);
  if (still) { for (const job of jobs.splice(0)) { job.film.remove(); deliver(job); } draw(); }
  // On a phone the press can be below the edge of the screen.
  machine.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
}

function nudge() {
  if (!still) hint.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 420);
}

function toggle(id: FileId) {
  const next = new Set(picked);
  if (!next.delete(id)) next.add(id);
  lastPicked = id;
  pick(next);
}

let hold = 0;
let held = false;
for (const [id, row] of rows) {
  row.addEventListener('contextmenu', (event) => { event.preventDefault(); if (!menu || mode === 'auto') open(id, event); });
  // iPhones have no such event: a finger that stays down counts as the right button.
  row.addEventListener('pointerdown', (event) => {
    held = false;
    if (event.pointerType === 'mouse') return;
    hold = window.setTimeout(() => { held = true; open(id, event); }, 420);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) row.addEventListener(type, () => clearTimeout(hold));
  row.addEventListener('click', (event) => {
    if (held) { held = false; return; }
    takeOver();
    if ((event.target as Element).closest('.kind') || event.ctrlKey || event.metaKey) return toggle(id);
    if (event.shiftKey) {
      const ids = shown();
      const [a, b] = [ids.indexOf(lastPicked), ids.indexOf(id)].sort((x, y) => x - y);
      return pick(ids.slice(a, b + 1));
    }
    // Enter opens the menu, and so does a tap. A plain click only picks the file.
    if (event.detail === 0 || (event as PointerEvent).pointerType === 'touch') return open(id, event.detail ? event : undefined);
    pick([id]);
    lastPicked = id;
    nudge();
  });
  // Firefox clicks when Space goes up, whatever happened when it went down.
  row.addEventListener('keyup', (event) => { if (event.key === ' ') event.preventDefault(); });
  row.addEventListener('keydown', (event) => {
    if (event.key === ' ') { event.preventDefault(); takeOver(); toggle(id); }
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (move && !menu) { event.preventDefault(); const ids = shown(); rows.get(ids[clamp(ids.indexOf(id) + move, 0, ids.length - 1)])!.focus(); }
  });
}
hint.addEventListener('click', () => { takeOver(); const ids = shown(); open(ids.find((id) => picked.has(id)) ?? ids[made % (ids.length - 1)]); });
more.addEventListener('click', () => {
  if (mode === 'auto') return;
  show('full');
  (full.classList.contains('plain') ? full : sizeButton(20)).focus({ preventScroll: true });
});
for (const item of full.querySelectorAll<HTMLButtonElement>('[data-size-of]')) item.addEventListener('click', () => { if (mode === 'visitor') choose(Number(item.dataset.sizeOf)); });
// Like Windows: it opens under the mouse, and a tap or a key opens it too.
for (const item of [others, sizeButton(20)]) item.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse' || mode === 'auto') return;
  unfold(item === others);
  item.focus({ preventScroll: true });
});
others.addEventListener('click', () => {
  if (mode === 'auto') return;
  unfold(true);
  inner.querySelector('button')!.focus({ preventScroll: true });
  // On a phone it can end below the edge of the screen.
  inner.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
});
one('[data-editor]').addEventListener('click', () => {
  if (mode === 'auto') return;
  close();
  document.querySelector('#extras')!.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
});
one('[data-restart]').addEventListener('click', () => { clear(); mode = still ? 'visitor' : 'auto'; hero.classList.remove('mine'); if (still) picture(); else { resume(); update(); } });

stage.addEventListener('keydown', (event) => {
  if (!menu || mode === 'auto') return;
  if (event.key === 'Escape' || event.key === 'Tab') { if (event.key === 'Escape') event.preventDefault(); return close(event.key === 'Escape'); }
  const isInside = inner.contains(document.activeElement);
  if (event.key === 'ArrowRight' && document.activeElement === others) { event.preventDefault(); return others.click(); }
  if (event.key === 'ArrowLeft' && isInside) { event.preventDefault(); unfold(false); return others.focus({ preventScroll: true }); }
  const items = [...(menu === 'short' ? short : isInside ? inner : full).querySelectorAll<HTMLButtonElement>('button')].filter((item) => item.offsetParent && (isInside || !inner.contains(item)));
  const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!move || !items.length) return;
  event.preventDefault();
  items[(items.indexOf(document.activeElement as HTMLButtonElement) + move + items.length) % items.length].focus();
});
document.addEventListener('pointerdown', (event) => {
  if (menu && mode === 'visitor' && !(event.target as Element).closest('.menu')) close();
});
for (const node of [short, full]) node.addEventListener('contextmenu', (event) => event.preventDefault());

/* ---------- Time ---------- */

let paused = false;
let visible = true;
let last = 0;
let request = 0;

function tick(now: number) {
  step(Math.min(0.05, (now - last) / 1000));
  last = now;
  draw();
  request = requestAnimationFrame(tick);
}

function update() {
  const run = visible && !document.hidden && !still && !paused;
  hero.classList.toggle('off', !run);
  button.classList.toggle('off', paused);
  button.setAttribute('aria-label', (paused ? button.dataset.play : button.dataset.pause)!);
  cancelAnimationFrame(request);
  if (run) { last = performance.now(); request = requestAnimationFrame(tick); } else draw();
}

/** For people who asked for less motion: one video already went through. */
function picture() {
  enqueue('capybara', 20);
  for (const job of jobs.splice(0)) { job.film.remove(); deliver(job); }
  status.textContent = '';
  mood.joy = 1;
  draw();
}

button.addEventListener('click', () => { paused = !paused; update(); });
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
document.addEventListener('visibilitychange', update);
new ResizeObserver(() => { m = measure(); if (paused || still) draw(); }).observe(stage);

const moment = Number(new URLSearchParams(location.search).get('t'));
if (moment) paused = true;
void document.fonts.ready.then(() => {
  m = measure();
  if (still) picture();
  else for (let t = 0; t < moment; t += 1 / 60) step(1 / 60);
  update();
});
