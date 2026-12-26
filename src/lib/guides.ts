import type { Lang } from './copy';
import { RECORDING, plan } from './planner.ts';

// The two pages that answer what people search for. The limits were read on the
// pages of Discord linked below. When one changes, change it here and in CHECKED.

export type GuideId = 'limits' | 'howto';
export const PATHS: Record<GuideId, Record<Lang, string>> = {
  limits: { pt: '/limite-de-video-do-discord/', en: '/en/discord-video-size-limit/' },
  howto: { pt: '/como-comprimir-video-para-discord/', en: '/en/compress-video-for-discord-windows/' },
};
export const PUBLISHED = '2026-12-26';
/** The day somebody last read the pages of Discord. */
export const CHECKED = '2026-12-26';
export const checkedOn = (lang: Lang) => new Date(`${CHECKED}T12:00:00Z`).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US', lang === 'pt' ? { timeZone: 'UTC' } : { timeZone: 'UTC', dateStyle: 'long' });

const HELP = 'https://support.discord.com/hc';
export const SOURCES: Record<'files' | 'nitro' | 'boosts', Record<Lang, string>> = {
  files: { pt: `${HELP}/pt-br/articles/25444343291031-FAQ-sobre-anexos-de-arquivos`, en: `${HELP}/en-us/articles/25444343291031-File-Attachments-FAQ` },
  nitro: { pt: `${HELP}/pt-br/articles/115000435108-O-que-s%C3%A3o-Nitro-e-Nitro-Basic`, en: `${HELP}/en-us/articles/115000435108-What-are-Nitro-Nitro-Basic` },
  boosts: { pt: `${HELP}/pt-br/articles/360028038352-FAQ-do-Impulsionamento-de-Servidor`, en: `${HELP}/en-us/articles/360028038352-Server-Boosting-FAQ` },
};

export const LIMITS = [
  { id: 'free', mb: 20, source: 'files' },
  { id: 'basic', mb: 50, source: 'nitro' },
  { id: 'nitro', mb: 1024, source: 'nitro' },
  { id: 'level2', mb: 50, source: 'boosts' },
  { id: 'level3', mb: 100, source: 'boosts' },
] as const;
export const sizeName = (mb: number) => (mb >= 1024 ? `${mb / 1024}\u00a0GB` : `${mb}\u00a0MB`);

/** The longest video that keeps this height in this size, with the choices of the app. */
export function longest(mb: number, height: number) {
  let seconds = 5;
  for (let next = 10; next < 6 * 3600; next += 5) {
    const answer = plan(mb, next, RECORDING);
    if (!answer.fits || answer.height < height) break;
    seconds = next;
  }
  const minutes = seconds / 60;
  if (minutes >= 60) return `${Math.floor(minutes / 60)}\u00a0h ${Math.floor(minutes % 60)}\u00a0min`;
  const rest = Math.floor((seconds % 60) / 10) * 10;
  return minutes < 5 && rest ? `${Math.floor(minutes)}\u00a0min ${rest}\u00a0s` : `${Math.floor(minutes)}\u00a0min`;
}

// Run on a Windows machine with HandBrake 1.12: a moving, grainy recording of each
// length, average bitrate, multi-pass. `made` is what came out, in MB.
export const BITRATES = [
  { seconds: 30, kbps: 4800, height: '1080p', made: 17.8 },
  { seconds: 60, kbps: 2350, height: '720p', made: 18 },
  { seconds: 120, kbps: 1100, height: '720p', made: 18.1 },
  { seconds: 180, kbps: 650, height: '480p', made: 17.5 },
  { seconds: 300, kbps: 330, height: '480p', made: 17.8 },
];

