import type {
  AnimationState,
  CharacterId,
  CharacterSizeTier,
  CharacterSpec,
  SpriteSheetSpec,
} from '../types/game';

/**
 * ============================================================================
 * CONFIGURAÇÃO GLOBAL DE FPS POR ESTADO (Sistema 2)
 * Mantém a cadência de animação independente do Fixed Timestep de 60 FPS.
 * ============================================================================
 */
export const STATE_ANIMATION_FPS: Record<AnimationState, number> = {
  idle: 7,
  walk: 10,
  run: 14,
  jump: 10,
  attack: 18,
  dash: 16,
  special1: 16,
  special2: 16,
  special3: 16,
  hit: 10,
  death: 10,
};

/**
 * ============================================================================
 * ALTURAS VISUAIS PADRÃO EM PIXELS LÓGICOS (640x360 — Sistema 3 Auto-Scale)
 * ============================================================================
 */
export const TARGET_HEIGHT_BY_TIER: Record<CharacterSizeTier, number> = {
  hero: 72,
  boss: 88,
  minion: 52,
};

/**
 * Helper para criar o mapa de fichas padrão a partir de um sprite preservado 1x1
 * OU sobrescrever qualquer estado com fichas multi-linha (ex: { src, cols: 6, rows: 1, frames: 6 }
 * ou Ultimates em grade { src, cols: 4, rows: 2, frames: 8 }).
 */
function buildDefaultSheets(
  baseSpriteSrc: string,
  overrides?: Partial<Record<AnimationState, Partial<SpriteSheetSpec>>>
): Record<AnimationState, SpriteSheetSpec> {
  const defaults: Record<AnimationState, SpriteSheetSpec> = {
    idle: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 4, fps: STATE_ANIMATION_FPS.idle, loop: true },
    walk: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.walk, loop: true },
    run: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.run, loop: true },
    jump: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 4, fps: STATE_ANIMATION_FPS.jump, loop: false },
    attack: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.attack, loop: false, triggerFrame: 2 },
    dash: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 4, fps: STATE_ANIMATION_FPS.dash, loop: false },
    special1: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.special1, loop: false, triggerFrame: 3 },
    special2: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.special2, loop: false, triggerFrame: 2 },
    special3: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 8, fps: STATE_ANIMATION_FPS.special3, loop: false, triggerFrame: 3 },
    hit: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 3, fps: STATE_ANIMATION_FPS.hit, loop: false },
    death: { src: baseSpriteSrc, cols: 1, rows: 1, frames: 4, fps: STATE_ANIMATION_FPS.death, loop: false },
  };

  if (overrides) {
    (Object.keys(overrides) as AnimationState[]).forEach((state) => {
      const patch = overrides[state];
      if (patch) {
        defaults[state] = { ...defaults[state], ...patch };
      }
    });
  }
  return defaults;
}

/**
 * ============================================================================
 * CHARACTERS_DB — REGISTRO DECLARATIVO DE HERÓIS, INIMIGOS E CHEFES
 * ============================================================================
 * Como adicionar um novo personagem ou ficha em lote:
 * 1. Adicione o novo ID em `CharacterId` (`src/types/game.ts`).
 * 2. Insira uma entrada abaixo definindo `sizeTier` ('hero' = 72px, 'boss' = 88px, 'minion' = 52px).
 * 3. Em `sheets`, aponte cada estado para sua sprite sheet PNG/JPG com `{ src, cols, rows, frames, fps, loop, triggerFrame }`:
 *    - Fichas em linha única: `{ src: './sprites/meu_heroi_run.png', cols: 6, rows: 1, frames: 6, fps: 14, loop: true }`
 *    - Fichas Ultimate multi-linha: `{ src: './sprites/meu_heroi_ult.png', cols: 4, rows: 2, frames: 8, fps: 16, loop: false, triggerFrame: 3 }`
 *    O `SpriteNormalizer` faz Chroma-Key automático (verde #00FF00 / magenta #FF00FF no pixel 0,0),
 *    calcula o Auto-Scale pelo tronco central e ancora cada frame pelo `footY` + `centerX` no chão!
 */
