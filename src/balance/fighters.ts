import type { FighterDefinition, FighterId, FighterPhysicsProfile } from '../types/game';

/**
 * VERSUS_BALANCE
 * Equalizes base HP between Hero and Monster for fair 1v1 duels while preserving
 * each fighter's distinct mechanical identity:
 * - Lava Knight: heavier strikes, superior greatsword reach, molten AoE shockwaves.
 * - Neon Crab: higher run speed, ultra-fast phase dodge, rapid multi-hit neon combos.
 */
export const VERSUS_BALANCE = {
  equalizedHp: 1000,
  energyGainOnHit: 14,
  energyGainOnHurt: 9,
  passiveEnergyPerSec: 6.5,
  roundDurationSeconds: 180,
  modifiers: {
    lava_knight: {
      hp: 1000,
      damageMultiplier: 1.08,
      speedMultiplier: 0.98,
      reachMultiplier: 1.12,
      cooldownMultiplier: 1.0,
    },
    neon_crab: {
      hp: 1000,
      damageMultiplier: 0.94,
      speedMultiplier: 1.14,
      reachMultiplier: 0.96,
      cooldownMultiplier: 0.88,
    },
  },
} as const;

export const SURVIVAL_CONFIG = {
  playerHpBonus: 1.15,
  baseWaveEnemyCount: 3,
  enemiesPerWaveGrowth: 2,
  enemyBaseHp: 195,
  enemyHpPerWave: 32,
  enemyBaseDamage: 38,
  enemyDamagePerWave: 5,
  spawnIntervalSec: 1.55,
  healOnWaveClearRatio: 0.24,
} as const;