const pt = {
  home: 'Início',
  by: 'O DropCut é um projeto independente, sem ligação com o Discord.',
  limits: {
    nav: 'Limites do Discord',
    title: 'Limite de vídeo do Discord em 2026: 20 MB, 50 MB ou 1 GB',
    description: 'Qual o tamanho máximo de vídeo no Discord: 20 MB na conta grátis, 50 MB no Nitro Basic, 1 GB no Nitro e até 100 MB em servidor com impulso. Com a fonte oficial.',
    h1: ['Qual é o limite de vídeo do Discord?', '20\u00a0MB na conta grátis.'],
    lead: 'Vale para cada arquivo. Com Nitro Basic são 50\u00a0MB, com Nitro, 1\u00a0GB, e um servidor com impulsos pode aumentar o seu.',
    checked: 'Conferido nas páginas do Discord em',
    scale: 'Desenho em escala',
    scaleAlt: 'Quatro filmes desenhados em escala: o de 20\u00a0MB é bem pequeno perto do de 1\u00a0GB.',
    plans: { free: 'Grátis', basic: 'Nitro Basic', nitro: 'Nitro', level2: 'Servidor nível 2', level3: 'Servidor nível 3' },
    details: { free: '', basic: '', nitro: '', level2: '7 impulsos. Vale para todos, só naquele servidor.', level3: '14 impulsos. Vale para todos, só naquele servidor.' },
    table: 'O limite de cada plano.',
    head: ['Plano', 'Por arquivo', 'Vídeo que cabe em 720p', 'Fonte oficial'],
    sources: { files: 'Anexos de arquivos', nitro: 'Nitro e Nitro Basic', boosts: 'Impulsos de servidor' },
    upTo: 'cerca de',
    note: 'A duração é a conta do DropCut para um vídeo em 1080p e 30 quadros por segundo.',
    extra: 'O Discord está testando outros números: alguns servidores podem comprar 250\u00a0MB, e algumas contas podem ter um limite maior.',
    look: 'Como fica um vídeo de 20\u00a0MB.',
    lookText: 'O mesmo pedaço da tela, bem de perto. Quanto mais longo o vídeo, menos detalhe sobra.',
    lookAlt: 'Pedaço ampliado de um jogo, em um vídeo de 20\u00a0MB com',
    lookLink: 'Compare com o original e com outros tamanhos',
    facts: 'O que confunde.',
    items: [
      ['Leu 10\u00a0MB em outro lugar?', 'Era o limite da conta grátis até agosto de 2026. O do Nitro também mudou: era 500\u00a0MB.'],
      ['O Discord confere antes de comprimir', 'O arquivo já tem de estar abaixo do limite quando você manda, no PC e no celular.'],
      ['Impulso não vai junto com você', 'Na conversa privada e nos outros servidores, vale o limite da sua conta.'],
    ],
    next: 'Passou do limite?',
    nextText: 'Dá para diminuir o vídeo no próprio PC, de graça.',
    nextLink: 'Ver como comprimir no Windows',
  },
  howto: {
    nav: 'Como comprimir',
    title: 'Como comprimir vídeo para o Discord no Windows, grátis',
    description: 'Dois jeitos grátis de deixar o vídeo com menos de 20 MB no Windows 10 e 11: pelo botão direito, com o DropCut, ou à mão, com o HandBrake e uma tabela pronta.',
    h1: ['Como comprimir vídeo para o Discord', 'no Windows, de graça.'],
    lead: 'A conta grátis aceita até 20\u00a0MB por arquivo. Nestes dois jeitos, o vídeo não sai do seu PC.',
    limitLink: 'Ver o limite de cada plano',
    ways: [
      ['Com o DropCut', 'Botão direito, e ele acerta o tamanho sozinho.'],
      ['Com o HandBrake', 'Mais passos, e você manda em tudo.'],
    ],
    drop: 'Com o DropCut: botão direito.',
    dropBefore: ['Instale uma vez.', 'São 32\u00a0MB. Depois é sempre assim:'],
    hand: 'Com o HandBrake: você faz a conta.',
    handText: 'É um programa grátis e de código aberto, para Windows, Mac e Linux. Ele tem perfis de 10 e 25\u00a0MB, mas não de 20. Por isso a tabela.',
    steps: [
      ['Baixe em handbrake.fr', 'Ele também precisa do .NET Desktop Runtime 10, da Microsoft.'],
      ['Arraste o vídeo para a janela', 'Espere ele ler o arquivo.'],
      ['Em “Dimensões”, mude o “Limite de Resolução”', 'Use o que está na tabela.'],
      ['Em “Vídeo”, marque “Taxa de Bits Média”', 'Escreva o número da tabela e ligue “Codificação multipassos”.'],
      ['Clique em “Iniciar Conversão”', 'O arquivo novo vai para a pasta de “Salvar Como”. Veja o tamanho e arraste para a conversa.'],
    ],
    rates: 'Números para ficar abaixo de 20\u00a0MB',
    ratesHead: ['Até', 'Taxa de bits', 'Resolução', 'Saiu com'],
    ratesNote: 'Testado no HandBrake 1.12, com o som em 160\u00a0kbps.',
    longer: 'Passou de 5 minutos? Corte, ou suba no YouTube como “não listado” e mande o link.',
    photoAlt: 'Janela do HandBrake na aba Vídeo, com a taxa de bits média em 2350 e a codificação multipassos ligada',
    compare: 'Qual usar?',
    compareHead: ['', 'DropCut', 'HandBrake', 'Site'],
    rows: [
      ['O vídeo sai do PC?', 'Não', 'Não', 'Em muitos, sim. Alguns comprimem no navegador.'],
      ['Precisa instalar?', 'Sim', 'Sim, e o .NET também', 'Não'],
      ['Acerta 20\u00a0MB sozinho?', 'Sim', 'Não, você usa a tabela', 'Depende do site'],
      ['Tem fila ou limite de envio?', 'Não', 'Não', 'Alguns têm'],
      ['Assinatura digital', 'Ainda não tem', 'Tem', 'Não se aplica'],
      ['Onde funciona', 'Windows 10 e 11', 'Windows, Mac e Linux', 'Qualquer navegador'],
      ['Bom para', 'Mandar clipe sempre', 'Escolher cada detalhe', 'Uma vez só, em um PC que não é seu'],
    ],
    worse: 'O que o DropCut tem de pior.',
    worseItems: [
      ['Você precisa instalar', 'Se for um vídeo só, um site resolve sem instalar nada.'],
      ['O Windows mostra um aviso', 'O programa ainda não tem assinatura digital, e o Windows não sabe quem fez. Leia o aviso e confira se o arquivo é o nosso antes de abrir.'],
      ['Só existe para Windows', 'No Mac e no Linux, use o HandBrake.'],
    ],
    check: 'O SHA-256 do instalador tem de ser este:',
    checkHow: 'Para ver o do seu arquivo, abra o Terminal na pasta dele e rode:',
    antivirus: 'Deixe o antivírus ligado. Se ele reclamar, não abra o arquivo e conte no GitHub.',
    reportLink: 'Contar no GitHub',
  },
};

