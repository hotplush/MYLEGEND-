import type {
  CampaignModule,
  ArenaTheme, CharacterId, HordeUpgradeChoice, StageConfig } from '../types/game';

/**
 * ============================================================================
 * CAMPANHA DA HORDA — 4 MÓDULOS × 10 FASES RÁPIDAS
 * ============================================================================
 * Ritmo de cada módulo: 1-2 aquecimento · 3-4 novidade · 5 mini-chefe · 6-7 tática ·
 * 8-9 pressão (2 ondas, +vida) · 10 chefe. Bênçãos depois das fases 3, 6 e 9.
 * Vencer a Fase 10 libera um lutador do quarteto e abre o módulo seguinte.
 */
type Spawn = StageConfig['waves'][number]['enemies'][number];
const sp = (
  characterId: CharacterId,
  count = 1,
  side: Spawn['side'] = 'both',
  extra: Pick<Spawn, 'isBoss' | 'elite'> = {}
): Spawn => ({ characterId, count, side, ...extra });
const elite = (characterId: CharacterId): Spawn => sp(characterId, 1, 'right', { elite: true });
const boss = (characterId: CharacterId): Spawn => sp(characterId, 1, 'right', { isBoss: true });

function buildPhases(
  baseHpMult: number,
  bossSubtitle: string,
  firstHalf: { place: string; theme: ArenaTheme },
  secondHalf: { place: string; theme: ArenaTheme },
  phases: Spawn[][][]
): StageConfig[] {
  return phases.map((waves, idx) => {
    const n = idx + 1;
    const area = n <= 5 ? firstHalf : secondHalf;
    return {
      id: n,
      name: `FASE ${n}: ${area.place}`,
      subtitle: n === 10 ? bossSubtitle : n === 5 ? 'MINI-CHEFE' : area.place,
      arenaTheme: area.theme,
      clearHealRatio: n === 9 ? 0.4 : 0.22,
      enemyHpMult: baseHpMult * (n === 8 || n === 9 ? 1.2 : 1),
      offersUpgrade: n === 3 || n === 6 || n === 9,
      waves: waves.map((enemies) => ({ spawnInterval: n <= 2 ? 1.1 : 0.95, enemies })),
    };
  });
}

