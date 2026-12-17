import type { ArenaTheme, StageHazardConfig } from '../types/game';

/**
 * ============================================================================
 * STAGE_HAZARDS — PLATAFORMAS, CRISTAIS DESTRUTÍVEIS E ARMADILHAS POR BIOMA
 * ============================================================================
 * - Altura do pulo simples dos lutadores: ~58px (GRAVITY=820, v0=-294..-322).
 * - Plataformas inferiores posicionadas entre 50% e 65% da altura do pulo (-34 a -38px)
 *   com largura generosa (118–124px) para pulo fácil e coleta fluida no Modo Horda.
 * - Plataformas superiores em -68 a -72px, facilmente alcançáveis a partir das inferiores.
 */
export const STAGE_HAZARDS: Record<ArenaTheme, StageHazardConfig> = {
  gothic_castle: {
    platforms: [
      { x: -168, y: -36, width: 120 },
      { x: 168, y: -36, width: 120 },
      { x: 0, y: -70, width: 110 },
    ],
    crystalPositions: [
      { x: -248, reward: 'heal' },
      { x: 248, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.5,
  },
  gothic_jungle: {
    platforms: [
      { x: -156, y: -35, width: 122 },
      { x: 156, y: -35, width: 122 },
    ],
    crystalPositions: [
      { x: -232, reward: 'cooldown_reset' },
      { x: 232, reward: 'heal' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.5,
  },
  gothic_oasis: {
    platforms: [
      { x: -164, y: -36, width: 120 },
      { x: 164, y: -36, width: 120 },
      { x: 0, y: -70, width: 108 },
    ],
    crystalPositions: [
      { x: -240, reward: 'heal' },
      { x: 240, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: true,
    eruptionInterval: 7.4,
  },
  crimson_citadel: {
    platforms: [
      { x: -165, y: -35, width: 122 },
      { x: 165, y: -35, width: 122 },
    ],
    crystalPositions: [
      { x: -240, reward: 'heal' },
      { x: 240, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.5,
  },
  crystal_cavern: {
    platforms: [
      { x: -155, y: -36, width: 124 },
      { x: 155, y: -36, width: 124 },
      { x: 0, y: -72, width: 112 },
    ],
    crystalPositions: [
      { x: -220, reward: 'cooldown_reset' },
      { x: 220, reward: 'heal' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.0,
  },
  sunset_abyss: {
    platforms: [
      { x: -170, y: -36, width: 120 },
      { x: 170, y: -36, width: 120 },
    ],
    crystalPositions: [
      { x: -250, reward: 'heal' },
      { x: 250, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: true,
    eruptionInterval: 6.4,
  },
  enchanted_igapo: {
    platforms: [
      { x: -160, y: -36, width: 122 },
      { x: 160, y: -36, width: 122 },
      { x: 0, y: -70, width: 110 },
    ],
    crystalPositions: [
      { x: -236, reward: 'heal' },
      { x: 236, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.5,
  },
};
