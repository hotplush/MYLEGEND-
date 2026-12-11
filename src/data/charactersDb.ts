import type {
  AnimationState,
  CharacterId,
  CharacterSizeTier,
  CharacterSpec,
  SpriteSheetSpec,
} from '../types/game';

/**
 * ============================================================================
 * CADÊNCIA DE QUADROS INDEPENDENTE POR ESTADO (Sistema 2)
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
 * ALTURAS VISUAIS PADRÃO EM PIXELS LÓGICOS (640x360 — Auto-Scale)
 * ============================================================================
 */
export const TARGET_HEIGHT_BY_TIER: Record<CharacterSizeTier, number> = {
  hero: 72,
  boss: 88,
  minion: 52,
};

function buildSingleAssetSheets(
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
    (Object.keys(overrides) as AnimationState[]).forEach((k) => {
      const p = overrides[k];
      if (p) defaults[k] = { ...defaults[k], ...p };
    });
  }
  return defaults;
}

/**
 * Fichas REAIS do Caranguejo Neon Rosa (`public/sprites/crab/*.jpg`)
 * Processadas automaticamente pelo `SpriteNormalizer`:
 * - Chroma-Key inteligente em (0,0) (#00FF00) com limpeza de halo JPEG
 * - Grade multi-linha (ex: special3 em 4x2 = 8 quadros!)
 * - Auto-Scale pelo tronco central + Ancoragem Bottom-Center no chão
 */
function buildRealCrabSheets(): Record<AnimationState, SpriteSheetSpec> {
  return {
    idle: { src: './sprites/crab/crab_idle.jpg', cols: 6, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.idle, loop: true },
    walk: { src: './sprites/crab/crab_idle.jpg', cols: 6, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.walk, loop: true },
    run: { src: './sprites/crab/crab_idle.jpg', cols: 6, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.run, loop: true },
    jump: { src: './sprites/crab/crab_special2.jpg', cols: 6, rows: 1, startFrame: 0, frames: 3, fps: STATE_ANIMATION_FPS.jump, loop: false },
    attack: { src: './sprites/crab/crab_attack.jpg', cols: 4, rows: 1, frames: 4, fps: STATE_ANIMATION_FPS.attack, loop: false, triggerFrame: 2 },
    dash: { src: './sprites/crab/crab_dash.jpg', cols: 6, rows: 1, startFrame: 0, frames: 4, fps: STATE_ANIMATION_FPS.dash, loop: false },
    special1: { src: './sprites/crab/crab_special1.jpg', cols: 6, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.special1, loop: false, triggerFrame: 2 },
    special2: { src: './sprites/crab/crab_special2.jpg', cols: 6, rows: 1, frames: 6, fps: STATE_ANIMATION_FPS.special2, loop: false, triggerFrame: 3 },
    special3: { src: './sprites/crab/crab_special3.jpg', cols: 4, rows: 2, frames: 8, fps: STATE_ANIMATION_FPS.special3, loop: false, triggerFrame: 4 },
    hit: { src: './sprites/crab/crab_hit_death.jpg', cols: 4, rows: 1, startFrame: 0, frames: 2, fps: STATE_ANIMATION_FPS.hit, loop: false },
    death: { src: './sprites/crab/crab_hit_death.jpg', cols: 4, rows: 1, startFrame: 0, frames: 4, fps: STATE_ANIMATION_FPS.death, loop: false },
  };
}

/**
 * ============================================================================
 * CHARACTERS_DB — REGISTRO DECLARATIVO DE PERSONAGENS, MONSTROS E CHEFES
 * ============================================================================
 * Para adicionar novos heróis/monstros:
 * 1. Registre o novo ID em `CharacterId` (`src/types/game.ts`).
 * 2. Adicione o objeto abaixo informando `sizeTier` ('hero' = 72px, 'boss' = 88px, 'minion' = 52px)
 *    e suas sprite sheets em `sheets` (`cols x rows`, `frames`, `startFrame`, `fps`, `triggerFrame`).
 * 3. O `SpriteNormalizer` faz Chroma-Key automático, Auto-Scale e ancoragem Bottom-Center!
 */
