import type { ArenaTheme, CharacterId } from '../types/game';
import { t } from '../i18n';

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
    endingImgSrc: string;
    paragraphs: string[];
  };
}

/**
 * Estrutura enxuta da Torre / Modo Arcade (5 lutas por personagem + tela de encerramento ilustrada).
 * Sem textos longos ou diálogos inventados — base silenciosa limpa para expansões futuras.
 */
export const ARCADE_ROUTES: Record<string, ArcadeRoute> = {
  neon_crab: {
    fighterId: 'neon_crab',
    tagline: t('TORRE ARCADE · 5 LUTAS'),
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: t('LUTA 1 · SELVA GÓTICA'), dialogue: [] },
      { stageNum: 2, opponentId: 'musg', theme: 'enchanted_igapo', title: t('LUTA 2 · IGAPÓ ASSOMBRADO'), dialogue: [] },
      { stageNum: 3, opponentId: 'neon_crab', theme: 'crystal_cavern', title: t('LUTA 3 · CAVERNA DE CRISTAIS'), dialogue: [] },
      { stageNum: 4, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: t('LUTA 4 · CIDADELA CARMESIM'), dialogue: [] },
      { stageNum: 5, opponentId: 'reaper_boss', theme: 'gothic_castle', title: t('FINAL · CASTELO ARCANO'), dialogue: [] },
    ],
    epilogue: {
      title: t('NEON CRAB · CAMPEÃO'),
      biome: 'crystal_cavern',
      subtitle: t('TORRE ARCADE CONCLUÍDA'),
      endingImgSrc: './endings/ending_neon_crab.jpg',
      paragraphs: [],
    },
  },
  curupira: {
    fighterId: 'curupira',
    tagline: t('TORRE ARCADE · 5 LUTAS'),
    stages: [
      { stageNum: 1, opponentId: 'musg', theme: 'enchanted_igapo', title: t('LUTA 1 · IGAPÓ ASSOMBRADO'), dialogue: [] },
      { stageNum: 2, opponentId: 'cuca', theme: 'gothic_oasis', title: t('LUTA 2 · OÁSIS CREPUSCULAR'), dialogue: [] },
      { stageNum: 3, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: t('LUTA 3 · CIDADELA CARMESIM'), dialogue: [] },
      { stageNum: 4, opponentId: 'neon_crab', theme: 'crystal_cavern', title: t('CHEFE · CAVERNA DE CRISTAIS'), dialogue: [] },
      { stageNum: 5, opponentId: 'reaper_boss', theme: 'gothic_castle', title: t('FINAL · CASTELO ARCANO'), dialogue: [] },
    ],
    epilogue: {
      title: t('CURUPIRA · CAMPEÃO'),
      biome: 'enchanted_igapo',
      subtitle: t('TORRE ARCADE CONCLUÍDA'),
      endingImgSrc: './endings/ending_curupira.jpg',
      paragraphs: [],
    },
  },
  soul_reaper: {
    fighterId: 'soul_reaper',
    tagline: t('TORRE ARCADE · 5 LUTAS'),
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: t('LUTA 1 · SELVA GÓTICA'), dialogue: [] },
      { stageNum: 2, opponentId: 'musg', theme: 'enchanted_igapo', title: t('LUTA 2 · IGAPÓ ASSOMBRADO'), dialogue: [] },
      { stageNum: 3, opponentId: 'cuca', theme: 'sunset_abyss', title: t('LUTA 3 · ABISMO CREPUSCULAR'), dialogue: [] },
      { stageNum: 4, opponentId: 'neon_crab', theme: 'crystal_cavern', title: t('CHEFE · CAVERNA DE CRISTAIS'), dialogue: [] },
      { stageNum: 5, opponentId: 'reaper_boss', theme: 'gothic_castle', title: t('FINAL · CASTELO ARCANO'), dialogue: [] },
    ],
    epilogue: {
      title: t('CEIFADOR ESPECTRAL · CAMPEÃO'),
      biome: 'crimson_citadel',
      subtitle: t('TORRE ARCADE CONCLUÍDA'),
      endingImgSrc: './endings/ending_soul_reape.jpg',
      paragraphs: [],
    },
  },
  musg: {
    fighterId: 'musg',
    tagline: t('TORRE ARCADE · 5 LUTAS'),
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: t('LUTA 1 · SELVA GÓTICA'), dialogue: [] },
      { stageNum: 2, opponentId: 'cuca', theme: 'gothic_oasis', title: t('LUTA 2 · OÁSIS CREPUSCULAR'), dialogue: [] },
      { stageNum: 3, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: t('LUTA 3 · CIDADELA CARMESIM'), dialogue: [] },
      { stageNum: 4, opponentId: 'neon_crab', theme: 'crystal_cavern', title: t('CHEFE · CAVERNA DE CRISTAIS'), dialogue: [] },
      { stageNum: 5, opponentId: 'reaper_boss', theme: 'gothic_castle', title: t('FINAL · CASTELO ARCANO'), dialogue: [] },
    ],
    epilogue: {
      title: t("CABOCLO D'ÁGUA · CAMPEÃO"),
      biome: 'sunset_abyss',
      subtitle: t('TORRE ARCADE CONCLUÍDA'),
      endingImgSrc: './endings/ending_musg.jpg',
      paragraphs: [],
    },
  },
  cuca: {
    fighterId: 'cuca',
    tagline: t('TORRE ARCADE · 5 LUTAS'),
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: t('LUTA 1 · SELVA GÓTICA'), dialogue: [] },
      { stageNum: 2, opponentId: 'musg', theme: 'enchanted_igapo', title: t('LUTA 2 · IGAPÓ ASSOMBRADO'), dialogue: [] },
      { stageNum: 3, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: t('LUTA 3 · CIDADELA CARMESIM'), dialogue: [] },
      { stageNum: 4, opponentId: 'neon_crab', theme: 'crystal_cavern', title: t('CHEFE · CAVERNA DE CRISTAIS'), dialogue: [] },
      { stageNum: 5, opponentId: 'reaper_boss', theme: 'gothic_castle', title: t('FINAL · CASTELO ARCANO'), dialogue: [] },
    ],
    epilogue: {
      title: t('CUCA · CAMPEÃ'),
      biome: 'enchanted_igapo',
      subtitle: t('TORRE ARCADE CONCLUÍDA'),
      endingImgSrc: './vs/tile_cuca.jpg',
      paragraphs: [],
    },
  },
};

export function getArcadeRoute(charId: CharacterId): ArcadeRoute {
  return ARCADE_ROUTES[charId] ?? ARCADE_ROUTES.curupira;
}
