import type { CharacterId, StageConfig } from '../types/game';

/**
 * ============================================================================
 * STAGES — CONFIGURAÇÃO DECLARATIVA DE FASES E ONDAS (MODO HORDA)
 * Para adicionar novas fases, inimigos ou chefes no futuro, basta inserir
 * novos objetos neste array!
 * ============================================================================
 */
export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: 'FASE 1: CIDADELA CREPUSCULAR',
    subtitle: 'ENXAME DA FENDA',
    arenaTheme: 'twilight',
    clearHealRatio: 0.3,
    waves: [
      {
        spawnInterval: 1.25,
        enemies: [{ characterId: 'crab_drone', count: 3, side: 'both' }],
      },
      {
        spawnInterval: 1.05,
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
    name: 'FASE 2: CATEDRAL BIOLUMINESCENTE',
    subtitle: 'CAÇADORES DE PLASMA',
    arenaTheme: 'bioluminescent',
    clearHealRatio: 0.35,
    waves: [
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'neon_crab', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 0.9,
        enemies: [
          { characterId: 'crab_drone', count: 5, side: 'both' },
          { characterId: 'lava_knight', count: 1, side: 'left' },
        ],
      },
      {
        spawnInterval: 1.1,
        enemies: [
          { characterId: 'neon_crab', count: 2, side: 'left' },
          { characterId: 'obsidian_titan', count: 1, side: 'right', isBoss: true },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'FASE 3: FORJA DO PLANETA ANELADO',
    subtitle: 'CONFRONTO FINAL',
    arenaTheme: 'obsidian_forge',
    clearHealRatio: 0.4,
    waves: [
      {
        spawnInterval: 0.9,
        enemies: [
          { characterId: 'crab_drone', count: 4, side: 'both' },
          { characterId: 'lava_knight', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 0.85,
        enemies: [
          { characterId: 'neon_crab', count: 3, side: 'both' },
          { characterId: 'lava_knight', count: 2, side: 'both' },
        ],
      },
      {
        spawnInterval: 1.0,
        enemies: [
          { characterId: 'crab_drone', count: 3, side: 'both' },
          { characterId: 'obsidian_titan', count: 2, side: 'both', isBoss: true },
        ],
      },
    ],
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

  /**
   * Avança o temporizador de spawn e retorna o próximo inimigo a instanciar (se pronto).
   */
  public tickSpawn(dt: number, activeEnemyCount: number): SpawnInstruction | null {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }
    if (this.allStagesCleared || this.spawnQueue.length === 0) return null;
    if (activeEnemyCount >= 5) return null;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.currentInterval;
      return this.spawnQueue.shift() ?? null;
    }
    return null;
  }

  /**
   * Verifica se a onda atual acabou (fila vazia + 0 inimigos vivos).
   * Retorna `{ advanced: boolean, healRatio: number, completedAll: boolean }`.
   */
  public checkWaveProgression(activeEnemyCount: number): {
    advanced: boolean;
    healRatio: number;
    completedAll: boolean;
  } {
    if (this.allStagesCleared || this.spawnQueue.length > 0 || activeEnemyCount > 0) {
      return { advanced: false, healRatio: 0, completedAll: false };
    }

    const stage = this.currentStage;
    if (this.waveIndex + 1 < stage.waves.length) {
      this.loadStage(this.stageIndex, this.waveIndex + 1);
      return { advanced: true, healRatio: 0.18, completedAll: false };
    }

    if (this.stageIndex + 1 < STAGES.length) {
      const heal = stage.clearHealRatio;
      this.loadStage(this.stageIndex + 1, 0);
      return { advanced: true, healRatio: heal, completedAll: false };
    }

    this.allStagesCleared = true;
    return { advanced: true, healRatio: 0, completedAll: true };
  }
}
