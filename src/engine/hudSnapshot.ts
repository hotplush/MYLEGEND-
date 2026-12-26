/** O que a tela (HUD) mostra da luta. Só lê: quem monta a foto completa é `emitSnapshot` em `combatEngine.ts`. */
import type { CombatSnapshot, ComboRank, FighterActor } from '../types/game';
import { getBlessing, type BlessingRanks, type BlessingSpec } from '../data/blessings';
import { CHARACTERS_DB } from '../data/charactersDb';
import { countWaves } from '../data/hordeConfig';
import type { StageManager } from '../modes/stageManager';
import { t } from '../i18n';
import { CHARGE_MAX_SEC, CHARGE_START_SEC } from './combatRules';

export type SpecialTrio = [number, number, number];

export function computeComboRank(combo: number): ComboRank {
  if (combo >= 18) return 'SS';
  if (combo >= 12) return 'S';
  if (combo >= 8) return 'A';
  if (combo >= 5) return 'B';
  if (combo >= 3) return 'C';
  return 'D';
}

const isAlive = (a: FighterActor) => a.state !== 'death';

/** Vida, energia e guarda: igual para os dois lados. */
const bars = (a: FighterActor) => ({
  hp: Math.ceil(a.hp),
  trailHp: Math.ceil(a.trailHp),
  maxHp: a.maxHp,
  energy: Math.round(a.energy),
  maxEnergy: a.maxEnergy,
  guardGauge: Math.round(a.guardGauge),
  guardMax: a.guardMax,
  guardCrushed: a.guardCrushFrames > 0,
});

interface HeroExtras {
  /** Bênção que encurta as esperas (1 = normal) */
  cooldownBonus: number;
  /** Espera de cada especial, sem a bênção */
  specialMaxCds: SpecialTrio;
  specialLocks: SpecialTrio;
  escapeReady: boolean;
  combo: number;
  score: number;
  level?: { level: number; progress: number };
}

export function heroHud(p1: FighterActor, extras: HeroExtras): CombatSnapshot['p1'] {
  const { cooldownBonus, combo } = extras;
  const { name, dashCooldown } = CHARACTERS_DB[p1.characterId];
  return {
    characterId: p1.characterId,
    name,
    ...bars(p1),
    overdriveReady: p1.energy >= p1.maxEnergy,
    escapeReady: extras.escapeReady,
    chargeRatio:
      p1.chargeTime >= CHARGE_START_SEC
        ? Math.min(1, (p1.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC))
        : 0,
    blocking: p1.isBlocking,
    dashCd: p1.dashCooldown,
    dashMaxCd: dashCooldown * cooldownBonus,
    specialCds: [...p1.specialCooldowns] as SpecialTrio,
    specialMaxCds: extras.specialMaxCds.map((sec) => sec * cooldownBonus) as SpecialTrio,
    comboCount: combo,
    comboRank: computeComboRank(combo),
    score: extras.score,
    level: extras.level,
    specialLocks: extras.specialLocks,
  };
}

export function foeHud(foe: FighterActor, comboCount: number): NonNullable<CombatSnapshot['p2']> {
  return {
    characterId: foe.characterId,
    name: foe.isTrainingDummy ? t('BONECO DE TESTES') : CHARACTERS_DB[foe.characterId].name,
    ...bars(foe),
    comboCount,
  };
}

interface HordeExtras {
  /** Horda ou Horda Infinita; o Boss Rush usa as mesmas ondas, mas não é Horda */
  isHorde: boolean;
  endless: boolean;
  finalBiome: boolean;
  enemies: FighterActor[];
  blessings: BlessingRanks;
  offers: BlessingSpec[];
  rule?: { name: string; text: string };
  hurtFlash: number;
}

export function hordeHud(stages: StageManager, extras: HordeExtras): CombatSnapshot['horde'] {
  const { blessings, isHorde } = extras;
  const stage = stages.currentStage;
  const alive = extras.enemies.filter(isAlive);
  const boss = isHorde ? alive.find((e) => e.isBoss) : undefined;
  return {
    stageIndex: stages.stageIndex,
    stageName: stage.name,
    totalStages: stages.totalStages,
    waveIndex: stages.waveIndex,
    totalWaves: extras.endless ? 0 : isHorde ? countWaves(stage.waves) : stage.waves.length,
    blessings: (Object.keys(blessings) as BlessingSpec['id'][]).map((id) => {
      const { title, text, accent } = getBlessing(id);
      const rank = blessings[id] ?? 1;
      return { title, text: text(rank), rank, accent };
    }),
    kills: stages.kills,
    remainingEnemies: alive.length + stages.remainingInQueue,
    bannerText: stages.bannerText,
    bannerTimer: stages.bannerTimer,
    rule: stages.opensTheme ? extras.rule : undefined,
    pendingUpgrade: stages.pendingStageUpgrade,
    upgradeChoices: extras.offers.map((o) => {
      const rank = (blessings[o.id] ?? 0) + 1;
      return { id: o.id, title: o.title, subtitle: o.text(rank), accent: o.accent, art: `./ui/cards/card_${o.art}.png`, rank, max: o.power.length };
    }),
    isBossWave: stages.currentWaveHasBoss,
    boss: boss && {
      name: CHARACTERS_DB[boss.characterId].name,
      hp: Math.max(0, boss.hp / boss.maxHp),
      phase: extras.finalBiome ? boss.bossPhase : null,
    },
    hurtFlash: extras.hurtFlash,
  };
}
