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
    tagline: 'TORRE ARCADE · 5 LUTAS',
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: 'LUTA 1 · SELVA GÓTICA', dialogue: [] },
      { stageNum: 2, opponentId: 'musg', theme: 'enchanted_igapo', title: 'LUTA 2 · IGAPÓ ASSOMBRADO', dialogue: [] },
      { stageNum: 3, opponentId: 'neon_crab', theme: 'crystal_cavern', title: 'LUTA 3 · CAVERNA DE CRISTAIS', dialogue: [] },
      { stageNum: 4, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: 'LUTA 4 · CIDADELA CARMESIM', dialogue: [] },
      { stageNum: 5, opponentId: 'obsidian_titan', theme: 'gothic_castle', title: 'FINAL · CASTELO ARCANO', dialogue: [] },
    ],
    epilogue: {
      title: 'NEON CRAB · CAMPEÃO',
      biome: 'crystal_cavern',
      subtitle: 'TORRE ARCADE CONCLUÍDA',
      endingImgSrc: './endings/ending_neon_crab.jpg',
      paragraphs: [],
    },
  },
  curupira: {
    fighterId: 'curupira',
    tagline: 'TORRE ARCADE · 5 LUTAS',
    stages: [
      { stageNum: 1, opponentId: 'musg', theme: 'enchanted_igapo', title: 'LUTA 1 · IGAPÓ ASSOMBRADO', dialogue: [] },
      { stageNum: 2, opponentId: 'neon_crab', theme: 'gothic_oasis', title: 'LUTA 2 · OÁSIS CREPUSCULAR', dialogue: [] },
      { stageNum: 3, opponentId: 'soul_reaper', theme: 'crystal_cavern', title: 'LUTA 3 · CAVERNA DE CRISTAIS', dialogue: [] },
      { stageNum: 4, opponentId: 'curupira', theme: 'sunset_abyss', title: 'LUTA 4 · ABISMO CREPUSCULAR', dialogue: [] },
      { stageNum: 5, opponentId: 'obsidian_titan', theme: 'gothic_castle', title: 'FINAL · CASTELO ARCANO', dialogue: [] },
    ],
    epilogue: {
      title: 'CURUPIRA · CAMPEÃO',
      biome: 'enchanted_igapo',
      subtitle: 'TORRE ARCADE CONCLUÍDA',
      endingImgSrc: './endings/ending_curupira.jpg',
      paragraphs: [],
    },
  },
  soul_reaper: {
    fighterId: 'soul_reaper',
    tagline: 'TORRE ARCADE · 5 LUTAS',
    stages: [
      { stageNum: 1, opponentId: 'neon_crab', theme: 'crystal_cavern', title: 'LUTA 1 · CAVERNA DE CRISTAIS', dialogue: [] },
      { stageNum: 2, opponentId: 'curupira', theme: 'gothic_jungle', title: 'LUTA 2 · SELVA GÓTICA', dialogue: [] },
      { stageNum: 3, opponentId: 'musg', theme: 'enchanted_igapo', title: 'LUTA 3 · IGAPÓ ASSOMBRADO', dialogue: [] },
      { stageNum: 4, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: 'LUTA 4 · CIDADELA CARMESIM', dialogue: [] },
      { stageNum: 5, opponentId: 'obsidian_titan', theme: 'gothic_castle', title: 'FINAL · CASTELO ARCANO', dialogue: [] },
    ],
    epilogue: {
      title: 'CEIFADOR ESPECTRAL · CAMPEÃO',
      biome: 'crimson_citadel',
      subtitle: 'TORRE ARCADE CONCLUÍDA',
      endingImgSrc: './endings/ending_soul_reape.jpg',
      paragraphs: [],
    },
  },
  musg: {
    fighterId: 'musg',
    tagline: 'TORRE ARCADE · 5 LUTAS',
    stages: [
      { stageNum: 1, opponentId: 'neon_crab', theme: 'gothic_oasis', title: 'LUTA 1 · OÁSIS CREPUSCULAR', dialogue: [] },
      { stageNum: 2, opponentId: 'curupira', theme: 'gothic_jungle', title: 'LUTA 2 · SELVA GÓTICA', dialogue: [] },
      { stageNum: 3, opponentId: 'soul_reaper', theme: 'sunset_abyss', title: 'LUTA 3 · ABISMO CREPUSCULAR', dialogue: [] },
      { stageNum: 4, opponentId: 'musg', theme: 'enchanted_igapo', title: 'LUTA 4 · IGAPÓ ASSOMBRADO', dialogue: [] },
      { stageNum: 5, opponentId: 'obsidian_titan', theme: 'gothic_castle', title: 'FINAL · CASTELO ARCANO', dialogue: [] },
    ],
    epilogue: {
      title: "CABOCLO D'ÁGUA · CAMPEÃO",
      biome: 'sunset_abyss',
      subtitle: 'TORRE ARCADE CONCLUÍDA',
      endingImgSrc: './endings/ending_musg.jpg',
      paragraphs: [],
    },
  },
  cuca: {
    fighterId: 'cuca',
    tagline: 'TORRE ARCADE · 5 LUTAS',
    stages: [
      { stageNum: 1, opponentId: 'curupira', theme: 'gothic_jungle', title: 'LUTA 1 · SELVA GÓTICA', dialogue: [] },
      { stageNum: 2, opponentId: 'musg', theme: 'enchanted_igapo', title: 'LUTA 2 · IGAPÓ ASSOMBRADO', dialogue: [] },
      { stageNum: 3, opponentId: 'neon_crab', theme: 'crystal_cavern', title: 'LUTA 3 · CAVERNA DE CRISTAIS', dialogue: [] },
      { stageNum: 4, opponentId: 'soul_reaper', theme: 'crimson_citadel', title: 'LUTA 4 · CIDADELA CARMESIM', dialogue: [] },
      { stageNum: 5, opponentId: 'obsidian_titan', theme: 'gothic_castle', title: 'FINAL · CASTELO ARCANO', dialogue: [] },
    ],
    epilogue: {
      title: 'CUCA · CAMPEÃ',
      biome: 'enchanted_igapo',
      subtitle: 'TORRE ARCADE CONCLUÍDA',
      endingImgSrc: './vs/tile_cuca.jpg',
      paragraphs: [],
    },
  },
};

export function getArcadeRoute(charId: CharacterId): ArcadeRoute {
  return ARCADE_ROUTES[charId] ?? ARCADE_ROUTES.soul_reaper;
}
