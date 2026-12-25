import type { CharacterId, HordeUpgradeChoice, StageConfig } from '../types/game';

/**
 * ============================================================================
 * STAGES — MODO HORDA COM 7 BIOMAS PROGRESSIVOS & PACING TÁTICO
 * Selva Gótica -> Igapó Assombrado -> Oásis Crepuscular -> Caverna de Cristais
 * -> Cidadela Carmesim -> Abismo Crepuscular -> Castelo Arcano (Obsidian Titan)
 * ============================================================================
 */
export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: 'FASE 1: SELVA GÓTICA',
    subtitle: 'RUÍNAS ANTIGAS & CRISTAIS CIANO',
    arenaTheme: 'gothic_jungle',
    clearHealRatio: 0.3,
    waves: [
      {
        spawnInterval: 1.35,
        enemies: [{ characterId: 'crab_drone', count: 3, side: 'both' }],
      },
      {
        spawnInterval: 1.15,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_medium', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.15,
        enemies: [
          { characterId: 'crab_drone', count: 2, side: 'left' },
          { characterId: 'crab_giant', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 2,
    name: 'FASE 2: IGAPÓ ASSOMBRADO',
    subtitle: 'ÁGUAS NEGRAS & NÉVOA FOLCLÓRICA',
    arenaTheme: 'enchanted_igapo',
    clearHealRatio: 0.32,
    waves: [
      {
        spawnInterval: 1.2,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_medium', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.08,
        enemies: [
          { characterId: 'crab_drone', count: 2, side: 'both' },
          { characterId: 'musg', count: 1, side: 'left' },
          { characterId: 'cuca', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.1,
        enemies: [
          { characterId: 'curupira', count: 1, side: 'left', isBoss: true },
          { characterId: 'cuca', count: 1, side: 'right' },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'FASE 3: OÁSIS CREPUSCULAR',
    subtitle: 'CASCATAS DOURADAS DO CREPÚSCULO',
    arenaTheme: 'gothic_oasis',
    clearHealRatio: 0.32,
    waves: [
      {
        spawnInterval: 1.08,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_medium', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'crab_drone', count: 2, side: 'both' },
          { characterId: 'crab_giant', count: 1, side: 'left' },
          { characterId: 'soul_reaper', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.05,
        enemies: [
          { characterId: 'crab_medium', count: 1, side: 'left' },
          { characterId: 'reaper_boss', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 4,
    name: 'FASE 4: CAVERNA DE CRISTAIS',
    subtitle: 'GRUTA DE AMETISTA & MINÉRIO VIVO',
    arenaTheme: 'crystal_cavern',
    clearHealRatio: 0.34,
    waves: [
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'crab_medium', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 0.96,
        enemies: [
          { characterId: 'crab_medium', count: 2, side: 'left' },
          { characterId: 'crab_giant', count: 1, side: 'right' },
          { characterId: 'crab_drone', count: 3, side: 'both' },
        ],
      },
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'crab_giant', count: 1, side: 'left', isBoss: true },
          { characterId: 'musg', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 5,
    name: 'FASE 5: CIDADELA CARMESIM',
    subtitle: 'BASTIÃO DE FERRO E SANGUE',
    arenaTheme: 'crimson_citadel',
    clearHealRatio: 0.35,
    waves: [
      {
        spawnInterval: 0.96,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_medium', count: 2, side: 'left' },
          { characterId: 'soul_reaper', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.92,
        enemies: [
          { characterId: 'curupira', count: 1, side: 'left' },
          { characterId: 'crab_giant', count: 1, side: 'right' },
          { characterId: 'cuca', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.98,
        enemies: [
          { characterId: 'crab_medium', count: 2, side: 'both' },
          { characterId: 'soul_reaper', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 6,
    name: 'FASE 6: ABISMO CREPUSCULAR',
    subtitle: 'ROCHAS FLUTUANTES DO OCASO',
    arenaTheme: 'sunset_abyss',
    clearHealRatio: 0.38,
    waves: [
      {
        spawnInterval: 0.92,
        enemies: [
          { characterId: 'crab_medium', count: 2, side: 'both' },
          { characterId: 'curupira', count: 1, side: 'left' },
          { characterId: 'musg', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.88,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_giant', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 0.95,
        enemies: [
          { characterId: 'musg', count: 1, side: 'left', isBoss: true },
          { characterId: 'soul_reaper', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 7,
    name: 'FASE 7: CASTELO ARCANO',
    subtitle: 'TRONO DO CEIFADOR ANTIGO',
    arenaTheme: 'gothic_castle',
    clearHealRatio: 0.4,
    waves: [
      {
        spawnInterval: 0.9,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'crab_medium', count: 2, side: 'left' },
          { characterId: 'crab_giant', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.86,
        enemies: [
          { characterId: 'crab_giant', count: 2, side: 'both' },
          { characterId: 'soul_reaper', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.95,
        enemies: [
          { characterId: 'crab_giant', count: 1, side: 'left', isBoss: true },
          { characterId: 'reaper_boss', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
];

/**
 * BOSS RUSH (Modo Extra desbloqueado com o Lote 03):
 * 4 confrontos consecutivos contra chefes em biomas temáticos, sem pausas de carta.
 */
export const BOSS_RUSH_STAGES: StageConfig[] = [
  {
    id: 1,
    name: 'DESAFIO I: GUARDIÕES DA MATA',
    subtitle: 'IGAPÓ ASSOMBRADO · DUPLA FOLCLÓRICA',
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
    name: 'DESAFIO II: ENXAME ABISSAL',
    subtitle: 'CAVERNA DE CRISTAIS · COLOSSO CARANGUEJO',
    arenaTheme: 'crystal_cavern',
    clearHealRatio: 0.25,
    waves: [
      {
        spawnInterval: 0.9,
        enemies: [
          { characterId: 'crab_drone', count: 2, side: 'left' },
          { characterId: 'crab_medium', count: 1, side: 'left' },
          { characterId: 'crab_giant', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'DESAFIO III: ARCANO DA MORTE',
    subtitle: 'CIDADELA CARMESIM · CEIFADOR ESPECTRAL',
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
    name: 'DESAFIO FINAL: CEIFADOR ANTIGO',
    subtitle: 'CASTELO ARCANO · APOCALIPSE ESPECTRAL',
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

export const HORDE_UPGRADES: HordeUpgradeChoice[] = [
  {
    id: 'power_surge',
    title: 'FÚRIA RUBI',
    subtitle: '+25% DANO EM GOLPES E ESPECIAIS',
    accent: '#FF4E78',
  },
  {
    id: 'swift_flow',
    title: 'FLUXO ARCANO',
    subtitle: '-20% RECARGA · +15% VELOCIDADE',
    accent: '#FFBE33',
  },
  {
    id: 'vital_heart',
    title: 'CORAÇÃO ANCESTRAL',
    subtitle: '+220 HP MÁXIMO · CURA TOTAL',
    accent: '#54FFE8',
  },
];

export interface SpawnInstruction {
  characterId: CharacterId;
  side: 'left' | 'right';
  isBoss: boolean;
}

export class StageManager {
  public stageIndex = 0;
  public waveIndex = 0;
  public kills = 0;
  public bannerText = '';
  public bannerTimer = 0;
  public allStagesCleared = false;
  public pendingStageUpgrade = false;
  public currentWaveHasBoss = false;

  private readonly stages: StageConfig[];
  private readonly skipUpgrades: boolean;
  private spawnQueue: SpawnInstruction[] = [];
  private spawnTimer = 0;
  private currentInterval = 1.1;

  constructor(stages: StageConfig[] = STAGES, skipUpgrades = false) {
    this.stages = stages.length > 0 ? stages : STAGES;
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

    const stage = this.currentStage;
    const wave = stage.waves[waveIdx];

    // Horda rápida: enxame maior e mais junto. O Boss Rush (skipUpgrades) mantém o ritmo original.
    this.currentInterval = wave.spawnInterval * (this.skipUpgrades ? 1 : 0.62);
    this.spawnTimer = this.skipUpgrades ? 0.55 : 0.35;
    this.spawnQueue = [];

    let sideToggle = 0;
    for (const group of wave.enemies) {
      const swarm = !this.skipUpgrades && group.characterId === 'crab_drone' ? 2 : 1;
      for (let i = 0; i < group.count * swarm; i++) {
        const resolvedSide: 'left' | 'right' =
          group.side === 'both' ? (sideToggle++ % 2 === 0 ? 'right' : 'left') : group.side;
        this.spawnQueue.push({
          characterId: group.characterId,
          side: resolvedSide,
          isBoss: Boolean(group.isBoss),
        });
      }
    }

    const hasBoss = this.spawnQueue.some((s) => s.isBoss);
    this.currentWaveHasBoss = hasBoss;
    this.bannerText = hasBoss
      ? `CHEFE! FASE ${stage.id} · ONDA ${waveIdx + 1}/${stage.waves.length}`
      : `FASE ${stage.id} · ONDA ${waveIdx + 1}/${stage.waves.length}`;
    this.bannerTimer = 2.4;
  }

  public advanceAfterUpgrade(): void {
    if (!this.pendingStageUpgrade) return;
    this.loadStage(this.stageIndex + 1, 0);
  }

  public tickSpawn(dt: number, activeEnemyCount: number): SpawnInstruction | null {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }
    if (this.allStagesCleared || this.pendingStageUpgrade || this.spawnQueue.length === 0) {
      return null;
    }
    if (activeEnemyCount >= (this.skipUpgrades ? 5 : 7)) return null;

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
    if (this.waveIndex + 1 < stage.waves.length) {
      this.loadStage(this.stageIndex, this.waveIndex + 1);
      return { advanced: true, healRatio: 0.16, openedUpgradeBeat: false, completedAll: false };
    }

    if (this.stageIndex + 1 < this.stages.length) {
      if (this.skipUpgrades) {
        this.loadStage(this.stageIndex + 1, 0);
        return {
          advanced: true,
          healRatio: stage.clearHealRatio || 0.25,
          openedUpgradeBeat: false,
          completedAll: false,
        };
      }
      // Rest Beat + Meaningful Choice entre Fases
      this.pendingStageUpgrade = true;
      return { advanced: true, healRatio: 0, openedUpgradeBeat: true, completedAll: false };
    }

    this.allStagesCleared = true;
    return { advanced: true, healRatio: 0, openedUpgradeBeat: false, completedAll: true };
  }
}
