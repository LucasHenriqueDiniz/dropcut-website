import type { Lang } from './copy';

/** The files of the folder on the first screen. Sizes in MB. */
export const FILES = {
  capybara: { mb: 409, video: true },
  zombie: { mb: 236, video: true },
  cake: { mb: 96, video: true },
  cat: { mb: 14, video: true },
  essay: { mb: 1, video: false },
} as const;
export type FileId = keyof typeof FILES;
export type VideoId = Exclude<FileId, 'essay'>;

export type Friend = 'kitty' | 'bird';
export interface Reply { from: Friend; text: string }
type Line = readonly [Friend, string];

/** What the free plan and Nitro Basic take, in MB. */
const FREE = 20;
const BASIC = 50;

/** The size that comes out: a little under the limit, or the file as it was. */
export const outcome = (file: FileId, target: number) => (FILES[file].mb <= target ? FILES[file].mb : target - 1);
export const alreadyFits = (file: FileId, target: number) => FILES[file].mb <= target;

const pt = {
  first: {
    capybara: [['kitty', 'AAAAA que perfeito'], ['bird', 'anda de skate melhor que eu']],
    zombie: [['bird', 'corre que ele tá atrás de você'], ['kitty', 'esse jogo é seu? que daora']],
    cake: [['kitty', 'vó lendária'], ['bird', 'guarda um pedaço pra mim']],
    cat: [['bird', 'KKKKK coitado'], ['kitty', 'caiu de pé, 10/10']],
  },
  again: [['kitty', 'de novo?'], ['bird', 'esse eu já decorei'], ['kitty', 'tá em looping isso aí?'], ['bird', 'ok, agora virou meme']],
  small: [['bird', '9 MB? coube até no bolso'], ['kitty', 'economizou até no pixel'], ['bird', 'leve igual uma pena']],
  basic: [['kitty', '49 MB? alguém assinou o Nitro Basic'], ['bird', 'olha quem tá pagando']],
  nitro: [['bird', 'tá de Nitro, chique'], ['kitty', 'esse aí nem comprime mais, tá rico'], ['bird', 'me dá um Nitro também']],
  fits: [['kitty', 'esse já cabia, era só arrastar'], ['bird', '14 MB passava direto né']],
  flood: [['kitty', 'calma, deixa eu ver um'], ['bird', 'meu wi-fi pediu arrego'], ['kitty', 'é maratona?']],
} satisfies Replies;

const en = {
  first: {
    capybara: [['kitty', 'OMG this is perfect'], ['bird', 'skates better than me']],
    zombie: [['bird', 'run, it is right behind you'], ['kitty', 'wait, is that your game? so cool']],
    cake: [['kitty', 'grandma is a legend'], ['bird', 'save me a slice']],
    cat: [['bird', 'LMAO poor thing'], ['kitty', 'landed on its feet, 10/10']],
  },
  again: [['kitty', 'again?'], ['bird', 'I know this one by heart'], ['kitty', 'is this on a loop?'], ['bird', 'ok it is a meme now']],
  small: [['bird', '9 MB? fits in a pocket'], ['kitty', 'even the pixels are on a diet'], ['bird', 'light as a feather']],
  basic: [['kitty', '49 MB? someone got Nitro Basic'], ['bird', 'look who is paying']],
  nitro: [['bird', 'ooh, fancy, someone has Nitro'], ['kitty', 'too rich to compress now'], ['bird', 'gift me Nitro too']],
  fits: [['kitty', 'that one already fit, just drag it in'], ['bird', '14 MB was fine as it was']],
  flood: [['kitty', 'slow down, let me watch one'], ['bird', 'my wifi gave up'], ['kitty', 'is this a marathon?']],
} satisfies Replies;

interface Replies {
  first: Record<VideoId, readonly Line[]>;
  again: readonly Line[]; small: readonly Line[]; basic: readonly Line[]; nitro: readonly Line[]; fits: readonly Line[]; flood: readonly Line[];
}
const replies: Record<Lang, Replies> = { pt, en };

/** How many people laughed, per video. */
export const REACTIONS: Record<VideoId, string> = { capybara: '🛹', zombie: '🧟', cake: '🎂', cat: '🙀' };

/** Remembers what was sent, so that the same joke does not come twice in a row. */
export class Friends {
  private used = new Map<string, number>();
  private sent = new Map<string, number>();
  private lang: Lang;
  constructor(lang: Lang) { this.lang = lang; }

  private next(kind: string, lines: readonly Line[]): Reply {
    const at = this.used.get(kind) ?? 0;
    this.used.set(kind, at + 1);
    const [from, text] = lines[at % lines.length];
    return { from, text };
  }

  /** `waiting` is how many videos are still on their way. */
  answer(file: VideoId, target: number, waiting: number): Reply[] {
    const lines = replies[this.lang];
    const times = (this.sent.get(file) ?? 0) + 1;
    this.sent.set(file, times);
    if (waiting >= 3) return times % 2 ? [this.next('flood', lines.flood)] : [];
    if (target > BASIC) return [this.next('nitro', lines.nitro)];
    if (target > FREE && !alreadyFits(file, FREE)) return [this.next('basic', lines.basic)];
    if (times > 1) return [this.next('again', lines.again)];
    if (alreadyFits(file, target)) return [this.next(`first-${file}`, lines.first[file]), this.next('fits', lines.fits)];
    if (target < FREE) return [this.next('small', lines.small)];
    return lines.first[file].map(([from, text]) => ({ from, text }));
  }
}
