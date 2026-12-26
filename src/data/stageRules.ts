import type { ArenaTheme } from '../types/game';
import { t } from '../i18n';

/**
 * ============================================================================
 * REGRA DE CADA BIOMA — só na Horda e na Horda Infinita
 * ============================================================================
 * Cada bioma muda uma coisa na luta, e uma só, para dar para aprender. No 1x1, no treino e no Boss Rush a
 * arena continua como está em `stageHazards.ts`. O nome e o texto aparecem no mapa e no começo do bioma.
 * Quem faz a regra acontecer é `src/engine/biomeRules.ts`. Tempos em segundos, distâncias em px.
 */
export interface StageRule {
  name: string;
  text: string;
  crystals?: {
    /** Quebrado, volta depois deste tempo */
    regrow?: number;
    /** Troca de poder a cada tanto */
    swap?: number;
    /** Ao quebrar, estoura: abre a defesa e empurra os inimigos de quem quebrou */
    burst?: { radius: number; damage: number };
  };
  /** Água que sobe onde alguém está: avisa, atrasa quem pisa (inimigos também) e baixa */
  pools?: { radius: number; warn: number; on: number; off: number; slow: number };
  /** Plataformas que somem, uma de cada vez: firme, piscando, fora */
  sinking?: { up: number; warn: number; down: number };
  /**
   * Fogo no chão (fere inimigos também). `count` jatos com `gap` entre eles, cada um onde o alvo está na hora;
   * ou, com `sides`, um de cada lado do alvo a essa distância, e o meio fica livre.
   */
  jets?: { every: number; damage: number; count?: number; gap?: number; sides?: number };
}

export const STAGE_RULES: Record<ArenaTheme, StageRule> = {
  gothic_jungle: {
    name: t('CRISTAL VIVO'),
    text: t('Os cristais brotam de novo depois de quebrados'),
    crystals: { regrow: 8 },
  },
  enchanted_igapo: {
    name: t('ÁGUA NEGRA'),
    text: t('A água sobe e atrasa quem pisa nela, inimigos também'),
    pools: { radius: 105, warn: 1.2, on: 5.5, off: 3.5, slow: 0.55 },
  },
  gothic_oasis: {
    name: t('JATOS DE FOGO'),
    text: t('O chão estoura três vezes onde você está: continue andando'),
    jets: { every: 6.5, damage: 36, count: 3, gap: 0.5 },
  },
  crystal_cavern: {
    name: t('CRISTAL EXPLOSIVO'),
    text: t('Quebre um cristal perto dos escudos: a explosão abre a defesa'),
    crystals: { regrow: 8, burst: { radius: 120, damage: 60 } },
  },
  crimson_citadel: {
    name: t('PISO FALSO'),
    text: t('As plataformas somem, uma de cada vez: saia quando piscar'),
    sinking: { up: 3.5, warn: 1.2, down: 3.2 },
  },
  sunset_abyss: {
    name: t('CERCO DE FOGO'),
    text: t('O fogo sobe dos seus dois lados: espere parado no meio'),
    jets: { every: 6, damage: 52, sides: 62 },
  },
  gothic_castle: {
    name: t('CRISTAL INCERTO'),
    text: t('O cristal troca de poder: rosa cura, azul recarrega os golpes'),
    crystals: { swap: 4 },
  },
};