export const CAMPAIGN_MODULES: CampaignModule[] = [
  {
    id: 1,
    name: 'AS ÁGUAS DA MATA',
    unlocks: 'musg',
    rewardLabel: "CABOCLO D'ÁGUA",
    bossId: 'musg',
    bossLabel: "CABOCLO D'ÁGUA",
    phases: buildPhases(
      1,
      "CHEFE · CABOCLO D'ÁGUA",
      { place: 'IGAPÓ SOMBREADO', theme: 'enchanted_igapo' },
      { place: 'SELVA GÓTICA', theme: 'gothic_jungle' },
      [
        [[sp('bucha', 3)]],
        [[sp('bucha', 4)]],
        [[sp('bucha', 2), sp('atirador', 1, 'right')]],
        [[sp('bucha', 2), sp('corredor', 2)]],
        [[elite('bruto'), sp('bucha', 2, 'left')]],
        [[sp('bucha', 2), sp('atirador', 2)]],
        [[sp('bruto', 1, 'right'), sp('atirador', 1, 'left')]],
        [[sp('bucha', 2), sp('corredor', 2)], [sp('bucha', 2), sp('urubu', 1, 'right')]],
        [[sp('bucha', 3), sp('atirador', 1, 'right')], [sp('bruto', 1, 'right'), sp('corredor', 2)]],
        [[boss('musg')]],
      ]
    ),
  },
  {
    id: 2,
    name: 'ÁGUAS ESQUECIDAS',
    rewardLabel: 'BOSS RUSH + PALETAS ASTRAIS',
    bossId: 'neon_crab',
    bossLabel: 'CARANGUEJO',
    phases: buildPhases(
      1.1,
      'CHEFE · CARANGUEJO',
      { place: 'OÁSIS CREPUSCULAR', theme: 'gothic_oasis' },
      { place: 'CAVERNA DE CRISTAIS', theme: 'crystal_cavern' },
      [
        [[sp('crab_drone', 3), sp('bucha', 1, 'left')]],
        [[sp('crab_drone', 2), sp('corredor', 2)]],
        [[sp('corredor', 2), sp('atirador', 1, 'right')]],
        [[sp('crab_drone', 3), sp('urubu', 1, 'right')]],
        [[elite('crab_giant'), sp('crab_drone', 2, 'left')]],
        [[sp('crab_medium', 1, 'left'), sp('atirador', 2)]],
        [[sp('bruto', 1, 'right'), sp('urubu', 1, 'left'), sp('corredor', 1, 'left')]],
        [[sp('crab_medium', 2), sp('crab_drone', 2)], [sp('urubu', 2), sp('bucha', 1, 'left')]],
        [[sp('corredor', 3), sp('atirador', 1, 'right')], [sp('crab_giant', 1, 'right'), sp('crab_medium', 1, 'left')]],
        [[boss('neon_crab'), sp('crab_drone', 2, 'left')]],
      ]
    ),
  },
  {
    id: 3,
    name: 'DOMÍNIO DA BRUXA',
    unlocks: 'cuca',
    rewardLabel: 'CUCA',
    bossId: 'cuca',
    bossLabel: 'CUCA',
    phases: buildPhases(
      1.2,
      'CHEFE · CUCA',
      { place: 'CIDADELA CARMESIM', theme: 'crimson_citadel' },
      { place: 'CASTELO ARCANO', theme: 'gothic_castle' },
      [
        [[sp('bucha', 4)]],
        [[sp('bucha', 3), sp('corredor', 1, 'right')]],
        [[sp('guarda_lamina', 1, 'right'), sp('bucha', 2, 'left')]],
        [[sp('guarda_lamina', 1, 'right'), sp('atirador', 1, 'left'), sp('corredor', 1, 'left')]],
        [[elite('bruto'), sp('guarda_lamina', 1, 'left')]],
        [[sp('guarda_lamina', 2), sp('atirador', 1, 'right')]],
        [[sp('bruto', 1, 'right'), sp('urubu', 2)]],
        [[sp('guarda_lamina', 2), sp('corredor', 1, 'left')], [sp('atirador', 2), sp('urubu', 1, 'right')]],
        [[sp('bruto', 1, 'right'), sp('guarda_lamina', 1, 'left')], [sp('corredor', 2), sp('crab_medium', 1, 'right'), sp('urubu', 1, 'left')]],
        [[boss('cuca')]],
      ]
    ),
  },
  {
    id: 4,
    name: 'JUÍZO FINAL',
    unlocks: 'soul_reaper',
    rewardLabel: 'CEIFADOR',
    bossId: 'soul_reaper',
    bossLabel: 'CEIFADOR',
    phases: buildPhases(
      1.3,
      'CHEFE FINAL · CEIFADOR',
      { place: 'ABISMO CREPUSCULAR', theme: 'sunset_abyss' },
      { place: 'ABISMO DO ECLIPSE', theme: 'sunset_abyss' },
      [
        [[sp('corredor', 3)]],
        [[sp('bucha', 4), sp('urubu', 1, 'right')]],
        [[sp('guarda_lamina', 1, 'right'), sp('atirador', 1, 'left'), sp('bucha', 1, 'left')]],
        [[sp('corredor', 2), sp('urubu', 2)]],
        [[elite('bruto'), sp('crab_giant', 1, 'left')]],
        [[sp('guarda_lamina', 2), sp('atirador', 1, 'right')]],
        [[sp('bruto', 1, 'right'), sp('urubu', 1, 'left'), sp('atirador', 1, 'left')]],
        [[sp('crab_medium', 2), sp('corredor', 2)], [sp('guarda_lamina', 2), sp('urubu', 1, 'right')]],
        [[sp('bruto', 1, 'right'), sp('guarda_lamina', 1, 'left'), sp('atirador', 1, 'left')], [sp('bruto', 1, 'left'), sp('urubu', 2)]],
        [[boss('soul_reaper')]],
      ]
    ),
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
    subtitle: 'CAVERNA DE CRISTAIS · CARANGUEJO NEON',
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
  elite: boolean;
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

  constructor(stages: StageConfig[], skipUpgrades = false, startStage = 0) {
    this.stages = stages;
    this.skipUpgrades = skipUpgrades;
    this.loadStage(Math.min(startStage, stages.length - 1), 0);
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
          elite: Boolean(group.elite),
        });
      }
    }

    const hasBoss = this.spawnQueue.some((s) => s.isBoss);
    this.currentWaveHasBoss = hasBoss;
    this.bannerText = hasBoss
      ? `CHEFE! FASE ${stage.id}/${this.stages.length}`
      : `FASE ${stage.id}/${this.stages.length}` +
        (stage.waves.length > 1 ? ` · ONDA ${waveIdx + 1}/${stage.waves.length}` : '');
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

    if (this.stageIndex + 1 < this.stages.length) {
      if (this.skipUpgrades || !stage.offersUpgrade) {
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
