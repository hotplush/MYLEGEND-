import type { CharacterId, HordeBiome, StageConfig } from '../types/game';
import { HORDE_RULES, countWaves, endlessStage, HORDE_ENDLESS, HORDE_TEAM } from '../data/hordeConfig';
import type { Random } from '../engine/dice';
import { t } from '../i18n';

/** Transforma um bioma de `data/hordeConfig.ts` na fase que o motor joga. */
export function biomeToStage(biome: HordeBiome): StageConfig {
  return {
    id: biome.id,
    name: biome.name,
    subtitle: biome.subtitle,
    arenaTheme: biome.theme,
    clearHealRatio: HORDE_RULES.waveHealRatio,
    enemyHpMult: biome.enemyHpMult,
    waves: biome.waves,
  };
}

/**
 * BOSS RUSH (Modo Extra desbloqueado com o Lote 03):
 * 4 confrontos consecutivos contra chefes em biomas temáticos, sem pausas de carta.
 */
export const BOSS_RUSH_STAGES: StageConfig[] = [
  {
    id: 1,
    name: t('DESAFIO I: GUARDIÕES DA MATA'),
    subtitle: t('IGAPÓ ASSOMBRADO · DUPLA FOLCLÓRICA'),
    arenaTheme: 'enchanted_igapo',
    clearHealRatio: 0.25,
    waves: [
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'curupira', count: 1, side: 'left', isBoss: true },
          { characterId: 'musg', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 2,
    name: t('DESAFIO II: ENXAME ABISSAL'),
    subtitle: t('CAVERNA DE CRISTAIS · CARANGUEJO NEON'),
    arenaTheme: 'crystal_cavern',
    clearHealRatio: 0.25,
    waves: [
      {
        spawnInterval: 0.9,
        enemies: [
          { characterId: 'crab_drone', count: 2, side: 'left' },
          { characterId: 'crab_medium', count: 1, side: 'left' },
          { characterId: 'neon_crab', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 3,
    name: t('DESAFIO III: ARCANO DA MORTE'),
    subtitle: t('CIDADELA CARMESIM · CEIFADOR ESPECTRAL'),
    arenaTheme: 'crimson_citadel',
    clearHealRatio: 0.25,
    waves: [
      {
        spawnInterval: 0.95,
        enemies: [{ characterId: 'soul_reaper', count: 1, side: 'right', isBoss: true }],
      },
    ],
  },
  {
    id: 4,
    name: t('DESAFIO FINAL: CEIFADOR ANTIGO'),
    subtitle: t('CASTELO ARCANO · APOCALIPSE ESPECTRAL'),
    arenaTheme: 'gothic_castle',
    clearHealRatio: 0.25,
    waves: [
      {
        spawnInterval: 1.0,
        enemies: [{ characterId: 'reaper_boss', count: 1, side: 'right', isBoss: true }],
      },
    ],
  },
];

export interface SpawnInstruction {
  characterId: CharacterId;
  side: 'left' | 'right';
  isBoss: boolean;
  elite: boolean;
}

export class StageManager {
  public stageIndex = 0;
  public waveIndex = 0;
  public kills = 0;
  public bannerText = '';
  public bannerTimer = 0;
  /** Esta onda abre um cenário novo */
  public opensTheme = false;
  public allStagesCleared = false;
  public pendingStageUpgrade = false;
  public currentWaveHasBoss = false;

  private readonly stages: StageConfig[];
  private readonly skipUpgrades: boolean;
  private spawnQueue: SpawnInstruction[] = [];
  private spawnTimer = 0;
  private currentInterval = 1.1;

  /** Sobra da conta de inimigos a mais, para o total da onda bater */
  private extra = 0;

  constructor(
    stages: StageConfig[],
    skipUpgrades = false,
    /** Quantos lutadores há na equipe (Horda) */
    private readonly team: (typeof HORDE_TEAM)[number] = HORDE_TEAM[0],
    /** Horda Infinita: cada onda é sorteada na hora e nunca acaba */
    public readonly endless = false,
    private readonly random: Random = Math.random
  ) {
    this.stages = endless ? [endlessStage(0, random)] : stages;
    this.skipUpgrades = skipUpgrades;
    this.loadStage(0, 0);
  }

  public get totalStages(): number {
    return this.stages.length;
  }

  public get currentStage(): StageConfig {
    return this.stages[Math.min(this.stageIndex, this.stages.length - 1)];
  }

  public get remainingInQueue(): number {
    return this.spawnQueue.length;
  }

  public loadStage(stageIdx: number, waveIdx: number): void {
    this.stageIndex = stageIdx;
    this.waveIndex = waveIdx;
    this.pendingStageUpgrade = false;

    if (this.endless && waveIdx > 0) this.stages[0] = endlessStage(waveIdx, this.random);
    const stage = this.currentStage;
    const wave = stage.waves[this.endless ? 0 : waveIdx];

    // Horda rápida: inimigos chegam mais juntos. O Boss Rush (skipUpgrades) mantém o ritmo original.
    this.currentInterval = (wave.spawnInterval * (this.skipUpgrades ? 1 : 0.62)) / this.team.mobs;
    this.extra = 0;
    this.spawnTimer = this.skipUpgrades ? 0.55 : 0.35;
    this.spawnQueue = [];

    this.enqueue(wave.enemies);

    const hasBoss = this.spawnQueue.some((s) => s.isBoss);
    this.currentWaveHasBoss = hasBoss;
    // Boss Rush conta fases; a Horda joga um bioma por vez e conta ondas
    const step = this.skipUpgrades
      ? t`FASE ${stage.id}/${this.stages.length}`
      : this.endless
        ? t`ONDA ${waveIdx + 1}`
        : t`ONDA ${waveIdx + 1}/${countWaves(stage.waves)}`;
    this.bannerText = hasBoss ? (this.skipUpgrades ? t`CHEFE! ${step}` : t('DESAFIO')) : step;
    // Cenário novo: dá tempo de ler a regra dele
    this.opensTheme = !this.skipUpgrades && waveIdx % (this.endless ? HORDE_ENDLESS.cycle : stage.waves.length) === 0;
    this.bannerTimer = this.opensTheme ? 4 : 2.4;
  }

  private enqueue(groups: StageConfig['waves'][number]['enemies']): void {
    let sideToggle = 0;
    for (const group of groups) {
      // Equipe maior enfrenta mais inimigos. Líder e chefe continuam sendo um só, com mais vida
      let count = group.count;
      if (!group.isBoss && !group.elite) {
        this.extra += group.count * (this.team.mobs - 1);
        const more = Math.floor(this.extra + 1e-6);
        this.extra -= more;
        count += more;
      }
      for (let i = 0; i < count; i++) {
        const resolvedSide: 'left' | 'right' =
          group.side === 'both' || i >= group.count ? (sideToggle++ % 2 === 0 ? 'right' : 'left') : group.side;
        this.spawnQueue.push({
          characterId: group.characterId,
          side: resolvedSide,
          isBoss: Boolean(group.isBoss),
          elite: Boolean(group.elite),
        });
      }
    }
  }

  /** Reforços chamados pelo chefe no meio da onda. */
  public callReinforcements(groups: StageConfig['waves'][number]['enemies']): void {
    this.enqueue(groups);
  }

  public clearQueue(): void {
    this.spawnQueue = [];
  }

  public advanceAfterUpgrade(): void {
    if (!this.pendingStageUpgrade) return;
    this.loadStage(this.stageIndex, this.waveIndex + 1);
  }

  public tickSpawn(dt: number, activeEnemyCount: number): SpawnInstruction | null {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }
    if (this.allStagesCleared || this.pendingStageUpgrade || this.spawnQueue.length === 0) {
      return null;
    }
    if (activeEnemyCount >= (this.skipUpgrades ? 5 : this.team.onScreen)) return null;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.currentInterval;
      return this.spawnQueue.shift() ?? null;
    }
    return null;
  }

  public checkWaveProgression(activeEnemyCount: number): {
    advanced: boolean;
    healRatio: number;
    openedUpgradeBeat: boolean;
    completedAll: boolean;
  } {
    if (
      this.allStagesCleared ||
      this.pendingStageUpgrade ||
      this.spawnQueue.length > 0 ||
      activeEnemyCount > 0
    ) {
      return { advanced: false, healRatio: 0, openedUpgradeBeat: false, completedAll: false };
    }

    const stage = this.currentStage;
    if (this.endless || this.waveIndex + 1 < stage.waves.length) {
      if (!this.skipUpgrades && HORDE_RULES.blessingBetweenWaves) {
        // Respiro entre ondas: o jogador escolhe uma bênção antes da próxima
        this.pendingStageUpgrade = true;
        return {
          advanced: true,
          healRatio: HORDE_RULES.waveHealRatio,
          openedUpgradeBeat: true,
          completedAll: false,
        };
      }
      this.loadStage(this.stageIndex, this.waveIndex + 1);
      return { advanced: true, healRatio: HORDE_RULES.waveHealRatio, openedUpgradeBeat: false, completedAll: false };
    }

    if (this.stageIndex + 1 < this.stages.length) {
      this.loadStage(this.stageIndex + 1, 0);
      return {
        advanced: true,
        healRatio: stage.clearHealRatio || 0.25,
        openedUpgradeBeat: false,
        completedAll: false,
      };
    }

    this.allStagesCleared = true;
    return { advanced: true, healRatio: 0, openedUpgradeBeat: false, completedAll: true };
  }
}
