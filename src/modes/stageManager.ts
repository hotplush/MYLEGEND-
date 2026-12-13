import type { CharacterId, HordeUpgradeChoice, StageConfig } from '../types/game';

/**
 * ============================================================================
 * STAGES — MODO HORDA COM 3 BIOMAS PARALAXE & PACING (Skill game-design)
 * Early wins na Fase 1 -> Escala progressiva -> Rest Beats com upgrades entre fases!
 * ============================================================================
 */
export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: 'FASE 1: SANTUÁRIO DA SELVA',
    subtitle: 'RUÍNAS GÓTICAS & CRISTAIS CIANO',
    arenaTheme: 'gothic_jungle',
    clearHealRatio: 0.3,
    waves: [
      {
        spawnInterval: 1.35,
        enemies: [{ characterId: 'crab_drone', count: 3, side: 'both' }],
      },
      {
        spawnInterval: 1.1,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'neon_crab', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.15,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'left' },
          { characterId: 'obsidian_titan', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 2,
    name: 'FASE 2: OÁSIS DA CIDADELA',
    subtitle: 'CASCATAS DOURADAS DO CREPÚSCULO',
    arenaTheme: 'gothic_oasis',
    clearHealRatio: 0.35,
    waves: [
      {
        spawnInterval: 1.05,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'neon_crab', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 0.95,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'soul_reaper', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 1.08,
        enemies: [
          { characterId: 'lava_knight', count: 1, side: 'left' },
          { characterId: 'obsidian_titan', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'FASE 3: CASTELO DO CREPÚSCULO',
    subtitle: 'CATEDRAL ARCANO-GÓTICA FINAL',
    arenaTheme: 'gothic_castle',
    clearHealRatio: 0.4,
    waves: [
      {
        spawnInterval: 0.92,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'lava_knight', count: 1, side: 'left' },
          { characterId: 'soul_reaper', count: 1, side: 'right' },
        ],
      },
      {
        spawnInterval: 0.88,
        enemies: [
          { characterId: 'neon_crab', count: 2, side: 'both' },
          { characterId: 'soul_reaper', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'soul_reaper', count: 1, side: 'left', isBoss: true },
          { characterId: 'obsidian_titan', count: 1, side: 'right', isBoss: true },
        ],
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

  private spawnQueue: SpawnInstruction[] = [];
  private spawnTimer = 0;
  private currentInterval = 1.1;

  constructor() {
    this.loadStage(0, 0);
  }

  public get currentStage(): StageConfig {
    return STAGES[Math.min(this.stageIndex, STAGES.length - 1)];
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

    this.currentInterval = wave.spawnInterval;
    this.spawnTimer = 0.55;
    this.spawnQueue = [];

    let sideToggle = 0;
    for (const group of wave.enemies) {
      for (let i = 0; i < group.count; i++) {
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
    if (activeEnemyCount >= 5) return null;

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

    if (this.stageIndex + 1 < STAGES.length) {
      // Rest Beat + Meaningful Choice entre Fases (Princípio Pacing da skill game-design)
      this.pendingStageUpgrade = true;
      return { advanced: true, healRatio: 0, openedUpgradeBeat: true, completedAll: false };
    }

    this.allStagesCleared = true;
    return { advanced: true, healRatio: 0, openedUpgradeBeat: false, completedAll: true };
  }
}
