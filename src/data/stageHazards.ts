import type { ArenaTheme, StageHazardConfig } from '../types/game';

/**
 * ============================================================================
 * STAGE_HAZARDS — PLATAFORMAS, CRISTAIS DESTRUTÍVEIS E ARMADILHAS POR BIOMA
 * ============================================================================
 * Plug-and-Play: basta adicionar plataformas, cristais ou erupções por ArenaTheme!
 * - Plataformas elevadas são atravessáveis por baixo (pulo sobe; Baixo + Pulo desce).
 * - Cristais destrutíveis dropam Cura ou Redução Instantânea de Cooldown (-50%).
 * - Erupções no chão aparecem com telegrafia luminosa antes do pilar de magma.
 */
export const STAGE_HAZARDS: Record<ArenaTheme, StageHazardConfig> = {
  crimson_citadel: {
    platforms: [
      { x: -165, y: -64, width: 96 },
      { x: 165, y: -64, width: 96 },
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
      { x: -155, y: -68, width: 100 },
      { x: 155, y: -68, width: 100 },
      { x: 0, y: -116, width: 84 },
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
      { x: -170, y: -66, width: 92 },
      { x: 170, y: -66, width: 92 },
    ],
    crystalPositions: [
      { x: -250, reward: 'heal' },
      { x: 250, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: true,
    eruptionInterval: 6.4,
  },
};
