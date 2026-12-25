export type Lang = 'pt' | 'en';
export type Look = 'beach' | 'press';

export const SMARTSCREEN = '#aviso';

const pt = {
  html: 'pt-BR',
  title: 'DropCut: corte e comprima vídeo no Windows, grátis',
  description: 'Programa grátis para Windows que corta o seu vídeo e entrega um arquivo do tamanho que o Discord aceita. O vídeo não sai do seu PC.',
  skip: 'Pular para o conteúdo',
  other: { label: 'English', short: 'EN' },
  nav: { how: 'Como funciona', fits: 'Quanto cabe', download: 'Baixar' },
  hero: {
    beach: { title: ['Corta a parte boa.', 'Cabe em 20 MB.'], text: 'DropCut é um programa grátis para Windows. Você escolhe o trecho e o tamanho, e ele entrega um vídeo que o Discord aceita.' },
    press: { title: ['412 MB entram.', '19 MB saem.'], text: 'DropCut corta e comprime o seu vídeo no próprio PC. Grátis, para Windows, no tamanho que o Discord aceita.' },
    button: 'Baixar para Windows',
    meta: (version: string, size: number) => `Versão ${version}, ${size} MB, Windows 10 e 11`,
    warning: 'O Windows vai avisar “editor desconhecido”.',
    warningLink: 'Veja por quê',
    sent: 'Enviado',
    pause: 'Pausar a animação',
    play: 'Continuar a animação',
    slot: 'Limite: 20 MB',
    app: 'Janela do DropCut com um vídeo de 412 MB aberto e a linha do tempo embaixo',
  },
  how: {
    title: 'Solta, corta, salva.',
    steps: [
      ['Solte o vídeo na janela', 'Vale MP4, MOV, MKV, WebM, AVI e outros formatos.'],
      ['Puxe as pontas do corte', 'A linha do tempo mostra as cenas. O resto fica de fora.'],
      ['Escolha o tamanho e salve', 'Você diz 20 MB e o DropCut acerta a qualidade para caber.'],
    ],
    note: 'Gravação do programa. O vídeo de exemplo é um desenho nosso.',
  },
  menu: {
    title: 'Nem precisa abrir o programa.',
    text: 'Clique com o botão direito em um vídeo, aponte para o DropCut e escolha o tamanho. O arquivo novo aparece ao lado do original, que fica como estava.',
    tip: 'No Windows 11, o menu fica em “Mostrar mais opções”. Não gostou? Desligue nas configurações.',
    menuAlt: 'Menu do botão direito do Windows com a opção de comprimir com o DropCut',
    windowAlt: 'Janelinha do DropCut mostrando o progresso da compressão',
  },
  fits: {
    title: 'Quanto vídeo cabe em',
    length: 'Duração do corte',
    size: 'Tamanho do arquivo',
    before: 'Original',
    after: 'Depois do DropCut',
    split: 'Comparar o original com o resultado',
    seconds: 's', minutes: 'min',
    result: (height: number, fps: number) => `${height}p, ${fps} quadros por segundo`,
    sound: 'com som', mute: 'sem som',
    no: 'Não cabe. Corte mais ou escolha um tamanho maior.',
    words: ['Igual ao original, para quem olha.', 'Muito bom na tela do celular.', 'Dá para ver tudo, com menos detalhe.', 'Só para mostrar o que aconteceu.'],
    note: 'Imagens de arquivos salvos pelo DropCut, a partir de um vídeo em 1080p e 60 quadros. Desenho é fácil de comprimir: jogo e filmagem perdem mais detalhe.',
  },
  download: {
    title: 'Baixe e corte o primeiro vídeo hoje.',
    facts: ['Grátis, sem conta e sem marca d’água.', 'O vídeo não sai do seu PC.', 'Windows 10 ou 11, de 64 bits.'],
    warnTitle: 'O Windows vai desconfiar. É assim mesmo.',
    warnText: 'Para não aparecer “editor desconhecido”, o programa precisa de uma assinatura paga, e o DropCut ainda não tem. Na primeira vez:',
    warnSteps: ['Clique em “Mais informações”.', 'Clique em “Executar assim mesmo”.'],
    check: 'O código e todas as versões estão no GitHub, para quem quiser conferir antes.',
    checkLink: 'Ver no GitHub',
  },
  faq: {
    title: 'Perguntas que chegam antes do download',
    items: [
      ['Meu vídeo vai para a internet?', 'Não. O corte e a compressão acontecem no seu PC. O programa só consulta o GitHub para saber se saiu versão nova.'],
      ['Por que 20 MB?', 'É o limite do Discord para quem não paga. Com Nitro Basic são 50 MB, e com Nitro, 1 GB. O DropCut tem botões de 10, 20, 50 e 500 MB e aceita outro número.'],
      ['O arquivo fica mesmo abaixo do limite?', 'Fica um pouco menor que o tamanho escolhido, de propósito. Se o corte for longo demais para caber, ele avisa antes de começar.'],
      ['Precisa de placa de vídeo?', 'Não. Se o PC tiver uma NVIDIA compatível, a exportação usa a placa e termina antes.'],
      ['Tem para Mac ou Linux?', 'Ainda não. Só Windows.'],
    ],
  },
  footer: { by: 'Feito por Lucas Diniz', code: 'Código no GitHub', bug: 'Relatar um problema' },
};

