import type { CharacterId, DifficultyLevel, FighterActor } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';

/**
 * ============================================================================
 * FIGHT BALANCER — CAMADA DE BALANCEAMENTO AUTOMÁTICO (MODO FIGHT 1x1)
 * ============================================================================
 * Garante duelos 1v1 justos entre qualquer par de lutadores:
 * 1. Normalização de HP base igualitária (`NORMALIZED_FIGHT_HP = 1000`).
 * 2. Multiplicador equilibrado de dano por personagem e por tipo de golpe.
 * 3. Combo Scaling Progressivo + Limite de Hitstun/Knockback (`MAX_HITSTUN_CHAIN = 4`)
 *    para impedir combos infinitos (stunlock) concedendo escape com i-frames.
 */
export const FIGHT_BALANCE_RULES = {
  normalizedBaseHp: 1000,
  maxHitstunChain: 4,
  maxHitstunFrames: 20,
  maxKnockbackX: 215,
  burstEscapeInvulnFrames: 24, // 0.4s de i-frames ao estourar limite de combo
  comboDamageScale: [1.0, 0.88, 0.74, 0.6, 0.48],
  characterDamageFactor: {
    neon_crab: 1.04,
    soul_reaper: 0.98,
    musg: 0.99,
    curupira: 0.99,
    cuca: 0.99,
    crab_drone: 1.35,
    crab_medium: 1.12,
    crab_giant: 0.92,
    reaper_boss: 0.82,
    bucha: 1.3,
    corredor: 1.25,
    guarda_lamina: 1.1,
    bruto: 0.92,
    atirador: 1.2,
    urubu: 1.25,
  } as Record<CharacterId, number>,
  skillClassFactor: {
    attack: 1.0,
    special1: 0.94,
    special2: 0.92,
    special3: 0.9,
  },
} as const;

/**
 * PESO DOS GOLPES contra rivais da CPU (1x1, Arcade, chefes e desafiantes). Impede vencer só
 * repetindo o ataque comum ou o agarrão; especiais, agarrão, golpe carregado e dash zeram a repetição.
 */
export const HIT_WEIGHT: Record<
  DifficultyLevel,
  {
    /** Dano de cada sequência de 3 ataques comuns repetida sem variar */
    repeatScale: number[];
    /** Golpes seguidos que o rival aguenta antes de reagir e empurrar você */
    breakAfter: number;
    /** Segundos em que ele escapa de um novo agarrão, se não estiver defendendo */
    throwEscapeSec: number;
    /** Dano do ataque comum do rival no 1x1 (na Horda vale DIFFICULTY_TUNING) */
    duelDamage: number;
  }
> = {
  normal: { repeatScale: [1, 0.55, 0.36, 0.26], breakAfter: 3, throwEscapeSec: 3, duelDamage: 1.1 },
  hard: { repeatScale: [1, 0.55, 0.34, 0.24], breakAfter: 3, throwEscapeSec: 4, duelDamage: 1.2 },
  insane: { repeatScale: [1, 0.5, 0.28, 0.18], breakAfter: 3, throwEscapeSec: 5, duelDamage: 1.55 },
};

/** Pausa extra depois do 3º golpe da sequência de quem joga, em segundos */
export const FINISHER_RECOVERY_SEC = 0.22;

export interface ResolvedFightImpact {
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  triggeredBurstEscape: boolean;
}

export class FightBalancer {
  public static getNormalizedHp(mode: 'horde' | 'fight', id: CharacterId, isBoss: boolean): number {
    if (mode === 'fight') {
      return FIGHT_BALANCE_RULES.normalizedBaseHp;
    }
    const base = CHARACTERS_DB[id].baseHp;
    return isBoss ? Math.round(base * 1.15) : base;
  }

  public static resolveImpact(params: {
    mode: 'horde' | 'fight';
    attackerId: CharacterId;
    target: FighterActor;
    rawDamage: number;
    rawKnockbackX: number;
    rawKnockbackY: number;
    rawHitstunFrames: number;
    moveClass: 'attack' | 'special1' | 'special2' | 'special3';
    /** Para onde o fim da sequência empurra quando o golpe não empurra para lado nenhum. */
    neutralDir?: number;
  }): ResolvedFightImpact {
    const {
      mode,
      attackerId,
      target,
      rawDamage,
      rawKnockbackX,
      rawKnockbackY,
      rawHitstunFrames,
      moveClass,
      neutralDir = 1,
    } = params;

    if (mode === 'horde') {
      return {
        damage: Math.max(1, Math.round(rawDamage)),
        knockbackX: rawKnockbackX,
        knockbackY: rawKnockbackY,
        hitstunFrames: rawHitstunFrames,
        triggeredBurstEscape: false,
      };
    }

    // Modo Fight 1x1: aplica fator do lutador + fator da skill + decay de combo
    const charFactor = FIGHT_BALANCE_RULES.characterDamageFactor[attackerId] ?? 1.0;
    const skillFactor = FIGHT_BALANCE_RULES.skillClassFactor[moveClass];
    const chainIdx = Math.min(
      FIGHT_BALANCE_RULES.comboDamageScale.length - 1,
      target.hitstunChainCount
    );
    const comboScale = FIGHT_BALANCE_RULES.comboDamageScale[chainIdx];

    const finalDamage = Math.max(8, Math.round(rawDamage * charFactor * skillFactor * comboScale));
    const cappedHitstun = Math.min(FIGHT_BALANCE_RULES.maxHitstunFrames, rawHitstunFrames);
    const cappedKbX =
      Math.sign(rawKnockbackX) *
      Math.min(FIGHT_BALANCE_RULES.maxKnockbackX, Math.abs(rawKnockbackX));

    // Proteção anti-combo infinito: ao atingir o limite da cadeia de hitstun, empurra e libera i-frames
    const triggeredBurstEscape =
      target.hitstunChainCount + 1 >= FIGHT_BALANCE_RULES.maxHitstunChain;

    if (triggeredBurstEscape) {
      return {
        damage: finalDamage,
        knockbackX: (Math.sign(cappedKbX) || neutralDir) * FIGHT_BALANCE_RULES.maxKnockbackX,
        knockbackY: -135,
        hitstunFrames: 12,
        triggeredBurstEscape: true,
      };
    }

    return {
      damage: finalDamage,
      knockbackX: cappedKbX,
      knockbackY: rawKnockbackY,
      hitstunFrames: cappedHitstun,
      triggeredBurstEscape: false,
    };
  }
}