const en: typeof pt = {
  home: 'Home',
  by: 'DropCut is an independent project, not connected to Discord.',
  limits: {
    nav: 'Discord limits',
    title: 'Discord video size limit in 2026: 20 MB, 50 MB or 1 GB',
    description: 'The maximum video size on Discord: 20 MB on a free account, 50 MB with Nitro Basic, 1 GB with Nitro and up to 100 MB in a boosted server. With the official sources.',
    h1: ['What is the Discord video size limit?', '20\u00a0MB on a free account.'],
    lead: 'It counts for each file. Nitro Basic goes up to 50\u00a0MB, Nitro up to 1\u00a0GB, and a boosted server can raise yours.',
    checked: 'Checked on the pages of Discord on',
    scale: 'Drawn to scale',
    scaleAlt: 'Four films drawn to scale: the 20\u00a0MB one is tiny beside the 1\u00a0GB one.',
    plans: { free: 'Free', basic: 'Nitro Basic', nitro: 'Nitro', level2: 'Level 2 server', level3: 'Level 3 server' },
    details: { free: '', basic: '', nitro: '', level2: '7 boosts. For everyone, only in that server.', level3: '14 boosts. For everyone, only in that server.' },
    table: 'The limit of each plan.',
    head: ['Plan', 'Per file', 'Video that fits in 720p', 'Official source'],
    sources: { files: 'File attachments', nitro: 'Nitro and Nitro Basic', boosts: 'Server boosting' },
    upTo: 'about',
    note: 'The length is what DropCut works out for a video in 1080p at 30 frames per second.',
    extra: 'Discord is testing other numbers: some servers can buy 250\u00a0MB, and some accounts may have a higher limit.',
    look: 'What a 20\u00a0MB video looks like.',
    lookText: 'The same piece of the screen, up close. The longer the video, the less detail is left.',
    lookAlt: 'A piece of a game, enlarged, in a 20\u00a0MB video of',
    lookLink: 'Compare it with the original and with other sizes',
    facts: 'What gets people confused.',
    items: [
      ['Read 10\u00a0MB somewhere else?', 'That was the free limit until August 2026. Nitro changed too: it was 500\u00a0MB.'],
      ['The size is checked before compression', 'The file has to be under the limit when you send it, on the PC and on the phone.'],
      ['A boost does not follow you', 'In private chats and in other servers, the limit of your account counts.'],
    ],
    next: 'Over the limit?',
    nextText: 'You can shrink the video on your own PC, for free.',
    nextLink: 'See how to compress it on Windows',
  },
  howto: {
    nav: 'How to compress',
    title: 'How to compress a video for Discord on Windows, free',
    description: 'Two free ways to get a video under 20 MB on Windows 10 and 11: from the right-click menu with DropCut, or by hand with HandBrake and a table of bitrates.',
    h1: ['How to compress a video for Discord', 'on Windows, for free.'],
    lead: 'A free account takes up to 20\u00a0MB per file. Either way, the video stays on your PC.',
    limitLink: 'See the limit of each plan',
    ways: [
      ['With DropCut', 'Right-click, and it gets the size right by itself.'],
      ['With HandBrake', 'More steps, and you decide everything.'],
    ],
    drop: 'With DropCut: right-click.',
    dropBefore: ['Install it once.', 'It is 32\u00a0MB. After that it always goes like this:'],
    hand: 'With HandBrake: you do the math.',
    handText: 'It is a free, open source app for Windows, Mac and Linux. It has presets for 10 and 25\u00a0MB, but none for 20. That is what the table is for.',
    steps: [
      ['Get it at handbrake.fr', 'It also needs the .NET Desktop Runtime 10, from Microsoft.'],
      ['Drag the video into the window', 'Wait until it reads the file.'],
      ['In “Dimensions”, change the “Resolution Limit”', 'Use the one in the table.'],
      ['In “Video”, pick “Avg Bitrate”', 'Type the number from the table and turn on “Multi-Pass Encoding”.'],
      ['Click “Start Encode”', 'The new file goes to the folder in “Save As”. Look at its size and drag it into the chat.'],
    ],
    rates: 'Numbers to stay under 20\u00a0MB',
    ratesHead: ['Up to', 'Bitrate', 'Resolution', 'Came out with'],
    ratesNote: 'Tested in HandBrake 1.12, with the sound at 160\u00a0kbps.',
    longer: 'Longer than 5 minutes? Trim it, or upload it to YouTube as “unlisted” and send the link.',
    photoAlt: 'The HandBrake window on the Video tab, with the average bitrate at 2350 and multi-pass encoding turned on',
    compare: 'Which one to use?',
    compareHead: ['', 'DropCut', 'HandBrake', 'Website'],
    rows: [
      ['Does the video leave the PC?', 'No', 'No', 'On many, yes. Some compress in the browser.'],
      ['Do you have to install it?', 'Yes', 'Yes, and .NET too', 'No'],
      ['Gets 20\u00a0MB right by itself?', 'Yes', 'No, you use the table', 'Depends on the site'],
      ['A queue or an upload limit?', 'No', 'No', 'Some have one'],
      ['Digital signature', 'Not yet', 'Yes', 'Does not apply'],
      ['Where it works', 'Windows 10 and 11', 'Windows, Mac and Linux', 'Any browser'],
      ['Good for', 'Sending clips all the time', 'Choosing every detail', 'Just once, on a PC that is not yours'],
    ],
    worse: 'Where DropCut is worse.',
    worseItems: [
      ['You have to install it', 'For a single video, a website does it with nothing to install.'],
      ['Windows shows a warning', 'The app has no digital signature yet, so Windows does not know who made it. Read the warning and check that the file is ours before you open it.'],
      ['It is only for Windows', 'On a Mac or on Linux, use HandBrake.'],
    ],
    check: 'The SHA-256 of the installer has to be this one:',
    checkHow: 'To see the one of your file, open Terminal in its folder and run:',
    antivirus: 'Leave your antivirus on. If it complains, do not open the file and tell us on GitHub.',
    reportLink: 'Tell us on GitHub',
  },
};

export const guides = { pt, en };
