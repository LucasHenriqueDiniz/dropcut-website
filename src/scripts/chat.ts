// The conversation on the first screen. It only knows how to add things at the
// end; the list sits at the bottom of its box, so there is nothing to scroll.
import { bird, cat } from '../scene/capybara.js';
import { drawWorker } from '../scene/worker.js';
import type { Friend } from '../lib/chatter';

const KEEP = 40;

function make(tag: string, className: string, text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** A round picture of someone, drawn once. */
function face(color: string, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 112;
  const g = canvas.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, 112, 112);
  draw(g);
  return `url(${canvas.toDataURL('image/webp', 0.9)})`;
}

export class Chat {
  private log: HTMLElement;
  private typists: HTMLElement;
  private words: DOMStringMap;
  private start: Node[];
  private last = '';
  private minute = 0;
  private shown = '';

  constructor(private root: HTMLElement, private still: boolean) {
    this.log = root.querySelector('ol')!;
    this.typists = root.querySelector('[data-typing]')!;
    this.words = root.dataset;
    this.start = [...this.log.children].map((node) => node.cloneNode(true));
    this.reset();
    const paint = {
      you: face('#ffc928', (g) => { g.translate(38, 148); g.scale(0.56, 0.56); drawWorker(g, { t: 1 }); }),
      kitty: face('#1b7f86', (g) => cat(g, 56, 62, 1)),
      bird: face('#7a4fd0', (g) => { g.translate(56, 74); g.scale(1.9, 1.9); bird(g, 0, 0, 0.3); }),
    };
    for (const [who, picture] of Object.entries(paint)) root.style.setProperty(`--${who}`, picture);
  }

  reset() {
    this.log.replaceChildren(...this.start.map((node) => node.cloneNode(true)));
    this.last = 'you';
    this.minute = 41;
    this.typing([]);
  }

  say(from: Friend, text: string) {
    this.add(from, make('p', 'text', text));
  }

  /** Puts a video in the conversation and returns a way to react to it. */
  send(file: string, name: string, size: string) {
    this.minute = (this.minute + 1) % 60;
    const card = make('div', `card thumb-${file}`);
    card.append(make('i', 'play'), make('b', '', size));
    const block = make('div', 'attached');
    block.append(card, make('p', 'name', name));
    this.add('you', block);
    let pill: HTMLElement | undefined;
    let count = 0;
    return (emoji: string) => {
      count += 1;
      if (!pill) { pill = make('p', 'reaction'); block.append(pill); }
      pill.replaceChildren(emoji, make('b', '', String(count)));
      if (!this.still) pill.animate([{ transform: 'scale(0.5)' }, { transform: 'scale(1.2)' }, { transform: 'none' }], 260);
    };
  }

  typing(names: Friend[]) {
    const key = names.join();
    if (key === this.shown) return;
    this.shown = key;
    this.typists.classList.toggle('on', names.length > 0);
    if (names.length) this.typists.lastElementChild!.textContent = names.length > 1 ? this.words.both! : this.words.one!.replace('{name}', this.words[names[0]]!);
  }

  private add(who: Friend | 'you', body: HTMLElement) {
    const item = make('li', who);
    if (who !== this.last) {
      item.classList.add('first');
      const title = make('p', 'who');
      title.append(make('b', '', this.words[who]), make('time', '', `${this.words.today} 21:${String(this.minute).padStart(2, '0')}`));
      item.append(make('i', 'avatar'), title);
    }
    this.last = who;
    item.append(body);
    this.log.append(item);
    while (this.log.children.length > KEEP) this.log.firstElementChild!.remove();
    this.log.parentElement!.scrollTop = 0;
    if (!this.still) this.log.animate([{ transform: `translateY(${item.offsetHeight}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' });
  }
}
