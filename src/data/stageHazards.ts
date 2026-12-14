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
  gothic_castle: {
    platforms: [
      { x: -168, y: -68, width: 96 },
      { x: 168, y: -68, width: 96 },
      { x: 0, y: -116, width: 88 },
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
      { x: -156, y: -64, width: 96 },
      { x: 156, y: -64, width: 96 },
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
      { x: -164, y: -66, width: 94 },
      { x: 164, y: -66, width: 94 },
      { x: 0, y: -112, width: 78 },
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
  enchanted_igapo: {
    platforms: [
      { x: -160, y: -66, width: 96 },
      { x: 160, y: -66, width: 96 },
      { x: 0, y: -114, width: 84 },
    ],
    crystalPositions: [
      { x: -236, reward: 'heal' },
      { x: 236, reward: 'cooldown_reset' },
    ],
    eruptionsEnabled: false,
    eruptionInterval: 8.5,
  },
};