export const CHARACTERS_DB: Record<CharacterId, CharacterSpec> = {
  /**
   * HERÓI 01 — CAVALEIRO CINZA DE LAVA
   * Combate pesado estilo espadachim de ação 2D: golpes amplos, onda vulcânica e feixe magmático.
   */
  lava_knight: {
    id: 'lava_knight',
    name: 'CAVALEIRO DE LAVA',
    title: 'SENTINELA DA FORJA OBSIDIANA',
    qualityTag: 'HERÓI · 32-BIT',
    playable: true,
    sizeTier: 'hero',
    targetHeight: TARGET_HEIGHT_BY_TIER.hero, // 72 px lógicos
    primaryColor: '#FF6E0F',
    secondaryColor: '#FFD166',
    afterimageColor: '#FF4E11',
    baseHp: 1050,
    walkSpeed: 74,
    runSpeed: 152,
    jumpVelocity: -292,
    dashSpeed: 340,
    dashDuration: 0.18,
    dashCooldown: 1.0,
    attackDamage: 76,
    attackRange: 66,
    attackKnockback: 115,
    statsDisplay: { atk: 94, spd: 68, rng: 90, spc: 88 },
    sheets: buildDefaultSheets('./sprites/lava-knight.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'MARÉ VULCÂNICA',
        shortLabel: 'ONDA',
        description: 'Projétil pixel-art de magma rasteiro que atravessa a arena queimando inimigos.',
        cooldown: 3.8,
        damage: 132,
        knockbackX: 160,
        knockbackY: -90,
        hitstunFrames: 16,
        vfxKind: 'eruption_wave',
        primaryColor: '#FF5E00',
        secondaryColor: '#FFE082',
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'FEIXE MAGMÁTICO',
        shortLabel: 'RAIO',
        description: 'Dispara um feixe incandescente de ponta a ponta no Canvas no frame de impacto.',
        cooldown: 5.5,
        damage: 158,
        knockbackX: 195,
        knockbackY: -65,
        hitstunFrames: 18,
        vfxKind: 'magma_beam',
        primaryColor: '#FF4500',
        secondaryColor: '#FFF3B0',
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'NOVA OBSIDIANA',
        shortLabel: 'ULT',
        description: 'Erupção 360° em pixel art que estilhaça o solo e repele hordas cercadas.',
        cooldown: 8.5,
        damage: 215,
        knockbackX: 230,
        knockbackY: -150,
        hitstunFrames: 22,
        vfxKind: 'obsidian_nova',
        primaryColor: '#FF2A00',
        secondaryColor: '#FFD166',
      },
    ],
  },

  /**
   * HERÓI / MONSTRO JOGÁVEL 02 — CARANGUEJO NEON ROSA
   * Estilo assassino hiper-veloz: corrida explosiva, dash relâmpago e raios de plasma rosa.
   */
  neon_crab: {
    id: 'neon_crab',
    name: 'CARANGUEJO NEON',
    title: 'PREDADOR PLASMA-ROSA',
    qualityTag: 'MONSTRO · 32-BIT',
    playable: true,
    sizeTier: 'hero',
    targetHeight: TARGET_HEIGHT_BY_TIER.hero, // 72 px lógicos
    primaryColor: '#FF2A9D',
    secondaryColor: '#00FFE5',
    afterimageColor: '#FF2A9D',
    baseHp: 940,
    walkSpeed: 94,
    runSpeed: 196,
    jumpVelocity: -315,
    dashSpeed: 420,
    dashDuration: 0.16,
    dashCooldown: 0.65,
    attackDamage: 54,
    attackRange: 54,
    attackKnockback: 82,
    statsDisplay: { atk: 78, spd: 96, rng: 74, spc: 92 },
    sheets: buildDefaultSheets('./sprites/neon-crab.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'BLITZ DE FASE',
        shortLabel: 'BLITZ',
        description: 'Avanço invulnerável com onda cortante de plasma rosa atravessando alvos.',
        cooldown: 3.0,
        damage: 112,
        knockbackX: 135,
        knockbackY: -75,
        hitstunFrames: 14,
        vfxKind: 'phase_slash',
        primaryColor: '#FF2A9D',
        secondaryColor: '#70FFF0',
        lungeSpeed: 370,
        invulnerable: true,
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'RAJADA NEON',
        shortLabel: 'DISPARO',
        description: 'Dispara 3 projéteis de plasma rosa em leque com alta cadência e precisão.',
        cooldown: 4.5,
        damage: 138,
        knockbackX: 145,
        knockbackY: -60,
        hitstunFrames: 15,
        vfxKind: 'neon_barrage',
        primaryColor: '#FF2A9D',
        secondaryColor: '#00FFE5',
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'CANHÃO PLASMA',
        shortLabel: 'RAIO',
        description: 'Feixe longo de plasma rosa/ciano disparado diretamente no Canvas sem cortes.',
        cooldown: 7.5,
        damage: 196,
        knockbackX: 210,
        knockbackY: -115,
        hitstunFrames: 20,
        vfxKind: 'plasma_beam',
        primaryColor: '#FF1493',
        secondaryColor: '#70FFF0',
      },
    ],
  },

  /**
   * INIMIGO MENOR (MODO HORDA) — CARANGUEJO RASTEJADOR (52px lógicos)
   */
  crab_drone: {
    id: 'crab_drone',
    name: 'RASTEJADOR NEON',
    title: 'ENXAME DA FENDA',
    qualityTag: 'MINION · 52PX',
    playable: false,
    sizeTier: 'minion',
    targetHeight: TARGET_HEIGHT_BY_TIER.minion, // 52 px lógicos
    primaryColor: '#E040FB',
    secondaryColor: '#FF80AB',
    afterimageColor: '#E040FB',
    baseHp: 175,
    walkSpeed: 64,
    runSpeed: 122,
    jumpVelocity: -260,
    dashSpeed: 260,
    dashDuration: 0.14,
    dashCooldown: 1.8,
    attackDamage: 32,
    attackRange: 44,
    attackKnockback: 65,
    statsDisplay: { atk: 45, spd: 72, rng: 45, spc: 35 },
    sheets: buildDefaultSheets('./sprites/neon-crab.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'INVESTIDA',
        shortLabel: 'BLITZ',
        description: 'Investida rápida do enxame.',
        cooldown: 4.5,
        damage: 46,
        knockbackX: 90,
        knockbackY: -40,
        hitstunFrames: 10,
        vfxKind: 'phase_slash',
        primaryColor: '#E040FB',
        secondaryColor: '#FF80AB',
        lungeSpeed: 260,
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'FAÍSCA NEON',
        shortLabel: 'TIRO',
        description: 'Disparo simples de plasma.',
        cooldown: 6.0,
        damage: 42,
        knockbackX: 80,
        knockbackY: -30,
        hitstunFrames: 10,
        vfxKind: 'neon_barrage',
        primaryColor: '#E040FB',
        secondaryColor: '#00FFE5',
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'SOBRECARGA',
        shortLabel: 'RAIO',
        description: 'Feixe curto de plasma.',
        cooldown: 9.0,
        damage: 64,
        knockbackX: 110,
        knockbackY: -50,
        hitstunFrames: 12,
        vfxKind: 'plasma_beam',
        primaryColor: '#E040FB',
        secondaryColor: '#FFFFFF',
      },
    ],
  },

  /**
   * CHEFE DE FASE (MODO HORDA) — TITÃ OBSIDIANO (88px lógicos)
   */
  obsidian_titan: {
    id: 'obsidian_titan',
    name: 'TITÃ OBSIDIANO',
    title: 'GUARDIÃO CHEFE DA CIDADELA',
    qualityTag: 'CHEFE · 88PX',
    playable: false,
    sizeTier: 'boss',
    targetHeight: TARGET_HEIGHT_BY_TIER.boss, // 88 px lógicos
    primaryColor: '#FF3D00',
    secondaryColor: '#FFEA00',
    afterimageColor: '#FF2A00',
    baseHp: 820,
    walkSpeed: 58,
    runSpeed: 116,
    jumpVelocity: -275,
    dashSpeed: 290,
    dashDuration: 0.18,
    dashCooldown: 1.6,
    attackDamage: 78,
    attackRange: 78,
    attackKnockback: 145,
    statsDisplay: { atk: 98, spd: 54, rng: 95, spc: 96 },
    sheets: buildDefaultSheets('./sprites/lava-knight.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'MARÉ DO TITÃ',
        shortLabel: 'ONDA',
        description: 'Onda vulcânica gigante do chefe.',
        cooldown: 4.5,
        damage: 95,
        knockbackX: 170,
        knockbackY: -95,
        hitstunFrames: 16,
        vfxKind: 'eruption_wave',
        primaryColor: '#FF3D00',
        secondaryColor: '#FFEA00',
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'FEIXE DO APOCALIPSE',
        shortLabel: 'RAIO',
        description: 'Feixe contínuo de magma atravessando a arena.',
        cooldown: 6.2,
        damage: 118,
        knockbackX: 195,
        knockbackY: -70,
        hitstunFrames: 18,
        vfxKind: 'magma_beam',
        primaryColor: '#FF2A00',
        secondaryColor: '#FFF59D',
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'CATACLISMA 360°',
        shortLabel: 'NOVA',
        description: 'Explosão vulcânica massiva em área.',
        cooldown: 8.8,
        damage: 145,
        knockbackX: 230,
        knockbackY: -140,
        hitstunFrames: 20,
        vfxKind: 'obsidian_nova',
        primaryColor: '#FF1744',
        secondaryColor: '#FFD600',
      },
    ],
  },
};

export const PLAYABLE_CHARACTERS: CharacterSpec[] = Object.values(CHARACTERS_DB).filter(
  (c) => c.playable
);
