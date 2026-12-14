import type { ArenaTheme, CharacterId } from '../types/game';

export interface ArcadeDialogueLine {
  speaker: 'p1' | 'opponent';
  text: string;
}

export interface ArcadeStageNode {
  stageNum: number;
  opponentId: CharacterId;
  theme: ArenaTheme;
  title: string;
  dialogue: ArcadeDialogueLine[];
}

export interface ArcadeRoute {
  fighterId: CharacterId;
  tagline: string;
  stages: ArcadeStageNode[];
  epilogue: {
    title: string;
    biome: ArenaTheme;
    subtitle: string;
    paragraphs: string[];
  };
}

export const ARCADE_ROUTES: Record<string, ArcadeRoute> = {
  neon_crab: {
    fighterId: 'neon_crab',
    tagline: 'REIVINDICANDO O TRONO DE VOLTS E QUITINA',
    stages: [
      {
        stageNum: 1,
        opponentId: 'curupira',
        theme: 'gothic_jungle',
        title: 'ATTO I · FAÍSCAS NA MATA',
        dialogue: [
          { speaker: 'p1', text: 'Saia da frente, guardião de cipó! O neon do abismo vai iluminar esta selva.' },
          { speaker: 'opponent', text: 'Fogo estranho não entra na mata sem pagar tributo, crustáceo arrogante!' },
        ],
      },
      {
        stageNum: 2,
        opponentId: 'musg',
        theme: 'enchanted_igapo',
        title: 'ATTO II · CORRENTE DO IGAPÓ',
        dialogue: [
          { speaker: 'opponent', text: 'Água turva conduz choque... mas o lodo do igapó engole tua carapaça.' },
          { speaker: 'p1', text: 'Vamos descobrir quantos amperes aguentam tuas algas!' },
        ],
      },
      {
        stageNum: 3,
        opponentId: 'neon_crab',
        theme: 'crystal_cavern',
        title: 'ATTO III · ESPELHO DE QUARTZO',
        dialogue: [
          { speaker: 'p1', text: 'Uma cópia gerada pelos cristais? Só cabe um rei bioluminescente aqui.' },
          { speaker: 'opponent', text: 'Clack-zzt! Frequência idêntica. Sobrecarga autorizada!' },
        ],
      },
      {
        stageNum: 4,
        opponentId: 'soul_reaper',
        theme: 'crimson_citadel',
        title: 'ATTO IV · FOICE CONTRA PLASMA',
        dialogue: [
          { speaker: 'opponent', text: 'Sua alma elétrica faria um belo troféu na fornalha do submundo.' },
          { speaker: 'p1', text: 'Tenta cortar alta tensão com essa lâmina enferrujada!' },
        ],
      },
      {
        stageNum: 5,
        opponentId: 'obsidian_titan',
        theme: 'gothic_castle',
        title: 'ATO FINAL · CURTO-CIRCUITO REAL',
        dialogue: [
          { speaker: 'opponent', text: 'O BESTIÁRIO EXIGE SUBMISSÃO. CURVE-SE AO TITÃ DE OBSIDIANA.' },
          { speaker: 'p1', text: 'Eu não me curvo! Vou fritar esse trono inteiro com um milhão de volts!' },
        ],
      },
    ],
    epilogue: {
      title: 'O REINO BIOLUMINESCENTE',
      biome: 'crystal_cavern',
      subtitle: 'NEON CRAB · SOBERANO DOS CRISTAIS ABISSAIS',
      paragraphs: [
        'Com o Titã reduzido a cinzas vitrificadas, Neon Crab redirecionou toda a energia da Cidadela para os veios subterrâneos da Caverna de Cristais.',
        'Hoje suas antenas pulsam como um farol indomável entre o abismo e a superfície — lembrando a cada desafiante que o rei dos recifes nunca se apaga.',
      ],
    },
  },
  curupira: {
    fighterId: 'curupira',
    tagline: 'CAÇADOR DA BRASA VIVA E PROTETOR DO IGAPÓ',
    stages: [
      {
        stageNum: 1,
        opponentId: 'musg',
        theme: 'enchanted_igapo',
        title: 'ATTO I · PACTO DAS ÁGUAS',
        dialogue: [
          { speaker: 'p1', text: 'A névoa anda inquieta, Musg. Precisamos testar tua força antes da travessia.' },
          { speaker: 'opponent', text: 'As raízes submersas respondem ao teu fogo, Curupira. Mostra o passo virado!' },
        ],
      },
      {
        stageNum: 2,
        opponentId: 'neon_crab',
        theme: 'gothic_oasis',
        title: 'ATTO II · CINZAS NO OÁSIS',
        dialogue: [
          { speaker: 'opponent', text: 'Cabelo em chamas no meio do oásis? Isso vai dar um belo vapor!' },
          { speaker: 'p1', text: 'Minhas pegadas enganam teus olhos, invasor do fundo do mar!' },
        ],
      },
      {
        stageNum: 3,
        opponentId: 'soul_reaper',
        theme: 'crystal_cavern',
        title: 'ATTO III · COLHEITA PROIBIDA',
        dialogue: [
          { speaker: 'opponent', text: 'As almas da floresta estão atrasadas na minha lista, garoto.' },
          { speaker: 'p1', text: 'Nenhuma semente nem espírito da mata sai por esse portão enquanto eu estiver de pé!' },
        ],
      },
      {
        stageNum: 4,
        opponentId: 'curupira',
        theme: 'sunset_abyss',
        title: 'ATTO IV · ESPELHO DE BRASA',
        dialogue: [
          { speaker: 'p1', text: 'Uma sombra com meus passos? O abismo tenta imitar o guardião.' },
          { speaker: 'opponent', text: 'O fogo sem raiz consome a própria floresta!' },
        ],
      },
      {
        stageNum: 5,
        opponentId: 'obsidian_titan',
        theme: 'gothic_castle',
        title: 'ATO FINAL · FOGO DA MATA ANTIGA',
        dialogue: [
          { speaker: 'opponent', text: 'A NATUREZA É PASSAGEIRA. A PEDRA ARCANO É ETERNA.' },
          { speaker: 'p1', text: 'Até a rocha mais fria racha quando a raiz e a brasa atacam juntas!' },
        ],
      },
    ],
    epilogue: {
      title: 'A FLORESTA QUE REJEITOU A COROA',
      biome: 'enchanted_igapo',
      subtitle: 'CURUPIRA · GUARDIÃO ETERNO DO IGAPÓ ASSOMBRADO',
      paragraphs: [
        'Deixando as ruínas do Castelo Arcano para trás, Curupira retornou ao Igapó Assombrado levando apenas a semente da chama primordial.',
        'Onde seus pés invertidos tocam a margem, a névoa esmeralda se ergue como muralha viva — fechando o bestiário para sempre aos predadores.',
      ],
    },
  },
  soul_reaper: {
    fighterId: 'soul_reaper',
    tagline: 'CONTAGEM DE ALMAS ATÉ O SUBMUNDO TRANSBORDAR',
    stages: [
      {
        stageNum: 1,
        opponentId: 'neon_crab',
        theme: 'crystal_cavern',
        title: 'ATTO I · PRIMEIRA COTA',
        dialogue: [
          { speaker: 'p1', text: 'O inferno anda com espaço de sobra. Sua carapaça vai inaugurar a leva.' },
          { speaker: 'opponent', text: 'Cuidado com os choques, caveira. Eu mordo de volta!' },
        ],
      },
      {
        stageNum: 2,
        opponentId: 'curupira',
        theme: 'gothic_jungle',
        title: 'ATTO II · CHAMA EMPRESTADA',
        dialogue: [
          { speaker: 'opponent', text: 'Recolha essa foice antes que eu incendeie teu manto inteiro!' },
          { speaker: 'p1', text: 'Fogo não assusta quem já saiu da fornalha abissal.' },
        ],
      },
      {
        stageNum: 3,
        opponentId: 'musg',
        theme: 'enchanted_igapo',
        title: 'ATTO III · CARNE DE LODO',
        dialogue: [
          { speaker: 'p1', text: 'Até espíritos da água deixam rastro no livro dos condenados.' },
          { speaker: 'opponent', text: 'O rio não entrega seus filhos sem arrastar tua lâmina para o fundo!' },
        ],
      },
      {
        stageNum: 4,
        opponentId: 'soul_reaper',
        theme: 'crimson_citadel',
        title: 'ATTO IV · RIVAL NA CIDADELA',
        dialogue: [
          { speaker: 'opponent', text: 'Um ceifador usurpador na minha cidadela carmesim?' },
          { speaker: 'p1', text: 'Só há cargo para um colecionador de almas no Grimm Marã!' },
        ],
      },
      {
        stageNum: 5,
        opponentId: 'obsidian_titan',
        theme: 'gothic_castle',
        title: 'ATO FINAL · SENTENÇA DE OBSIDIANA',
        dialogue: [
          { speaker: 'opponent', text: 'NEM A MORTE PODE COLHER O QUE FOI TALHADO EM OBSIDIANA.' },
          { speaker: 'p1', text: 'Então minha foice vai partir a própria estátua até encontrar o núcleo!' },
        ],
      },
    ],
    epilogue: {
      title: 'A PORTA DE FERRO LOTADA',
      biome: 'crimson_citadel',
      subtitle: 'SOUL REAPER · SENHOR DA CIDADELA CARMESIM',
      paragraphs: [
        'Quando o núcleo de obsidiana rachou sob o último golpe da foice, centenas de espectros do bestiário foram selados de uma só vez.',
        'Da alta torre da Cidadela Carmesim, Soul Reaper contempla a lista enfim completa — pronto para recomeçar a contagem ao menor sinal de rebelião.',
      ],
    },
  },
  musg: {
    fighterId: 'musg',
    tagline: 'A CORRENTEZA DO FOLCLORE CONTRA O ABISMO',
    stages: [
      {
        stageNum: 1,
        opponentId: 'neon_crab',
        theme: 'gothic_oasis',
        title: 'ATTO I · ÁGUA CONTRA RAIO',
        dialogue: [
          { speaker: 'opponent', text: 'Sai da poça, monstro de limo! Esse oásis é meu território.' },
          { speaker: 'p1', text: 'Quem nasce nas nascentes do rio não teme criatura de poça rasa.' },
        ],
      },
      {
        stageNum: 2,
        opponentId: 'curupira',
        theme: 'gothic_jungle',
        title: 'ATTO II · PROVA DA ALIANÇA',
        dialogue: [
          { speaker: 'p1', text: 'As correntezas sentiram a fenda se abrir perto do Castelo. Me ajude a medir a força!' },
          { speaker: 'opponent', text: 'Então segura firme, Caboclo! Não vou pegar leve no treino.' },
        ],
      },
      {
        stageNum: 3,
        opponentId: 'soul_reaper',
        theme: 'sunset_abyss',
        title: 'ATTO III · MARÉ NO CREPÚSCULO',
        dialogue: [
          { speaker: 'opponent', text: 'O lodo fede a túmulo velho, criatura do rio.' },
          { speaker: 'p1', text: 'E a tua capa vai afundar no primeiro redemoinho!' },
        ],
      },
      {
        stageNum: 4,
        opponentId: 'musg',
        theme: 'enchanted_igapo',
        title: 'ATTO IV · SOMBRA SUBMERSA',
        dialogue: [
          { speaker: 'p1', text: 'O reflexo nas águas negras tomou forma própria...' },
          { speaker: 'opponent', text: 'Apenas o verdadeiro Caboclo d’Água comanda a maré do igapó!' },
        ],
      },
      {
        stageNum: 5,
        opponentId: 'obsidian_titan',
        theme: 'gothic_castle',
        title: 'ATO FINAL · ENCHENTE NA CATEDRAL',
        dialogue: [
          { speaker: 'opponent', text: 'SUA MARÉ NÃO ALCANÇA A ALTURA DESTE TRONO.' },
          { speaker: 'p1', text: 'A água paciente derruba qualquer rocha. Sinta o peso do rio inteiro!' },
        ],
      },
    ],
    epilogue: {
      title: 'CORRENTEZA SEM BARREIRAS',
      biome: 'sunset_abyss',
      subtitle: 'MUSG · SENHOR DAS MARÉS DO BESTIÁRIO',
      paragraphs: [
        'Após afogar as chamas arcanas do Castelo no último assalto, Musg guiou as águas do igapó até apagar as fissuras do Abismo Crepuscular.',
        'Hoje seu assobio ecoa entre rochas e igarapés — avisando que o equilíbrio das águas profundas foi restaurado.',
      ],
    },
  },
};

export function getArcadeRoute(charId: CharacterId): ArcadeRoute {
  return ARCADE_ROUTES[charId] ?? ARCADE_ROUTES.soul_reaper;
}