export const FIGHTERS: Record<FighterId, FighterDefinition> = {
  lava_knight: {
    id: 'lava_knight',
    name: 'CAVALEIRO DE LAVA',
    subtitle: 'SENTINELA CINZA DA FORJA OBSIDIANA',
    quality: 'HERÓI',
    qualityBadge: '[QUALIDADE: HERÓI]',
    archetype: 'IMPACTO PESADO · ALCANCE & ÁREA VULCÂNICA',
    spriteUrl: './sprites/lava-knight.png',
    primaryColor: '#FF6E0F',
    secondaryColor: '#FFB347',
    glowRgb: '255, 110, 15',
    afterimageColor: '#FF5A14',
    stats: {
      ataque: 92,
      velocidade: 66,
      alcance: 90,
      especial: 86,
    },
    physics: {
      baseHp: 1050,
      moveSpeed: 315,
      dashSpeed: 680,
      dashDuration: 0.22,
      dashCooldown: 0.9,
      jumpVelocity: -640,
      basicDamage: 74,
      basicRange: 172,
      basicDuration: 0.34,
      basicCooldown: 0.42,
      basicKnockback: 290,
      comboWindow: 0.72,
      spriteHeight: 204,
      footOffsetX: -12,
      hitRadiusX: 48,
      hitHeight: 184,
      breathSpeed: 2.35,
      breathAmplitude: 0.024,
    },
    skills: [
      {
        id: 'skill1',
        keyHint: 'K',
        name: 'FENDA MAGMÁTICA',
        shortTag: 'GOLPE EM ÁREA',
        description:
          'Descarrega a espada de obsidiana contra o solo, liberando uma onda sísmica de lava que atravessa inimigos e causa alto recuo.',
        icon: 'magma_cleave',
        cooldown: 4.0,
        energyCost: 22,
        damage: 138,
        range: 245,
        duration: 0.44,
        accentColor: '#FF6E0F',
      },
      {
        id: 'skill2',
        keyHint: 'L',
        name: 'MARÉ VULCÂNICA',
        shortTag: 'PROJÉTIL DE LAVA',
        description:
          'Dispara uma crista incandescente rasteira que percorre a arena incinerando alvos em linha reta com faíscas de brasa.',
        icon: 'eruption_wave',
        cooldown: 5.5,
        energyCost: 30,
        damage: 124,
        range: 460,
        duration: 0.38,
        accentColor: '#FF8A2B',
      },
      {
        id: 'skill3',
        keyHint: 'U',
        name: 'NOVA OBSIDIANA',
        shortTag: 'ERUPÇÃO 360°',
        description:
          'Sobrecarga a armadura cinza e detona um anel vulcânico de 360° ao redor do Cavaleiro, repelindo cercos e pulverizando inimigos próximos.',
        icon: 'obsidian_nova',
        cooldown: 8.5,
        energyCost: 48,
        damage: 215,
        range: 265,
        duration: 0.56,
        accentColor: '#FF3D00',
      },
    ],
  },
  neon_crab: {
    id: 'neon_crab',
    name: 'CARANGUEJO NEON',
    subtitle: 'PREDADOR BIOMECÂNICO ROSA-PLASMA',
    quality: 'MONSTRO',
    qualityBadge: '[QUALIDADE: MONSTRO]',
    archetype: 'VELOCIDADE EXTREMA · ESQUIVA & COMBOS RÁPIDOS',
    spriteUrl: './sprites/neon-crab.png',
    primaryColor: '#FF2A9D',
    secondaryColor: '#C84BFF',
    glowRgb: '255, 42, 157',
    afterimageColor: '#FF2A9D',
    stats: {
      ataque: 78,
      velocidade: 96,
      alcance: 74,
      especial: 91,
    },
    physics: {
      baseHp: 940,
      moveSpeed: 418,
      dashSpeed: 910,
      dashDuration: 0.19,
      dashCooldown: 0.52,
      jumpVelocity: -700,
      basicDamage: 52,
      basicRange: 138,
      basicDuration: 0.21,
      basicCooldown: 0.25,
      basicKnockback: 180,
      comboWindow: 0.65,
      spriteHeight: 176,
      footOffsetX: 0,
      hitRadiusX: 54,
      hitHeight: 152,
      breathSpeed: 3.15,
      breathAmplitude: 0.028,
    },
    skills: [
      {
        id: 'skill1',
        keyHint: 'K',
        name: 'RAJADA DE PINÇAS',
        shortTag: 'COMBO VELOZ',
        description:
          'Sequência frenética de cortes de plasma rosa com alta cadência e avanço frontal, acumulando dano explosivo em curta distância.',
        icon: 'plasma_flurry',
        cooldown: 3.1,
        energyCost: 20,
        damage: 118,
        range: 175,
        duration: 0.34,
        accentColor: '#FF2A9D',
      },
      {
        id: 'skill2',
        keyHint: 'L',
        name: 'BLITZ DE FASE',
        shortTag: 'ESQUIVA & CORTE',
        description:
          'Avança em hiper-velocidade atravessando o inimigo com invulnerabilidade breve, deixando rastros neon rosa e disparando faíscas.',
        icon: 'phase_blitz',
        cooldown: 4.4,
        energyCost: 26,
        damage: 112,
        range: 310,
        duration: 0.28,
        accentColor: '#E040FB',
      },
      {
        id: 'skill3',
        keyHint: 'U',
        name: 'SINGULARIDADE NEON',
        shortTag: 'DISPARO PLASMA',
        description:
          'Carrega ambas as garras bioluminescentes e dispara uma rajada tripla de arcos de plasma rosa de alto alcance com explosão final.',
        icon: 'neon_singularity',
        cooldown: 7.4,
        energyCost: 44,
        damage: 192,
        range: 520,
        duration: 0.45,
        accentColor: '#FF1493',
      },
    ],
  },
};

export const FIGHTER_LIST: FighterDefinition[] = [
  FIGHTERS.lava_knight,
  FIGHTERS.neon_crab,
];

/**
 * Resolves effective physics & HP stats according to the selected mode,
 * enforcing VERSUS_BALANCE in 1v1 Versus duels.
 */
export function getBalancedPhysics(
  fighterId: FighterId,
  mode: 'survival' | 'versus'
): FighterPhysicsProfile {
  const base = FIGHTERS[fighterId].physics;
  if (mode === 'versus') {
    const mod = VERSUS_BALANCE.modifiers[fighterId];
    return {
      ...base,
      baseHp: mod.hp,
      moveSpeed: base.moveSpeed * mod.speedMultiplier,
      basicDamage: Math.round(base.basicDamage * mod.damageMultiplier),
      basicRange: Math.round(base.basicRange * mod.reachMultiplier),
      basicCooldown: base.basicCooldown * mod.cooldownMultiplier,
      dashCooldown: base.dashCooldown * mod.cooldownMultiplier,
    };
  }
  return {
    ...base,
    baseHp: Math.round(base.baseHp * SURVIVAL_CONFIG.playerHpBonus),
  };
}