export const CHARACTERS_DB: Record<CharacterId, CharacterSpec> = {
  /**
   * CARANGUEJO NEON ROSA — ATUALIZADO COM TODAS AS FICHAS MULTI-QUADRO REAIS + RAIO 3-LINHAS!
   */
  neon_crab: {
    id: 'neon_crab',
    name: 'CARANGUEJO NEON',
    title: 'BESTA ABISSAL PLASMA-ROSA',
    qualityTag: 'MONSTRO · 8 FICHAS REAIS',
    playable: true,
    sizeTier: 'hero',
    targetHeight: 62, // Proporção de caranguejo robusto (largo e compacto a 62px lógicos)
    aiProfile: 'rushdown',
    primaryColor: '#FF2A9D',
    secondaryColor: '#FF9AE2',
    afterimageColor: '#FF2A9D',
    baseHp: 980,
    walkSpeed: 96,
    runSpeed: 198,
    jumpVelocity: -312,
    dashSpeed: 425,
    dashDuration: 0.16,
    dashCooldown: 0.65,
    attackDamage: 56,
    attackRange: 58,
    attackKnockback: 86,
    statsDisplay: { atk: 82, spd: 96, rng: 78, spc: 95 },
    sheets: buildRealCrabSheets(),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'CRESCENTE PLASMA',
        shortLabel: 'CORTE',
        description: 'Onda plasma teleguiada que corta alvos e aplica Lentidão (SLOW).',
        cooldown: 2.8,
        energyCost: 18,
        damage: 118,
        knockbackX: 140,
        knockbackY: -70,
        hitstunFrames: 14,
        vfxKind: 'crescent_wave',
        muzzleOffsetX: 24,
        muzzleOffsetY: -26,
        primaryColor: '#FF2A9D',
        secondaryColor: '#FFB8EC',
        lungeSpeed: 120,
        modules: [
          {
            kind: 'projectile',
            trajectory: 'homing',
            speed: 285,
            piercing: true,
            onHitStatus: { effect: 'slow', duration: 2.2, power: 0.58 },
          },
        ],
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'IMPACTO ABISSAL',
        shortLabel: 'SLAM',
        description: 'Quebra defesa, lança alvos ao ar, invoca Cria aliada e ativa Lifesteal!',
        cooldown: 4.4,
        energyCost: 26,
        damage: 146,
        knockbackX: 180,
        knockbackY: -148,
        hitstunFrames: 18,
        vfxKind: 'abyssal_slam',
        muzzleOffsetX: 26,
        muzzleOffsetY: -8,
        primaryColor: '#FF1493',
        secondaryColor: '#FFFFFF',
        armorBreak: true,
        modules: [
          { kind: 'melee_launcher', range: 92, knockup: -165, armorBreak: true },
          { kind: 'status_effect', effect: 'lifesteal', target: 'self', duration: 4.0, power: 0.25 },
          { kind: 'summon', characterId: 'crab_drone', duration: 6.5, offsetX: 36 },
        ],
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'CANHÃO ABISSAL',
        shortLabel: 'ULT',
        description: 'Dispara o feixe de raios rosa que quebra guarda e atordoa (STUN)!',
        cooldown: 7.4,
        energyCost: 45,
        damage: 210,
        knockbackX: 215,
        knockbackY: -105,
        hitstunFrames: 20,
        vfxKind: 'plasma_beam',
        beamVfxSrc: './sprites/crab/crab_beam_vfx.jpg',
        muzzleOffsetX: 18,
        muzzleOffsetY: -28,
        primaryColor: '#FF1E9B',
        secondaryColor: '#FFF0FA',
        armorBreak: true,
        modules: [
          {
            kind: 'beam',
            length: 440,
            thickness: 34,
            duration: 0.46,
            beamVfxSrc: './sprites/crab/crab_beam_vfx.jpg',
            onHitStatus: { effect: 'stun', duration: 0.55 },
          },
        ],
      },
    ],
  },

  /**
   * CAVALEIRO CINZA DE LAVA — HERÓI PRESERVADO
   */
  lava_knight: {
    id: 'lava_knight',
    name: 'CAVALEIRO DE LAVA',
    title: 'SENTINELA DA FORJA OBSIDIANA',
    qualityTag: 'HERÓI · 32-BIT',
    playable: true,
    sizeTier: 'hero',
    targetHeight: TARGET_HEIGHT_BY_TIER.hero, // 72 px lógicos
    aiProfile: 'bruiser',
    primaryColor: '#FF6E0F',
    secondaryColor: '#FFD166',
    afterimageColor: '#FF4E11',
    baseHp: 1060,
    walkSpeed: 76,
    runSpeed: 156,
    jumpVelocity: -294,
    dashSpeed: 345,
    dashDuration: 0.18,
    dashCooldown: 0.95,
    attackDamage: 78,
    attackRange: 68,
    attackKnockback: 118,
    statsDisplay: { atk: 94, spd: 68, rng: 92, spc: 88 },
    sheets: buildSingleAssetSheets('./sprites/lava-knight.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'MARÉ VULCÂNICA',
        shortLabel: 'ONDA',
        description: 'Projétil de magma em arco que incendeia (BURN) e cria poça de lava no chão!',
        cooldown: 3.6,
        energyCost: 20,
        damage: 134,
        knockbackX: 162,
        knockbackY: -90,
        hitstunFrames: 16,
        vfxKind: 'eruption_wave',
        muzzleOffsetX: 28,
        muzzleOffsetY: -18,
        primaryColor: '#FF5E00',
        secondaryColor: '#FFE082',
        modules: [
          {
            kind: 'projectile',
            trajectory: 'arc',
            speed: 255,
            piercing: true,
            onHitStatus: { effect: 'burn', duration: 3.2, power: 18 },
          },
          {
            kind: 'ground_hazard',
            hazardKind: 'lava_pool',
            radius: 48,
            duration: 3.8,
            dps: 26,
            slowFactor: 0.72,
            color: '#FF4500',
            secondaryColor: '#FFD166',
            offsetX: 64,
          },
        ],
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'FEIXE MAGMÁTICO',
        shortLabel: 'RAIO',
        description: 'Ganha Super-Armadura e dispara feixe incandescente que quebra defesa!',
        cooldown: 5.4,
        energyCost: 30,
        damage: 162,
        knockbackX: 195,
        knockbackY: -65,
        hitstunFrames: 18,
        vfxKind: 'magma_beam',
        muzzleOffsetX: 28,
        muzzleOffsetY: -36,
        primaryColor: '#FF4500',
        secondaryColor: '#FFF3B0',
        armorBreak: true,
        modules: [
          { kind: 'status_effect', effect: 'superArmor', target: 'self', duration: 1.6 },
          {
            kind: 'beam',
            length: 440,
            thickness: 26,
            duration: 0.46,
            onHitStatus: { effect: 'burn', duration: 2.8, power: 16 },
          },
        ],
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'NOVA OBSIDIANA',
        shortLabel: 'ULT',
        description: 'Explosão vulcânica 360° quebra-guarda + zona de magma incandescente!',
        cooldown: 8.2,
        energyCost: 48,
        damage: 218,
        knockbackX: 230,
        knockbackY: -168,
        hitstunFrames: 22,
        vfxKind: 'obsidian_nova',
        muzzleOffsetX: 0,
        muzzleOffsetY: -16,
        primaryColor: '#FF2A00',
        secondaryColor: '#FFD166',
        armorBreak: true,
        modules: [
          { kind: 'melee_launcher', range: 120, knockup: -175, armorBreak: true },
          {
            kind: 'ground_hazard',
            hazardKind: 'lava_pool',
            radius: 76,
            duration: 4.5,
            dps: 32,
            slowFactor: 0.65,
            color: '#FF2A00',
            secondaryColor: '#FFE082',
            offsetX: 0,
          },
        ],
      },
    ],
  },

  /**
   * INIMIGO MENOR (MODO HORDA) — CRIA DO ENXAME (52px usando as fichas reais do Caranguejo!)
   */
  crab_drone: {
    id: 'crab_drone',
    name: 'CRIA ABISSAL',
    title: 'ENXAME DA CAVERNA',
    qualityTag: 'MINION · 46PX',
    playable: false,
    sizeTier: 'minion',
    targetHeight: 46,
    aiProfile: 'zoner',
    primaryColor: '#E040FB',
    secondaryColor: '#FF80AB',
    afterimageColor: '#E040FB',
    baseHp: 165,
    walkSpeed: 64,
    runSpeed: 124,
    jumpVelocity: -260,
    dashSpeed: 265,
    dashDuration: 0.14,
    dashCooldown: 1.8,
    attackDamage: 30,
    attackRange: 44,
    attackKnockback: 64,
    statsDisplay: { atk: 45, spd: 74, rng: 45, spc: 35 },
    sheets: buildRealCrabSheets(),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'CORTE MENOR',
        shortLabel: 'CORTE',
        description: 'Onda curta de plasma.',
        cooldown: 4.5,
        energyCost: 0,
        damage: 44,
        knockbackX: 90,
        knockbackY: -40,
        hitstunFrames: 10,
        vfxKind: 'crescent_wave',
        primaryColor: '#E040FB',
        secondaryColor: '#FF80AB',
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'GOLPE DE SOLO',
        shortLabel: 'SLAM',
        description: 'Batida sísmica menor.',
        cooldown: 6.0,
        energyCost: 0,
        damage: 50,
        knockbackX: 105,
        knockbackY: -60,
        hitstunFrames: 12,
        vfxKind: 'abyssal_slam',
        primaryColor: '#E040FB',
        secondaryColor: '#FFFFFF',
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'RAIO MENOR',
        shortLabel: 'RAIO',
        description: 'Feixe curto de plasma.',
        cooldown: 9.0,
        energyCost: 0,
        damage: 64,
        knockbackX: 115,
        knockbackY: -50,
        hitstunFrames: 12,
        vfxKind: 'plasma_beam',
        beamVfxSrc: './sprites/crab/crab_beam_vfx.jpg',
        primaryColor: '#E040FB',
        secondaryColor: '#FFFFFF',
      },
    ],
  },

  /**
   * CHEFE DE FASE (MODO HORDA) — TITÃ OBSIDIANO (88px) — IA MULTI-FASE (60% & 30% HP!)
   */
  obsidian_titan: {
    id: 'obsidian_titan',
    name: 'TITÃ OBSIDIANO',
    title: 'GUARDIÃO CHEFE DA CIDADELA',
    qualityTag: 'CHEFE · 88PX',
    playable: false,
    sizeTier: 'boss',
    targetHeight: TARGET_HEIGHT_BY_TIER.boss, // 88 px lógicos
    aiProfile: 'boss_multiphase',
    primaryColor: '#FF3D00',
    secondaryColor: '#FFEA00',
    afterimageColor: '#FF2A00',
    baseHp: 820,
    walkSpeed: 58,
    runSpeed: 118,
    jumpVelocity: -275,
    dashSpeed: 290,
    dashDuration: 0.18,
    dashCooldown: 1.6,
    attackDamage: 74,
    attackRange: 78,
    attackKnockback: 145,
    statsDisplay: { atk: 98, spd: 54, rng: 95, spc: 96 },
    sheets: buildSingleAssetSheets('./sprites/lava-knight.png'),
    specials: [
      {
        id: 'special1',
        keyHint: 'K',
        name: 'MARÉ DO TITÃ',
        shortLabel: 'ONDA',
        description: 'Onda vulcânica gigante do chefe que deixa lava no chão.',
        cooldown: 4.5,
        energyCost: 0,
        damage: 94,
        knockbackX: 170,
        knockbackY: -95,
        hitstunFrames: 16,
        vfxKind: 'eruption_wave',
        primaryColor: '#FF3D00',
        secondaryColor: '#FFEA00',
        modules: [
          {
            kind: 'ground_hazard',
            hazardKind: 'lava_pool',
            radius: 56,
            duration: 3.5,
            dps: 22,
            slowFactor: 0.72,
            color: '#FF3D00',
            secondaryColor: '#FFEA00',
            offsetX: 60,
          },
        ],
      },
      {
        id: 'special2',
        keyHint: 'L',
        name: 'FEIXE DO APOCALIPSE',
        shortLabel: 'RAIO',
        description: 'Feixe contínuo de magma atravessando a arena.',
        cooldown: 6.2,
        energyCost: 0,
        damage: 116,
        knockbackX: 195,
        knockbackY: -70,
        hitstunFrames: 18,
        vfxKind: 'magma_beam',
        primaryColor: '#FF2A00',
        secondaryColor: '#FFF59D',
        armorBreak: true,
        modules: [{ kind: 'status_effect', effect: 'superArmor', target: 'self', duration: 1.2 }],
      },
      {
        id: 'special3',
        keyHint: 'U',
        name: 'CATACLISMA 360°',
        shortLabel: 'NOVA',
        description: 'Explosão vulcânica massiva em área com queimadura.',
        cooldown: 8.8,
        energyCost: 0,
        damage: 142,
        knockbackX: 230,
        knockbackY: -140,
        hitstunFrames: 20,
        vfxKind: 'obsidian_nova',
        primaryColor: '#FF1744',
        secondaryColor: '#FFD600',
        armorBreak: true,
      },
    ],
  },
};

export const PLAYABLE_CHARACTERS: CharacterSpec[] = Object.values(CHARACTERS_DB).filter(
  (c) => c.playable
);