const en: typeof pt = {
  html: 'en',
  title: 'DropCut: trim and compress video on Windows, free',
  description: 'A free Windows app that trims your video and gives you a file in the size Discord accepts. The video never leaves your PC.',
  skip: 'Skip to content',
  other: { label: 'Português', short: 'PT' },
  nav: { how: 'How it works', fits: 'What fits', download: 'Download' },
  hero: {
    beach: { title: ['Keep the good part.', 'Fit it in 20 MB.'], text: 'DropCut is a free Windows app. Pick the part and the size, and it gives you a video Discord accepts.' },
    press: { title: ['412 MB go in.', '19 MB come out.'], text: 'DropCut trims and compresses your video on your own PC. Free, for Windows, in the size Discord accepts.' },
    button: 'Download for Windows',
    meta: (version, size) => `Version ${version}, ${size} MB, Windows 10 and 11`,
    warning: 'Windows will say “unknown publisher”.',
    warningLink: 'See why',
    sent: 'Sent',
    pause: 'Pause the animation',
    play: 'Resume the animation',
    slot: 'Limit: 20 MB',
    app: 'The DropCut window with a 412 MB video open and the timeline below it',
  },
  how: {
    title: 'Drop, trim, save.',
    steps: [
      ['Drop the video on the window', 'It takes MP4, MOV, MKV, WebM, AVI and other formats.'],
      ['Pull the ends of the cut', 'The timeline shows the scenes. The rest stays out.'],
      ['Pick the size and save', 'You say 20 MB and DropCut sets the quality to fit.'],
    ],
    note: 'A recording of the app. The sample video is our own drawing.',
  },
  menu: {
    title: 'You don’t even have to open it.',
    text: 'Right-click a video, point at DropCut and pick the size. The new file shows up next to the original, which stays as it was.',
    tip: 'On Windows 11 the menu is under “Show more options”. Don’t want it? Turn it off in the settings.',
    menuAlt: 'The Windows right-click menu with the option to compress with DropCut',
    windowAlt: 'The small DropCut window showing the progress',
  },
  fits: {
    title: 'How much video fits in',
    length: 'Length of the cut',
    size: 'File size',
    before: 'Original',
    after: 'After DropCut',
    split: 'Compare the original with the result',
    seconds: 's', minutes: 'min',
    result: (height, fps) => `${height}p, ${fps} frames per second`,
    sound: 'with sound', mute: 'no sound',
    no: 'It does not fit. Trim more or pick a bigger size.',
    words: ['Looks the same as the original.', 'Very good on a phone screen.', 'You can see it all, with less detail.', 'Only good to show what happened.'],
    note: 'Pictures from files saved by DropCut, starting from a 1080p video at 60 frames. Drawings are easy to compress: games and camera footage lose more detail.',
  },
  download: {
    title: 'Get it and trim your first video today.',
    facts: ['Free, no account and no watermark.', 'The video stays on your PC.', 'Windows 10 or 11, 64-bit.'],
    warnTitle: 'Windows will be suspicious. That is expected.',
    warnText: 'To get rid of “unknown publisher” an app needs a paid signature, and DropCut does not have one yet. The first time:',
    warnSteps: ['Click “More info”.', 'Click “Run anyway”.'],
    check: 'The code and every version are on GitHub, if you want to check first.',
    checkLink: 'See it on GitHub',
  },
  faq: {
    title: 'Before you download',
    items: [
      ['Does my video go online?', 'No. Trimming and compressing happen on your PC. The app only asks GitHub whether there is a new version.'],
      ['Why 20 MB?', 'It is the Discord limit for people who do not pay. Nitro Basic goes up to 50 MB and Nitro up to 1 GB. DropCut has buttons for 10, 20, 50 and 500 MB and takes any other number.'],
      ['Does the file really stay under the limit?', 'It comes out a little smaller than the size you picked, on purpose. If the cut is too long to fit, the app tells you before it starts.'],
      ['Do I need a graphics card?', 'No. If the PC has a supported NVIDIA card, the export uses it and finishes sooner.'],
      ['Is there a Mac or Linux version?', 'Not yet. Windows only.'],
    ],
  },
  footer: { by: 'Made by Lucas Diniz', code: 'Code on GitHub', bug: 'Report a problem' },
};

export const copy = { pt, en };

/** Addresses of the two languages. The second look only exists in the preview. */
export const pathOf = (lang: Lang, look: Look) => `${lang === 'en' ? '/en/' : '/'}${look === 'press' ? '2/' : ''}`;
