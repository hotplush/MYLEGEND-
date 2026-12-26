import type {
  AdditiveLightSource,
  AnimationState,
  ArenaTheme,
  CharacterId,
  CombatMilestoneEvent,
  CombatSnapshot,
  ComboRank,
  DifficultyLevel,
  FightOpponentType,
  FightRoundPhase,
  FighterActor,
  GameMode,
  BiomeRecord,
  HordeResult,
  HordeUpgradeId,
  PaletteId,
  PixelAfterimage,
  SpecialMoveSpec,
  StageCrystal,
  StagePlatform,
  StatusEffectType,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { getPaletteSpec } from '../data/expansionPacks';
import { shade } from './energyVfx';
import { paletteCanvasFilter, tintForPalette } from './paletteTint';
import { STAGE_HAZARDS } from '../data/stageHazards';
import { STAGE_RULES } from '../data/stageRules';
import { BiomeRules } from './biomeRules';
import { spriteNormalizer } from './spriteNormalizer';
import {
  drawIntegratedFighterFrame,
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
  RENDER_SCALE,
  type PixelShadowSpec,
} from '../renderer/pixelArenaRenderer';
import { PixelVfxSystem, type VfxHitPayload } from './vfxSystem';
import { inputManager } from './inputManager';
import { PerfMeter, type PerfLive, type PerfSummary } from './perfMeter';
import { fightLabel, recordFailure, saveFight, watchFight } from '../platform/diagnostics';
import { newDice, newSeed, type Dice } from './dice';
import { saveManager } from './saveManager';
import { BOSS_RUSH_STAGES, StageManager, biomeToStage } from '../modes/stageManager';
import { blessingPower, drawBlessings, getBlessing, type BlessingRanks, type BlessingSpec } from '../data/blessings';
import { getBattleCast } from '../data/battleCast';
import { attackStyleOf, newSwing, type AttackHit, type AttackSwing } from '../data/attackStyles';
import { BASE_ATTACK, evolveAttack, evolveMoves } from '../data/skillEvolution';
import { HORDE_BIOMES, HORDE_BOSS, HORDE_CHALLENGE, HORDE_DIFFICULTIES, HORDE_ENDLESS, HORDE_LEVELS, HORDE_RELICS, HORDE_RULES, HORDE_TEAM, countWaves, getChallenger, getLevelInfo } from '../data/hordeConfig';
import {
  FIGHT_BALANCE_RULES,
  FINISHER_RECOVERY_SEC,
  FightBalancer,
  HIT_WEIGHT,
} from '../modes/fightBalancer';
import { HordeDirector } from '../modes/hordeDirector';
import { AI_SKILLS, evaluateModularAI } from '../modes/aiProfiles';
import { soundEngine } from '../audio/soundEngine';
import { t } from '../i18n';

export const FIXED_STEP_MS = 1000 / 60;
const FIXED_DT = 1 / 60;
const MAX_DELTA_MS = 100;
/** Quadros seguidos com erro até desistir da luta (meio segundo). */
const MAX_BROKEN_FRAMES = 30;
const MIN_PERF_SECONDS = 5;
const GRAVITY = 820;
/** Altura de voo dos inimigos aéreos: acima do soco do chão, ao alcance do ataque no pulo */
const FLY_HEIGHT = -84;
/** Módulo do jogo ao qual cada cenário pertence (define a cor dos inimigos) */
const MODULE_BY_THEME: Record<ArenaTheme, 1 | 2 | 3 | 4> = {
  enchanted_igapo: 1,
  gothic_jungle: 1,
  gothic_oasis: 2,
  crystal_cavern: 2,
  crimson_citadel: 3,
  gothic_castle: 3,
  sunset_abyss: 4,
};
/** Buffers do efeito de cor dos golpes especiais: metade da resolução lógica (alfa 0.2, a diferença não aparece). */
const FX_WIDTH = LOGICAL_WIDTH / 2;
const FX_HEIGHT = LOGICAL_HEIGHT / 2;
const ARENA_HALF_WIDTH = 440;
const WALK_TO_RUN_THRESHOLD = 0.22;

const INPUT_BUFFER_SEC = 0.12;
const COYOTE_TIME_SEC = 0.09;
const CHARGE_START_SEC = 0.22;
const CHARGE_RELEASE_MIN_SEC = 0.34;
const CHARGE_MAX_SEC = 0.85;
const PARRY_WINDOW_FRAMES = 10;

// Contramedidas Táticas Competitivas (Guarda, Agarrão, Throw Tech & Air Tech)
const GUARD_MAX = 100;
const GUARD_CRUSH_STUN_FRAMES = 45;
const THROW_STARTUP_FRAMES = 5;
const THROW_TECH_WINDOW_FRAMES = 7;
const THROW_WHIFF_FRAMES = 18;
const THROW_RANGE = 56;
/** Na Horda o agarrão dá um passo até quem está a esta distância, perto do alcance do golpe comum. */
const THROW_STEP_RANGE = 92;
/** Especial cancelado antes de sair volta quase na hora: a espera só impede piscar a tela sem parar. */
const CAST_CANCEL_SEC = 0.5;
const AIR_TECH_INVULN_FRAMES = 10;

/**
 * COMBATE AÉREO, sem comando novo: atacar logo depois de pular é o golpe que levanta; no ar, a
 * sequência continua; baixo (ou defesa) + ataque desce com tudo.
 */
const AIR = {
  /** Só levanta quem ainda sobe com esta força, no começo do pulo */
  risingVy: -150,
  launchVy: -315,
  launchSelfVy: -235,
  /** Cada acerto no ar segura os dois no alto, até este número de acertos por pulo */
  hoverVy: -105,
  hoverTargetVy: -130,
  maxHits: 4,
  spikeVy: 400,
  diveMinHeight: 14,
  diveHangFrames: 7,
  diveSpeed: 640,
  diveRadius: 74,
  diveDamage: 1.5,
  /** Quadros parado depois de cair: errou o mergulho, fica aberto */
  diveLagFrames: 17,
};

const DIFFICULTY_TUNING: Record<
  DifficultyLevel,
  { enemyHpMult: number; enemyDmgMult: number; aiThinkScale: number }
> = {
  normal: { enemyHpMult: 0.9, enemyDmgMult: 0.85, aiThinkScale: 1.15 },
  hard: { enemyHpMult: 1.15, enemyDmgMult: 1.05, aiThinkScale: 0.92 },
  insane: { enemyHpMult: 1.4, enemyDmgMult: 1.28, aiThinkScale: 0.72 },
};

interface BufferedInput {
  moveX: number;
  jump: number;
  attack: number;
  attackHeld: boolean;
  attackReleasePending: boolean;
  blockHeld: boolean;
  blockJustPressed: number;
  /** Direcional para baixo (toque e controle); no teclado, baixo já é a defesa */
  downHeld: boolean;
  dash: number;
  throwBtn: number;
  special1: number;
  special2: number;
  special3: number;
  /** Botão de especial apertado (-1 = nenhum) e há quanto tempo */
  strongIdx: -1 | 0 | 1 | 2;
  strongTime: number;
  /** Dash apertado enquanto apanhava */
  escape: number;
}

function createBufferedInput(): BufferedInput {
  return {
    moveX: 0,
    jump: 0,
    attack: 0,
    attackHeld: false,
    attackReleasePending: false,
    blockHeld: false,
    blockJustPressed: 0,
    downHeld: false,
    dash: 0,
    throwBtn: 0,
    special1: 0,
    special2: 0,
    special3: 0,
    strongIdx: -1,
    strongTime: 0,
    escape: 0,
  };
}

export type PlayerSlot = 'p1' | 'p2' | 'p3' | 'p4';

export interface SquadMember {
  characterId: CharacterId;
  palette: PaletteId;
  team: 'p1' | 'p2';
}

/** Lutador extra em jogo, com comandos próprios. */
interface SquadPlayer {
  slot: PlayerSlot;
  actor: FighterActor;
  input: BufferedInput;
  coyote: number;
  startX: number;
  /** Sem controle conectado: a CPU joga por ele */
  cpu: boolean;
}

const SLOT_COLORS: Record<PlayerSlot, string> = {
  p1: '#FFD966',
  p2: '#54E6FF',
  p3: '#7CFF8A',
  p4: '#FF8AD0',
};
/** Quem está do outro lado na luta 2x2 */
const RIVAL_COLOR = '#FF5A5A';

/** Energia com escolha: a barra cheia vira um especial forte (segurar) ou metade dela vira escape (Dash apanhando). */
const ENERGY = {
  holdSec: 0.22,
  strongDamage: 1.4,
  strongCooldown: 0.78,
  escapeCost: 50,
  /** Preso por menos que isto, o Dash comum já sai sozinho: não gasta a barra */
  escapeMinStun: 6,
  escapeInvuln: 20,
  escapeRadius: 110,
  escapePush: 260,
  escapeStun: 16,
};

/** Regras da Horda em equipe. A dificuldade por quantidade de lutadores fica em HORDE_TEAM. */
const SQUAD_RULES = { reviveHp: 0.4, leash: 345 };

export interface PixelCombatConfig {
  mode: GameMode;
  opponentType: FightOpponentType;
  difficulty: DifficultyLevel;
  fightTheme: ArenaTheme;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  arcadeIsFinal?: boolean;
  /** Lutadores além de P1 e P2 (até 4 na tela). Controle conectado assume; sem controle, a CPU joga. */
  squad?: SquadMember[];
  onSnapshot: (snap: CombatSnapshot) => void;
  onRequestPause?: () => void;
  /** A luta não consegue mais continuar: quem abriu mostra a tela de erro */
  onCrash?: (error: unknown) => void;
  onCombatMilestone?: (event: CombatMilestoneEvent) => void;
  /** Horda Infinita (só no modo Horda) */
  endless?: boolean;
  /** Repete os sorteios de uma luta. Sem ela, cada luta sorteia a sua (`engine.seed`) */
  seed?: number;
}

function computeComboRank(combo: number): ComboRank {
  if (combo >= 18) return 'SS';
  if (combo >= 12) return 'S';
  if (combo >= 8) return 'A';
  if (combo >= 5) return 'B';
  if (combo >= 3) return 'C';
  return 'D';
}

/** Largura extra do corpo de alvos grandes (px lógicos), somada ao alcance do golpe corpo a corpo. */
const HURT_BONUS: Partial<Record<CharacterId, number>> = {
  crab_drone: 4,
  crab_medium: 12,
  crab_giant: 26,
  neon_crab: 14,
  reaper_boss: 4,
};
const hurtBonus = (actor: FighterActor): number => HURT_BONUS[actor.characterId] ?? 0;

const isStriking = (state: AnimationState): boolean => state === 'attack' || state.startsWith('special');

/** O mesmo golpe, quebrando a defesa em todas as partes dele. */
const breaksGuard = (move: SpecialMoveSpec): SpecialMoveSpec => ({
  ...move,
  armorBreak: true,
  modules: move.modules?.map((m) => ({ ...m, armorBreak: true })),
});

const SPECIAL_ACTIONS = ['special1', 'special2', 'special3'] as const;

/** No meio de um golpe ou Dash: não anda, não se defende e não faz parry. */
const isCommitted = (state: AnimationState): boolean =>
  state === 'attack' || state === 'heavy' || state === 'dash' || state.startsWith('special');

/**
 * ============================================================================
 * PIXEL COMBAT ENGINE 3.0 — ARQUITETURA PLUG-AND-PLAY MODULAR (60 FPS)
 * ============================================================================
 * - SKILL_MODULES (Melee Launcher, Projétil Reto/Arco/Teleguiado, Beam, Ground Hazard,
 *   Status Effects burn/slow/stun/superArmor/lifesteal, Summon)
 * - Block, Parry (10f), Guard Gauge + Guard Crush (45f), Throw/Throw Tech (7f) & Air Tech (10f i-frames)
 * - Sistema Competitivo Melhor de 3 Rounds no Fight 1x1 / Arcade com banners PNG animados
 * - AI_PROFILES modulares (rushdown, zoner, bruiser, boss_multiphase 60%/30%)
 * - STAGE_HAZARDS (plataformas atravessáveis, cristais destrutíveis, erupções, câmera 1v1)
 * - TEST_ARENA (Modo Sandbox / Treino Rápido com telemetria e reset instantâneo)
 */
export class PixelCombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private fxScratchCanvas: HTMLCanvasElement;
  private fxScratchCtx: CanvasRenderingContext2D;
  private fxReuse = false;
  private fxLastPass = -1000;
  private fxTintCanvas: HTMLCanvasElement;
  private fxTintCtx: CanvasRenderingContext2D;
  private vignetteCanvas: HTMLCanvasElement;
  private config: PixelCombatConfig;

  private arena = new PixelArenaRenderer();
  /** Semente dos sorteios desta luta: com ela e os mesmos comandos, a luta se repete */
  public readonly seed: number;
  private readonly dice: Dice;
  private vfx = new PixelVfxSystem();
  private stageManager: StageManager;
  private hordeDirector = new HordeDirector();
  private readonly biomeIndex: number;
  /** Bênçãos escolhidas nesta partida e as três cartas da vez */
  private blessings: BlessingRanks = {};
  private offers: BlessingSpec[] = [];
  /** Recorde da Horda Infinita antes desta partida, e o XP dela que já está salvo */
  private readonly endlessBefore = saveManager.getSave().campaign.endless;
  private bankedXp = 0;
  private hurtFlashTimer = 0;
  private lastP1Hp = 0;
  private comboGoalShown = false;
  private p1OnPad = inputManager.getActiveDevice() === 'gamepad';
  private hordeStartXp = 0;
  private hordeKillXp = 0;
  /** Relíquias dos baús (só na Horda) */
  private relics = 0;
  private reviveUsed = false;
  /** Elenco da luta: a simulação espera os sprites, no máximo `castWaitSec` */
  private cast: CharacterId[] = [];
  private castWaitSec = 12;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulatorMs = 0;
  private readonly perf = new PerfMeter();
  private perfSaved = false;
  private brokenFrames = 0;
  private hudEmitAccum = 0;

  private p1: FighterActor;
  private allies: FighterActor[] = [];
  private enemies: FighterActor[] = [];
  private afterimages: PixelAfterimage[] = [];

  private p1Input: BufferedInput = createBufferedInput();
  private p2Input: BufferedInput = createBufferedInput();
  private p1CoyoteTimer = 0;
  private p2CoyoteTimer = 0;
  private padWasMoving: Partial<Record<PlayerSlot, boolean>> = {};
  private padWasAttackHeld: Partial<Record<PlayerSlot, boolean>> = {};
  private padWasBlockHeld: Partial<Record<PlayerSlot, boolean>> = {};
  private padWasDown: Partial<Record<PlayerSlot, boolean>> = {};
  /** O que cada um fazia no começo do quadro (só entre pessoas): os comandos do P1 são lidos antes dos do P2. */
  private frameStates: Map<FighterActor, AnimationState> | null = null;
  /** Vida roubada neste quadro, entre pessoas: entra no fim, para quem acerta primeiro não curar de vida cheia. */
  private heals: Array<{ actor: FighterActor; heal: number }> = [];
  /** Golpes que saem neste quadro, à espera de todos se moverem. `null` = acertam na hora. */
  private strikes: Array<{ order: number; run: () => void }> | null = null;
  private padWasSpecial: Record<PlayerSlot, boolean[]> = { p1: [], p2: [], p3: [], p4: [] };
  private squad: SquadPlayer[] = [];
  private foeOf = new WeakMap<FighterActor, FighterActor>();
  /** Pausa de impacto de cada lutador na luta em equipe, e a folga até a próxima */
  private freezeOf = new WeakMap<FighterActor, { left: number; gap: number }>();
  /** Qual controle está com cada vaga */
  private padOf: Partial<Record<PlayerSlot, number>> = {};

  // Sistema Competitivo Melhor de 3 Rounds (Fight 1x1 e Arcade)
  private fightRoundNumber = 1;
  private p1RoundWins = 0;
  private p2RoundWins = 0;
  private fightRoundPhase: FightRoundPhase = 'fighting';
  private fightPhaseTimer = 0;
  private fightBannerTitle = '';
  private fightBannerSubtitle = '';
  private fightGoAnnounced = false;
  private fightRoundPerfect = false;
  /** O P1 perdeu vida neste round, mesmo que tenha se curado depois */
  private p1HurtThisRound = false;
  private p2HurtThisRound = false;

  // Câmera dinâmica (horizontal, vertical e zoom suave 1v1), Hitstop, Cinema & Slow-Mo
  private cameraX = 0;
  private cameraY = 0;
  private cameraZoom = 1.0;
  private hitstopFrames = 0;
  private hitstopGapFrames = 0;
  private shakeTotalFrames = 0;
  private lunging = new WeakSet<FighterActor>();
  private shakeFrames = 0;
  private shakeIntensity = 0;
  private zoomPunch = 0;
  private slowMoTimer = 0;
  private koFlashFrames = 0;
  private superFlashFrames = 0;
  private superFlashColor = '#FF2A9D';
  private superFlashLabel = '';
  private superFlashX = 0;
  private bossIntroTimer = 0;
  private bossIntroTitle = '';
  private activeOverdriveCast = new Set<string>();
  /** O que o especial em preparação gastou e o que o lutador tinha antes dele: volta se ele for cancelado. */
  private pendingCast = new WeakMap<
    FighterActor,
    { idx: 0 | 1 | 2; energy: number; elapsed: number; statuses: FighterActor['statuses']; armorFrames: number }
  >();

  // Eventos ambientais (STAGE_HAZARDS) + Fumaça em Tela Cheia + Foley
  private loadedHazardTheme: ArenaTheme | null = null;
  private eruptionTimer = 5.0;
  /** Regra própria do cenário (só na Horda) */
  private biome: BiomeRules | null = null;
  private screenSmokeTimer = 0;
  private screenSmokeMax = 1;
  private screenSmokeColor = '#2EE86B';
  private footstepTimer = 0;

  // Telemetria Sandbox / Treino (TEST_ARENA)
  private trainingLastHit = 0;
  private trainingComboDamage = 0;
  private trainingTotalDamage = 0;
  private trainingDummyAttacking = false;

  // Pause, Acessibilidade e Modo Economia Mobile
  private paused = false;
  private screenShakeEnabled = true;
  private lowFxMode = false;
  private lowHpPulseAccum = 0;

  private matchSeconds = 0;
  private p1Combo = 0;
  private p1MaxCombo = 0;
  private p1ComboTimer = 0;
  private p1Score = 0;
  private p2Combo = 0;
  private p2ComboTimer = 0;

  private p1DamageBonus = 1.0;
  private p1SpeedBonus = 1.0;
  private p1CooldownBonus = 1.0;

  private outcome: CombatSnapshot['outcome'] = null;
  private enemyUidCounter = 1;

  constructor(canvas: HTMLCanvasElement, config: PixelCombatConfig) {
    this.canvas = canvas;
    this.canvas.width = LOGICAL_WIDTH * RENDER_SCALE;
    this.canvas.height = LOGICAL_HEIGHT * RENDER_SCALE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Falha ao inicializar contexto 2D HD');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;

    // Buffers offscreen reutilizados (zero alocação por frame / zero memory leak) para pós-processamento Ultimate/K.O.
    this.fxScratchCanvas = document.createElement('canvas');
    this.fxScratchCanvas.width = FX_WIDTH;
    this.fxScratchCanvas.height = FX_HEIGHT;
    this.fxScratchCtx = this.fxScratchCanvas.getContext('2d')!;
    this.fxScratchCtx.imageSmoothingEnabled = false;

    this.fxTintCanvas = document.createElement('canvas');
    this.fxTintCanvas.width = FX_WIDTH;
    this.fxTintCanvas.height = FX_HEIGHT;
    this.fxTintCtx = this.fxTintCanvas.getContext('2d')!;
    this.fxTintCtx.imageSmoothingEnabled = false;

    this.vignetteCanvas = this.buildVignetteCanvas();

    this.config = config;
    this.seed = config.seed ?? newSeed();
    this.dice = newDice(this.seed);
    this.vfx.random = this.dice.combat;
    this.biomeIndex = saveManager.getSave().campaign.selected;
    this.stageManager =
      config.mode === 'boss_rush'
        ? new StageManager(BOSS_RUSH_STAGES, true)
        : new StageManager([biomeToStage(HORDE_BIOMES[this.biomeIndex])], false, this.team(), this.isEndless(), this.dice.horde);

    this.p1 = this.createActor(
      'p1',
      config.p1Id,
      'p1',
      this.isWaveMode() ? 0 : -115,
      1,
      false,
      config.p1Palette
    );

    if (config.mode === 'horde') {
      this.hordeStartXp = saveManager.getHordeXp(config.p1Id);
      const info = getLevelInfo(this.hordeStartXp);
      this.p1.maxHp = Math.round(this.p1.maxHp * info.hpMult);
      this.p1.hp = this.p1.maxHp;
      this.p1.trailHp = this.p1.maxHp;
      this.p1DamageBonus = info.attackMult;
      this.relics = saveManager.getSave().campaign.chests;
      if (this.relics >= 2) this.p1CooldownBonus *= HORDE_RELICS.cooldownMult;
      this.evolve(this.p1);
    }

    if (this.isDuelMode()) {
      const resolvedP2Pal: PaletteId =
        config.p2Id === config.p1Id && config.p2Palette === config.p1Palette
          ? config.p1Palette === 'original'
            ? 'eclipse'
            : 'original'
          : config.p2Palette;
      this.enemies.push(
        this.createActor('p2', config.p2Id, 'p2', 115, -1, false, resolvedP2Pal)
      );
      this.createSquad();
      this.startFightRound(1, true);
    } else if (config.mode === 'training') {
      const dummy = this.createActor('dummy', config.p2Id, 'p2', 115, -1, false, 'eclipse');
      dummy.isTrainingDummy = true;
      dummy.maxHp = 9999;
      dummy.hp = 9999;
      dummy.trailHp = 9999;
      dummy.dummyRegenTimer = 0;
      this.enemies.push(dummy);
    } else {
      this.stageManager.loadStage(0, 0);
      this.createSquad();
    }

    this.setupStageHazards(this.getActiveTheme());
    this.cast = getBattleCast(
      config.mode,
      config.p1Id,
      config.p2Id,
      this.biomeIndex,
      config.squad?.map((m) => m.characterId),
      this.isEndless()
    );
    void spriteNormalizer.prepare(this.cast);
    this.emitSnapshot();
  }

  private isDuelMode(): boolean {
    return this.config.mode === 'fight' || this.config.mode === 'arcade';
  }

  private isEndless(): boolean {
    return this.config.mode === 'horde' && Boolean(this.config.endless);
  }

  /** Bioma 07 da campanha: o Ceifador em 3 fases */
  private isFinalBiome(): boolean {
    return this.config.mode === 'horde' && !this.isEndless() && this.biomeIndex === HORDE_BIOMES.length - 1;
  }

  /** Número da bênção no nível atual; 0 se a equipe não tem ou se `actor` não é da equipe. */
  private blessing(actor: FighterActor | null, id: HordeUpgradeId): number {
    if (!this.blessings[id] || !actor || !this.heroes().includes(actor)) return 0;
    return blessingPower(this.blessings, id);
  }

  private isWaveMode(): boolean {
    return this.config.mode === 'horde' || this.config.mode === 'boss_rush';
  }

  private getActiveTheme(): ArenaTheme {
    if (this.isWaveMode()) {
      return this.stageManager.currentStage.arenaTheme;
    }
    return this.config.fightTheme;
  }

  private setupStageHazards(theme: ArenaTheme): void {
    this.loadedHazardTheme = theme;
    soundEngine.setBiomeTheme(theme);
    const cfg = STAGE_HAZARDS[theme];
    this.vfx.crystals = [];
    this.vfx.eruptions = [];
    this.vfx.pools = [];
    this.eruptionTimer = cfg.eruptionInterval;
    this.biome = this.config.mode === 'horde' ? new BiomeRules(STAGE_RULES[theme], cfg, this.vfx, this.dice.combat) : null;
    for (const c of cfg.crystalPositions) {
      this.vfx.spawnCrystal(c.x, c.reward);
    }
  }

  private createActor(
    uid: string,
    characterId: CharacterId,
    team: 'p1' | 'p2',
    x: number,
    facing: 1 | -1,
    isBoss: boolean,
    palette: PaletteId = 'original'
  ): FighterActor {
    const spec = CHARACTERS_DB[characterId];
    let maxHp = FightBalancer.getNormalizedHp(
      this.isWaveMode() ? 'horde' : 'fight',
      characterId,
      isBoss
    );
    if (this.isWaveMode() && team === 'p2') {
      maxHp = Math.round(maxHp * DIFFICULTY_TUNING[this.config.difficulty].enemyHpMult);
    }
    return {
      uid,
      characterId,
      palette,
      team,
      isBoss: isBoss || spec.isBoss,
      canUseSpecialsInHorde: spec.canUseSpecialsInHorde,
      allowedHordeSpecials: [...spec.allowedHordeSpecials],
      aiProfile: spec.aiProfile ?? (isBoss || spec.isBoss ? 'boss_multiphase' : 'rushdown'),
      bossPhase: 1,
      aiGuardTimer: 0,
      aiReadSwing: false,
      aiCounter: false,
      telegraphHeld: 0,
      drawScale: 1,
      tintFilter:
        team === 'p2' && this.isWaveMode()
          ? spec.moduleTints?.[MODULE_BY_THEME[this.getActiveTheme()]]
          : undefined,
      x,
      y: 0,
      vx: 0,
      vy: 0,
      facing,
      hp: maxHp,
      maxHp,
      trailHp: maxHp,
      energy: team === 'p1' ? 40 : 20,
      maxEnergy: 100,
      state: 'idle',
      frameIndex: 0,
      frameTimer: 0,
      stateTriggerFired: false,
      moveHoldTime: 0,
      comboStep: 0,
      swing: null,
      repeatedAttacks: 0,
      throwEscapeTimer: 0,
      comboResetTimer: 0,
      hitstunChainCount: 0,
      hitstunChainResetTimer: 0,
      attackCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      specialCooldowns: [0, 0, 0],
      hitstunFrames: 0,
      hitFlashFrames: 0,
      invulnFrames: 0,
      superArmorFrames: 0,
      isBlocking: false,
      parryWindowFrames: 0,
      parryCounterFrames: 0,
      blockCooldown: 0,
      consecutiveBlockTime: 0,
      guardGauge: spec.aiGuard && team === 'p2' ? spec.aiGuard.guardMax : GUARD_MAX,
      guardMax: spec.aiGuard && team === 'p2' ? spec.aiGuard.guardMax : GUARD_MAX,
      guardCrushFrames: 0,
      guardRegenDelay: 0,
      throwStartupFrames: 0,
      throwTechWindowFrames: 0,
      throwWhiffFrames: 0,
      throwCooldown: 0,
      airTechReady: false,
      airTechCooldown: 0,
      airTechSpinFrames: 0,
      dropThroughTimer: 0,
      airHits: 0,
      launching: false,
      diving: false,
      diveFrames: 0,
      landLagFrames: 0,
      statuses: [],
      chargeTime: 0,
      chargeReleaseLevel: 0,
      chargePulseTimer: 0,
      chargeMaxNotified: false,
      afterimageCounter: 0,
      deathHoldTimer: 0.75,
      aiDecisionTimer: 0.25,
      aiPreferredDist: spec.attackRange * 0.85,
      aiStrafeDir: 1,
    };
  }

  public applyHordeUpgrade(choice: HordeUpgradeId): void {
    if (!this.stageManager.pendingStageUpgrade) return;
    const spec = this.offers.find((o) => o.id === choice);
    if (!spec) return;
    const rank = (this.blessings[choice] ?? 0) + 1;
    this.blessings[choice] = rank;
    const power = blessingPower(this.blessings, choice);
    if (choice === 'power_surge') {
      this.p1DamageBonus += power;
    } else if (choice === 'swift_flow') {
      this.p1SpeedBonus += power * 0.75;
      this.p1CooldownBonus *= 1 - power;
    } else if (choice === 'vital_heart') {
      for (const hero of this.heroes()) {
        hero.maxHp += power;
        hero.hp = hero.maxHp;
        hero.trailHp = hero.maxHp;
      }
    }
    this.vfx.spawnDamageNumber(this.p1.x, -74, spec.title, spec.accent);
    for (const hero of this.heroes()) hero.energy = hero.maxEnergy;
    soundEngine.playWaveClear();
    this.leaveUpgrade();
  }

  private leaveUpgrade(): void {
    this.offers = [];
    this.stageManager.advanceAfterUpgrade();
    this.setupStageHazards(this.getActiveTheme());
    if (this.isEndless()) this.bankEndless();
    this.emitSnapshot();
  }

  /** Horda Infinita: a cada onda, recorde e XP já ficam salvos. Sair ou fechar o jogo não perde nada. */
  private bankEndless(): void {
    const wave = this.stageManager.waveIndex + 1;
    saveManager.recordEndless(wave, this.p1Score);
    const earned = Math.round(this.hordeKillXp * this.hordeDifficulty().xpMult * this.team().xp);
    saveManager.addHordeXp(this.config.p1Id, earned - this.bankedXp);
    this.bankedXp = earned;
    // O próximo cenário carrega antes de precisar
    const { cycle, themes } = HORDE_ENDLESS;
    PixelArenaRenderer.preload(themes[Math.floor((wave + 1) / cycle) % themes.length]);
  }

  // ==================== CONTROLES SANDBOX / TREINO (TEST_ARENA) ====================
  public resetTrainingCooldowns(): void {
    this.p1.dashCooldown = 0;
    this.p1.specialCooldowns = [0, 0, 0];
    this.p1.energy = this.p1.maxEnergy;
    this.p1.hp = this.p1.maxHp;
    this.p1.trailHp = this.p1.maxHp;
    this.trainingComboDamage = 0;
    this.vfx.spawnDamageNumber(this.p1.x, this.p1.y - 72, t('CD ZERADO!'), '#54FFE8');
    soundEngine.playUiConfirm();
    this.emitSnapshot();
  }

  public toggleTrainingDummyAttack(): void {
    this.trainingDummyAttacking = !this.trainingDummyAttacking;
    soundEngine.playModeSwitch();
    if (this.enemies[0]) {
      this.vfx.spawnDamageNumber(
        this.enemies[0].x,
        this.enemies[0].y - 72,
        this.trainingDummyAttacking ? t('MODO PARRY!') : t('BONECO LIVRE'),
        '#FFD966'
      );
    }
    this.emitSnapshot();
  }

  public spawnTrainingCrystal(): void {
    const x = Math.round(Math.max(-280, Math.min(280, this.p1.x + this.p1.facing * 95)));
    this.vfx.spawnCrystal(x, this.dice.combat() > 0.5 ? 'cooldown_reset' : 'heal');
    soundEngine.playUiClick();
  }

  public start(): void {
    if (this.rafId !== null) return;
    soundEngine.startBattleBgm();
    watchFight(true);
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const frameMs = now - this.lastTimestamp;
      this.lastTimestamp = now;
      this.accumulatorMs += Math.min(MAX_DELTA_MS, Math.max(0, frameMs));
      const loading = this.castWaitSec > 0 && !spriteNormalizer.isReady(this.cast);
      const measuring = !loading && !this.paused && !this.outcome && frameMs > 0;
      try {
        const began = performance.now();
        while (this.accumulatorMs >= FIXED_STEP_MS) {
          this.accumulatorMs -= FIXED_STEP_MS;
          if (this.castWaitSec > 0 && !spriteNormalizer.isReady(this.cast)) {
            this.castWaitSec -= FIXED_DT;
          } else {
            this.fixedUpdate(FIXED_DT);
          }
        }
        const updated = performance.now();
        this.renderFrame();
        if (measuring) {
          let foes = 0;
          for (const enemy of this.enemies) if (enemy.state !== 'death') foes += 1;
          this.perf.frame(frameMs, updated - began, performance.now() - updated, foes, this.vfx.activeCount);
        }
        if (this.outcome) this.savePerf();
        this.brokenFrames = 0;
      } catch (error) {
        // Um quadro com defeito não acaba com a partida; meio segundo seguido deles, sim
        recordFailure(error);
        this.brokenFrames += 1;
        if (this.brokenFrames >= MAX_BROKEN_FRAMES) {
          this.rafId = null;
          this.config.onCrash?.(error);
          return;
        }
        // O desenho pode ter parado no meio: devolve a tela ao estado inicial
        this.ctx.reset?.();
        this.ctx.imageSmoothingEnabled = false;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    soundEngine.setPaused(false);
    soundEngine.endBattleBgm();
    watchFight(false);
    this.savePerf();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Números de agora, para o painel. */
  public perfStats(): PerfLive & { imageMb: number } {
    return { ...this.perf.live(), imageMb: this.imageMb() };
  }

  public perfSummary(): PerfSummary {
    return this.perf.summary();
  }

  private imageMb(): number {
    return (spriteNormalizer.memoryBytes() + PixelArenaRenderer.memoryBytes()) / (1024 * 1024);
  }

  /** Uma vez por luta, ao terminar ou sair. Luta de poucos segundos não diz nada. */
  private savePerf(): void {
    if (this.perfSaved) return;
    const summary = this.perf.summary();
    if (summary.seconds < MIN_PERF_SECONDS) return;
    this.perfSaved = true;
    const { mode, difficulty, p1Id, p2Id } = this.config;
    saveFight(fightLabel(mode, this.isEndless(), difficulty, p1Id, p2Id), summary, this.imageMb(), this.lowFxMode);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    // O botão pode ser solto com o jogo parado: ninguém volta com o especial preso
    for (const buf of [this.p1Input, this.p2Input, ...this.squad.map((m) => m.input)]) buf.strongIdx = -1;
    soundEngine.setPaused(paused);
    if (!paused) {
      this.lastTimestamp = performance.now();
      this.accumulatorMs = 0;
    }
  }

  public setScreenShakeEnabled(enabled: boolean): void {
    this.screenShakeEnabled = enabled;
    if (!enabled) {
      this.shakeFrames = 0;
      this.shakeIntensity = 0;
    }
  }

  public setLowFxMode(enabled: boolean): void {
    this.lowFxMode = enabled;
  }

  private getSpatialPan(worldX: number): number {
    return Math.max(-0.85, Math.min(0.85, (worldX - this.cameraX) / 280));
  }

  /** Ajustes da Horda para o tamanho da equipe. */
  private team(): (typeof HORDE_TEAM)[number] {
    const partners = this.config.mode === 'horde' ? (this.config.squad?.length ?? 0) : 0;
    return HORDE_TEAM[Math.min(partners, HORDE_TEAM.length - 1)];
  }

  /** Dano dos inimigos nos modos de onda: dificuldade, chefe e tamanho da equipe. */
  private waveDamage(actor: FighterActor): number {
    const stage = (this.stageManager.currentStage.enemyDamageMult ?? 1) * (this.isEndless() && actor.isBoss ? HORDE_ENDLESS.boss.damage : 1);
    return DIFFICULTY_TUNING[this.config.difficulty].enemyDmgMult * this.finalBossDamage(actor) * this.team().damage * stage;
  }

  /** Horda: cada lutador entra com as evoluções compradas para ele. */
  private evolve(actor: FighterActor): void {
    const ranks = saveManager.getSkillRanks(actor.characterId);
    actor.moves = evolveMoves(actor.characterId, ranks);
    actor.attackEvo = evolveAttack(actor.characterId, ranks);
  }

  private moveOf(actor: FighterActor, idx: number): SpecialMoveSpec {
    return (actor.moves ?? CHARACTERS_DB[actor.characterId].specials)[idx];
  }

  /** O P1 ou uma criatura dele. O combo da tela, os troféus e o tutorial são só dele. */
  private isMine(actor: FighterActor | null): boolean {
    return actor !== null && (actor === this.p1 || actor.ownerUid === this.p1.uid);
  }

  /** Congelado no impacto (só na luta em equipe; ver applyHitstop). */
  private isFrozen(actor: FighterActor): boolean {
    return (this.freezeOf.get(actor)?.left ?? 0) > 0;
  }

  /** Vibra o controle de cada pessoa envolvida, e só o dela. */
  private rumble(kind: Parameters<typeof inputManager.rumble>[0], ...actors: Array<FighterActor | null>): void {
    const localP2 = this.config.mode === 'fight' && this.config.opponentType === 'p2';
    for (const actor of new Set(actors)) {
      if (!actor) continue;
      const slot: PlayerSlot | undefined =
        actor === this.p1 ? 'p1' : (this.squadOf(actor)?.slot ?? (localP2 && actor === this.enemies[0] ? 'p2' : undefined));
      const pad = slot && (this.padOf[slot] ?? (this.squad.length === 0 ? (slot === 'p1' ? 0 : 1) : undefined));
      if (pad !== undefined) inputManager.rumble(kind, pad);
    }
  }

  private squadOf(actor: FighterActor): SquadPlayer | undefined {
    return this.squad.find((s) => s.actor === actor);
  }

  private inputOf(player: PlayerSlot): BufferedInput {
    if (player === 'p1') return this.p1Input;
    return this.squad.find((s) => s.slot === player)?.input ?? this.p2Input;
  }

  private actorOf(player: PlayerSlot): FighterActor | undefined {
    if (player === 'p1') return this.p1;
    return this.squad.find((s) => s.slot === player)?.actor ?? this.enemies[0];
  }

  /** P1 e parceiros, sem contar criaturas invocadas. */
  private heroes(): FighterActor[] {
    return [this.p1, ...this.squad.filter((s) => s.actor.team === 'p1').map((s) => s.actor)];
  }

  private livingHeroes(): FighterActor[] {
    return this.heroes().filter((h) => h.state !== 'death');
  }

  /**
   * Pessoa contra pessoa: os dois lados seguem as mesmas regras (golpe no mesmo quadro, energia, itens,
   * cristais, lava). Contra a CPU, quem joga mantém as vantagens de sempre.
   */
  private isHumanDuel(): boolean {
    return (
      this.config.mode === 'fight' &&
      (this.config.opponentType === 'p2' || this.squad.some((m) => m.actor.team === 'p2' && !m.cpu))
    );
  }

  private isHumanHero(actor: FighterActor): boolean {
    if (actor === this.p1) return true;
    const member = this.squadOf(actor);
    return member !== undefined && actor.team === 'p1' && !member.cpu;
  }

  /** Comandado por uma pessoa, de qualquer lado. */
  private isPlayed(actor: FighterActor): boolean {
    return this.isHumanHero(actor) || (actor.team === 'p2' && !this.isCpu(actor));
  }

  /** Rival mais perto. Só troca de alvo quando outro está bem mais perto, para não ficar indeciso. */
  private foeFor(actor: FighterActor): FighterActor {
    const pool = actor.team === 'p1' ? this.enemies : this.heroes();
    if (pool.length === 1) return pool[0];
    const current = this.foeOf.get(actor);
    let best: FighterActor | null = null;
    let bestDist = Infinity;
    for (const foe of pool) {
      if (foe.state === 'death') continue;
      let dist = Math.abs(foe.x - actor.x) - (foe === current ? 70 : 0);
      // Parceiros da CPU se dividem entre os inimigos em vez de empilhar no mesmo
      if (this.isWaveMode() && !foe.isBoss && this.squadOf(actor)?.cpu) {
        for (const h of this.heroes()) if (h !== actor && h.state !== 'death' && this.foeOf.get(h) === foe) dist += 60;
      }
      if (dist < bestDist) {
        bestDist = dist;
        best = foe;
      }
    }
    if (best) this.foeOf.set(actor, best);
    return best ?? pool[0] ?? this.p1;
  }

  /** Cria os lutadores extras. Na Horda são todos da equipe do P1; na luta, um de cada lado. */
  private createSquad(): void {
    const members = (this.config.squad ?? []).slice(0, this.isDuelMode() ? 2 : 3);
    if (members.length === 0 || this.config.mode === 'training') return;
    const slots: PlayerSlot[] = this.isDuelMode() ? ['p3', 'p4'] : ['p2', 'p3', 'p4'];
    members.forEach((member, i) => {
      const team = this.isDuelMode() ? member.team : 'p1';
      const startX = this.isDuelMode() ? (team === 'p1' ? -185 : 185) : [-60, 60, -120][i];
      const actor = this.createActor(
        slots[i],
        member.characterId,
        team,
        startX,
        team === 'p1' ? 1 : -1,
        false,
        member.palette
      );
      if (this.config.mode === 'horde') {
        actor.maxHp = Math.round(actor.maxHp * getLevelInfo(this.hordeStartXp).hpMult);
        actor.hp = actor.maxHp;
        actor.trailHp = actor.maxHp;
        this.evolve(actor);
      }
      this.squad.push({ slot: slots[i], actor, input: createBufferedInput(), coyote: 0, startX, cpu: true });
      (team === 'p1' ? this.allies : this.enemies).push(actor);
    });
  }

  /** Quem caiu volta quando a equipe vence a onda. */
  private reviveDowned(): void {
    for (const hero of this.heroes()) {
      if (hero.state !== 'death') continue;
      hero.hp = Math.round(hero.maxHp * SQUAD_RULES.reviveHp);
      hero.trailHp = hero.hp;
      hero.y = 0;
      hero.vx = 0;
      hero.vy = 0;
      hero.statuses = [];
      hero.hitstunFrames = 0;
      hero.invulnFrames = 90;
      this.setActorState(hero, 'idle', true);
      this.vfx.spawnBurst(hero.x, hero.y - 34, '#7CFF8A', '#FFFFFF', 18);
      this.vfx.spawnDamageNumber(hero.x, hero.y - 84, t('DE VOLTA!'), '#7CFF8A');
    }
  }

  /** Reparte os controles: o P1 fica com o primeiro só se não estiver jogando no toque ou teclado. */
  private pollPads(): boolean {
    const localP2 = this.config.mode === 'fight' && this.config.opponentType === 'p2';
    if (this.squad.length === 0) {
      if (this.pollGamepadSlot(0, 'p1')) return true;
      if (localP2) this.pollGamepadSlot(1, 'p2');
      return false;
    }
    const guests: PlayerSlot[] = [...(localP2 ? (['p2'] as const) : []), ...this.squad.map((s) => s.slot)];
    const pads = inputManager.connectedPadCount();
    const p1HasPad = pads > guests.length || this.p1OnPad;
    this.padOf = p1HasPad ? { p1: 0 } : {};
    if (p1HasPad && this.pollGamepadSlot(0, 'p1')) return true;
    const first = p1HasPad ? 1 : 0;
    guests.forEach((slot, i) => {
      const pad = first + i;
      const member = this.squad.find((s) => s.slot === slot);
      if (member) member.cpu = pad >= pads;
      if (pad < pads) this.padOf[slot] = pad;
      if (pad < pads || !member) this.pollGamepadSlot(pad, slot);
    });
    return false;
  }

  /**
   * Entre pessoas, os golpes do quadro só acertam depois que todos se moveram: sem isso o P1, que o motor
   * atualiza primeiro, ganha toda troca. Ordem: especiais, golpes, agarrões (o golpe ganha do agarrão).
   */
  private strike(order: 0 | 1 | 2, run: () => void): void {
    if (this.strikes) this.strikes.push({ order, run });
    else run();
  }

  private snapshotStates(): Map<FighterActor, AnimationState> | null {
    return this.isHumanDuel() ? new Map([...this.heroes(), ...this.enemies].map((a) => [a, a.state])) : null;
  }

  private healActor(actor: FighterActor, heal: number): void {
    actor.hp = Math.min(actor.maxHp, actor.hp + heal);
    actor.trailHp = Math.max(actor.trailHp, actor.hp);
  }

  private resolveStrikes(): void {
    const strikes = this.strikes;
    this.strikes = null;
    strikes?.sort((a, b) => a.order - b.order).forEach((s) => s.run());
  }

  private stepSquad(dt: number, rawDt: number, platforms: StagePlatform[]): void {
    for (const member of this.squad) {
      const { actor } = member;
      if (member.cpu) {
        const foe = this.foeFor(actor);
        if (actor.state !== 'death' && foe && foe.state !== 'death') {
          this.runModularAI(actor, foe, dt, 1);
        } else if (actor.state !== 'death' && actor.y === 0 && actor.hitstunFrames <= 0) {
          actor.vx *= 0.7;
          actor.isBlocking = false;
          if (actor.state === 'walk' || actor.state === 'run' || actor.state === 'block') this.setActorState(actor, 'idle');
        }
      } else {
        member.coyote = this.coyoteLeft(actor, member.coyote, dt, platforms);
        this.applyPlayerControls(actor, member.input, member.coyote > 0, dt);
      }
      this.decayBuffer(member.input, this.isFrozen(actor) ? rawDt * 0.25 : rawDt);
      if (actor.team === 'p1') this.updateActor(actor, dt, platforms);
    }
    // Ninguém da equipe sai da tela
    if (this.isWaveMode()) {
      for (const hero of this.heroes()) {
        hero.x = Math.max(this.cameraX - SQUAD_RULES.leash, Math.min(this.cameraX + SQUAD_RULES.leash, hero.x));
      }
    }
  }

  public setMoveX(player: PlayerSlot, moveX: number): void {
    const target = this.inputOf(player);
    target.moveX = Math.max(-1, Math.min(1, moveX));
  }

  public setAttackHold(player: PlayerSlot, held: boolean): void {
    const target = this.inputOf(player);
    if (held) {
      if (!target.attackHeld && !this.paused) {
        target.attack = INPUT_BUFFER_SEC;
      }
      target.attackHeld = true;
    } else {
      if (target.attackHeld) {
        target.attackReleasePending = true;
      }
      target.attackHeld = false;
    }
  }

  /** Preso: apanhando, errando o agarrão, mergulhando... Nenhum comando sai. */
  private isStuck(actor: FighterActor): boolean {
    return (
      actor.state === 'death' ||
      actor.hitstunFrames > 0 ||
      actor.guardCrushFrames > 0 ||
      actor.throwStartupFrames > 0 ||
      actor.throwWhiffFrames > 0 ||
      actor.diving ||
      actor.landLagFrames > 0 ||
      this.hasStatus(actor, 'stun')
    );
  }

  /** Só se defende (e só faz parry) quem está solto e fora de um golpe ou Dash. */
  private canGuard(actor: FighterActor): boolean {
    return !this.isStuck(actor) && !isCommitted(actor.state);
  }

  /**
   * Defesa Ativa & Parry: segurar DEF protege (75% menos dano); ativar nos 10 frames antes do golpe faz PARRY!
   * Pressionar DEF no ar após o hitstun inicial aciona Air Tech!
   */
  public setBlockHold(player: PlayerSlot, held: boolean): void {
    const target = this.inputOf(player);
    const actor = this.actorOf(player);
    if (held && !target.blockHeld && !this.paused) {
      target.blockJustPressed = INPUT_BUFFER_SEC;
      if (actor && actor.blockCooldown <= 0 && this.canGuard(actor)) {
        actor.parryWindowFrames = PARRY_WINDOW_FRAMES;
        actor.blockCooldown = 0.25;
        actor.chargeTime = 0;
      }
    }
    target.blockHeld = held;
  }

  /** Botão do especial: o golpe sai na hora. Se o botão continuar apertado com a barra cheia, vira forte (`stepStrongHolds`). */
  public setSpecialHold(player: PlayerSlot, idx: 0 | 1 | 2, held: boolean): void {
    if (this.paused) return;
    const buf = this.inputOf(player);
    if (!held) {
      if (buf.strongIdx === idx) buf.strongIdx = -1;
      return;
    }
    const actor = this.actorOf(player);
    if (actor && this.canUseSpecial(actor, idx)) {
      buf.strongIdx = idx;
      buf.strongTime = 0;
    }
    this.triggerAction(player, SPECIAL_ACTIONS[idx]);
  }

  /** Conta o tempo do botão apertado (também com a tela congelada) e deixa o golpe forte antes de ele acertar. */
  private stepStrongHolds(dt: number): void {
    const step = (buf: BufferedInput, actor?: FighterActor): void => {
      if (!actor) return;
      actor.strongWait = false;
      if (buf.strongIdx < 0) return;
      buf.strongTime += dt;
      const idx = buf.strongIdx as 0 | 1 | 2;
      const casting =
        actor.state === SPECIAL_ACTIONS[idx] && !actor.stateTriggerFired && actor.energy >= actor.maxEnergy;
      if (buf.strongTime < ENERGY.holdSec) {
        actor.strongWait = casting;
        return;
      }
      buf.strongIdx = -1;
      if (casting) this.empowerSpecial(actor, idx);
    };
    step(this.p1Input, this.p1);
    if (this.config.mode === 'fight' && this.config.opponentType === 'p2') step(this.p2Input, this.enemies[0]);
    for (const m of this.squad) step(m.input, m.actor);
  }

  public setDownHold(player: PlayerSlot, held: boolean): void {
    this.inputOf(player).downHeld = held;
  }

  public triggerAction(
    player: PlayerSlot,
    action: 'jump' | 'attack' | 'dash' | 'throw' | 'special1' | 'special2' | 'special3'
  ): void {
    if (this.paused) return;
    const target = this.inputOf(player);
    const actor = this.actorOf(player);
    if (actor?.team === 'p1' && action.startsWith('special')) {
      const need = this.specialLockLevel(Number(action.slice(-1)) - 1);
      if (need > 0) {
        this.vfx.spawnDamageNumber(actor.x, actor.y - 94, t`LIBERA NO NÍVEL ${need}`, '#CFC6E6');
        return;
      }
    }
    if (action === 'dash' && actor && this.canEscape(actor)) {
      target.escape = INPUT_BUFFER_SEC;
    } else if (action === 'throw') {
      target.throwBtn = INPUT_BUFFER_SEC;
    } else {
      target[action] = INPUT_BUFFER_SEC;
    }
  }

  private decayBuffer(buf: BufferedInput, dt: number): void {
    buf.jump = Math.max(0, buf.jump - dt);
    buf.attack = Math.max(0, buf.attack - dt);
    buf.dash = Math.max(0, buf.dash - dt);
    buf.throwBtn = Math.max(0, buf.throwBtn - dt);
    buf.blockJustPressed = Math.max(0, buf.blockJustPressed - dt);
    buf.special1 = Math.max(0, buf.special1 - dt);
    buf.special2 = Math.max(0, buf.special2 - dt);
    buf.special3 = Math.max(0, buf.special3 - dt);
    buf.escape = Math.max(0, buf.escape - dt);
  }

  private resetActorForRound(actor: FighterActor, x: number, facing: 1 | -1): void {
    actor.x = x;
    actor.y = 0;
    actor.vx = 0;
    actor.vy = 0;
    actor.facing = facing;
    actor.hp = actor.maxHp;
    actor.trailHp = actor.maxHp;
    actor.energy = actor.team === 'p1' || this.isHumanDuel() ? 35 : 25;
    actor.guardGauge = actor.guardMax;
    actor.guardCrushFrames = 0;
    actor.guardRegenDelay = 0;
    actor.consecutiveBlockTime = 0;
    actor.isBlocking = false;
    actor.parryWindowFrames = 0;
    actor.parryCounterFrames = 0;
    actor.blockCooldown = 0;
    actor.hitstunFrames = 0;
    actor.hitFlashFrames = 0;
    actor.impactFrames = 0;
    actor.invulnFrames = 0;
    actor.superArmorFrames = 0;
    actor.hitstunChainCount = 0;
    actor.hitstunChainResetTimer = 0;
    actor.attackCooldown = 0;
    actor.dashCooldown = 0;
    actor.dashTimer = 0;
    actor.specialCooldowns = [0, 0, 0];
    actor.throwStartupFrames = 0;
    actor.throwTechWindowFrames = 0;
    actor.throwWhiffFrames = 0;
    actor.throwCooldown = 0;
    actor.airTechReady = false;
    actor.airTechCooldown = 0;
    actor.airTechSpinFrames = 0;
    actor.airHits = 0;
    actor.launching = false;
    actor.diving = false;
    actor.landLagFrames = 0;
    actor.chargeTime = 0;
    actor.chargeReleaseLevel = 0;
    actor.chargePulseTimer = 0;
    actor.chargeMaxNotified = false;
    actor.comboStep = 0;
    actor.repeatedAttacks = 0;
    actor.throwEscapeTimer = 0;
    actor.comboResetTimer = 0;
    actor.deathHoldTimer = 0.75;
    actor.statuses = [];
    actor.activeDashRush = null;
    this.setActorState(actor, 'idle', true);
  }

  /**
   * Inicia um round competitivo no modo Fight 1x1 (Melhor de 3):
   * reseta posições, HP, barra de guarda e exibe banner animado bloqueando inputs até o `FIGHT!`.
   */
  private startFightRound(roundNum: number, initial = false): void {
    this.fightRoundNumber = roundNum;
    this.fightRoundPhase = 'intro';
    this.fightPhaseTimer = 1.68;
    this.fightGoAnnounced = false;
    this.fightRoundPerfect = false;
    this.p1HurtThisRound = false;
    this.p2HurtThisRound = false;
    const isFinal = this.p1RoundWins === 1 && this.p2RoundWins === 1;
    this.fightBannerTitle = isFinal ? 'FINAL ROUND' : `ROUND ${roundNum}`;
    this.fightBannerSubtitle = isFinal
      ? t('DECISIVO · QUEM VENCER LEVA!')
      : t`MELHOR DE 3 · PLACAR ${this.p1RoundWins} - ${this.p2RoundWins}`;

    this.p1Combo = 0;
    this.p1ComboTimer = 0;
    this.p2Combo = 0;
    this.p2ComboTimer = 0;
    this.slowMoTimer = 0;
    this.hitstopFrames = 0;
    this.koFlashFrames = 0;
    this.superFlashFrames = 0;
    this.screenSmokeTimer = 0;
    this.afterimages = [];
    this.allies = this.squad.filter((m) => m.actor.team === 'p1').map((m) => m.actor);
    this.vfx.clear();
    for (const m of this.squad) {
      m.input = createBufferedInput();
      this.resetActorForRound(m.actor, m.startX, m.actor.team === 'p1' ? 1 : -1);
    }

    this.p1Input = createBufferedInput();
    this.p2Input = createBufferedInput();

    this.resetActorForRound(this.p1, -115, 1);
    if (this.enemies[0]) {
      this.resetActorForRound(this.enemies[0], 115, -1);
    }
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraZoom = 1.0;

    soundEngine.playAnnouncer(
      isFinal ? 'final_round' : roundNum === 1 ? 'round_1' : 'round_2'
    );
    if (!initial) {
      this.setupStageHazards(this.getActiveTheme());
      this.emitSnapshot();
    }
  }

  private setActorState(actor: FighterActor, next: AnimationState, forceReset = false): void {
    if (actor.state === next && !forceReset) return;
    actor.state = next;
    actor.frameIndex = 0;
    actor.frameTimer = 0;
    actor.stateTriggerFired = false;
    actor.telegraphHeld = 0;
    actor.swing = null;
    const interrupted = next === 'hit' || next === 'death';
    if (interrupted || isCommitted(next)) actor.parryWindowFrames = 0;
    if (interrupted) actor.throwStartupFrames = 0;
    if (interrupted || next === 'dash') actor.activeDashRush = null;
  }

  private applyStatus(
    target: FighterActor,
    type: StatusEffectType,
    duration: number,
    power = 1
  ): void {
    const existing = target.statuses.find((s) => s.type === type);
    if (existing) {
      existing.remaining = Math.max(existing.remaining, duration);
      // Na lentidão, o número menor é o mais forte
      existing.power = (type === 'slow' ? Math.min : Math.max)(existing.power, power);
    } else {
      target.statuses.push({ type, remaining: duration, power, tickTimer: 0.55 });
    }
    if (type === 'superArmor') {
      target.superArmorFrames = Math.max(target.superArmorFrames, Math.round(duration * 60));
    }
    if (type === 'stun') {
      target.hitstunFrames = Math.max(target.hitstunFrames, Math.round(duration * 60));
      this.setActorState(target, 'hit', true);
    }
  }

  /** Tira vida. O boneco de treino nunca chega a zero. */
  private loseHp(target: FighterActor, amount: number): void {
    target.hp = Math.max(target.isTrainingDummy ? 1 : 0, target.hp - amount);
    if (target === this.p1) this.p1HurtThisRound = true;
    if (target === this.enemies[0]) this.p2HurtThisRound = true;
  }

  private hasStatus(actor: FighterActor, type: StatusEffectType): boolean {
    return actor.statuses.some((s) => s.type === type && s.remaining > 0);
  }

  private getSlowMultiplier(actor: FighterActor): number {
    const slow = actor.statuses.find((s) => s.type === 'slow');
    return slow ? Math.max(0.45, Math.min(0.85, slow.power || 0.6)) : 1.0;
  }

  private pollGamepadSlot(slot: number, player: PlayerSlot): boolean {
    const pad = inputManager.pollCombatGamepad(slot);
    if (!pad.connected) {
      if (this.padWasMoving[player]) {
        this.padWasMoving[player] = false;
        this.setMoveX(player, 0);
      }
      if (this.padWasAttackHeld[player]) {
        this.padWasAttackHeld[player] = false;
        this.setAttackHold(player, false);
      }
      if (this.padWasBlockHeld[player]) {
        this.padWasBlockHeld[player] = false;
        this.setBlockHold(player, false);
      }
      if (this.padWasSpecial[player].length > 0) {
        this.padWasSpecial[player] = [];
        this.inputOf(player).strongIdx = -1;
      }
      return false;
    }

    if (pad.pausePressed && (slot === 0 || this.squad.length > 0)) {
      this.config.onRequestPause?.();
      return true;
    }

    // Só sobrescreve moveX / holds quando o controle está ativo ou acabou de soltar (preserva Teclado e Touch!)
    if (Math.abs(pad.moveX) > 0.01) {
      this.padWasMoving[player] = true;
      this.setMoveX(player, pad.moveX);
    } else if (this.padWasMoving[player]) {
      this.padWasMoving[player] = false;
      this.setMoveX(player, 0);
    }

    if (pad.attackHeld) {
      this.padWasAttackHeld[player] = true;
      this.setAttackHold(player, true);
    } else if (this.padWasAttackHeld[player]) {
      this.padWasAttackHeld[player] = false;
      this.setAttackHold(player, false);
    }

    if (pad.blockHeld) {
      this.padWasBlockHeld[player] = true;
      this.setBlockHold(player, true);
    } else if (this.padWasBlockHeld[player]) {
      this.padWasBlockHeld[player] = false;
      this.setBlockHold(player, false);
    }

    if (pad.downHeld || this.padWasDown[player]) this.setDownHold(player, pad.downHeld);
    this.padWasDown[player] = pad.downHeld;

    if (pad.jumpPressed) this.triggerAction(player, 'jump');
    if (pad.dashPressed) this.triggerAction(player, 'dash');
    if (pad.throwPressed) this.triggerAction(player, 'throw');
    pad.specialsHeld.forEach((held, i) => {
      if (held !== Boolean(this.padWasSpecial[player][i])) this.setSpecialHold(player, i as 0 | 1 | 2, held);
      this.padWasSpecial[player][i] = held;
    });
    return false;
  }

  private fixedUpdate(rawDt: number): void {
    if (this.paused) return;

    // Polling nativo de Gamepads (P1 e P2) a 60Hz no motor, preservando o Input Buffer de 120ms!
    if (!this.outcome && !this.stageManager.pendingStageUpgrade) {
      if (this.pollPads()) return;
    }

    if (this.zoomPunch > 0) this.zoomPunch = Math.max(0, this.zoomPunch - rawDt * 0.24);
    if (this.koFlashFrames > 0) this.koFlashFrames -= 1;
    if (this.shakeFrames > 0) this.shakeFrames -= 1;
    if (this.hitstopGapFrames > 0 && this.hitstopFrames === 0) this.hitstopGapFrames -= 1;
    if (this.superFlashFrames > 0) this.superFlashFrames -= 1;
    if (this.bossIntroTimer > 0) this.bossIntroTimer = Math.max(0, this.bossIntroTimer - rawDt);

    if (this.stageManager.pendingStageUpgrade) {
      for (const h of this.heroes()) this.updateActorAnimationOnly(h, rawDt);
      return;
    }

    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.28;
    }

    const activeTheme = this.getActiveTheme();
    if (this.loadedHazardTheme !== activeTheme) {
      this.setupStageHazards(activeTheme);
    }

    const targetCamY = Math.max(-24, Math.min(0, this.p1.y * 0.24));
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, rawDt * 8);

    const hasBossAlive = this.enemies.some((e) => e.isBoss && e.state !== 'death');
    const p1Critical = this.p1.hp > 0 && this.p1.hp <= this.p1.maxHp * 0.28;
    soundEngine.setMusicIntensity(
      hasBossAlive || p1Critical || this.p1Combo >= 10
        ? 2
        : this.p1Combo >= 4 || this.isDuelMode()
          ? 1
          : 0
    );

    if (p1Critical && !this.lowFxMode && this.p1.state !== 'death') {
      this.lowHpPulseAccum += rawDt;
      if (this.lowHpPulseAccum >= 0.42) {
        this.lowHpPulseAccum = 0;
        this.vfx.spawnBurst(
          Math.round(this.p1.x),
          Math.round(this.p1.y - 38),
          '#FF3864',
          '#FFD166',
          2
        );
      }
    }

    // Transição de Rounds Melhor de 3 no Modo Fight 1x1 e Arcade
    if (this.isDuelMode() && !this.outcome) {
      if (this.fightRoundPhase === 'intro') {
        this.fightPhaseTimer = Math.max(0, this.fightPhaseTimer - rawDt);
        for (const h of this.heroes()) this.updateActorAnimationOnly(h, rawDt);
        for (const e of this.enemies) this.updateActorAnimationOnly(e, rawDt);
        this.decayBuffer(this.p1Input, rawDt);
        this.decayBuffer(this.p2Input, rawDt);

        if (!this.fightGoAnnounced && this.fightPhaseTimer <= 0.56) {
          this.fightGoAnnounced = true;
          const isFinal = this.p1RoundWins === 1 && this.p2RoundWins === 1;
          this.fightBannerTitle = isFinal ? 'FINAL ROUND — FIGHT!' : `ROUND ${this.fightRoundNumber} — FIGHT!`;
          this.fightBannerSubtitle = t('COMBATE LIBERADO!');
          soundEngine.playAnnouncer('fight');
          this.emitSnapshot();
        }
        if (this.fightPhaseTimer <= 0) {
          this.fightRoundPhase = 'fighting';
          this.fightBannerTitle = '';
          this.fightBannerSubtitle = '';
          this.emitSnapshot();
        } else {
          this.hudEmitAccum += rawDt;
          if (this.hudEmitAccum >= 0.05) {
            this.hudEmitAccum = 0;
            this.emitSnapshot();
          }
          return;
        }
      } else if (this.fightRoundPhase === 'round_ko') {
        this.fightPhaseTimer = Math.max(0, this.fightPhaseTimer - rawDt);
        for (const h of this.heroes()) this.updateActorAnimationOnly(h, dt);
        for (const e of this.enemies) this.updateActorAnimationOnly(e, dt);
        this.decayAfterimages(dt);
        this.vfx.update(dt, ARENA_HALF_WIDTH, [], () => [], () => {}, () => {});

        if (this.fightPhaseTimer <= 0) {
          if (this.p1RoundWins >= 2 || this.p2RoundWins >= 2) {
            const p1Champion = this.p1RoundWins >= 2;
            this.fightRoundPhase = 'match_over';
            this.fightBannerTitle = p1Champion ? 'VICTORY!' : 'DEFEAT';
            this.fightBannerSubtitle = t`PLACAR FINAL · ${this.p1RoundWins} - ${this.p2RoundWins}`;
            const finalRank = computeComboRank(this.p1MaxCombo);
            const finalScore = this.p1Score + (p1Champion ? 2500 : 0);
            const rec = saveManager.recordMatchOutcome({
              mode: this.config.mode,
              charId: this.config.p1Id,
              victory: p1Champion,
              score: finalScore,
              maxCombo: this.p1MaxCombo,
              arcadeFinalCleared:
                this.config.mode === 'arcade' && Boolean(this.config.arcadeIsFinal) && p1Champion,
            });
            if (p1Champion) {
              soundEngine.playAnnouncerSequence(
                this.fightRoundPerfect ? ['perfect', 'you_win'] : ['you_win']
              );
            }
            soundEngine.playCharacterVoice(this.config.p1Id, p1Champion ? 'win' : 'lose');
            const unlockTag = rec.newlyUnlockedLote03
              ? t(' ★ LOTE 03 & PALETAS ASTRAIS DESBLOQUEADAS!')
              : rec.newlyUnlockedPalettes.length > 0
                ? t(' ★ PALETA ESTELAR DESBLOQUEADA!')
                : '';
            this.outcome = {
              victory: p1Champion,
              headline: p1Champion ? t('VICTORY · CAMPEÃO!') : t('DERROTA · K.O.'),
              detail:
                (p1Champion
                  ? t`${CHARACTERS_DB[this.config.p1Id].name} VENCEU POR ${this.p1RoundWins}-${this.p2RoundWins} (${Math.round(this.matchSeconds)}s)`
                  : t`${CHARACTERS_DB[this.config.p2Id].name} VENCEU POR ${this.p2RoundWins}-${this.p1RoundWins}`) +
                unlockTag,
              rank: finalRank,
              score: finalScore,
            };
            if (p1Champion) {
              soundEngine.playVictoryBgm();
            }
            this.emitSnapshot();
          } else {
            this.startFightRound(this.fightRoundNumber + 1);
          }
          return;
        }

        this.hudEmitAccum += rawDt;
        if (this.hudEmitAccum >= 0.05) {
          this.hudEmitAccum = 0;
          this.emitSnapshot();
        }
        return;
      }
    }

    if (this.outcome) {
      for (const h of this.heroes()) this.updateActorAnimationOnly(h, dt);
      for (const e of this.enemies) this.updateActorAnimationOnly(e, dt);
      this.decayAfterimages(dt);
      this.vfx.update(dt, ARENA_HALF_WIDTH, [], () => [], () => {}, () => {});
      return;
    }

    this.stepStrongHolds(rawDt);

    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      this.decayBuffer(this.p1Input, rawDt * 0.25);
      this.decayBuffer(this.p2Input, rawDt * 0.25);
      for (const s of this.squad) this.decayBuffer(s.input, rawDt * 0.25);
      return;
    }

    this.matchSeconds += dt;
    if (this.config.mode === 'horde') {
      this.hurtFlashTimer =
        this.p1.hp < this.lastP1Hp
          ? HORDE_RULES.hurtFlashSec
          : Math.max(0, this.hurtFlashTimer - rawDt);
      this.lastP1Hp = this.p1.hp;
      if (!this.isEndless() && !this.comboGoalShown && this.p1MaxCombo >= HORDE_BIOMES[this.biomeIndex].stars.minCombo) {
        // Recompensa na hora: avisa a meta batida no meio da luta
        this.comboGoalShown = true;
        this.vfx.spawnDamageNumber(this.p1.x, this.p1.y - 96, t('META DE COMBO'), '#F3D68F');
        this.vfx.spawnBurst(this.p1.x, this.p1.y - 40, '#FFD966', '#FFFFFF', this.lowFxMode ? 6 : 16);
        soundEngine.playLootPickup('star');
      }
    }
    if (this.p1ComboTimer > 0) {
      this.p1ComboTimer -= dt;
      if (this.p1ComboTimer <= 0) {
        this.p1Combo = 0;
        this.trainingComboDamage = 0;
      }
    }
    if (this.p2ComboTimer > 0) {
      this.p2ComboTimer -= dt;
      if (this.p2ComboTimer <= 0) this.p2Combo = 0;
    }

    // Na Horda vale a regra do bioma; nos outros modos, as erupções de STAGE_HAZARDS
    const hazardCfg = STAGE_HAZARDS[activeTheme];
    const platforms = this.platforms();
    if (this.biome) {
      this.stepBiome(this.biome, dt);
    } else if (hazardCfg.eruptionsEnabled && this.config.mode !== 'training') {
      this.eruptionTimer -= dt;
      if (this.eruptionTimer <= 0) {
        this.eruptionTimer = hazardCfg.eruptionInterval;
        const living = this.livingHeroes();
        if (this.isHumanDuel()) living.push(...this.enemies.filter((a) => a.state !== 'death'));
        const aim = living.length > 1 ? living[Math.floor(this.dice.combat() * living.length)] : this.p1;
        const targetX = aim.x + (this.dice.combat() - 0.5) * 140;
        this.vfx.spawnEruption(
          Math.max(-ARENA_HALF_WIDTH + 60, Math.min(ARENA_HALF_WIDTH - 60, targetX))
        );
      }
    }

    // Coyote Time (no chão OU em cima de plataforma!)
    this.p1CoyoteTimer = this.coyoteLeft(this.p1, this.p1CoyoteTimer, dt, platforms);
    if (this.enemies[0]) {
      this.p2CoyoteTimer = this.coyoteLeft(this.enemies[0], this.p2CoyoteTimer, dt, platforms);
    }

    this.strikes = this.isHumanDuel() ? [] : null;
    this.frameStates = this.snapshotStates();
    this.applyPlayerControls(this.p1, this.p1Input, this.p1CoyoteTimer > 0, dt);
    this.decayBuffer(this.p1Input, this.isFrozen(this.p1) ? rawDt * 0.25 : rawDt);

    // Invocações aliadas (Summons) perseguem inimigos!
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const ally = this.allies[i];
      if (this.squadOf(ally)) continue;
      if (ally.summonLife !== undefined) {
        ally.summonLife -= dt;
        if (ally.summonLife <= 0 || ally.hp <= 0) {
          this.vfx.spawnBurst(ally.x, ally.y - 24, '#FF70C2', '#FFFFFF', 8);
          this.allies.splice(i, 1);
          continue;
        }
      }
      const foe = this.enemies.find((e) => e.state !== 'death');
      if (foe) {
        this.runModularAI(ally, foe, dt, 1.0);
      }
      this.updateActor(ally, dt, platforms);
    }

    if (this.squad.length > 0) this.stepSquad(dt, rawDt, platforms);

    if (this.isWaveMode()) {
      this.updateHordeSpawns(dt);
      if (this.config.mode === 'horde') {
        this.hordeDirector.update(
          this.enemies,
          (mob) => this.foeFor(mob),
          dt,
          this.config.difficulty,
          this.team().attackers
        );
      }
      for (const mob of this.enemies) {
        if (mob.state !== 'death') {
          this.runModularAI(mob, this.foeFor(mob), dt, DIFFICULTY_TUNING[this.config.difficulty].aiThinkScale);
        }
      }
    } else if (this.isDuelMode() && this.enemies[0]) {
      if (this.config.mode === 'fight' && this.config.opponentType === 'p2') {
        this.applyPlayerControls(this.enemies[0], this.p2Input, this.p2CoyoteTimer > 0, dt);
        this.decayBuffer(this.p2Input, this.isFrozen(this.enemies[0]) ? rawDt * 0.25 : rawDt);
      } else {
        this.runModularAI(
          this.enemies[0],
          this.foeFor(this.enemies[0]),
          dt,
          DIFFICULTY_TUNING[this.config.difficulty].aiThinkScale
        );
      }
    } else if (this.config.mode === 'training' && this.enemies[0]) {
      const dummy = this.enemies[0];
      if (dummy.dummyRegenTimer && dummy.dummyRegenTimer > 0) {
        dummy.dummyRegenTimer -= dt;
        if (dummy.dummyRegenTimer <= 0 && dummy.hp < dummy.maxHp) {
          dummy.hp = dummy.maxHp;
          dummy.trailHp = dummy.maxHp;
        }
      }
      if (this.trainingDummyAttacking) {
        this.runModularAI(dummy, this.p1, dt, 1.25);
      } else {
        dummy.facing = this.p1.x >= dummy.x ? 1 : -1;
        dummy.vx *= 0.78;
        if (dummy.hitstunFrames <= 0 && dummy.y === 0) {
          this.setActorState(dummy, 'idle');
        }
      }
    }

    this.updateActor(this.p1, dt, platforms);
    for (const enemy of this.enemies) {
      this.updateActor(enemy, dt, platforms);
    }
    this.resolveStrikes();

    if (this.isWaveMode()) {
      this.enemies = this.enemies.filter((e) => !(e.state === 'death' && e.deathHoldTimer <= 0));
    }

    this.vfx.update(
      dt,
      ARENA_HALF_WIDTH,
      this.lootTakers(),
      (team) => (team === 'p1' ? this.enemies : [this.p1, ...this.allies]),
      (payload: VfxHitPayload) => {
        const attacker = this.findActorByUid(payload.ownerUid);
        this.applyDamageImpact(
          attacker,
          payload.target,
          payload.damage,
          payload.kbX,
          payload.kbY,
          payload.hitstunFrames,
          payload.moveId ?? 'special1',
          payload.color,
          false,
          Boolean(payload.armorBreak),
          payload.onHitStatus,
          payload.fromGround
        );
      },
      (drop, hero) => {
        if (drop.kind === 'health_heart') {
          hero.hp = Math.min(hero.maxHp, hero.hp + drop.value);
          hero.trailHp = Math.max(hero.trailHp, hero.hp);
          this.vfx.spawnDamageNumber(hero.x, hero.y - 66, `+${drop.value} HP`, '#FF4E78');
        } else if (drop.kind === 'energy_orb') {
          hero.energy = Math.min(hero.maxEnergy, hero.energy + drop.value);
          this.vfx.spawnDamageNumber(hero.x, hero.y - 66, `+${drop.value} EN`, '#FFD166');
        } else if (drop.kind === 'star') {
          this.p1Score += drop.value;
          hero.specialCooldowns = hero.specialCooldowns.map((cd) => cd * 0.5) as [number, number, number];
          this.vfx.spawnDamageNumber(hero.x, hero.y - 66, 'CD -50%!', '#FFE047');
        } else if (drop.kind === 'rage') {
          hero.energy = Math.min(hero.maxEnergy, hero.energy + drop.value);
          this.applyStatus(hero, 'superArmor', 2.4);
          this.vfx.spawnDamageNumber(hero.x, hero.y - 66, t('FÚRIA!'), '#FF5A1F');
        } else {
          hero.guardGauge = hero.guardMax;
          this.applyStatus(hero, 'superArmor', 3.0);
          this.vfx.spawnDamageNumber(hero.x, hero.y - 66, t('ESCUDO!'), '#54FFE8');
        }
        if (hero.team === 'p1') this.p1Score += 150;
        soundEngine.playLootPickup(drop.kind);
      },
      (crystal, team) => this.handleCrystalBreak(crystal, team)
    );
    for (const { actor, heal } of this.heals.splice(0)) if (actor.state !== 'death') this.healActor(actor, heal);

    this.decayAfterimages(dt);
    if (this.screenSmokeTimer > 0) {
      this.screenSmokeTimer = Math.max(0, this.screenSmokeTimer - dt);
    }

    // Câmera Dinâmica (Zoom IN cinematográfico em Ultimates/SlowMo/Carga + Zoom OUT em 1v1 afastado!)
    const framed = this.livingHeroes();
    if (framed.length === 0) framed.push(this.p1);
    if (this.isDuelMode() || this.config.mode === 'training') {
      framed.push(...this.enemies.filter((e, i) => i === 0 || e.state !== 'death'));
    }
    const framedLeft = Math.min(...framed.map((a) => a.x));
    const framedRight = Math.max(...framed.map((a) => a.x));
    const targetCamX = (framedLeft + framedRight) * 0.5;
    const clampedCam = Math.max(
      -(ARENA_HALF_WIDTH - LOGICAL_WIDTH * 0.48),
      Math.min(ARENA_HALF_WIDTH - LOGICAL_WIDTH * 0.48, targetCamX)
    );
    this.cameraX += (clampedCam - this.cameraX) * Math.min(1, dt * 7.5);

    let targetZoom = 1.0;
    if (this.squad.length === 0 && (this.flashShown > 0 || this.slowMoTimer > 0)) {
      targetZoom = 1.15;
    } else if (this.squad.length === 0 && [this.p1, ...(this.isHumanDuel() ? this.enemies : [])].some((a) => a.state === 'heavy' || a.state === 'special3')) {
      targetZoom = 1.09;
    } else if (this.isDuelMode() || this.squad.length > 0) {
      const sep = framedRight - framedLeft;
      if (sep > 260) {
        targetZoom = Math.max(0.86, 1 - ((sep - 260) / 360) * 0.14);
      }
    }
    this.cameraZoom += (targetZoom - this.cameraZoom) * Math.min(1, dt * 6.0);

    this.checkOutcome();

    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitSnapshot();
    }
  }

  /** Quem pega os itens do chão: quem joga. A CPU só pega se não sobrou ninguém. */
  private lootTakers(): FighterActor[] {
    const living = this.livingHeroes();
    if (this.isHumanDuel()) living.push(...this.enemies.filter((a) => a.state !== 'death'));
    const humans = living.filter((h) => this.isPlayed(h));
    return humans.length > 0 ? humans : living;
  }

  /** Onde dá para pisar agora. */
  private platforms(): StagePlatform[] {
    return this.biome?.platforms ?? STAGE_HAZARDS[this.getActiveTheme()].platforms;
  }

  private drawnPlatforms(): StagePlatform[] {
    return this.biome?.drawn ?? STAGE_HAZARDS[this.getActiveTheme()].platforms;
  }

  /** Regra do bioma: move o perigo e atrasa quem pisa na água, dos dois lados. */
  private stepBiome(biome: BiomeRules, dt: number): void {
    biome.step(dt, this.livingHeroes(), ARENA_HALF_WIDTH);
    for (const pool of this.vfx.pools) {
      if (pool.warn > 0) continue;
      for (const actor of [...this.heroes(), ...this.enemies]) {
        if (actor.state === 'death' || actor.y < -6 || Math.abs(actor.x - pool.x) > pool.radius) continue;
        this.applyStatus(actor, 'slow', 0.12, pool.slow);
      }
    }
  }

  private handleCrystalBreak(crystal: StageCrystal, team: 'p1' | 'p2'): void {
    this.biome?.crystalBroken(crystal);
    const burst = this.biome?.rule.crystals?.burst;
    if (burst) this.crystalBurst(crystal, team, burst.radius, burst.damage);
    soundEngine.playCrystalBreak(this.getSpatialPan(crystal.x));
    if (crystal.reward === 'heal') {
      this.vfx.spawnLootDrop(crystal.x, 'health_heart');
      this.vfx.spawnDamageNumber(crystal.x, -42, t('CRISTAL CURA!'), '#FF4E78');
    } else {
      const winners =
        team === 'p2' && this.isHumanDuel() ? this.enemies.filter((a) => a.state !== 'death') : this.livingHeroes();
      for (const hero of winners) {
        hero.dashCooldown *= 0.4;
        for (let i = 0; i < 3; i++) hero.specialCooldowns[i] *= 0.5;
        hero.energy = Math.min(hero.maxEnergy, hero.energy + 35);
      }
      this.vfx.spawnDamageNumber(crystal.x, -42, t('-50% RECARGA!'), '#54FFE8');
    }
  }

  /** Caverna: a explosão abre a defesa e empurra quem está do outro lado da luta. */
  private crystalBurst(crystal: StageCrystal, team: 'p1' | 'p2', radius: number, damage: number): void {
    this.vfx.spawnAnimatedAreaBurst({
      ownerUid: 'stage_hazard',
      team,
      x: crystal.x,
      y: -20,
      facing: 1,
      radius,
      duration: 0.3,
      damage,
      knockbackX: 120,
      knockbackY: -60,
      hitstunFrames: 18,
      primaryColor: crystal.color,
      secondaryColor: shade(crystal.color, 0.35),
      vfxHeight: 90,
      armorBreak: true,
      strength: 0.8,
    });
  }

  private isActorGrounded(actor: FighterActor, platforms: StagePlatform[]): boolean {
    if (actor.y === 0) return true;
    for (const pl of platforms) {
      if (Math.abs(actor.y - pl.y) <= 2 && Math.abs(actor.x - pl.x) <= pl.width * 0.5 + 14) {
        return true;
      }
    }
    return false;
  }

  /** Tolerância para pular logo depois de sair da beirada. Quem está subindo já pulou: não pula de novo. */
  private coyoteLeft(actor: FighterActor, left: number, dt: number, platforms: StagePlatform[]): number {
    if (actor.vy < 0) return 0;
    return this.isActorGrounded(actor, platforms) ? COYOTE_TIME_SEC : Math.max(0, left - dt);
  }

  private findActorByUid(uid: string): FighterActor | null {
    if (this.p1.uid === uid) return this.p1;
    const ally = this.allies.find((a) => a.uid === uid);
    if (ally) return ally;
    return this.enemies.find((e) => e.uid === uid) ?? null;
  }

  private runModularAI(
    actor: FighterActor,
    target: FighterActor,
    dt: number,
    thinkScale: number
  ): void {
    if (this.isFrozen(actor)) return;
    const incomingThreat =
      this.vfx.projectiles.some((p) => p.team !== actor.team && Math.abs(p.x - actor.x) < 115) ||
      (target.state.startsWith('special') && Math.abs(target.x - actor.x) < 175);

    evaluateModularAI({
      // Aliado invocado luta sempre no mesmo nível, seja qual for a dificuldade
      skill: AI_SKILLS[actor.team === 'p1' ? 'hard' : this.config.difficulty],
      isRival: actor.isBoss || !this.isWaveMode(),
      order:
        this.config.mode === 'horde' && actor.team === 'p2'
          ? this.hordeDirector.orderFor(actor, target, this.enemies)
          : null,
      duel: this.isCpuRival(actor) || this.squadOf(actor)
        ? {
            difficulty: this.config.difficulty,
            arenaHalf: ARENA_HALF_WIDTH,
            shots: this.vfx.projectiles,
            heavy: (max) => this.startChargedAttack(actor, max),
            jump: (dir) => {
              actor.vy = CHARACTERS_DB[actor.characterId].jumpVelocity;
              actor.vx = dir * CHARACTERS_DB[actor.characterId].runSpeed;
              this.setActorState(actor, 'jump', true);
              soundEngine.playDash(this.getSpatialPan(actor.x));
            },
          }
        : undefined,
      onStartBlock: (a, perfect) => {
        a.isBlocking = true;
        a.parryWindowFrames = perfect ? PARRY_WINDOW_FRAMES : 0;
        this.setActorState(a, 'block');
      },
      actor,
      target,
      dt,
      thinkScale,
      random: this.dice.ai,
      incomingThreat,
      isHordeMode: this.config.mode === 'horde',
      onStartDash: (a, dir) => this.startDash(a, dir),
      onStartAttack: (a) => this.startBasicAttack(a),
      onStartThrow: (a) => this.startThrow(a),
      onAirTech: (a) => this.performAirTech(a, -a.facing),
      onStartSpecial: (a, idx) => this.tryStartSpecial(a, idx, true),
      onSetState: (a, st) => this.setActorState(a, st),
      onBossPhaseChange: (boss, newPhase) => {
        this.applyStatus(boss, 'superArmor', 2.4);
        boss.specialCooldowns = [0, 0, 0];
        this.zoomPunch = 0.05;
        this.triggerScreenShake(10, 4);
        this.vfx.spawnBurst(boss.x, boss.y - 36, '#FF3D00', '#FFD166', 24);
        this.bossIntroTimer = 1.1;
        this.bossIntroTitle =
          newPhase === 2 ? t('⚠ FÚRIA DO CHEFE!') : t('⚠ ÚLTIMO FÔLEGO!');
        soundEngine.playBossPhase();
        if (this.isFinalBiome()) {
          this.bossIntroTitle = ''; // cairia atrás do HUD
          // Fôlego para quem luta: cada fase nova solta um coração
          this.vfx.spawnLootDrop(boss.x, 'health_heart');
          this.vfx.spawnDamageNumber(
            boss.x,
            boss.y - 112,
            newPhase === 2 ? t('O CEIFADOR CHAMA A HORDA') : t('FÚRIA DA FOICE'),
            newPhase === 2 ? '#C99BFF' : '#FF6B86'
          );
          this.stageManager.callReinforcements(HORDE_BOSS.reinforcements[newPhase]);
        }
      },
    });
  }

  /**
   * Inicia um Agarrão (Throw) de curto alcance com startup rápido (5f) e janela de Throw Tech (7f).
   */
  private startThrow(actor: FighterActor): void {
    if (
      actor.state === 'death' ||
      actor.y < -4 ||
      actor.throwCooldown > 0 ||
      actor.throwStartupFrames > 0 ||
      actor.throwWhiffFrames > 0 ||
      actor.guardCrushFrames > 0
    ) {
      return;
    }
    this.refundCast(actor);
    actor.repeatedAttacks = 0;

    actor.isBlocking = false;
    actor.chargeTime = 0;
    actor.throwStartupFrames = THROW_STARTUP_FRAMES;
    actor.throwTechWindowFrames = THROW_TECH_WINDOW_FRAMES;
    actor.throwCooldown = 0.58;
    actor.vx = actor.facing * 92;
    this.lunging.delete(actor);
    if (this.isWaveMode() && this.isHumanHero(actor)) this.stepIntoThrow(actor);
    this.setActorState(actor, 'attack', true);
    soundEngine.playDash(this.getSpatialPan(actor.x));
  }

  /** Um passo até quem está logo depois do alcance: chega perto no quadro em que as mãos fecham. */
  private stepIntoThrow(actor: FighterActor): void {
    let gap = Infinity;
    for (const e of this.enemies) {
      const dx = (e.x - actor.x) * actor.facing;
      if (e.state === 'death' || Math.abs(e.y) > 20 || dx < -14 || dx > THROW_STEP_RANGE + hurtBonus(e)) continue;
      gap = Math.min(gap, dx - (THROW_RANGE - 12));
    }
    if (gap === Infinity || gap <= 0) return;
    actor.vx = actor.facing * Math.max(Math.abs(actor.vx), (gap * 60) / (THROW_STARTUP_FRAMES - 1));
    this.lunging.add(actor);
  }

  /**
   * Resolve o Agarrão no fim do startup:
   * - Se ambos apertarem Throw dentro da janela de 7 frames -> THROW TECH (empurrão neutro sem dano!)
   * - Se conectar no alcance curto -> ignora/quebra Defesa Ativa, dano fixo moderado + knockdown!
   * - Se errar -> recuperação de Whiff vulnerável (18 frames)!
   */
  private resolveThrowAttempt(attacker: FighterActor): void {
    const targets = attacker.team === 'p1' ? this.enemies : [this.p1, ...this.allies];
    let grabbed: FighterActor | null = null;
    let bestDist = Number.MAX_SAFE_INTEGER;

    for (const t of targets) {
      if (t.state === 'death' || t.invulnFrames > 0 || Math.abs(t.y) > 20) continue;
      const dx = (t.x - attacker.x) * attacker.facing;
      if (dx >= -14 && dx <= THROW_RANGE && Math.abs(dx) < bestDist) {
        bestDist = Math.abs(dx);
        grabbed = t;
      }
    }

    if (!grabbed) {
      // WHIFF: errou o agarrão, entra em recuperação vulnerável!
      attacker.throwWhiffFrames = THROW_WHIFF_FRAMES;
      attacker.vx = attacker.facing * 24;
      this.vfx.spawnDamageNumber(attacker.x, attacker.y - 54, 'WHIFF!', '#9B94B8');
      return;
    }

    // 1. THROW TECH (ambos pressionaram Agarrão na janela de 7 frames!)
    const escapes = grabbed.throwEscapeTimer > 0 && !grabbed.isBlocking;
    if (escapes || grabbed.throwTechWindowFrames > 0 || grabbed.throwStartupFrames > 0) {
      attacker.throwTechWindowFrames = 0;
      attacker.throwStartupFrames = 0;
      grabbed.throwTechWindowFrames = 0;
      grabbed.throwStartupFrames = 0;
      // Quem errou o dele um instante antes também sai livre: o empurrão é neutro
      attacker.throwWhiffFrames = 0;
      grabbed.throwWhiffFrames = 0;

      const pushDir: 1 | -1 = grabbed.x >= attacker.x ? 1 : -1;
      attacker.vx = -pushDir * 165;
      grabbed.vx = pushDir * 165;
      attacker.invulnFrames = 8;
      grabbed.invulnFrames = 8;
      this.setActorState(attacker, 'idle', true);
      this.setActorState(grabbed, 'idle', true);

      const midX = Math.round((attacker.x + grabbed.x) * 0.5);
      const midY = Math.round(attacker.y - 34);
      this.hitstopFrames = Math.max(this.hitstopFrames, 5);
      this.triggerScreenShake(5, 2);
      this.vfx.spawnHitspark(midX, midY, pushDir, '#54FFE8', '#FFFFFF', true);
      this.vfx.spawnDirectionalSparks(midX, midY, pushDir, '#54FFE8', '#FFFFFF', 10);
      this.vfx.spawnDirectionalSparks(midX, midY, (-pushDir) as 1 | -1, '#54FFE8', '#FFFFFF', 10);
      this.vfx.spawnDamageNumber(midX, midY - 38, 'THROW TECH!', '#54FFE8');
      soundEngine.playParry(this.getSpatialPan(midX));
      this.rumble('parry', attacker, grabbed);
      return;
    }

    // 2. AGARRÃO CONECTADO! Ignora e quebra a Defesa Ativa + dano fixo moderado + Knockdown!
    const armorGrabbed = grabbed.isBlocking && Boolean(CHARACTERS_DB[grabbed.characterId].aiGuard);
    grabbed.isBlocking = false;
    grabbed.parryWindowFrames = 0;
    grabbed.consecutiveBlockTime = 0;
    if (this.isCpuRival(grabbed)) {
      grabbed.throwEscapeTimer = HIT_WEIGHT[this.config.difficulty].throwEscapeSec;
    }

    const throwDmg = this.isDuelMode()
      ? 95
      : Math.round(115 * (attacker.team === 'p1' ? this.p1DamageBonus : this.waveDamage(attacker)) * (armorGrabbed ? 1.35 : 1));
    const dir = attacker.facing;
    this.loseHp(grabbed, throwDmg);
    if (grabbed.isTrainingDummy) {
      grabbed.dummyRegenTimer = 2.2;
      this.trainingLastHit = throwDmg;
      this.trainingComboDamage += throwDmg;
      this.trainingTotalDamage += throwDmg;
    }

    grabbed.hitFlashFrames = 2;
    grabbed.chargeTime = 0;
    grabbed.chargeMaxNotified = false;
    grabbed.vx = dir * 185;
    grabbed.vy = -148;
    grabbed.hitstunFrames = armorGrabbed ? GUARD_CRUSH_STUN_FRAMES : 18;
    grabbed.airTechReady = !armorGrabbed;
    this.setActorState(grabbed, 'hit', true);

    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 16);
    if (attacker.team === 'p1' && !this.isMine(attacker)) {
      this.p1Score += throwDmg * 2;
    } else if (attacker.team === 'p1') {
      this.p1Combo += 1;
      this.p1MaxCombo = Math.max(this.p1MaxCombo, this.p1Combo);
      this.p1ComboTimer = 2.1;
      this.p1Score += throwDmg * 2;
      saveManager.recordCombo(this.p1.characterId, this.p1MaxCombo);
      this.config.onCombatMilestone?.('throw_or_special');
    } else {
      this.p2Combo += 1;
      this.p2ComboTimer = 2.0;
    }

    this.hitPause(5, attacker, grabbed);
    this.triggerScreenShake(7, 4);
    this.vfx.spawnHitspark(grabbed.x, grabbed.y - 32, dir, '#FF3864', '#FFD966', true, 'heavy');
    this.vfx.spawnDirectionalSparks(grabbed.x, grabbed.y - 32, dir, '#FF3864', '#FFD966', 12);
    this.vfx.spawnGroundDecal(grabbed.x, 'crack', 22, '#FF3864');
    this.vfx.spawnDamageNumber(grabbed.x, grabbed.y - 68, t`AGARRÃO! -${throwDmg}`, '#FF70C2');
    soundEngine.playHit('lava', true, Math.max(2, this.p1Combo), true, this.getSpatialPan(grabbed.x));
    this.rumble('heavy', attacker, grabbed);

    if (grabbed.hp <= 0 && !grabbed.isTrainingDummy) {
      this.handleActorDeath(grabbed, dir * 165);
    }
  }

  /**
   * Air Tech / Recuperação Aérea:
   * Giro rápido no ar com clarão branco e 10 frames de invulnerabilidade, evitando combos aéreos infinitos!
   */
  private performAirTech(actor: FighterActor, moveDir: number): void {
    actor.hitstunFrames = 0;
    actor.hitstunChainCount = 0;
    actor.invulnFrames = AIR_TECH_INVULN_FRAMES;
    actor.airTechSpinFrames = 12;
    actor.airTechReady = false;
    actor.airTechCooldown = 0.45;
    actor.isBlocking = false;
    actor.chargeTime = 0;

    const dir = moveDir < -0.15 ? -1 : moveDir > 0.15 ? 1 : -actor.facing;
    actor.vx = dir * 115;
    actor.vy = -128;
    this.setActorState(actor, 'jump', true);
    this.pushAfterimage(actor, '#FFFFFF');

    this.vfx.spawnHitspark(actor.x, actor.y - 28, actor.facing, '#FFFFFF', '#7CF9FF', false);
    this.vfx.spawnBurst(Math.round(actor.x), Math.round(actor.y - 28), '#FFFFFF', '#7CF9FF', 10);
    this.vfx.spawnDamageNumber(actor.x, actor.y - 62, 'AIR TECH!', '#FFFFFF');
    soundEngine.playDash(this.getSpatialPan(actor.x));
  }

  private hasCloseGroundedOpponent(actor: FighterActor): boolean {
    const targets = actor.team === 'p1' ? this.enemies : [this.p1, ...this.allies];
    for (const t of targets) {
      if (t.state === 'death' || Math.abs(t.y) > 20) continue;
      if (t.throwEscapeTimer > 0 && !t.isBlocking) continue;
      const dx = (t.x - actor.x) * actor.facing;
      if (dx >= -10 && dx <= THROW_RANGE) return true;
    }
    return false;
  }

  private applyPlayerControls(
    actor: FighterActor,
    buf: BufferedInput,
    canCoyoteJump: boolean,
    dt: number
  ): void {
    if (actor.state === 'death') {
      actor.isBlocking = false;
      return;
    }
    if (this.isFrozen(actor)) return;

    // 0A. AIR TECH (Recuperação Aérea): pressionar Pulo ou Defesa no ar após o hitstun inicial!
    if (
      actor.y < -8 &&
      actor.airTechReady &&
      actor.hitstunFrames <= 2 &&
      actor.airTechCooldown <= 0 &&
      actor.guardCrushFrames <= 0 &&
      (buf.jump > 0 || buf.blockJustPressed > 0)
    ) {
      buf.jump = 0;
      buf.blockJustPressed = 0;
      this.performAirTech(actor, buf.moveX);
      return;
    }

    if (buf.escape > 0 && this.canEscape(actor)) {
      buf.escape = 0;
      this.energyEscape(actor);
      return;
    }

    if (this.isStuck(actor)) {
      actor.isBlocking = false;
      return;
    }

    const spec = CHARACTERS_DB[actor.characterId];
    const slowMult = this.getSlowMultiplier(actor);
    const spdMult = (actor.team === 'p1' ? this.p1SpeedBonus : 1.0) * slowMult;

    // 0A2. MERGULHO: baixo (ou defesa) + ataque no ar. Cancela o ataque aéreo
    if (
      (buf.downHeld || buf.blockHeld) &&
      buf.attack > 0 &&
      actor.y < -AIR.diveMinHeight &&
      actor.vy !== 0 &&
      actor.state !== 'dash' &&
      !actor.state.startsWith('special')
    ) {
      buf.attack = 0;
      this.startDive(actor);
      return;
    }

    // 0B. Bloqueio / Defesa Ativa (segurar DEF ou S/Baixo — usa animação real `block`!)
    if (buf.blockHeld && this.canGuard(actor)) {
      // Descer de plataforma elevada ao apertar Baixo/DEF + Pulo!
      if (buf.jump > 0 && actor.y < 0) {
        buf.jump = 0;
        actor.dropThroughTimer = 0.26;
        actor.vy = 45;
        actor.isBlocking = false;
        this.setActorState(actor, 'jump', true);
        return;
      }
      actor.isBlocking = true;
      actor.vx *= 0.55;
      actor.chargeTime = 0;
      if (actor.y === 0) this.setActorState(actor, 'block');
      return;
    }
    actor.isBlocking = false;
    if (actor.state === 'block') {
      this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
    }

    // 0C. AGARRÃO / THROW dedicado (Tecla H / RT / Botão AGAR) — pode quebrar defesa ou fazer Throw Tech!
    if (buf.throwBtn > 0 && actor.y === 0 && actor.throwCooldown <= 0) {
      buf.throwBtn = 0;
      this.startThrow(actor);
      return;
    }

    // 1. DASH cancela ataque ou especial
    if (buf.dash > 0 && actor.dashCooldown <= 0 && actor.state !== 'dash') {
      buf.dash = 0;
      const dir: 1 | -1 = buf.moveX < -0.1 ? -1 : buf.moveX > 0.1 ? 1 : actor.facing;
      this.startDash(actor, dir);
      return;
    }

    // 2. PULO cancela Dash + Coyote Time
    if (buf.jump > 0 && canCoyoteJump && (actor.state === 'dash' || !actor.state.startsWith('special'))) {
      buf.jump = 0;
      actor.vy = spec.jumpVelocity;
      this.setActorState(actor, 'jump', true);
      soundEngine.playDash(this.getSpatialPan(actor.x));
      return;
    }

    // 3. Especiais 1/2/3 cancelam ataque básico
    const canSpecial = actor.state !== 'dash' && !actor.state.startsWith('special');
    if (canSpecial) {
      if (buf.special3 > 0 && this.tryStartSpecial(actor, 2)) {
        buf.special3 = 0;
        return;
      }
      if (buf.special2 > 0 && this.tryStartSpecial(actor, 1)) {
        buf.special2 = 0;
        return;
      }
      if (buf.special1 > 0 && this.tryStartSpecial(actor, 0)) {
        buf.special1 = 0;
        return;
      }
    }

    const busy = isCommitted(actor.state);

    // 4A. Soltar Golpe Carregado (Socão)
    if (buf.attackReleasePending) {
      buf.attackReleasePending = false;
      const heldTime = actor.chargeTime;
      actor.chargeTime = 0;
      actor.chargePulseTimer = 0;
      actor.chargeMaxNotified = false;
      if (heldTime >= CHARGE_RELEASE_MIN_SEC && actor.state !== 'dash' && !actor.state.startsWith('special')) {
        this.startChargedAttack(actor, heldTime >= CHARGE_MAX_SEC);
        return;
      }
    }

    // 4B. Acumular carga enquanto segura ATK
    if (buf.attackHeld && actor.state !== 'dash' && !actor.state.startsWith('special')) {
      actor.chargeTime = Math.min(CHARGE_MAX_SEC, actor.chargeTime + dt * (actor.attackEvo?.chargeSpeed ?? 1));
      if (actor.chargeTime >= CHARGE_START_SEC) {
        const ratio = Math.min(
          1,
          (actor.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
        );
        actor.chargePulseTimer += dt;
        if (actor.chargeTime >= CHARGE_MAX_SEC && !actor.chargeMaxNotified) {
          actor.chargeMaxNotified = true;
          soundEngine.playChargePulse(1, true, this.getSpatialPan(actor.x));
          this.vfx.spawnBurst(
            Math.round(actor.x),
            Math.round(actor.y - 34),
            '#FFD966',
            '#54FFE8',
            this.lowFxMode ? 5 : 10
          );
          this.vfx.spawnDamageNumber(actor.x, actor.y - 72, t('CARGA MÁX!'), '#FFD966');
        } else if (actor.chargePulseTimer >= 0.17 && actor.chargeTime < CHARGE_MAX_SEC) {
          actor.chargePulseTimer = 0;
          soundEngine.playChargePulse(ratio, false, this.getSpatialPan(actor.x));
          if (!this.lowFxMode) {
            this.vfx.spawnBurst(
              Math.round(actor.x),
              Math.round(actor.y - 28),
              '#FFAE00',
              '#FFFFFF',
              2
            );
          }
        }
      }
    } else if (!buf.attackHeld) {
      actor.chargeTime = 0;
      actor.chargePulseTimer = 0;
      actor.chargeMaxNotified = false;
    }

    // 4C. Frente + Ataque em curta distância -> Agarrão clássico de Fighting Game!
    const pressingForward = buf.moveX * actor.facing > 0.45;
    if (
      buf.attack > 0 &&
      !busy &&
      actor.y === 0 &&
      pressingForward &&
      actor.throwCooldown <= 0 &&
      this.hasCloseGroundedOpponent(actor)
    ) {
      buf.attack = 0;
      this.startThrow(actor);
      return;
    }

    // 4D. Ataque Básico encadeável
    if (
      buf.attack > 0 &&
      actor.attackCooldown <= 0 &&
      (!busy || (actor.state === 'attack' && actor.frameIndex >= 2))
    ) {
      buf.attack = 0;
      this.startBasicAttack(actor);
      return;
    }

    if (busy) return;

    const isCharging = actor.chargeTime >= CHARGE_START_SEC;

    // 5. Locomoção Walk -> Run
    if (Math.abs(buf.moveX) > 0.15) {
      const dir: 1 | -1 = buf.moveX > 0 ? 1 : -1;
      actor.facing = dir;
      actor.moveHoldTime += dt;
      const isRunning = !isCharging && actor.moveHoldTime >= WALK_TO_RUN_THRESHOLD;
      const baseSpd = isCharging
        ? spec.walkSpeed * 0.42
        : isRunning
          ? spec.runSpeed
          : spec.walkSpeed;
      actor.vx = dir * baseSpd * spdMult;
      if (actor.vy === 0) {
        this.setActorState(actor, isRunning ? 'run' : 'walk');
      }
    } else {
      actor.moveHoldTime = 0;
      actor.vx *= actor.vy !== 0 ? 0.88 : 0.65;
      if (Math.abs(actor.vx) < 8) actor.vx = 0;
      if (actor.vy === 0) this.setActorState(actor, 'idle');
    }
  }

  private startDash(actor: FighterActor, dir: 1 | -1): void {
    this.refundCast(actor);
    actor.repeatedAttacks = 0;
    const spec = CHARACTERS_DB[actor.characterId];
    const cdMult = actor.team === 'p1' ? this.p1CooldownBonus : 1.0;
    actor.chargeTime = 0;
    const wasAttacking = actor.state === 'attack' || actor.state === 'heavy';
    actor.chargeMaxNotified = false;
    actor.isBlocking = false;
    actor.facing = dir;
    actor.vx = dir * spec.dashSpeed * this.getSlowMultiplier(actor);
    actor.dashTimer = spec.dashDuration;
    actor.dashCooldown = spec.dashCooldown * cdMult;
    actor.invulnFrames = Math.round(spec.dashDuration * 60) + 4;
    this.setActorState(actor, 'dash', true);
    this.pushAfterimage(actor);
    if (this.isMine(actor) && (wasAttacking || this.p1Combo >= 2)) {
      this.config.onCombatMilestone?.('combo_dash');
    }

    const pan = this.getSpatialPan(actor.x);
    const foes = actor.team === 'p1' ? this.enemies : this.heroes();
    const meleeThreat = foes.some(
      (f) =>
        f.state !== 'death' &&
        isStriking(this.frameStates?.get(f) ?? f.state) &&
        Math.abs(f.x - actor.x) <= 118
    );
    const projThreat = this.vfx.projectiles.some(
      (p) => p.team !== actor.team && Math.abs(p.x - actor.x) <= 88
    );

    if (meleeThreat || projThreat) {
      actor.energy = Math.min(actor.maxEnergy, actor.energy + 22);
      actor.invulnFrames += 8;
      // A câmera lenta premia só quem joga; a CPU esquivando não freia a luta
      if (actor.team === 'p1' || !this.isCpu(actor)) {
        this.slowMoTimer = Math.max(this.slowMoTimer, 0.14);
      }
      this.vfx.spawnBurst(Math.round(actor.x), Math.round(actor.y - 32), '#54FFE8', '#FFFFFF', 10);
      this.vfx.spawnDamageNumber(actor.x, actor.y - 72, t('ESQUIVA PERFEITA!'), '#54FFE8');
      soundEngine.playPerfectDodge(pan);
    } else {
      soundEngine.playDash(pan);
    }
    if (!this.lowFxMode) {
      this.vfx.spawnDust(actor.x, actor.y, actor.facing, 'dash');
    }

    const fire = this.blessing(actor, 'fire_trail');
    if (fire > 0 && actor.y > -4) {
      this.vfx.spawnGroundHazard(
        actor.uid, actor.team, actor.x + dir * 40, 'lava_pool', 50, 2.4,
        fire * this.p1DamageBonus, 1, '#FF6E0F', '#FFC65C'
      );
    }
    if (meleeThreat || projThreat) this.riposte(actor);
  }

  /** Explosão no chão em volta de `x`, com a cor da bênção. O desenho usa o mesmo raio do dano. */
  private blessingBurst(actor: FighterActor, x: number, radius: number, damage: number, color: string, kbY = -120, strength = 0.6): void {
    this.vfx.spawnAnimatedAreaBurst({
      ownerUid: actor.uid,
      team: actor.team,
      x: Math.max(-ARENA_HALF_WIDTH + 20, Math.min(ARENA_HALF_WIDTH - 20, x)),
      y: -20,
      facing: actor.facing,
      radius,
      duration: 0.3,
      damage: Math.round(damage),
      knockbackX: 130,
      knockbackY: kbY,
      hitstunFrames: 16,
      primaryColor: color,
      secondaryColor: shade(color, 0.35),
      vfxHeight: 70,
      strength,
    });
  }

  /** Bênção CONTRAGOLPE */
  private riposte(actor: FighterActor): void {
    const power = this.blessing(actor, 'riposte');
    if (power > 0) this.blessingBurst(actor, actor.x, 92, power * this.p1DamageBonus, getBlessing('riposte').accent, -150, 0.85);
  }

  /** Para no ar um instante (o aviso) e desce reto, atravessando plataformas. */
  private startDive(actor: FighterActor): void {
    actor.diving = true;
    actor.diveFrames = AIR.diveHangFrames;
    actor.dropThroughTimer = 0.6;
    actor.launching = false;
    actor.isBlocking = false;
    actor.chargeTime = 0;
    actor.repeatedAttacks = 0;
    actor.comboResetTimer = 0;
    this.setActorState(actor, 'heavy', true);
    actor.stateTriggerFired = true; // o dano sai na queda, não no quadro do golpe pesado
    this.pushAfterimage(actor);
    soundEngine.playSwing(true, true, this.getSpatialPan(actor.x));
  }

  private stepDive(actor: FighterActor, dt: number): void {
    if (actor.state !== 'heavy') {
      actor.diving = false; // foi atingido
      return;
    }
    if (actor.diveFrames > 0) {
      actor.diveFrames -= 1;
      actor.vy = -30 - GRAVITY * dt;
      actor.vx *= 0.8;
      return;
    }
    actor.vy = AIR.diveSpeed;
    actor.vx = actor.facing * 90;
    this.pushAfterimage(actor);
  }

  private landDive(actor: FighterActor): void {
    actor.diving = false;
    actor.vx = 0;
    actor.landLagFrames = AIR.diveLagFrames;
    this.strike(1, () => this.diveImpact(actor));
  }

  private diveImpact(actor: FighterActor): void {
    const spec = CHARACTERS_DB[actor.characterId];
    const sky = this.blessings.sky_hunter && this.heroes().includes(actor) ? 1.35 : 1;
    const bonus = actor.team === 'p1' ? this.p1DamageBonus : this.isWaveMode() ? this.waveDamage(actor) : 1;
    const color = tintForPalette(spec.primaryColor, actor.palette);
    this.blessingBurst(actor, actor.x, AIR.diveRadius * sky, spec.attackDamage * AIR.diveDamage * bonus, color, -190, 0.85);
    this.vfx.spawnGroundDecal(actor.x, 'crack', 26, color);
    this.triggerScreenShake(8, 4);
    soundEngine.playChargedRelease(false, this.getSpatialPan(actor.x));
  }

  /** O que muda quando o golpe acerta no ar (ou levanta quem está no chão). */
  private airImpact(target: FighterActor, dir: 1 | -1, launcher: boolean, finisher: boolean): void {
    if (target.state !== 'hit') return;
    if (CHARACTERS_DB[target.characterId].isFlying) return;
    const mob = this.isHordeMob(target);
    // Bruto e Guarda-Lâmina são pesados demais para subir
    if (this.isWaveMode() && target.team === 'p2' && !mob && !target.isBoss) return;
    if (launcher) {
      target.vy = AIR.launchVy;
      target.vx = dir * 40;
      target.hitstunFrames = mob ? 46 : target.hitstunFrames + 8;
    } else if (target.y < -6 && finisher) {
      target.vy = AIR.spikeVy;
      target.vx = dir * 130;
    } else if (target.y < -6) {
      target.vy = AIR.hoverTargetVy;
      target.vx = dir * 36;
      target.hitstunFrames = mob ? 36 : target.hitstunFrames + 6;
    }
    // Lutador pode se recuperar no ar; inimigo comum não
    if (!mob) target.airTechReady = true;
  }

  private startBasicAttack(actor: FighterActor): void {
    const spec = CHARACTERS_DB[actor.characterId];
    actor.chargeReleaseLevel = 0;
    actor.isBlocking = false;
    actor.repeatedAttacks = actor.comboResetTimer > 0 ? actor.repeatedAttacks + 1 : 1;
    actor.comboStep = actor.comboResetTimer > 0 ? (actor.comboStep + 1) % 3 : 0;
    // Atacar logo no começo do pulo levanta quem está na frente
    actor.launching =
      actor.y < 0 && actor.vy < AIR.risingVy && actor.airHits === 0 && !spec.isFlying;
    if (actor.launching) actor.comboStep = 0;
    const isFinisher = actor.comboStep === 2;
    const style = attackStyleOf(actor.characterId);
    const hit = style.steps[actor.comboStep];
    actor.comboResetTimer = 0.72;
    actor.attackCooldown =
      (actor.characterId === 'neon_crab' ? 0.19 : hit.cooldown) +
      (isFinisher ? (this.isCpu(actor) ? 0.08 : FINISHER_RECOVERY_SEC) : 0);
    actor.vx = actor.facing * hit.advance;
    if (this.isHumanHero(actor)) {
      this.lunging.delete(actor);
      if (this.isWaveMode()) this.assistMelee(actor, hit);
    }
    this.setActorState(actor, 'attack', true);
    actor.swing = newSwing(hit);
    soundEngine.playSwing(
      spec.sizeTier === 'boss',
      isFinisher,
      this.getSpatialPan(actor.x),
      style.pitch
    );
  }

  /**
   * Avança o que falta para o golpe alcançar quem está na frente. Não vira sozinho para quem está
   * nas costas: com isso, só apertar ataque vencia a Horda sem perder vida.
   */
  private assistMelee(actor: FighterActor, hit: AttackHit): void {
    const reach = CHARACTERS_DB[actor.characterId].attackRange + hit.reach;
    const nearest = (dir: 1 | -1, max: number) => {
      let found: FighterActor | null = null;
      let best = Infinity;
      for (const e of this.enemies) {
        if (e.state === 'death' || Math.abs(e.y - actor.y) > 58) continue;
        const dx = (e.x - actor.x) * dir;
        if (dx >= 0 && dx <= max + hurtBonus(e) && dx < best) {
          best = dx;
          found = e;
        }
      }
      return found;
    };
    const target = nearest(actor.facing, reach + 50);
    if (!target) return;
    const gap = (target.x - actor.x) * actor.facing - (reach - 14 + hurtBonus(target));
    if (gap > 0) {
      actor.vx = actor.facing * Math.max(Math.abs(actor.vx), Math.min(430, gap * 9));
      this.lunging.add(actor);
    }
  }

  private startChargedAttack(actor: FighterActor, maxLevel: boolean): void {
    const spec = CHARACTERS_DB[actor.characterId];
    actor.chargeReleaseLevel = maxLevel ? 2 : 1;
    actor.isBlocking = false;
    actor.comboStep = 2;
    actor.repeatedAttacks = 0;
    actor.comboResetTimer = 0.72;
    const style = attackStyleOf(actor.characterId);
    const hit = style.charged[maxLevel ? 1 : 0];
    actor.attackCooldown = hit.cooldown;
    actor.superArmorFrames = hit.armor ?? 0;
    actor.vx = actor.facing * hit.advance;
    this.setActorState(actor, 'heavy', true);
    actor.swing = newSwing(hit);
    this.pushAfterimage(actor);
    if (maxLevel) {
      this.zoomPunch = Math.max(this.zoomPunch, 0.036);
      this.vfx.spawnDamageNumber(actor.x, actor.y - 74, style.chargedNames[1], '#FFD966');
    } else {
      this.vfx.spawnDamageNumber(actor.x, actor.y - 70, style.chargedNames[0], '#FFAE00');
    }
    this.vfx.spawnChargedShockwave(
      actor,
      tintForPalette(spec.primaryColor, actor.palette),
      '#FFD966',
      maxLevel
    );
    soundEngine.playChargedRelease(maxLevel, this.getSpatialPan(actor.x));
    if (this.isMine(actor)) {
      this.config.onCombatMilestone?.('charged_hit');
    }
  }

  private isCpu(actor: FighterActor): boolean {
    const member = this.squadOf(actor);
    if (member) return member.cpu;
    return actor.team === 'p2' && !(this.config.mode === 'fight' && this.config.opponentType === 'p2');
  }

  /** Lutador da CPU, chefe ou desafiante; não vale para inimigo comum nem boneco de treino. */
  private isCpuRival(actor: FighterActor): boolean {
    return this.isCpu(actor) && !actor.isTrainingDummy && (actor.isBoss || !this.isWaveMode());
  }

  /** O rival apanhou demais: se solta, empurra quem está batendo e parte para o revide. */
  private breakFree(rival: FighterActor, attacker: FighterActor | null): void {
    rival.hitstunChainCount = 0;
    rival.hitstunFrames = 0;
    rival.invulnFrames = 16;
    rival.superArmorFrames = 34;
    rival.aiCounter = true;
    rival.aiDecisionTimer = 0.04;
    this.setActorState(rival, 'idle', true);
    this.vfx.spawnBurst(rival.x, rival.y - 34, '#FF6B86', '#FFFFFF', 14);
    this.vfx.spawnDamageNumber(rival.x, rival.y - 76, t('REAÇÃO!'), '#FF6B86');
    this.triggerScreenShake(6, 3);
    if (!attacker || attacker.y < -8 || attacker.invulnFrames > 0 || Math.abs(attacker.x - rival.x) > 96) return;
    attacker.vx = (attacker.x >= rival.x ? 1 : -1) * 190;
    attacker.hitstunFrames = 15;
    attacker.isBlocking = false;
    attacker.chargeTime = 0;
    attacker.attackCooldown = Math.max(attacker.attackCooldown, 0.2);
    this.setActorState(attacker, 'hit', true);
  }

  /** Apanhando, com metade da barra: o Dash vira escape. Defesa quebrada e atordoamento não têm saída. */
  private canEscape(actor: FighterActor): boolean {
    return (
      actor.state === 'hit' &&
      actor.energy >= ENERGY.escapeCost &&
      actor.hitstunFrames >= ENERGY.escapeMinStun &&
      actor.guardCrushFrames <= 0 &&
      !this.hasStatus(actor, 'stun')
    );
  }

  /** Gasta metade da barra, se solta e empurra quem está em volta, sem tirar vida. */
  private energyEscape(actor: FighterActor): void {
    actor.energy -= ENERGY.escapeCost;
    actor.hitstunFrames = 0;
    actor.hitstunChainCount = 0;
    actor.airTechReady = false;
    actor.invulnFrames = ENERGY.escapeInvuln;
    actor.vx = 0;
    this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle', true);

    this.strike(0, () => this.escapePush(actor));

    this.pushAfterimage(actor, '#54FFE8');
    this.hitstopFrames = Math.max(this.hitstopFrames, 3);
    this.triggerScreenShake(6, 3);
    this.vfx.spawnShockRing(actor.x, actor.y - 30, ENERGY.escapeRadius, '#54FFE8');
    this.vfx.spawnDamageNumber(actor.x, actor.y - 76, t('ESCAPOU!'), '#54FFE8');
    soundEngine.playPerfectDodge(this.getSpatialPan(actor.x));
    this.rumble('parry', actor);
  }

  private escapePush(actor: FighterActor): void {
    const foes = actor.team === 'p1' ? this.enemies : this.heroes();
    for (const foe of foes) {
      const dx = foe.x - actor.x;
      if (foe.state === 'death' || foe.invulnFrames > 0) continue;
      if (Math.abs(dx) > ENERGY.escapeRadius || Math.abs(foe.y - actor.y) > 80) continue;
      foe.vx = (dx === 0 ? actor.facing : Math.sign(dx)) * ENERGY.escapePush;
      if (foe.superArmorFrames > 0 || this.hasStatus(foe, 'superArmor')) continue;
      foe.hitstunFrames = Math.max(foe.hitstunFrames, ENERGY.escapeStun);
      foe.isBlocking = false;
      foe.chargeTime = 0;
      this.setActorState(foe, 'hit', true);
    }
  }

  /** O Ceifador do bioma 07 bate mais forte a cada fase; os outros desafiantes têm um valor só. */
  private finalBossDamage(actor: FighterActor): number {
    if (this.config.mode !== 'horde' || !actor.isBoss) return 1;
    return this.isFinalBiome()
      ? HORDE_BOSS.damageMult[actor.bossPhase]
      : HORDE_CHALLENGE.damageMult;
  }

  /** Horda: nível que libera o especial, ou 0 se o lutador já pode usar. */
  private specialLockLevel(idx: number): number {
    if (this.config.mode !== 'horde') return 0;
    const need = HORDE_LEVELS.specialLevels[idx];
    return getLevelInfo(this.hordeStartXp).level >= need ? 0 : need;
  }

  /** Gasta a barra toda: o golpe que está saindo fica forte. */
  private empowerSpecial(actor: FighterActor, idx: 0 | 1 | 2): void {
    const cast = this.pendingCast.get(actor);
    if (cast) cast.energy = actor.energy;
    actor.energy = 0;
    actor.specialCooldowns[idx] *= ENERGY.strongCooldown;
    this.activeOverdriveCast.add(actor.uid);
    this.zoomPunch = Math.max(this.zoomPunch, 0.045);
    this.vfx.spawnDamageNumber(actor.x, actor.y - 72, 'OVERDRIVE!', '#FFE047');
    // O ULT já parou a tela ao sair: ao ficar forte só muda a cor
    const pause = idx !== 2 || this.superFlashFrames <= 0;
    this.superFlash(actor, '#FFE047', `OVERDRIVE · ${this.moveOf(actor, idx).name}`, pause);
  }

  /** Quadros de clarão a desenhar: nenhum no Modo Leve. */
  private get flashShown(): number {
    return this.lowFxMode ? 0 : this.superFlashFrames;
  }

  /** Clarão e pausa do golpe grande. Parceiro da CPU solta o dele sem parar a tela de quem joga. */
  private superFlash(actor: FighterActor, color: string, label: string, pause = true): void {
    if (actor.team === 'p1' && this.squadOf(actor)?.cpu) return;
    this.zoomPunch = Math.max(this.zoomPunch, 0.042);
    // A pausa é o peso do golpe e vale também no Modo Leve; só o clarão não aparece (`flashShown`)
    if (pause) {
      this.hitstopFrames = Math.max(this.hitstopFrames, 7);
      soundEngine.playSuperFlash();
    }
    this.superFlashFrames = 20;
    this.superFlashColor = color;
    this.superFlashLabel = label;
    this.superFlashX = actor.x;
  }

  /** Dash ou agarrão antes de o especial sair: devolve recarga e barra, e tira a armadura e os bônus que ele deu. */
  private refundCast(actor: FighterActor): void {
    const cast = this.pendingCast.get(actor);
    if (!cast || actor.stateTriggerFired || actor.state !== SPECIAL_ACTIONS[cast.idx]) return;
    this.pendingCast.delete(actor);
    this.activeOverdriveCast.delete(actor.uid);
    actor.specialCooldowns[cast.idx] = CAST_CANCEL_SEC;
    actor.energy = Math.min(actor.maxEnergy, actor.energy + cast.energy);
    for (const mod of this.moveOf(actor, cast.idx).modules ?? []) {
      if (mod.kind !== 'status_effect' || mod.target !== 'self') continue;
      const now = actor.statuses.find((s) => s.type === mod.effect);
      // Dura mais do que este golpe daria: veio de um item, fica
      if (!now || now.remaining > mod.duration - cast.elapsed + 0.02) continue;
      const before = cast.statuses.find((s) => s.type === mod.effect);
      const left = before ? before.remaining - cast.elapsed : 0;
      if (before && left > 0) Object.assign(now, { remaining: left, power: before.power });
      else actor.statuses = actor.statuses.filter((s) => s !== now);
      if (mod.effect === 'superArmor') {
        actor.superArmorFrames = Math.max(0, Math.round(Math.max(left, cast.armorFrames / 60 - cast.elapsed) * 60));
      }
    }
  }

  private canUseSpecial(actor: FighterActor, idx: 0 | 1 | 2): boolean {
    return actor.specialCooldowns[idx] <= 0 && !(actor.team === 'p1' && this.specialLockLevel(idx) > 0);
  }

  private tryStartSpecial(actor: FighterActor, idx: 0 | 1 | 2, strong = false): boolean {
    if (!this.canUseSpecial(actor, idx)) return false;
    actor.repeatedAttacks = 0;
    const move = this.moveOf(actor, idx);
    if (this.config.mode === 'horde' && actor.team === 'p2' && !actor.isBoss) {
      if (!actor.canUseSpecialsInHorde) return false;
      if (actor.allowedHordeSpecials.length > 0 && !actor.allowedHordeSpecials.includes(move.id)) {
        return false;
      }
    }
    const cdMult = actor.team === 'p1' ? this.p1CooldownBonus : 1.0;
    actor.isBlocking = false;
    if (this.isMine(actor)) {
      this.config.onCombatMilestone?.('throw_or_special');
    }

    const isOverdrive = strong && actor.energy >= actor.maxEnergy;
    this.pendingCast.set(actor, {
      idx,
      energy: 0,
      elapsed: 0,
      statuses: actor.statuses.map((s) => ({ ...s })),
      armorFrames: actor.superArmorFrames,
    });
    actor.specialCooldowns[idx] = move.cooldown * cdMult;
    this.activeOverdriveCast.delete(actor.uid);

    // Aplica buffs de início (ex: superArmor imediata durante o cast!)
    if (move.modules) {
      for (const mod of move.modules) {
        if (mod.kind === 'status_effect' && mod.target === 'self') {
          this.applyStatus(actor, mod.effect, mod.duration, mod.power ?? 1);
        }
      }
    }

    if (isOverdrive) this.empowerSpecial(actor, idx);
    else if (idx === 2) this.superFlash(actor, move.primaryColor, move.name);

    if (move.invulnerable) {
      actor.invulnFrames = 16;
    }
    if (move.lungeSpeed) {
      actor.vx = actor.facing * move.lungeSpeed;
    } else {
      actor.vx *= 0.2;
    }

    this.setActorState(actor, move.id, true);
    soundEngine.playSpecial(
      actor.characterId === 'curupira' || actor.characterId === 'cuca'
        ? 'lava'
        : 'neon',
      (idx + 1) as 1 | 2 | 3,
      isOverdrive,
      this.getSpatialPan(actor.x),
      actor.characterId
    );
    return true;
  }

  /**
   * Executor Modular Plug-and-Play dos SKILL_MODULES no quadro exato de disparo (`triggerFrame`)
   */
  private executeSkillModules(
    actor: FighterActor,
    move: SpecialMoveSpec,
    effectiveDamage: number,
    strong = false
  ): void {
    this.vfx.spawnSpecialVfx(actor, move, effectiveDamage);
    if (!move.modules) return;

    const targets = actor.team === 'p1' ? this.enemies : [this.p1, ...this.allies];

    for (const mod of move.modules) {
      if (mod.kind === 'melee_launcher') {
        const dmg = Math.round(effectiveDamage * (mod.damageMult ?? 0.65));
        for (const t of targets) {
          if (t.state === 'death' || t.invulnFrames > 0) continue;
          const dx = (t.x - actor.x) * actor.facing;
          if (dx >= -24 && dx <= mod.range && Math.abs(t.y - actor.y) <= 68) {
            this.applyDamageImpact(
              actor,
              t,
              dmg,
              actor.facing * 95,
              mod.knockup,
              18,
              move.id,
              move.primaryColor,
              true,
              Boolean(mod.armorBreak)
            );
          }
        }
      } else if (mod.kind === 'ground_hazard') {
        const hx = Math.max(
          -ARENA_HALF_WIDTH + 40,
          Math.min(ARENA_HALF_WIDTH - 40, actor.x + actor.facing * (mod.offsetX ?? 48))
        );
        this.vfx.spawnGroundHazard(
          actor.uid,
          actor.team,
          hx,
          mod.hazardKind,
          mod.radius,
          mod.duration,
          mod.dps,
          mod.slowFactor ?? 1.0,
          tintForPalette(mod.color, actor.palette),
          tintForPalette(mod.secondaryColor, actor.palette),
          mod.vfxSrc,
          paletteCanvasFilter(actor.palette)
        );
      } else if (mod.kind === 'summon' && actor.team === 'p1' && this.allies.filter((a) => a.isSummon).length < 2) {
        const sx = Math.max(
          -ARENA_HALF_WIDTH + 30,
          Math.min(ARENA_HALF_WIDTH - 30, actor.x + actor.facing * mod.offsetX)
        );
        const summon = this.createActor(
          `summon_${this.enemyUidCounter++}`,
          mod.characterId,
          'p1',
          sx,
          actor.facing,
          false,
          actor.palette
        );
        summon.isSummon = true;
        summon.ownerUid = actor.uid;
        summon.summonLife = mod.duration;
        summon.aiProfile = 'rushdown';
        summon.maxHp = 220;
        summon.hp = 220;
        this.allies.push(summon);
        this.vfx.spawnBurst(sx, -24, tintForPalette(move.primaryColor, actor.palette), '#FFFFFF', 12);
        this.vfx.spawnDamageNumber(sx, -56, t('INVOCAÇÃO!'), '#FF9AE2');
      } else if (mod.kind === 'screen_smoke') {
        const smokeColor = tintForPalette(mod.color, actor.palette);
        this.screenSmokeTimer = mod.duration;
        this.screenSmokeMax = mod.duration;
        this.screenSmokeColor = smokeColor;
        for (const t of targets) {
          if (t.state === 'death') continue;
          this.applyStatus(t, 'poison', mod.duration, mod.dps);
          this.vfx.spawnBurst(Math.round(t.x), Math.round(t.y - 28), smokeColor, '#D6FFE3', 10);
        }
      } else if (mod.kind === 'dash_attack') {
        const primary = tintForPalette(move.primaryColor, actor.palette);
        const secondary = tintForPalette(move.secondaryColor, actor.palette);
        actor.activeDashRush = {
          remaining: mod.duration,
          duration: mod.duration,
          speed: mod.speed,
          range: mod.range,
          hitInterval: mod.hitInterval,
          hitCooldowns: new Map(),
          finalExplosionRadius: mod.finalExplosionRadius,
          damage: Math.max(20, Math.round(effectiveDamage * 0.42)),
          knockbackX: move.knockbackX,
          knockbackY: move.knockbackY,
          hitstunFrames: move.hitstunFrames,
          color: primary,
          secondaryColor: secondary,
          vfxSrc: mod.vfxSrc ?? move.beamVfxSrc,
          armorBreak: Boolean(mod.armorBreak ?? move.armorBreak),
          contactBreak: strong,
          onHitStatus: mod.onHitStatus,
          moveId: move.id,
        };
        actor.vx = actor.facing * mod.speed;
        actor.superArmorFrames = Math.max(actor.superArmorFrames, Math.round(mod.duration * 60));
        this.vfx.spawnBurst(actor.x, actor.y - 26, primary, secondary, 14);
      } else if (mod.kind === 'ground_eruptions') {
        const primary = tintForPalette(move.primaryColor, actor.palette);
        const secondary = tintForPalette(move.secondaryColor, actor.palette);
        const palFilter = paletteCanvasFilter(actor.palette);
        const liveTargets = targets.filter((t) => t.state !== 'death');
        const positions: number[] = [];

        if (liveTargets.length > 1) {
          // Vários inimigos na tela (Modo Horda): erupções aleatórias espalhadas entre inimigos vivos!
          const count = Math.max(2, mod.countMulti);
          for (let k = 0; k < count; k++) {
            const pick = liveTargets[Math.floor(this.dice.combat() * liveTargets.length)];
            const jitter = (this.dice.combat() - 0.5) * 56;
            const ex = Math.max(
              -ARENA_HALF_WIDTH + 34,
              Math.min(ARENA_HALF_WIDTH - 34, Math.round(pick.x + jitter))
            );
            positions.push(ex);
          }
        } else {
          // 1 inimigo (1v1 / Boss): rajadas de erupções no inimigo à frente!
          const primaryTarget = liveTargets[0];
          const anchorX = primaryTarget
            ? primaryTarget.x
            : actor.x + actor.facing * 96;
          const count = Math.max(1, mod.countSingle);
          const offsets = [0, actor.facing * 48, -actor.facing * 36, actor.facing * 90];
          for (let k = 0; k < count; k++) {
            const ex = Math.max(
              -ARENA_HALF_WIDTH + 34,
              Math.min(ARENA_HALF_WIDTH - 34, Math.round(anchorX + (offsets[k] ?? k * 42)))
            );
            positions.push(ex);
          }
        }

        const perPillarDmg = Math.max(26, Math.round(effectiveDamage * 0.72));
        positions.forEach((ex, idx) => {
          this.vfx.spawnAnimatedAreaBurst({
            ownerUid: actor.uid,
            moveId: move.id,
            team: actor.team,
            x: ex,
            y: -14,
            facing: actor.facing,
            radius: mod.radius,
            duration: (mod.duration ?? 0.62) + idx * 0.08,
            damage: perPillarDmg,
            knockbackX: Math.round(move.knockbackX * 0.8),
            knockbackY: move.knockbackY,
            hitstunFrames: move.hitstunFrames,
            primaryColor: primary,
            secondaryColor: secondary,
            vfxSrc: mod.vfxSrc ?? move.beamVfxSrc,
            vfxHeight: mod.vfxHeight ?? 124,
            anchorGround: true,
            armorBreak: Boolean(mod.armorBreak ?? move.armorBreak),
            onHitStatus: mod.onHitStatus,
            paletteFilter: palFilter,
          });
          this.vfx.spawnGroundDecal(ex, 'scorch', Math.round(mod.radius * 0.75), primary);
        });
      } else if (mod.kind === 'multi_slash') {
        const primary = tintForPalette(move.primaryColor, actor.palette);
        const secondary = tintForPalette(move.secondaryColor, actor.palette);
        const palFilter = paletteCanvasFilter(actor.palette);
        let targetX = actor.x + actor.facing * (mod.offsetX ?? 62);
        if (mod.targetNearestEnemy) {
          let best: FighterActor | null = null;
          let bestDist = 260;
          for (const t of targets) {
            if (t.state === 'death') continue;
            const d = Math.abs(t.x - actor.x);
            if (d < bestDist) {
              bestDist = d;
              best = t;
            }
          }
          if (best) {
            targetX = best.x;
          }
        }
        targetX = Math.max(-ARENA_HALF_WIDTH + 36, Math.min(ARENA_HALF_WIDTH - 36, Math.round(targetX)));
        const hits = Math.max(1, mod.hits);
        const perHitDmg =
          hits > 1 ? Math.max(22, Math.round((effectiveDamage / hits) * 1.15)) : effectiveDamage;
        this.vfx.spawnAnimatedAreaBurst({
          ownerUid: actor.uid,
          moveId: move.id,
          team: actor.team,
          x: targetX,
          y: mod.targetNearestEnemy ? -16 : -44,
          facing: actor.facing,
          radius: mod.range,
          duration: mod.duration,
          damage: perHitDmg,
          knockbackX: move.knockbackX,
          knockbackY: move.knockbackY,
          hitstunFrames: move.hitstunFrames,
          primaryColor: primary,
          secondaryColor: secondary,
          vfxSrc: mod.vfxSrc ?? move.beamVfxSrc,
          vfxHeight: mod.vfxHeight ?? 132,
          anchorGround: Boolean(mod.targetNearestEnemy),
          multiHitCount: hits,
          armorBreak: Boolean(mod.armorBreak ?? move.armorBreak),
          erasesShots: mod.erasesShots,
          onHitStatus: mod.onHitStatus,
          paletteFilter: palFilter,
        });
        this.vfx.spawnGroundDecal(targetX, 'crack', Math.round(mod.range * 0.65), primary);
      } else if (mod.kind === 'status_effect' && mod.target === 'enemy') {
        for (const t of targets) {
          if (t.state === 'death') continue;
          this.applyStatus(t, mod.effect, mod.duration, mod.power ?? 12);
        }
      }
    }
  }

  /** Investida na vassoura: acerta quem está no caminho e explode no fim. */
  private stepDashRush(actor: FighterActor, rush: NonNullable<FighterActor['activeDashRush']>): void {
    const targets = actor.team === 'p1' ? this.enemies : [this.p1, ...this.allies];
    for (const t of targets) {
      if (actor.activeDashRush !== rush) break; // parry: a investida acabou aqui
      if (t.state === 'death' || t.invulnFrames > 0 || rush.hitCooldowns.has(t.uid)) continue;
      const dx = (t.x - actor.x) * actor.facing;
      if (dx >= -20 && dx <= rush.range + hurtBonus(t) && Math.abs(t.y - actor.y) <= 58) {
        rush.hitCooldowns.set(t.uid, rush.hitInterval);
        this.applyDamageImpact(
          actor,
          t,
          rush.damage,
          actor.facing * Math.round(rush.knockbackX * 0.45),
          -48,
          Math.max(10, Math.round(rush.hitstunFrames * 0.65)),
          rush.moveId,
          rush.color,
          true,
          rush.contactBreak
        );
        // Invulnerável logo depois do golpe: fez parry, escapou ou voltou pela relíquia
        if (rush.onHitStatus && t.invulnFrames <= 0) {
          this.applyStatus(t, rush.onHitStatus.effect, rush.onHitStatus.duration, rush.onHitStatus.power ?? 12);
        }
      }
    }

    const hitWall = Math.abs(actor.x + actor.facing * 26) >= ARENA_HALF_WIDTH;
    const rushEnded = rush.remaining <= 0 || hitWall;
    if (actor.activeDashRush !== rush) {
      // interrompida: sem explosão no fim
    } else if (rushEnded && rush.finalExplosionRadius <= 0) {
      actor.activeDashRush = null;
      actor.vx *= 0.28;
    } else if (rushEnded) {
      const boomX = Math.max(
        -ARENA_HALF_WIDTH + 30,
        Math.min(ARENA_HALF_WIDTH - 30, Math.round(actor.x + actor.facing * 36))
      );
      this.vfx.spawnAnimatedAreaBurst({
        ownerUid: actor.uid,
        moveId: rush.moveId,
        team: actor.team,
        x: boomX,
        y: actor.y - 26,
        facing: actor.facing,
        radius: rush.finalExplosionRadius,
        duration: 0.44,
        damage: Math.max(32, Math.round(rush.damage * 1.45)),
        knockbackX: rush.knockbackX,
        knockbackY: rush.knockbackY,
        hitstunFrames: rush.hitstunFrames,
        primaryColor: rush.color,
        secondaryColor: rush.secondaryColor,
        vfxSrc: rush.vfxSrc,
        vfxHeight: Math.round((132 * rush.finalExplosionRadius) / 78),
        anchorGround: false,
        armorBreak: rush.armorBreak,
        onHitStatus: rush.onHitStatus,
        paletteFilter: paletteCanvasFilter(actor.palette),
      });
      this.vfx.spawnBurst(boomX, actor.y - 26, rush.color, rush.secondaryColor, this.lowFxMode ? 8 : 22);
      this.vfx.spawnDirectionalSparks(boomX, actor.y - 26, actor.facing, rush.color, '#FFFFFF', this.lowFxMode ? 5 : 14);
      this.vfx.spawnGroundDecal(boomX, 'scorch', Math.round(rush.finalExplosionRadius * 0.65), rush.color);
      this.triggerScreenShake(7, 3);
      actor.activeDashRush = null;
      actor.vx *= 0.28;
    }
  }

  private updateActorAnimationOnly(actor: FighterActor, dt: number): void {
    // Fora da luta (K.O., resultado) ninguém mais apaga o clarão: sem isto o derrotado fica branco
    if (actor.hitFlashFrames > 0) actor.hitFlashFrames -= 1;
    const sprites = spriteNormalizer.getCharacter(actor.characterId);
    if (!sprites) return;
    const sheet = sprites.sheets[actor.state];
    if (!sheet || sheet.frames.length === 0) return;
    if (actor.impactFrames && actor.impactFrames > 0) actor.impactFrames -= 1;

    actor.frameTimer += dt;
    const frameStep = 1 / Math.max(1, sheet.fps);
    while (actor.frameTimer >= frameStep) {
      actor.frameTimer -= frameStep;
      if (actor.frameIndex + 1 < sheet.frames.length) {
        actor.frameIndex += 1;
      } else if (sheet.loop) {
        actor.frameIndex = 0;
      }
    }
  }

  private updateActor(actor: FighterActor, dt: number, platforms: StagePlatform[]): void {
    const freeze = this.freezeOf.get(actor);
    if (freeze) {
      if (freeze.left > 0) {
        freeze.left -= 1;
        return;
      }
      freeze.gap -= 1;
      if (freeze.gap <= 0) this.freezeOf.delete(actor);
    }
    if (actor.trailHp > actor.hp) {
      actor.trailHp = Math.max(actor.hp, actor.trailHp - actor.maxHp * 0.45 * dt);
    } else {
      actor.trailHp = actor.hp;
    }

    if (actor.state !== 'death') {
      actor.energy = Math.min(actor.maxEnergy, actor.energy + 4.5 * dt);
    }

    const cast = this.pendingCast.get(actor);
    if (cast) cast.elapsed += dt;

    // Status Effects (burn DoT, slow, stun, superArmor, lifesteal)
    for (let i = actor.statuses.length - 1; i >= 0; i--) {
      const st = actor.statuses[i];
      st.remaining -= dt;
      if ((st.type === 'burn' || st.type === 'poison') && actor.state !== 'death') {
        st.tickTimer -= dt;
        if (st.tickTimer <= 0) {
          st.tickTimer = 0.6;
          const dotDmg = Math.max(6, Math.round(st.power));
          this.loseHp(actor, dotDmg);
          this.vfx.spawnDamageNumber(
            actor.x,
            actor.y - 52,
            `${st.type === 'poison' ? '☠' : '🔥'}${dotDmg}`,
            st.type === 'poison' ? '#3BFF6F' : '#FF6E0F'
          );
          if (!actor.isTrainingDummy && actor.hp <= 0) {
            this.handleActorDeath(actor, 0);
            break; // caiu, ou voltou pela relíquia com a lista de efeitos já limpa
          }
        }
      }
      if (st.remaining <= 0) {
        actor.statuses.splice(i, 1);
      }
    }

    if (actor.state === 'death' && actor.y >= 0) actor.vx *= 0.86;
    if (actor.impactFrames && actor.impactFrames > 0) actor.impactFrames -= 1;
    actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
    actor.throwEscapeTimer = Math.max(0, actor.throwEscapeTimer - dt);
    actor.dashCooldown = Math.max(0, actor.dashCooldown - dt);
    actor.blockCooldown = Math.max(0, actor.blockCooldown - dt);
    actor.throwCooldown = Math.max(0, actor.throwCooldown - dt);
    actor.airTechCooldown = Math.max(0, actor.airTechCooldown - dt);
    actor.dropThroughTimer = Math.max(0, actor.dropThroughTimer - dt);
    actor.comboResetTimer = Math.max(0, actor.comboResetTimer - dt);
    if (actor.hitstunChainResetTimer > 0) {
      actor.hitstunChainResetTimer -= dt;
      if (actor.hitstunChainResetTimer <= 0) actor.hitstunChainCount = 0;
    }
    for (let i = 0; i < 3; i++) {
      actor.specialCooldowns[i] = Math.max(0, actor.specialCooldowns[i] - dt);
    }

    if (actor.landLagFrames > 0) actor.landLagFrames -= 1;
    if (actor.y === 0 && actor.vy === 0) actor.airHits = 0;

    // Rastreia bloqueio contínuo (para IA punir com Agarrão) + regeneração da Barra de Guarda
    if (actor.isBlocking && actor.state !== 'death') {
      actor.consecutiveBlockTime += dt;
    } else {
      actor.consecutiveBlockTime = Math.max(0, actor.consecutiveBlockTime - dt * 2.2);
      if (actor.guardCrushFrames <= 0 && actor.guardGauge < actor.guardMax) {
        if (actor.guardRegenDelay > 0) {
          actor.guardRegenDelay = Math.max(0, actor.guardRegenDelay - dt);
        } else {
          actor.guardGauge = Math.min(actor.guardMax, actor.guardGauge + 18 * dt);
        }
      }
    }

    if (actor.hitFlashFrames > 0) actor.hitFlashFrames -= 1;
    if (actor.invulnFrames > 0) actor.invulnFrames -= 1;
    if (actor.superArmorFrames > 0) actor.superArmorFrames -= 1;
    if (actor.parryWindowFrames > 0) actor.parryWindowFrames -= 1;
    if (actor.airTechSpinFrames > 0) actor.airTechSpinFrames -= 1;
    if (actor.throwTechWindowFrames > 0) actor.throwTechWindowFrames -= 1;
    if (actor.throwWhiffFrames > 0) {
      actor.throwWhiffFrames -= 1;
      actor.vx *= 0.82;
      if (actor.throwWhiffFrames === 0 && actor.state === 'attack') {
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    }
    if (actor.throwStartupFrames > 0) {
      actor.throwStartupFrames -= 1;
      actor.stateTriggerFired = true; // Garante que o Agarrão não dispare hitbox melee comum
      if (actor.throwStartupFrames === 0 && actor.state !== 'death') {
        // Levou golpe ou o outro agarrou junto no mesmo quadro: este agarrão não sai mais
        const doing = actor.state;
        this.strike(2, () => actor.state === doing && this.resolveThrowAttempt(actor));
      }
    }
    if (actor.guardCrushFrames > 0) {
      actor.guardCrushFrames -= 1;
      if (actor.guardCrushFrames === 0) {
        // Regenera integralmente a barra de guarda ao sair do atordoamento de Guard Crush!
        actor.guardGauge = actor.guardMax;
        actor.guardRegenDelay = 0;
        if (actor.state === 'hit') {
          this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
        }
      }
    }
    if (actor.parryCounterFrames && actor.parryCounterFrames > 0) {
      actor.parryCounterFrames -= 1;
      if (actor.parryCounterFrames % 4 === 0) {
        this.pushAfterimage(actor, '#54FFE8');
      }
    }

    if (actor.hitstunFrames > 0) {
      actor.hitstunFrames -= 1;
      actor.vx *= actor.y < 0 && this.isHordeMob(actor) ? 0.975 : 0.85;
      if (actor.hitstunFrames === 0 && actor.guardCrushFrames <= 0 && actor.state === 'hit') {
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    }

    if (actor.state === 'dash') {
      actor.dashTimer -= dt;
      actor.afterimageCounter += 1;
      if (actor.afterimageCounter % 2 === 0) this.pushAfterimage(actor);
      if (actor.dashTimer <= 0) {
        actor.vx *= 0.35;
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    } else if (actor.state === 'run' || actor.state === 'walk') {
      if (actor.state === 'run') {
        actor.afterimageCounter += 1;
        if (actor.afterimageCounter % 6 === 0) this.pushAfterimage(actor);
      }
      if (actor.team === 'p1') {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = actor.state === 'run' ? 0.21 : 0.34;
          const isHeavy = CHARACTERS_DB[actor.characterId].sizeTier === 'boss';
          soundEngine.playFootstep(isHeavy, this.getSpatialPan(actor.x));
        }
      }
    } else if (actor.activeDashRush && actor.state !== 'death') {
      const rush = actor.activeDashRush;
      rush.remaining -= dt;
      actor.vx = actor.facing * rush.speed;
      actor.afterimageCounter += 1;
      if (actor.afterimageCounter % 2 === 0) {
        this.pushAfterimage(actor, rush.color);
      }
      if (Math.random() < 0.75) {
        this.vfx.spawnBurst(
          actor.x - actor.facing * 18,
          actor.y - 24,
          rush.color,
          rush.secondaryColor,
          2
        );
      }

      // Reduz cooldown por inimigo e aplica golpes de varredura durante o avanço na vassoura
      for (const [uid, cd] of rush.hitCooldowns.entries()) {
        const nextCd = cd - dt;
        if (nextCd <= 0) rush.hitCooldowns.delete(uid);
        else rush.hitCooldowns.set(uid, nextCd);
      }

      this.strike(1, () => this.stepDashRush(actor, rush));
    } else if (
      actor.state === 'attack' ||
      actor.state === 'heavy' ||
      actor.state.startsWith('special')
    ) {
      if (this.lunging.has(actor) && actor.state === 'attack') {
        // Mantém o avanço até o quadro do golpe e freia logo depois.
        if (actor.stateTriggerFired && actor.throwStartupFrames <= 0) {
          actor.vx *= 0.2;
          this.lunging.delete(actor);
        } else {
          actor.vx *= 0.97;
        }
      } else {
        actor.vx *= 0.88;
      }
      if (actor.state === 'heavy') {
        actor.afterimageCounter += 1;
        if (actor.afterimageCounter % 3 === 0) this.pushAfterimage(actor, '#FFB830');
      }
    }

    // Rastro dourado/âmbar durante carregamento ou janela ativa de Super Armor (Golpe Carregado)
    if (
      (actor.chargeTime >= CHARGE_START_SEC || actor.superArmorFrames > 0) &&
      actor.state !== 'death'
    ) {
      actor.afterimageCounter += 1;
      const armorPulse = actor.chargeTime >= CHARGE_MAX_SEC || actor.superArmorFrames > 0;
      if (actor.afterimageCounter % (armorPulse ? 3 : 5) === 0) {
        this.pushAfterimage(actor, armorPulse ? '#FFD966' : '#FFB830');
      }
    }

    const sprites = spriteNormalizer.getCharacter(actor.characterId);
    const sheet = sprites?.sheets[actor.state];
    const clip = actor.swing?.hit.clip;
    const totalFrames = clip?.frames.length ?? sheet?.frames.length ?? 4;
    const fps = (sheet?.fps ?? CHARACTERS_DB[actor.characterId].sheets[actor.state].fps) * (clip?.speed ?? 1);
    const loop = sheet?.loop ?? CHARACTERS_DB[actor.characterId].sheets[actor.state].loop;
    const triggerFrame =
      clip?.hit ??
      sheet?.triggerFrame ??
      CHARACTERS_DB[actor.characterId].sheets[actor.state].triggerFrame ??
      2;

    // AVISO DO GOLPE: inimigo segura o quadro de preparação para dar tempo de Parry / Dash / Agarrão
    const telegraph =
      actor.team === 'p2' && this.isWaveMode()
        ? CHARACTERS_DB[actor.characterId].sheets[actor.state].telegraph
        : undefined;
    if (
      telegraph &&
      actor.frameIndex === telegraph.frameIndex &&
      actor.telegraphHeld < telegraph.holdMs / 1000
    ) {
      actor.telegraphHeld += dt;
      actor.frameTimer = 0;
      actor.vx *= 0.8;
    } else if ((!actor.diving && !actor.strongWait) || actor.frameIndex < triggerFrame) {
      actor.frameTimer += dt;
    }
    const stepSec = 1 / Math.max(1, fps);
    while (actor.frameTimer >= stepSec) {
      actor.frameTimer -= stepSec;
      if (actor.state === 'block' && actor.isBlocking) {
        if (actor.frameIndex >= 2) {
          actor.frameIndex = Math.min(totalFrames - 1, actor.frameIndex + 1);
        } else {
          actor.frameIndex = Math.min(1, totalFrames - 1);
        }
      } else if (actor.frameIndex + 1 < totalFrames) {
        actor.frameIndex += 1;
      } else if (loop) {
        actor.frameIndex = 0;
      } else if (actor.state === 'death') {
        actor.deathHoldTimer -= stepSec;
      } else if (actor.state !== 'jump' && actor.state !== 'hit' && actor.state !== 'block') {
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    }

    // O corte continua valendo enquanto aparece, uma vez por inimigo
    if (actor.swing?.live) {
      const { swing } = actor;
      if (actor.frameIndex > (clip?.until ?? 0)) swing.live = false;
      else this.strike(1, () => swing.sweep?.());
    }

    // Botão do especial ainda apertado: segura o golpe por um instante até saber se ele vira forte
    if (!actor.stateTriggerFired && !actor.strongWait && actor.frameIndex >= triggerFrame) {
      if (actor.state === 'attack' || actor.state === 'heavy') {
        actor.stateTriggerFired = true;
        // Guarda o golpe: numa troca no mesmo quadro, quem apanha primeiro ainda acerta o seu
        const { swing } = actor;
        if (swing) this.strike(1, () => this.executeMeleeAttack(actor, swing));
      } else if (
        actor.state === 'special1' ||
        actor.state === 'special2' ||
        actor.state === 'special3'
      ) {
        actor.stateTriggerFired = true;
        const idx = actor.state === 'special1' ? 0 : actor.state === 'special2' ? 1 : 2;
        const move = this.moveOf(actor, idx);
        // O rival da CPU gasta a barra só pela recarga menor: não bate mais forte nem quebra a defesa
        const isStrong = this.activeOverdriveCast.has(actor.uid) && !this.isCpu(actor);
        this.activeOverdriveCast.delete(actor.uid);
        const dmgMult =
          (actor.team === 'p1' ? this.p1DamageBonus : this.isCpu(actor) ? this.waveDamage(actor) : 1) *
          (isStrong ? ENERGY.strongDamage : 1);
        this.strike(0, () =>
          this.executeSkillModules(actor, isStrong ? breaksGuard(move) : move, Math.round(move.damage * dmgMult), isStrong)
        );
        this.triggerScreenShake(idx === 2 ? 10 : 6, idx === 2 ? 4 : 2);
      }
    }

    if (actor.diving) this.stepDive(actor, dt);

    const prevY = actor.y;
    // Quem joga já anda mais devagar pelo comando; a CPU perde o passo aqui
    const pace = (actor.state === 'walk' || actor.state === 'run') && !this.isPlayed(actor) ? this.getSlowMultiplier(actor) : 1;
    actor.x += actor.vx * pace * dt;

    // Física vertical com suporte a Plataformas Elevadas One-Way (STAGE_HAZARDS!)
    const standingOnPlatform =
      actor.dropThroughTimer <= 0 &&
      platforms.some(
        (pl) => Math.abs(actor.y - pl.y) <= 2 && Math.abs(actor.x - pl.x) <= pl.width * 0.5 + 14
      );

    if (CHARACTERS_DB[actor.characterId].isFlying) {
      this.updateFlight(actor, dt);
    } else if (actor.y < 0 || actor.vy < 0 || (!standingOnPlatform && actor.y < 0)) {
      if (!standingOnPlatform || actor.vy < 0) {
        actor.vy += GRAVITY * dt;
        actor.y += actor.vy * dt;
      }
      // Pouso One-Way: atravessável ao subir (vy < 0), pousa somente na descida (vy >= 0 e prevY <= pl.y + 10)
      if (actor.vy >= 0 && actor.dropThroughTimer <= 0) {
        for (const pl of platforms) {
          if (
            prevY <= pl.y + 10 &&
            actor.y >= pl.y &&
            Math.abs(actor.x - pl.x) <= pl.width * 0.5 + 14
          ) {
            actor.y = pl.y;
            actor.vy = 0;
            actor.airTechReady = false;
            if (prevY < pl.y - 6 && !this.lowFxMode) {
              this.vfx.spawnDust(actor.x, pl.y, actor.facing, 'land');
            }
            if (actor.state === 'jump') this.setActorState(actor, 'idle');
            break;
          }
        }
      }
      if (actor.y >= 0) {
        actor.y = 0;
        actor.vy = 0;
        actor.airTechReady = false;
        if (actor.diving) this.landDive(actor);
        if (prevY < -6) {
          const isHeavy = CHARACTERS_DB[actor.characterId].sizeTier === 'boss';
          soundEngine.playLand(isHeavy, this.getSpatialPan(actor.x));
          if (!this.lowFxMode) {
            this.vfx.spawnDust(actor.x, 0, actor.facing, 'land');
            this.vfx.spawnBurst(Math.round(actor.x), -2, '#A89BC4', '#E6DCF8', isHeavy ? 7 : 4);
          }
        }
        if (actor.state === 'jump') this.setActorState(actor, 'idle');
      }
    }
    actor.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, actor.x));
  }

  /** Voo: paira acima do soco, mergulha durante o golpe e fica baixo (punível) ao recuperar ou apanhar. */
  private updateFlight(actor: FighterActor, dt: number): void {
    actor.vy = 0;
    actor.airTechReady = false;
    if (actor.state === 'death') {
      actor.vx *= 0.92;
      return;
    }
    let targetY = FLY_HEIGHT + Math.sin(this.matchSeconds * 3.4 + actor.x * 0.01) * 5;
    let rate = 3.2;
    if (actor.state === 'attack' && actor.frameIndex >= 3) {
      if (actor.frameIndex <= 4) {
        actor.vx = actor.facing * 330;
        rate = 16;
      } else {
        actor.vx *= 0.86;
      }
      if (actor.frameIndex <= 6) targetY = -12;
    } else if (actor.state === 'hit') {
      targetY = -30;
      rate = 5;
    }
    actor.y = Math.min(0, actor.y + (targetY - actor.y) * Math.min(1, rate * dt));
  }

  private executeMeleeAttack(
    attacker: FighterActor,
    swing: AttackSwing = newSwing(attackStyleOf(attacker.characterId).steps[attacker.comboStep])
  ): void {
    const spec = CHARACTERS_DB[attacker.characterId];
    const { hit, seen } = swing;
    const chargeLvl = attacker.chargeReleaseLevel;
    attacker.chargeReleaseLevel = 0;
    const launcher = attacker.launching && chargeLvl === 0;
    attacker.launching = false;
    const inAir = !spec.isFlying && chargeLvl === 0 && (launcher || attacker.y < -8);

    const isFinisher = chargeLvl > 0 || attacker.comboStep === 2;
    const dmgBonus =
      attacker.team === 'p1'
        ? this.p1DamageBonus
        : this.isWaveMode()
          ? this.waveDamage(attacker)
          : this.isCpuRival(attacker)
            ? HIT_WEIGHT[this.config.difficulty].duelDamage
            : 1.0;
    const { repeatScale } = HIT_WEIGHT[this.config.difficulty];
    const repeats = attacker.team === 'p1' ? Math.floor((attacker.repeatedAttacks - 1) / 3) : 0;
    const evo = attacker.attackEvo ?? BASE_ATTACK;
    const rawDamage = Math.round(spec.attackDamage * hit.damage * dmgBonus * (isFinisher ? evo.finisherDamage : 1));
    const reach = spec.attackRange + hit.reach;

    // Golpes corpo-a-corpo também quebram cristais da arena!
    if (attacker.team === 'p1' || this.isHumanDuel()) {
      this.vfx.damageCrystalsAt(attacker.x, reach, attacker.facing, rawDamage, (c) =>
        this.handleCrystalBreak(c, attacker.team)
      );
    }

    if (hit.trail) {
      this.vfx.spawnTrail(
        attacker,
        hit.trail,
        reach,
        hit.behind,
        tintForPalette(spec.primaryColor, attacker.palette),
        spec.secondaryColor,
        chargeLvl > 0 ? 3 : isFinisher ? 2 : hit === attackStyleOf(attacker.characterId).steps[1] ? 1 : 0
      );
    }

    let lifted = false;
    swing.sweep = () => {
      const targets = attacker.team === 'p1' ? this.enemies : [this.p1, ...this.allies];
      let airHit = false;
      for (const target of targets) {
        if (target.state === 'death' || seen.has(target.uid)) continue;
        const dx = (target.x - attacker.x) * attacker.facing;
        const edge = dx - hurtBonus(target);
        if (dx < -hit.behind || edge > reach || Math.abs(target.y - attacker.y) > 58) continue;
        seen.add(target.uid);
        // Esquivou: este golpe já passou por ele
        if (target.invulnFrames > 0) continue;
        const tired = repeats > 0 && this.isCpuRival(target);
        if (tired && isFinisher) {
          this.vfx.spawnDamageNumber(attacker.x, attacker.y - 92, t('VARIE O GOLPE'), '#CFC6E6');
        }
        const onTip = hit.tip !== undefined && edge > reach - hit.tip.size;
        const damage = onTip ? Math.round(rawDamage * hit.tip!.damage) : rawDamage;
        // Só quem varre as costas empurra para trás
        const out: 1 | -1 = dx < 0 && hit.behind > 16 ? (-attacker.facing as 1 | -1) : attacker.facing;
        this.applyDamageImpact(
          attacker,
          target,
          tired ? Math.round(damage * repeatScale[Math.min(repeats, repeatScale.length - 1)]) : damage,
          spec.attackKnockback * hit.knockback * out,
          hit.lift,
          hit.hitstun,
          chargeLvl === 2 ? 'special2' : 'attack',
          chargeLvl > 0 ? '#FFD966' : spec.primaryColor,
          isFinisher,
          chargeLvl > 0,
          chargeLvl > 0 ? evo.chargedStatus : undefined
        );
        if (onTip) {
          this.vfx.spawnDirectionalSparks(target.x - out * 14, target.y - 34, out, spec.secondaryColor, '#FFFFFF', this.lowFxMode ? 3 : 7);
        }
        const free = target.state === 'hit' && target.invulnFrames <= 0;
        if (inAir) {
          this.airImpact(target, out, launcher, isFinisher);
          if (target.hitstunFrames > 0 || target.hp <= 0) airHit = true;
        } else if (hit.shove && free && (hit.shove > 0 || Math.abs(dx) > 30)) {
          target.vx = out * hit.shove;
        }
        if (chargeLvl > 0 && evo.chargedHeal > 0) {
          const heal = Math.min(attacker.maxHp - attacker.hp, Math.round(rawDamage * evo.chargedHeal));
          if (heal > 0) {
            attacker.hp += heal;
            attacker.trailHp = Math.max(attacker.trailHp, attacker.hp);
            this.vfx.spawnDamageNumber(attacker.x, attacker.y - 66, `+${heal}`, '#FF4E78');
          }
        }
      }
      // Quem acerta no ar fica no ar, um número limitado de vezes por pulo
      if (airHit && !lifted && attacker.airHits < AIR.maxHits && attacker.state !== 'hit' && attacker.state !== 'death') {
        lifted = true;
        attacker.airHits += 1;
        attacker.vy = launcher ? AIR.launchSelfVy : Math.min(attacker.vy, AIR.hoverVy);
        if (launcher) {
          this.vfx.spawnDirectionalSparks(attacker.x + attacker.facing * 24, attacker.y - 20, attacker.facing, spec.primaryColor, spec.secondaryColor, this.lowFxMode ? 4 : 10);
        }
      }
    };
    swing.sweep();
    swing.live = hit.clip !== undefined;

    if (hit.recoil && attacker.y === 0 && attacker.state === 'attack') {
      attacker.vx = -attacker.facing * hit.recoil;
      this.lunging.delete(attacker);
    }

    if (isFinisher) {
      const shock = this.blessing(attacker, 'ground_shock');
      if (shock > 0) {
        this.blessingBurst(attacker, attacker.x + attacker.facing * 34, 84, shock * this.p1DamageBonus, getBlessing('ground_shock').accent);
      }
      const wave = this.blessing(attacker, 'cutting_wave');
      if (wave > 0) this.vfx.spawnBlessingWave(attacker, wave * this.p1DamageBonus, getBlessing('cutting_wave').accent);
    }
  }

  /** Dano extra das bênçãos conforme o estado de quem apanha. */
  private blessedDamage(attacker: FighterActor | null, target: FighterActor, damage: number): number {
    let mult = 1;
    if (target.y < -10) mult += this.blessing(attacker, 'sky_hunter');
    if (target.hp < target.maxHp / 3) mult += this.blessing(attacker, 'mercy');
    if (['burn', 'poison', 'slow'].some((s) => this.hasStatus(target, s as StatusEffectType))) {
      mult += this.blessing(attacker, 'catalyst');
    }
    return Math.round(damage * mult);
  }

  private applyDamageImpact(
    attacker: FighterActor | null,
    target: FighterActor,
    rawDamage: number,
    rawKbX: number,
    rawKbY: number,
    rawHitstunFrames: number,
    moveClass: 'attack' | 'special1' | 'special2' | 'special3',
    accentColor: string,
    isFinisher: boolean,
    armorBreak = false,
    onHitStatus?: { effect: StatusEffectType; duration: number; power?: number },
    /** Poça no chão: fere, mas ninguém bateu. Não dá parry nem conta para o rival se soltar. */
    fromGround = false
  ): void {
    if (target.state === 'death' || target.invulnFrames > 0) return;

    // 1. PARRY PERFEITO! (Janela de 10 frames de Defesa Ativa — ZERO dreno e restaura +15 de guarda!)
    if (target.parryWindowFrames > 0 && !fromGround) {
      target.parryWindowFrames = 0;
      target.parryCounterFrames = 20;
      target.invulnFrames = 14;
      target.energy = Math.min(target.maxEnergy, target.energy + 26);
      target.guardGauge = Math.min(target.guardMax, target.guardGauge + 15);
      target.guardRegenDelay = 0;
      this.setActorState(target, 'block', true);
      target.frameIndex = Math.min(
        2,
        Math.max(0, (spriteNormalizer.getCharacter(target.characterId)?.sheets.block.frames.length ?? 1) - 1)
      );
      this.pushAfterimage(target, '#54FFE8');
      this.hitstopFrames = Math.max(this.hitstopFrames, 5);
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.14);
      this.vfx.spawnHitspark(target.x, target.y - 34, target.facing, '#54FFE8', '#FFD966', true, 'parry');
      this.vfx.spawnDirectionalSparks(target.x, target.y - 34, target.facing, '#54FFE8', '#FFFFFF', 10);
      this.vfx.spawnBurst(target.x, target.y - 34, '#54FFE8', '#FFFFFF', 14);
      this.vfx.spawnDamageNumber(target.x, target.y - 72, 'PARRY! +15', '#54FFE8');
      soundEngine.playParry(this.getSpatialPan(target.x));
      this.rumble('parry', target);
      if (this.isMine(target)) {
        saveManager.recordParry();
        this.config.onCombatMilestone?.('parry');
      }
      if (attacker && attacker.state !== 'death') {
        this.applyStatus(attacker, 'stun', 0.65);
        this.vfx.spawnDamageNumber(attacker.x, attacker.y - 64, t('ABERTO!'), '#FFD966');
      }
      this.riposte(target);
      return;
    }

    const attackerId: CharacterId = attacker ? attacker.characterId : 'soul_reaper';
    const resolved = FightBalancer.resolveImpact({
      mode: this.isWaveMode() ? 'horde' : 'fight',
      attackerId,
      target,
      rawDamage: this.blessedDamage(attacker, target, rawDamage),
      rawKnockbackX: rawKbX,
      rawKnockbackY: rawKbY,
      rawHitstunFrames,
      moveClass,
      fromGround,
    });

    let guardShattered = false;

    // Escudeiro só defende de frente: golpe pelas costas entra limpo
    if (
      target.isBlocking &&
      attacker &&
      CHARACTERS_DB[target.characterId].aiGuard &&
      (attacker.x - target.x) * target.facing < 0
    ) {
      target.isBlocking = false;
      this.vfx.spawnDamageNumber(target.x, target.y - 72, t('PELAS COSTAS!'), '#FFD966');
    }

    // 2. BLOQUEIO COMUM + BARRA DE GUARDA & GUARD CRUSH (45 frames de atordoamento ao zerar!)
    if (target.isBlocking && !armorBreak) {
      const chip = Math.max(4, Math.round(resolved.damage * 0.25));
      const guardDrain = Math.max(8, Math.round(resolved.damage * 0.24));
      target.guardGauge = Math.max(0, target.guardGauge - guardDrain);
      target.guardRegenDelay = 1.65;

      if (target.guardGauge <= 0) {
        // GUARD CRUSH! Quebra total com estilhaço visual, 45 frames de atordoamento e recarga após recuperação!
        target.isBlocking = false;
        target.consecutiveBlockTime = 0;
        target.guardCrushFrames = GUARD_CRUSH_STUN_FRAMES;
        target.hitstunFrames = GUARD_CRUSH_STUN_FRAMES;
        target.hitFlashFrames = 2;
        target.vx = resolved.knockbackX * 0.52;
        if (CHARACTERS_DB[target.characterId].aiGuard) {
          // Quadros 2-3 da ficha `block` = guarda quebrada
          this.setActorState(target, 'block', true);
          target.frameIndex = 2;
        } else {
          this.setActorState(target, 'hit', true);
        }
        this.hitstopFrames = Math.max(this.hitstopFrames, 6);
        this.triggerScreenShake(8, 4);
        const crashDir: 1 | -1 = attacker ? attacker.facing : 1;
        this.vfx.spawnHitspark(
          target.x,
          target.y - 34,
          crashDir,
          '#FF3864',
          '#7CF9FF',
          true,
          'guard_crush'
        );
        this.vfx.spawnDirectionalSparks(target.x, target.y - 34, crashDir, '#7CF9FF', '#FF3864', 16);
        this.vfx.spawnBurst(target.x, target.y - 34, '#FF3864', '#FFFFFF', 16);
        this.vfx.spawnGroundDecal(target.x, 'crack', 24, '#FF3864');
        this.vfx.spawnDamageNumber(target.x, target.y - 76, 'GUARD CRUSH!', '#FF3864');
        soundEngine.playGuardCrush(this.getSpatialPan(target.x));
        this.rumble('guardBreak', attacker, target);
        if (this.isMine(attacker)) {
          saveManager.recordGuardCrush();
        }
        return;
      }

      this.loseHp(target, chip);
      target.vx = resolved.knockbackX * 0.28;
      this.hitPause(2, attacker, target);
      this.vfx.spawnBurst(target.x, target.y - 32, '#8CE7FF', '#FFFFFF', 6);
      this.vfx.spawnDamageNumber(target.x, target.y - 62, t`DEF -${chip}`, '#8CE7FF');
      soundEngine.playBlock(this.getSpatialPan(target.x));
      if (target.hp <= 0 && !target.isTrainingDummy) {
        this.handleActorDeath(target, resolved.knockbackX * 0.5);
      }
      return;
    } else if (target.isBlocking && armorBreak) {
      target.isBlocking = false;
      if (CHARACTERS_DB[target.characterId].aiGuard) {
        // GOLPE PESADO estilhaça a guarda do inimigo blindado: atordoa e o próprio golpe entra mais forte
        guardShattered = true;
        resolved.damage = Math.round(resolved.damage * 1.35);
      }
      target.guardGauge = guardShattered ? 0 : Math.max(0, target.guardGauge - 32);
      target.guardRegenDelay = 1.65;
      this.vfx.spawnDirectionalSparks(target.x, target.y - 34, attacker ? attacker.facing : 1, '#FF3864', '#FFD966', 10);
      this.vfx.spawnDamageNumber(target.x, target.y - 72, t('QUEBRA!'), '#FF3864');
      this.rumble('guardBreak', attacker, target);
    }

    this.loseHp(target, resolved.damage);
    if (target.isTrainingDummy) {
      target.dummyRegenTimer = 2.2;
      this.trainingLastHit = resolved.damage;
      this.trainingComboDamage += resolved.damage;
      this.trainingTotalDamage += resolved.damage;
    }

    target.hitFlashFrames = 2;
    if (!fromGround) {
      target.hitstunChainCount += 1;
      target.hitstunChainResetTimer = 1.15;
    }
    target.energy = Math.min(target.maxEnergy, target.energy + 8);

    if (onHitStatus && target.hp > 0) {
      this.applyStatus(target, onHitStatus.effect, onHitStatus.duration, onHitStatus.power ?? 1);
    }

    if (attacker && moveClass === 'attack' && target.hp > 0) {
      const venom = this.blessing(attacker, 'venom');
      if (venom > 0) this.applyStatus(target, 'poison', 3, venom * this.p1DamageBonus);
      const chill = isFinisher ? this.blessing(attacker, 'chill') : 0;
      if (chill > 0) this.applyStatus(target, 'slow', 2.5, chill);
    }
    const thirst = moveClass === 'attack' ? this.blessing(attacker, 'thirst') : 0;
    if (attacker && thirst > 0 && attacker.state !== 'death') {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.max(1, Math.round(resolved.damage * thirst)));
      attacker.trailHp = Math.max(attacker.trailHp, attacker.hp);
    }

    // Lifesteal buff no atacante
    if (attacker && attacker.state !== 'death' && this.hasStatus(attacker, 'lifesteal')) {
      const ls = attacker.statuses.find((s) => s.type === 'lifesteal');
      const heal = Math.max(6, Math.round(resolved.damage * (ls?.power ?? 0.22)));
      if (this.isHumanDuel()) this.heals.push({ actor: attacker, heal });
      else this.healActor(attacker, heal);
    }

    const broke =
      !fromGround &&
      target.hp > 0 &&
      this.isCpuRival(target) &&
      target.guardCrushFrames <= 0 &&
      target.hitstunChainCount >= HIT_WEIGHT[this.config.difficulty].breakAfter;
    if (broke) {
      this.breakFree(target, moveClass === 'attack' ? attacker : null);
    } else if (resolved.triggeredBurstEscape && !target.isTrainingDummy) {
      target.invulnFrames = FIGHT_BALANCE_RULES.burstEscapeInvulnFrames;
      target.hitstunChainCount = 0;
      this.vfx.spawnDamageNumber(target.x, target.y - 68, 'BREAK!', '#00FFE5');
    }

    let currentCombo = 1;
    if (attacker) {
      attacker.energy = Math.min(
        attacker.maxEnergy,
        attacker.energy + (moveClass === 'attack' ? (isFinisher ? 18 : 13) : 14)
      );
      if (attacker.team === 'p1' && !this.isMine(attacker)) {
        this.p1Score += resolved.damage;
      } else if (attacker.team === 'p1') {
        this.p1Combo += 1;
        this.p1MaxCombo = Math.max(this.p1MaxCombo, this.p1Combo);
        this.p1ComboTimer = 2.3;
        this.p1Score += resolved.damage * (1 + Math.floor(this.p1Combo / 4));
        currentCombo = this.p1Combo;
        saveManager.recordCombo(this.p1.characterId, this.p1MaxCombo);
        if (this.p1Combo >= 3) {
          this.config.onCombatMilestone?.('combo_dash');
        }
      } else {
        this.p2Combo += 1;
        this.p2ComboTimer = 2.0;
        currentCombo = this.p2Combo;
      }
    }

    const isHeavy = isFinisher || moveClass !== 'attack';
    const isUltimate = moveClass === 'special3';
    const fromSummon = attacker?.summonLife !== undefined;
    // Fogo e poças no chão ferem aos poucos: não param a tela
    if (!fromSummon && rawHitstunFrames > 0) {
      const asRival = target.team === 'p2' || this.isHumanDuel();
      let stop = isUltimate ? 9 : isFinisher ? 7 : moveClass !== 'attack' ? 5 : asRival ? 4 : 3;
      // Inimigos pesados congelam um pouco mais
      if (asRival) {
        stop = Math.max(stop, Math.round((CHARACTERS_DB[target.characterId].hitstopMs ?? 0) * 0.06));
      }
      if (moveClass !== 'attack' && this.hitstopGapFrames > 0) stop = Math.min(stop, 2);
      this.applyHitstop(stop, attacker, target);
      this.triggerScreenShake(
        isUltimate ? 12 : isHeavy ? 8 : 5,
        isUltimate ? 6 : isHeavy ? 4 : 2
      );
      if (isFinisher && attacker === this.p1) this.zoomPunch = Math.max(this.zoomPunch, 0.022);
    }
    target.impactFrames = isHeavy ? 10 : 7;

    // A faísca sai onde o golpe encosta: na borda do corpo atingido, do lado de quem bateu
    const contactX = attacker
      ? Math.round(
          target.x +
            Math.sign(attacker.x - target.x) * Math.min(20, Math.abs(attacker.x - target.x) * 0.5)
        )
      : target.x;
    const contactY = Math.round(target.y - 30);
    const dir: 1 | -1 = attacker ? attacker.facing : 1;
    this.vfx.spawnHitspark(
      contactX,
      contactY,
      dir,
      accentColor,
      CHARACTERS_DB[attackerId].secondaryColor,
      isHeavy,
      isHeavy ? 'heavy' : 'light'
    );
    this.vfx.spawnDirectionalSparks(
      contactX,
      contactY,
      dir,
      accentColor,
      CHARACTERS_DB[attackerId].secondaryColor,
      this.lowFxMode ? 3 : isUltimate ? 14 : isHeavy ? 9 : 4
    );

    if (isHeavy || isUltimate) {
      this.vfx.spawnGroundDecal(
        target.x,
        isUltimate ? 'scorch' : 'crack',
        isUltimate ? 30 : 18,
        accentColor
      );
      this.rumble('heavy', attacker, target);
    }

    this.vfx.spawnBurst(
      Math.round(target.x),
      contactY,
      accentColor,
      '#FFFFFF',
      this.lowFxMode ? 4 : isUltimate ? 14 : isHeavy ? 9 : 5
    );
    this.vfx.spawnDamageNumber(
      target.x,
      target.y - 56,
      isFinisher ? `${resolved.damage}!` : `${resolved.damage}`,
      isFinisher ? '#FFD966' : moveClass === 'attack' ? '#FFFFFF' : '#FFE082'
    );

    soundEngine.playHit(
      attackerId === 'curupira' || attackerId === 'cuca' ? 'lava' : 'neon',
      isHeavy,
      currentCombo,
      isFinisher || isUltimate,
      this.getSpatialPan(target.x)
    );

    if (target.hp <= 0 && !target.isTrainingDummy) {
      this.handleActorDeath(target, resolved.knockbackX * 0.78);
    } else if (broke) {
      // já se soltou em breakFree
    } else if (target.superArmorFrames > 0 || this.hasStatus(target, 'superArmor')) {
      this.vfx.spawnDamageNumber(target.x, target.y - 72, t('ARMADURA!'), '#FFD966');
    } else if (resolved.hitstunFrames > 0) {
      target.chargeTime = 0;
      target.chargeMaxNotified = false;
      const mob = this.isHordeMob(target);
      const launch = mob && isFinisher;
      const kbY = launch ? Math.min(resolved.knockbackY, -205) : resolved.knockbackY;
      target.vx = resolved.knockbackX * (launch ? 1.8 : 1);
      if (kbY < 0) {
        target.vy = kbY;
        if (!mob && (kbY <= -55 || target.y < -6)) {
          target.airTechReady = true;
        }
      }
      if (mob) target.airTechReady = false;
      // Só o finalizador prende o inimigo; nos golpes leves ele pode reagir.
      target.hitstunFrames = launch ? Math.max(resolved.hitstunFrames, 34) : resolved.hitstunFrames;
      if (guardShattered) {
        target.guardCrushFrames = GUARD_CRUSH_STUN_FRAMES;
        target.hitstunFrames = GUARD_CRUSH_STUN_FRAMES;
        this.setActorState(target, 'block', true);
        target.frameIndex = 2;
        soundEngine.playGuardCrush(this.getSpatialPan(target.x));
        if (this.isMine(attacker)) saveManager.recordGuardCrush();
      } else {
        this.setActorState(target, 'hit', true);
      }
    }
  }

  private handleActorDeath(target: FighterActor, kbX: number, swept = false): void {
    // 3ª relíquia: uma volta por fase
    if (target === this.p1 && this.relics >= 3 && !this.reviveUsed) {
      this.reviveUsed = true;
      target.hp = Math.round(target.maxHp * HORDE_RELICS.reviveHp);
      target.trailHp = target.hp;
      target.hitstunFrames = 0;
      target.guardCrushFrames = 0;
      target.isBlocking = false;
      target.statuses = target.statuses.filter((s) => s.type === 'superArmor' || s.type === 'lifesteal');
      target.vx = 0;
      target.invulnFrames = Math.round(HORDE_RELICS.reviveInvulnSec * 60);
      this.setActorState(target, 'idle', true);
      this.vfx.spawnBurst(target.x, target.y - 34, '#54E6FF', '#FFFFFF', 26);
      this.vfx.spawnDamageNumber(target.x, target.y - 84, t('CHAMA DO CEIFADOR'), '#54E6FF');
      this.triggerScreenShake(10, 4);
      soundEngine.playBossPhase();
      return;
    }
    target.chargeTime = 0;
    target.chargeMaxNotified = false;
    target.isBlocking = false;
    target.guardCrushFrames = 0;
    this.setActorState(target, 'death', true);
    target.vx = kbX;
    target.vy = -135;
    target.deathHoldTimer = 0.72;
    if (this.isHordeMob(target)) {
      const away = Math.sign(kbX) || -target.facing;
      target.vx = away * Math.max(210, Math.abs(kbX) * 2);
      target.vy = -230;
      target.deathHoldTimer = 0.55;
      this.applyHitstop(6, target);
      this.triggerScreenShake(7, 3);
    }

    const isDramaticKo =
      this.isDuelMode() || target.isBoss || target.team === 'p1';
    if (isDramaticKo) {
      this.slowMoTimer = 0.44;
      this.hitstopFrames = Math.max(this.hitstopFrames, 6);
      this.zoomPunch = 0.055;
      this.koFlashFrames = 2;
      this.triggerScreenShake(10, 5);
      this.vfx.spawnGroundDecal(target.x, 'crack', 34, '#FF3864');
      soundEngine.playKo(target.team === 'p2');
      this.rumble('ko', this.p1, ...this.squad.map((s) => s.actor));
    }

    if (this.isWaveMode() && target.team === 'p2') {
      this.stageManager.kills += 1;
      this.hordeKillXp += target.isBoss
        ? HORDE_LEVELS.xpBoss
        : (HORDE_LEVELS.xpPerKill[target.characterId] ?? HORDE_LEVELS.xpDefaultKill) / this.team().mobs;
      this.p1Score += target.isBoss ? 2500 : 350;
      const blast = swept ? 0 : this.blessing(this.p1, 'last_blast');
      if (blast > 0) {
        this.blessingBurst(this.p1, target.x, 78, blast * this.p1DamageBonus, getBlessing('last_blast').accent);
      }
      const roll = this.dice.combat();
      if (target.isBoss) {
        this.vfx.spawnLootDrop(target.x - 16, 'health_heart');
        this.vfx.spawnLootDrop(target.x, 'star');
        this.vfx.spawnLootDrop(target.x + 16, 'energy_orb');
      } else if (this.livingHeroes().some((h) => h.hp < h.maxHp * 0.85) && roll < 0.32) {
        this.vfx.spawnLootDrop(target.x, 'health_heart');
      } else if (roll < 0.56) {
        this.vfx.spawnLootDrop(target.x, 'energy_orb');
      } else if (roll < 0.68) {
        this.vfx.spawnLootDrop(target.x, 'star');
      } else if (roll < 0.78) {
        this.vfx.spawnLootDrop(target.x, 'rage');
      } else if (roll < 0.86) {
        this.vfx.spawnLootDrop(target.x, 'shield');
      }
      // Sem o chefe, a horda que ele chamou cai junto
      if (target.isBoss && this.config.mode === 'horde') {
        this.stageManager.clearQueue();
        for (const mob of this.enemies) {
          if (mob.state === 'death') continue;
          mob.hp = 0;
          this.handleActorDeath(mob, 0, true);
        }
      }
    }
  }

  private triggerScreenShake(frames: number, intensityPx: number): void {
    if (!this.screenShakeEnabled) return;
    if (this.shakeFrames <= 0) {
      this.shakeIntensity = 0;
      this.shakeTotalFrames = 0;
    }
    this.shakeFrames = Math.max(this.shakeFrames, frames);
    this.shakeTotalFrames = Math.max(this.shakeTotalFrames, frames);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensityPx);
  }

  /** Congela o jogo no impacto. Golpes repetidos (feixes, áreas) não podem travar a partida. */
  private applyHitstop(frames: number, ...actors: Array<FighterActor | null>): void {
    this.hitPause(frames, ...actors);
    this.hitstopGapFrames = 14;
  }

  /**
   * Em equipe, só para quem bateu e quem apanhou: com 4 lutadores, congelar tudo a cada soco deixava
   * a partida 30% do tempo parada. Depois de parar, cada um tem uma folga antes de parar de novo.
   */
  private hitPause(frames: number, ...actors: Array<FighterActor | null>): void {
    if (this.squad.length === 0) {
      this.hitstopFrames = Math.max(this.hitstopFrames, frames);
      return;
    }
    for (const actor of actors) {
      if (actor && !this.freezeOf.has(actor)) this.freezeOf.set(actor, { left: frames, gap: 10 });
    }
  }

  /** Inimigo comum da Horda: é arremessado no finalizador. */
  private isHordeMob(actor: FighterActor): boolean {
    return (
      this.isWaveMode() &&
      actor.team === 'p2' &&
      !actor.isBoss &&
      actor.characterId !== 'bruto' &&
      actor.characterId !== 'guarda_lamina'
    );
  }

  /** Quadro da folha a desenhar: o ataque comum escolhe a ordem dos quadros. */
  private shownFrame(actor: FighterActor): number {
    return actor.swing?.hit.clip?.frames[actor.frameIndex] ?? actor.frameIndex;
  }

  private pushAfterimage(actor: FighterActor, colorOverride?: string): void {
    const spec = CHARACTERS_DB[actor.characterId];
    const palSpec = getPaletteSpec(actor.palette);
    this.afterimages.push({
      characterId: actor.characterId,
      palette: actor.palette,
      state: actor.state,
      frameIndex: this.shownFrame(actor),
      x: Math.round(actor.x),
      y: Math.round(actor.y),
      facing: actor.facing,
      alpha: 0.72,
      color: colorOverride ?? palSpec.afterimageOverride ?? spec.afterimageColor,
    });
    if (this.afterimages.length > (this.lowFxMode ? 12 : 26)) this.afterimages.shift();
  }

  private decayAfterimages(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 4.8;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }
  }

  private updateHordeSpawns(dt: number): void {
    const alive = this.enemies.filter((e) => e.state !== 'death').length;
    const nextSpawn = this.stageManager.tickSpawn(dt, alive);
    if (nextSpawn) {
      const spawnX = nextSpawn.side === 'right' ? ARENA_HALF_WIDTH - 24 : -(ARENA_HALF_WIDTH - 24);
      const facing: 1 | -1 = nextSpawn.side === 'right' ? -1 : 1;
      const mob = this.createActor(
        `mob_${this.enemyUidCounter++}`,
        nextSpawn.characterId,
        'p2',
        spawnX,
        facing,
        nextSpawn.isBoss
      );
      if (!nextSpawn.isBoss) {
        mob.maxHp = Math.round(
          mob.maxHp * (this.stageManager.currentStage.enemyHpMult ?? 1) * (nextSpawn.elite ? 1.5 : 1)
        );
        mob.hp = mob.maxHp;
        mob.trailHp = mob.maxHp;
        if (nextSpawn.elite) mob.drawScale = 1.2;
      } else if (this.isFinalBiome()) {
        // Chefe final da Horda: luta em 3 fases
        mob.aiProfile = 'boss_multiphase';
        mob.maxHp = Math.round(mob.maxHp * HORDE_BOSS.hpMult);
        mob.hp = mob.maxHp;
        mob.trailHp = mob.maxHp;
      } else if (this.config.mode === 'horde') {
        const { hp, boss } = HORDE_ENDLESS;
        const scale = this.isEndless() ? boss.hp * hp.growth ** this.stageManager.waveIndex : HORDE_CHALLENGE.hpMult;
        mob.maxHp = Math.round(mob.maxHp * scale);
        mob.hp = mob.maxHp;
        mob.trailHp = mob.maxHp;
      }
      if (this.squad.length > 0) {
        mob.maxHp = Math.round(mob.maxHp * (nextSpawn.isBoss ? this.team().bossHp : this.team().hp));
        mob.hp = mob.maxHp;
        mob.trailHp = mob.maxHp;
      }
      this.enemies.push(mob);
      this.vfx.spawnBurst(
        spawnX,
        -28,
        CHARACTERS_DB[nextSpawn.characterId].primaryColor,
        '#FFFFFF',
        this.lowFxMode ? 5 : 10
      );
      if (nextSpawn.isBoss) {
        this.bossIntroTimer = 1.45;
        this.bossIntroTitle = t`⚠ CHEFE · ${CHARACTERS_DB[nextSpawn.characterId].name}`;
        if (this.config.mode === 'horde') {
          this.bossIntroTitle = ''; // o HUD já anuncia o desafio
          soundEngine.playCharacterVoice(nextSpawn.characterId, 'intro');
        }
        this.triggerScreenShake(8, 3);
        soundEngine.playBossIntro();
      }
    }

    // Conta quem acabou de entrar: sem isso, chefe sozinho na onda era dado como vencido no mesmo quadro
    const prog = this.stageManager.checkWaveProgression(alive + (nextSpawn ? 1 : 0));
    if (prog.advanced) {
      if (prog.healRatio > 0) {
        const extra = this.relics >= 1 ? HORDE_RELICS.extraWaveHeal : 0;
        for (const hero of this.livingHeroes()) {
          const heal = Math.round(hero.maxHp * (prog.healRatio + extra));
          hero.hp = Math.min(hero.maxHp, hero.hp + heal);
          this.vfx.spawnDamageNumber(hero.x, -66, `+${heal}`, '#FF4E78');
        }
      }
      if (this.squad.length > 0) this.reviveDowned();
      soundEngine.playWaveClear();
      const nextTheme = this.getActiveTheme();
      if (this.loadedHazardTheme !== nextTheme) {
        this.setupStageHazards(nextTheme);
      }
      if (prog.openedUpgradeBeat) {
        this.offers = drawBlessings(this.blessings, this.dice.horde);
        if (this.offers.length === 0) this.leaveUpgrade(); // já tem todas no máximo
      }
      if (this.config.mode === 'horde' && !this.isEndless()) {
        saveManager.recordHordeProgress(
          this.p1Score,
          this.biomeIndex + 1,
          this.stageManager.waveIndex + 1
        );
      }
      this.emitSnapshot();
    }
  }

  private checkOutcome(): void {
    if (this.config.mode === 'training') return;

    // MODO FIGHT 1x1 & ARCADE: Melhor de 3 Rounds (primeiro a vencer 2 rounds ganha a luta!)
    if (this.isDuelMode()) {
      if (this.fightRoundPhase !== 'fighting') return;
      const p2 = this.enemies[0];
      if (!p2) return;
      const down = (a: FighterActor) => a.hp <= 0 || a.state === 'death';
      const p1Dead = this.heroes().every(down);
      const p2Dead = this.enemies.every(down);
      if (!p1Dead && !p2Dead) return;

      this.fightRoundPhase = 'round_ko';
      this.fightPhaseTimer = 2.05;
      this.p1Input = createBufferedInput();
      this.p2Input = createBufferedInput();
      soundEngine.playAnnouncer('ko');

      if (p1Dead && p2Dead) {
        this.fightRoundPerfect = false;
        if (this.p1RoundWins < 1) this.p1RoundWins += 1;
        if (this.p2RoundWins < 1) this.p2RoundWins += 1;
        this.fightBannerTitle = 'DOUBLE K.O.!';
        this.fightBannerSubtitle = t`EMPATE NO ROUND ${this.fightRoundNumber}`;
      } else if (p2Dead) {
        const isPerfect = !this.p1HurtThisRound;
        this.fightRoundPerfect = isPerfect;
        this.p1RoundWins += 1;
        this.p1Score += isPerfect ? 1500 : 1000;
        if (isPerfect) {
          saveManager.recordPerfectRound();
          this.fightBannerTitle = 'PERFECT!';
          this.fightBannerSubtitle = t`${CHARACTERS_DB[this.config.p1Id].name} INTACTO NO ROUND!`;
        } else {
          this.fightBannerTitle = 'K.O.!';
          this.fightBannerSubtitle = t`${CHARACTERS_DB[this.config.p1Id].name} VENCEU O ROUND!`;
        }
      } else {
        // A CPU que vence sem apanhar não comemora; uma pessoa, sim
        const isPerfect = this.isHumanDuel() && !this.p2HurtThisRound;
        this.fightRoundPerfect = isPerfect;
        this.p2RoundWins += 1;
        this.fightBannerTitle = isPerfect ? 'PERFECT!' : 'K.O.!';
        this.fightBannerSubtitle = isPerfect
          ? t`${CHARACTERS_DB[this.config.p2Id].name} INTACTO NO ROUND!`
          : t`${CHARACTERS_DB[this.config.p2Id].name} VENCEU O ROUND!`;
      }
      this.emitSnapshot();
      return;
    }

    if (this.slowMoTimer > 0.05) return;

    const finalRank = computeComboRank(this.p1MaxCombo);
    if (this.heroes().every((h) => h.hp <= 0 || h.state === 'death')) {
      const rec = saveManager.recordMatchOutcome({
        mode: this.config.mode,
        charId: this.config.p1Id,
        victory: false,
        score: this.p1Score,
        maxCombo: this.p1MaxCombo,
        stageOneBased: this.isEndless()
          ? undefined
          : this.config.mode === 'horde'
            ? this.biomeIndex + 1
            : this.stageManager.stageIndex + 1,
        waveOneBased: this.stageManager.waveIndex + 1,
        hordeCleared: false,
      });
      soundEngine.playCharacterVoice(this.config.p1Id, 'lose');
      const unlockTag =
        rec.newlyUnlockedPalettes.length > 0 ? t(' ★ PALETA ESTELAR DESBLOQUEADA!') : '';
      this.outcome = {
        victory: false,
        headline: this.config.mode === 'boss_rush' ? t('DERROTADO PELO CHEFE') : 'GAME OVER',
        detail:
          (this.config.mode === 'horde'
            ? this.stageManager.bannerText
            : t`FASE ${this.stageManager.stageIndex + 1}/${this.stageManager.totalStages}`) +
          t` · ${this.stageManager.kills} ABATES` +
          unlockTag,
        horde: this.hordeOutcomeInfo(false, this.p1Score),
        rank: finalRank,
        score: this.p1Score,
      };
      this.emitSnapshot();
      return;
    }

    if (this.isWaveMode() && this.stageManager.allStagesCleared) {
      const isBossRush = this.config.mode === 'boss_rush';
      const finalScore = this.p1Score + (isBossRush ? 7500 : HORDE_RULES.clearScoreBonus);
      const rec = saveManager.recordMatchOutcome({
        mode: this.config.mode,
        charId: this.config.p1Id,
        victory: true,
        score: finalScore,
        maxCombo: this.p1MaxCombo,
        stageOneBased: isBossRush
          ? this.stageManager.totalStages
          : this.biomeIndex + 1,
        waveOneBased: this.stageManager.currentStage.waves.length,
        hordeCleared: !isBossRush && this.biomeIndex === HORDE_BIOMES.length - 1,
        bossRushCleared: isBossRush,
        elapsedSec: this.matchSeconds,
      });
      soundEngine.playAnnouncer('you_win');
      soundEngine.playCharacterVoice(this.config.p1Id, 'win');
      const unlockTag = rec.newlyUnlockedLote03
        ? t(' ★ LOTE 03 & PALETAS ASTRAIS DESBLOQUEADAS!')
        : rec.newlyUnlockedPalettes.length > 0
          ? t(' ★ NOVAS PALETAS DESBLOQUEADAS!')
          : '';
      this.outcome = {
        victory: true,
        headline: isBossRush ? t('BOSS RUSH DOMINADO!') : t('FASE CONCLUÍDA'),
        detail: isBossRush
          ? t`4 CHEFES VENCIDOS EM ${this.matchSeconds.toFixed(1)}s${unlockTag}`
          : `${this.stageManager.currentWaveHasBoss ? t('DESAFIO VENCIDO') : t`${this.stageManager.currentStage.waves.length} ONDAS VENCIDAS`}${unlockTag}`,
        horde: this.hordeOutcomeInfo(true, finalScore),
        rank: finalRank,
        score: finalScore,
      };
      soundEngine.playVictoryBgm();
      this.emitSnapshot();
    }
  }

  /** Nível atual com a barra já somando o XP desta luta (o nível em si só sobe no resultado). */
  private liveLevel(): { level: number; progress: number } {
    const start = getLevelInfo(this.hordeStartXp);
    const now = getLevelInfo(this.hordeStartXp + this.hordeKillXp);
    return { level: start.level, progress: now.level > start.level ? 1 : now.progress };
  }

  private hordeDifficulty(): (typeof HORDE_DIFFICULTIES)[number] {
    return HORDE_DIFFICULTIES.find((d) => d.id === this.config.difficulty) ?? HORDE_DIFFICULTIES[0];
  }

  /** Entrega o XP da luta (também na derrota) e compara antes e depois. */
  private grantHordeXp(victory: boolean, newStars: number): HordeResult['level'] {
    const gained = Math.round(
      (this.hordeKillXp +
        (victory ? HORDE_LEVELS.xpClear : 0) +
        newStars * HORDE_LEVELS.xpNewStar) *
        this.hordeDifficulty().xpMult *
        this.team().xp
    );
    saveManager.addHordeXp(this.config.p1Id, gained - this.bankedXp);
    this.bankedXp = gained;
    const a = getLevelInfo(this.hordeStartXp);
    const b = getLevelInfo(this.hordeStartXp + gained);
    const baseHp = FightBalancer.getNormalizedHp('horde', this.config.p1Id, false);
    const { specials } = CHARACTERS_DB[this.config.p1Id];
    const levels = HORDE_LEVELS.specialLevels;
    const opened = specials.filter((_, i) => levels[i] > a.level && levels[i] <= b.level);
    const nextIdx = levels.findIndex((need) => need > b.level);
    return {
      before: a.level,
      after: b.level,
      gained,
      progressBefore: a.progress,
      progressAfter: b.progress,
      hp: [Math.round(baseHp * a.hpMult), Math.round(baseHp * b.hpMult)],
      attackPct: [Math.round((a.attackMult - 1) * 100), Math.round((b.attackMult - 1) * 100)],
      newMoveSlots: opened.map((m) => specials.indexOf(m)),
      newMove: opened.length > 0 ? opened.map((m) => m.name).join(' e ') : null,
      nextMove: nextIdx < 0 ? null : { name: specials[nextIdx].name, level: levels[nextIdx] },
      skillPoints: saveManager.getSkillPoints(this.config.p1Id),
    };
  }

  /** Resultado da Horda. Na vitória também grava estrelas e recordes. */
  private hordeOutcomeInfo(victory: boolean, score: number): HordeResult | undefined {
    if (this.config.mode !== 'horde') return undefined;
    if (this.isEndless()) return this.endlessOutcomeInfo(score);
    const biome = HORDE_BIOMES[this.biomeIndex];
    const { minHpRatio, minCombo } = biome.stars;
    const hpRatio = this.p1.hp / this.p1.maxHp;
    const timeSec = this.matchSeconds;
    const done: BiomeRecord['stars'] = [
      victory,
      victory && hpRatio >= minHpRatio,
      victory && this.p1MaxCombo >= minCombo,
    ];
    const saved = saveManager.getSave().campaign.records[this.biomeIndex];
    const chestBefore = saveManager.isChestReady();
    const { before, after } = victory
      ? saveManager.recordBiomeClear(this.biomeIndex, {
          stars: done,
          timeSec,
          score,
          difficulty: this.config.difficulty,
        })
      : { before: saved, after: saved };
    const next = this.biomeIndex + 1;
    const nextOpen = victory && saveManager.isBiomeOpen(next);
    const news =
      victory && !before.stars[0]
        ? [
            biome.unlocks && t`LUTADOR NOVO: ${CHARACTERS_DB[biome.unlocks].name}`,
            nextOpen && t`${HORDE_BIOMES[next].name} ABERTO`,
          ]
            .filter(Boolean)
            .join(' · ')
        : '';
    const waves = countWaves(biome.waves);
    const wavesDone = Math.min(waves, victory ? waves : this.stageManager.waveIndex);
    const challenger = getChallenger(biome);
    const texts = [
      [
        challenger ? t('Vencer o desafio') : t`Vencer as ${waves} ondas`,
        t`${wavesDone} de ${waves} ondas`,
      ],
      [t`${Math.round(minHpRatio * 100)}% de vida no fim`, victory ? `${Math.floor(hpRatio * 100)}%` : ''],
      [t`Combo de ${minCombo}`, t`${this.p1MaxCombo} de ${minCombo}`],
    ];
    return {
      biomeLabel: t`BIOMA ${String(biome.id).padStart(2, '0')} · ${biome.name}`,
      timeSec,
      maxCombo: this.p1MaxCombo,
      enemiesLeft:
        this.enemies.filter((e) => e.state !== 'death').length + this.stageManager.remainingInQueue,
      goals: texts.map(([label, progress], i) => ({
        label,
        progress,
        done: done[i],
        owned: after.stars[i],
        isNew: after.stars[i] && !before.stars[i],
      })),
      record: after,
      newBestTime: victory && before.bestTimeSec !== null && timeSec < before.bestTimeSec,
      newBestScore: victory && before.bestScore > 0 && score > before.bestScore,
      news: news || null,
      isFinal: next === HORDE_BIOMES.length,
      openedBiome: nextOpen && !before.stars[0] ? next : null,
      newFighter: victory && !before.stars[0] ? (biome.unlocks ?? null) : null,
      chestReady: !chestBefore && saveManager.isChestReady(),
      difficulty: {
        name: this.hordeDifficulty().name,
        xpBonusPct: Math.round((this.hordeDifficulty().xpMult - 1) * 100),
      },
      level: this.grantHordeXp(
        victory,
        after.stars.filter((on, i) => on && !before.stars[i]).length
      ),
      nextBiome: nextOpen ? next : null,
    };
  }

  /** Resultado da Horda Infinita: sem estrelas, vale a onda alcançada. */
  private endlessOutcomeInfo(score: number): HordeResult {
    const wave = this.stageManager.waveIndex + 1;
    const { bestWave, bestScore } = this.endlessBefore;
    saveManager.recordEndless(wave, score);
    return {
      biomeLabel: t('HORDA INFINITA'),
      timeSec: this.matchSeconds,
      maxCombo: this.p1MaxCombo,
      enemiesLeft: 0,
      goals: [],
      endless: { wave, bestBefore: bestWave },
      record: { stars: [false, false, false], bestTimeSec: null, bestScore: Math.max(bestScore, score), topDifficulty: null },
      newBestTime: false,
      newBestScore: bestScore > 0 && score > bestScore,
      news: null,
      nextBiome: null,
      isFinal: false,
      openedBiome: null,
      newFighter: null,
      chestReady: false,
      difficulty: {
        name: this.hordeDifficulty().name,
        xpBonusPct: Math.round((this.hordeDifficulty().xpMult - 1) * 100),
      },
      level: this.grantHordeXp(false, 0),
    };
  }

  private emitSnapshot(): void {
    const p1Spec = CHARACTERS_DB[this.p1.characterId];
    const p2Actor =
      this.isDuelMode() || this.config.mode === 'training'
        ? this.enemies[0]
        : undefined;
    const stage = this.stageManager.currentStage;
    const alive = this.enemies.filter((e) => e.state !== 'death').length;
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'death');

    this.config.onSnapshot({
      mode: this.config.mode,
      opponentType: this.config.opponentType,
      difficulty: this.config.difficulty,
      p1: {
        characterId: this.p1.characterId,
        name: p1Spec.name,
        hp: Math.ceil(this.p1.hp),
        trailHp: Math.ceil(this.p1.trailHp),
        maxHp: this.p1.maxHp,
        energy: Math.round(this.p1.energy),
        maxEnergy: this.p1.maxEnergy,
        guardGauge: Math.round(this.p1.guardGauge),
        guardMax: this.p1.guardMax,
        guardCrushed: this.p1.guardCrushFrames > 0,
        overdriveReady: this.p1.energy >= this.p1.maxEnergy,
        escapeReady: this.canEscape(this.p1),
        chargeRatio:
          this.p1.chargeTime >= CHARGE_START_SEC
            ? Math.min(
                1,
                (this.p1.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
              )
            : 0,
        blocking: this.p1.isBlocking,
        dashCd: this.p1.dashCooldown,
        dashMaxCd: p1Spec.dashCooldown * this.p1CooldownBonus,
        specialCds: [...this.p1.specialCooldowns] as [number, number, number],
        specialMaxCds: [
          this.moveOf(this.p1, 0).cooldown * this.p1CooldownBonus,
          this.moveOf(this.p1, 1).cooldown * this.p1CooldownBonus,
          this.moveOf(this.p1, 2).cooldown * this.p1CooldownBonus,
        ],
        comboCount: this.p1Combo,
        comboRank: computeComboRank(this.p1Combo),
        score: this.p1Score,
        level: this.config.mode === 'horde' ? this.liveLevel() : undefined,
        specialLocks: [this.specialLockLevel(0), this.specialLockLevel(1), this.specialLockLevel(2)],
      },
      p2: p2Actor
        ? {
            characterId: p2Actor.characterId,
            name: p2Actor.isTrainingDummy
              ? t('BONECO DE TESTES')
              : CHARACTERS_DB[p2Actor.characterId].name,
            hp: Math.ceil(p2Actor.hp),
            trailHp: Math.ceil(p2Actor.trailHp),
            maxHp: p2Actor.maxHp,
            energy: Math.round(p2Actor.energy),
            maxEnergy: p2Actor.maxEnergy,
            guardGauge: Math.round(p2Actor.guardGauge),
            guardMax: p2Actor.guardMax,
            guardCrushed: p2Actor.guardCrushFrames > 0,
            comboCount: this.p2Combo,
          }
        : undefined,
      fight:
        this.isDuelMode()
          ? {
              roundNumber: this.fightRoundNumber,
              maxRounds: 3,
              p1Wins: this.p1RoundWins,
              p2Wins: this.p2RoundWins,
              phase: this.fightRoundPhase,
              bannerTitle: this.fightBannerTitle,
              bannerSubtitle: this.fightBannerSubtitle,
              bannerTimer: this.fightPhaseTimer,
              perfectRound: this.fightRoundPerfect,
            }
          : undefined,
      horde: {
        stageIndex: this.stageManager.stageIndex,
        stageName: stage.name,
        totalStages: this.stageManager.totalStages,
        waveIndex: this.stageManager.waveIndex,
        totalWaves: this.isEndless() ? 0 : this.config.mode === 'horde' ? countWaves(stage.waves) : stage.waves.length,
        blessings: (Object.keys(this.blessings) as HordeUpgradeId[]).map((id) => {
          const { title, text, accent } = getBlessing(id);
          const rank = this.blessings[id] ?? 1;
          return { title, text: text(rank), rank, accent };
        }),
        kills: this.stageManager.kills,
        remainingEnemies: alive + this.stageManager.remainingInQueue,
        bannerText: this.stageManager.bannerText,
        bannerTimer: this.stageManager.bannerTimer,
        rule: this.biome && this.stageManager.opensTheme ? this.biome.rule : undefined,
        pendingUpgrade: this.stageManager.pendingStageUpgrade,
        upgradeChoices: this.offers.map((o) => {
          const rank = (this.blessings[o.id] ?? 0) + 1;
          return { id: o.id, title: o.title, subtitle: o.text(rank), accent: o.accent, art: `./ui/cards/card_${o.art}.png`, rank, max: o.power.length };
        }),
        isBossWave: this.stageManager.currentWaveHasBoss,
        boss:
          this.config.mode === 'horde' && boss
            ? {
                name: CHARACTERS_DB[boss.characterId].name,
                hp: Math.max(0, boss.hp / boss.maxHp),
                phase: this.isFinalBiome() ? boss.bossPhase : null,
              }
            : undefined,
        hurtFlash: this.hurtFlashTimer / HORDE_RULES.hurtFlashSec,
      },
      training:
        this.config.mode === 'training'
          ? {
              lastHitDamage: this.trainingLastHit,
              comboDamage: this.trainingComboDamage,
              totalDamage: this.trainingTotalDamage,
              dummyAttacking: this.trainingDummyAttacking,
            }
          : undefined,
      matchSeconds: this.matchSeconds,
      outcome: this.outcome,
    });
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.scale(RENDER_SCALE, RENDER_SCALE);

    // Câmera dinâmica 1v1 + Zoom Punch cinematográfico
    const totalZoom = this.cameraZoom + this.zoomPunch;
    if (Math.abs(totalZoom - 1) > 0.002) {
      ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.58);
      ctx.scale(totalZoom, totalZoom);
      ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.58);
    }

    if (this.shakeFrames > 0) {
      const fade = 0.35 + 0.65 * (this.shakeFrames / Math.max(1, this.shakeTotalFrames));
      const sx = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2 * fade);
      const sy = Math.round((Math.random() - 0.5) * this.shakeIntensity * 1.2 * fade);
      ctx.translate(sx, sy);
    }

    const camInt = Math.round(this.cameraX);
    const camYInt = Math.round(this.cameraY);
    const theme = this.getActiveTheme();
    const allActors = [...this.enemies, ...this.allies, this.p1];
    const shadows: PixelShadowSpec[] = allActors.map((a) => ({
      x: Math.round(a.x),
      y: Math.round(a.y),
      width:
        CHARACTERS_DB[a.characterId].sizeTier === 'boss'
          ? 48
          : CHARACTERS_DB[a.characterId].sizeTier === 'minion'
            ? 24
            : a.characterId === 'soul_reaper'
              ? 44
              : 38,
      accentColor: CHARACTERS_DB[a.characterId].primaryColor,
    }));

    const renderDt = this.paused ? 0 : this.slowMoTimer > 0 ? FIXED_DT * 0.28 : FIXED_DT;
    this.arena.renderBackground(ctx, camInt, theme, shadows);

    // Plataformas elevadas atravessáveis por baixo (STAGE_HAZARDS)
    const platAccent =
      theme === 'gothic_castle'
        ? '#C77DFF'
        : theme === 'gothic_jungle'
          ? '#54FFE8'
          : theme === 'enchanted_igapo'
            ? '#4DFFF0'
            : theme === 'gothic_oasis'
              ? '#E8C47A'
              : theme === 'crystal_cavern'
                ? '#54FFE8'
                : theme === 'sunset_abyss'
                  ? '#FF7B24'
                  : '#FFD166';
    this.vfx.renderPlatforms(ctx, camInt, this.drawnPlatforms(), platAccent, theme);
    this.vfx.renderDecals(ctx, camInt);

    if (this.flashShown > 0) {
      ctx.fillStyle = 'rgba(7, 3, 18, 0.56)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      const focusX = Math.round(this.superFlashX - camInt + LOGICAL_WIDTH * 0.5);
      const focusY = Math.round(GROUND_Y - 38);
      const ringR = Math.round(18 + (20 - this.flashShown) * 5);
      ctx.strokeStyle = this.superFlashColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(focusX - ringR, focusY - ringR, ringR * 2, ringR * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeRect(
        focusX - Math.round(ringR * 0.6),
        focusY - Math.round(ringR * 0.6),
        Math.round(ringR * 1.2),
        Math.round(ringR * 1.2)
      );
    }

    for (const af of this.afterimages) {
      this.drawPixelAfterimage(ctx, af, camInt);
    }

    for (const enemy of this.enemies) {
      this.drawNormalizedActor(ctx, enemy, camInt, theme);
    }
    for (const ally of this.allies) {
      this.drawNormalizedActor(ctx, ally, camInt, theme);
    }
    this.drawNormalizedActor(ctx, this.p1, camInt, theme);

    this.vfx.render(ctx, camInt);
    if (this.config.mode === 'horde' && HORDE_RULES.enemyHealthBars) {
      for (const enemy of this.enemies) this.drawEnemyHealthBar(ctx, enemy, camInt);
    }
    if (this.squad.length > 0) {
      this.drawPlayerTag(ctx, this.p1, 'P1', SLOT_COLORS.p1, camInt, false);
      if (this.isDuelMode() && this.enemies[0]) {
        const human = this.config.opponentType === 'p2';
        this.drawPlayerTag(ctx, this.enemies[0], human ? 'P2' : t('RIVAL'), RIVAL_COLOR, camInt, false);
      }
      for (const m of this.squad) {
        const rival = m.actor.team === 'p2';
        const label = m.cpu ? (rival ? t('RIVAL') : 'CPU') : m.slot.toUpperCase();
        this.drawPlayerTag(ctx, m.actor, label, rival ? RIVAL_COLOR : SLOT_COLORS[m.slot], camInt, true);
      }
    }

    // Camada dedicada de Iluminação Aditiva (`globalCompositeOperation = 'lighter'`) + reflexos no piso
    const extraLights: AdditiveLightSource[] = [];
    for (const a of allActors) {
      if (a.state === 'death') continue;
      if (a.characterId === 'soul_reaper' || a.characterId === 'reaper_boss') {
        extraLights.push({
          x: a.x,
          y: a.y - 42,
          radius: a.characterId === 'reaper_boss' ? 32 : 28,
          color: '#2EE8E8',
          intensity: a.characterId === 'reaper_boss' ? 0.16 : 0.13,
          floorReflect: false,
        });
      } else if (
        a.characterId === 'neon_crab' ||
        a.characterId === 'crab_medium' ||
        a.characterId === 'crab_giant'
      ) {
        extraLights.push({
          x: a.x,
          y: a.y - 28,
          radius: a.characterId === 'crab_giant' ? 30 : 24,
          color: '#FF2A9D',
          intensity: a.characterId === 'crab_giant' ? 0.15 : 0.12,
          floorReflect: false,
        });
      } else if (a.characterId === 'curupira') {
        extraLights.push({
          x: a.x,
          y: a.y - 36,
          radius: 24,
          color: '#FF5A36',
          intensity: 0.11,
          floorReflect: false,
        });
      } else if (a.characterId === 'musg') {
        extraLights.push({
          x: a.x,
          y: a.y - 36,
          radius: 24,
          color: '#48FF78',
          intensity: 0.11,
          floorReflect: false,
        });
      } else if (a.characterId === 'cuca') {
        extraLights.push({
          x: a.x,
          y: a.y - 36,
          radius: 24,
          color: '#F5B041',
          intensity: 0.11,
          floorReflect: false,
        });
      }

      if (a.parryWindowFrames > 0 || (a.parryCounterFrames ?? 0) > 0) {
        extraLights.push({
          x: a.x,
          y: a.y - 34,
          radius: 38,
          color: '#54FFE8',
          intensity: 0.42,
          floorReflect: true,
        });
      } else if (a.chargeTime >= CHARGE_START_SEC || a.state === 'heavy') {
        extraLights.push({
          x: a.x,
          y: a.y - 32,
          radius: a.chargeTime >= CHARGE_MAX_SEC ? 40 : 30,
          color: a.chargeTime >= CHARGE_MAX_SEC ? '#66F6FF' : '#FFB830',
          intensity: 0.36,
          floorReflect: true,
        });
      } else if (a.energy >= a.maxEnergy) {
        extraLights.push({
          x: a.x,
          y: a.y - 32,
          radius: 28,
          color: CHARACTERS_DB[a.characterId].primaryColor,
          intensity: 0.22,
          floorReflect: true,
        });
      }
    }
    this.vfx.renderAdditiveLighting(ctx, camInt, extraLights, this.lowFxMode);

    this.arena.renderForegroundParallax(ctx, camInt, renderDt, camYInt, this.lowFxMode);

    if (this.flashShown > 0 || this.bossIntroTimer > 0) {
      const barH =
        this.flashShown > 0 ? 22 : Math.round(Math.min(18, this.bossIntroTimer * 28));
      ctx.fillStyle = '#07040F';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, barH);
      ctx.fillRect(0, LOGICAL_HEIGHT - barH, LOGICAL_WIDTH, barH);
      ctx.fillStyle = this.flashShown > 0 ? this.superFlashColor : '#FF3864';
      ctx.fillRect(0, barH, LOGICAL_WIDTH, 2);
      ctx.fillRect(0, LOGICAL_HEIGHT - barH - 2, LOGICAL_WIDTH, 2);

      const label = this.flashShown > 0 ? this.superFlashLabel : this.bossIntroTitle;
      if (label) {
        ctx.font = 'bold 10px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(label, LOGICAL_WIDTH * 0.5 + 1, 15);
        ctx.fillStyle = this.flashShown > 0 ? '#FFF2B2' : '#FF70C2';
        ctx.fillText(label, LOGICAL_WIDTH * 0.5, 14);
        ctx.textAlign = 'start';
      }
    }

    if (this.screenSmokeTimer > 0) {
      const smokeProgress = this.screenSmokeTimer / Math.max(0.1, this.screenSmokeMax);
      const smokeAlpha = Math.min(0.62, smokeProgress * 0.78);
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      grad.addColorStop(0, '#071B10');
      grad.addColorStop(0.5, this.screenSmokeColor);
      grad.addColorStop(1, '#071B10');
      ctx.globalAlpha = smokeAlpha * 0.45;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    if (this.koFlashFrames > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();

    // Pulso de vinheta escura + leve aberração cromática nos frames iniciais de Ultimates (U) e K.O. slow-mo
    if (!this.lowFxMode && (this.flashShown > 10 || this.koFlashFrames > 0 || this.slowMoTimer > 0.2)) {
      this.renderCinemaJuicePass(ctx);
    }
  }

  private buildVignetteCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = LOGICAL_WIDTH;
    c.height = LOGICAL_HEIGHT;
    const vctx = c.getContext('2d')!;
    const vig = vctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_HEIGHT * 0.28,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.62
    );
    vig.addColorStop(0, 'rgba(6, 3, 14, 0)');
    vig.addColorStop(1, 'rgba(6, 3, 14, 0.58)');
    vctx.fillStyle = vig;
    vctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    return c;
  }

  /**
   * Pós-processamento rápido e sem alocação (buffers pré-alocados) para Ultimates e K.O. slow-motion:
   * separação cromática carmesim/ciano compatível com canvas 2x HD (1280x720).
   */
  private renderCinemaJuicePass(ctx: CanvasRenderingContext2D): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const w = FX_WIDTH;
    const h = FX_HEIGHT;
    const scratch = this.fxScratchCtx;
    const tint = this.fxTintCtx;
    const shift = this.koFlashFrames > 0 ? 1.5 : 1;

    // Carmesim e ciano são somados num buffer pequeno; a tela cheia recebe um desenho só.
    // Copiar a tela é o que pesa: refaz a cópia quadro sim, quadro não.
    const now = performance.now();
    this.fxReuse = !this.fxReuse && now - this.fxLastPass < 50;
    this.fxLastPass = now;
    if (!this.fxReuse) {
      scratch.globalCompositeOperation = 'copy';
      scratch.drawImage(this.canvas, 0, 0, w, h);
      tint.globalCompositeOperation = 'copy';
      tint.drawImage(this.fxScratchCanvas, 0, 0);
      tint.globalCompositeOperation = 'multiply';
      tint.fillStyle = '#FF2A5E';
      tint.fillRect(0, 0, w, h);
      scratch.globalCompositeOperation = 'multiply';
      scratch.fillStyle = '#2AF0FF';
      scratch.fillRect(0, 0, w, h);
      tint.globalCompositeOperation = 'lighter';
      tint.drawImage(this.fxScratchCanvas, -shift * 2, 0);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.2;
    ctx.drawImage(this.fxTintCanvas, (shift * cw) / w, 0, cw, ch);

    // Vinheta escura radial pré-rasterizada
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = this.koFlashFrames > 0 ? 1 : 0.88;
    ctx.drawImage(this.vignetteCanvas, 0, 0, cw, ch);
    ctx.restore();
  }

  private drawPixelAfterimage(
    ctx: CanvasRenderingContext2D,
    af: PixelAfterimage,
    camInt: number
  ): void {
    const char = spriteNormalizer.getCharacter(af.characterId);
    if (!char) return;
    const sheet = char.sheets[af.state];
    const frame = sheet.frames[af.frameIndex % sheet.frames.length];
    const tinted = spriteNormalizer.getTintedAfterimage(
      af.characterId,
      af.state,
      af.frameIndex,
      af.color
    );
    if (!frame || !tinted) return;

    const sx = Math.round(af.x - camInt + LOGICAL_WIDTH * 0.5);
    const sy = Math.round(GROUND_Y + af.y);
    const isHd = tinted.width > frame.drawWidth * 1.2;

    ctx.save();
    ctx.imageSmoothingEnabled = isHd;
    if (isHd) ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = Math.max(0, Math.min(0.6, af.alpha));
    ctx.translate(sx, sy);
    ctx.scale(af.facing, 1);
    ctx.drawImage(
      tinted,
      -frame.anchorOffsetX,
      -frame.anchorOffsetY,
      frame.drawWidth,
      frame.drawHeight
    );
    ctx.restore();
  }

  /** Horda: barra fina sobre a cabeça, com o dano recente em claro. */
  private drawEnemyHealthBar(ctx: CanvasRenderingContext2D, enemy: FighterActor, camInt: number): void {
    if (enemy.state === 'death') return;
    const width = enemy.isBoss ? 54 : 30;
    const height = CHARACTERS_DB[enemy.characterId].targetHeight * enemy.drawScale;
    const left = Math.round(enemy.x - camInt + LOGICAL_WIDTH * 0.5 - width * 0.5);
    const top = Math.round(GROUND_Y + enemy.y - height - 9);
    const fill = (hp: number) => Math.round(width * Math.max(0, Math.min(1, hp / enemy.maxHp)));
    ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
    ctx.fillRect(left - 1, top - 1, width + 2, 5);
    ctx.fillStyle = '#FFE3B0';
    ctx.fillRect(left, top, fill(enemy.trailHp), 3);
    ctx.fillStyle = '#FF4E6E';
    ctx.fillRect(left, top, fill(enemy.hp), 3);
  }

  /** Nome de quem joga em cima do lutador; parceiros também mostram a vida ali. */
  private drawPlayerTag(
    ctx: CanvasRenderingContext2D,
    actor: FighterActor,
    label: string,
    color: string,
    camInt: number,
    withLife: boolean
  ): void {
    if (actor.state === 'death') return;
    const x = Math.round(actor.x - camInt + LOGICAL_WIDTH * 0.5);
    const top = Math.round(GROUND_Y + actor.y - CHARACTERS_DB[actor.characterId].targetHeight - 14);
    ctx.save();
    ctx.font = '700 10px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8, 4, 16, 0.9)';
    ctx.fillText(label, x + 1, top + 1);
    ctx.fillStyle = color;
    ctx.fillText(label, x, top);
    if (withLife) {
      const width = 40;
      const fill = (hp: number) => Math.round(width * Math.max(0, Math.min(1, hp / actor.maxHp)));
      ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
      ctx.fillRect(x - width / 2 - 1, top + 3, width + 2, 6);
      ctx.fillStyle = '#FFE3B0';
      ctx.fillRect(x - width / 2, top + 4, fill(actor.trailHp), 4);
      ctx.fillStyle = color;
      ctx.fillRect(x - width / 2, top + 4, fill(actor.hp), 4);
      // Energia só de quem é pessoa: dourada quando dá o golpe forte, com a marca do escape no meio
      if (!this.squadOf(actor)?.cpu) {
        const ratio = Math.max(0, Math.min(1, actor.energy / actor.maxEnergy));
        ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
        ctx.fillRect(x - width / 2 - 1, top + 9, width + 2, 4);
        ctx.fillStyle = ratio >= 1 ? '#FFE047' : '#4BD9FF';
        ctx.fillRect(x - width / 2, top + 10, Math.round(width * ratio), 2);
        ctx.fillStyle = '#05030C';
        ctx.fillRect(x, top + 10, 1, 2);
      }
    }
    ctx.restore();
  }

  private drawNormalizedActor(
    ctx: CanvasRenderingContext2D,
    actor: FighterActor,
    camInt: number,
    theme: ArenaTheme
  ): void {
    const char = spriteNormalizer.getCharacter(actor.characterId);
    if (!char) return;
    const sheet = char.sheets[actor.state];
    const shown = this.shownFrame(actor);
    const frame = sheet.frames[shown % sheet.frames.length];
    if (!frame) return;

    const impact = Math.min(1, (actor.impactFrames ?? 0) / 10);
    const jitter = impact > 0 && this.hitstopFrames > 0 ? (this.hitstopFrames % 2 === 0 ? 2 : -2) : 0;
    const sx = Math.round(actor.x - camInt + LOGICAL_WIDTH * 0.5) + jitter;
    const sy = Math.round(GROUND_Y + actor.y);

    const palFrame =
      spriteNormalizer.getPalettedFrame(
        actor.characterId,
        actor.state,
        shown,
        actor.palette,
        actor.tintFilter
      ) ?? frame.canvas;
    const isHd = palFrame.width > frame.drawWidth * 1.2;

    // 1. Shader de Motion Blur Direcional (arrasto multi-tap em alta velocidade / dash / heavy)
    if (!this.lowFxMode && (Math.abs(actor.vx) >= 210 || actor.state === 'dash' || actor.state === 'heavy')) {
      const blurDir = actor.vx !== 0 ? (actor.vx > 0 ? -1 : 1) : -actor.facing;
      const spec = CHARACTERS_DB[actor.characterId];
      const blurTint = spriteNormalizer.getTintedAfterimage(
        actor.characterId,
        actor.state,
        shown,
        spec.afterimageColor
      );
      if (blurTint) {
        [
          { dist: 5, alpha: 0.28 },
          { dist: 10, alpha: 0.14 },
        ].forEach((tap) => {
          ctx.save();
          ctx.imageSmoothingEnabled = isHd;
          if (isHd) ctx.imageSmoothingQuality = 'high';
          ctx.globalAlpha = tap.alpha;
          ctx.translate(sx + blurDir * tap.dist, sy);
          ctx.scale(actor.facing, 1);
          ctx.drawImage(
            blurTint,
            -frame.anchorOffsetX,
            -frame.anchorOffsetY,
            frame.drawWidth,
            frame.drawHeight
          );
          ctx.restore();
        });
      }
    }

    ctx.save();
    ctx.imageSmoothingEnabled = isHd;
    if (isHd) ctx.imageSmoothingQuality = 'high';
    ctx.translate(sx, sy);
    ctx.scale(actor.facing * actor.drawScale, actor.drawScale);
    if (impact > 0 && actor.state !== 'death') {
      // Só visual: a hitbox não muda.
      ctx.rotate(-0.12 * impact);
      ctx.scale(1 + 0.14 * impact, 1 - 0.1 * impact);
    }

    // Giro rápido de Air Tech no ar com clarão branco!
    if (actor.airTechSpinFrames > 0) {
      const spinProgress = 1 - actor.airTechSpinFrames / 12;
      const pivotY = -Math.round(frame.height * 0.48);
      ctx.translate(0, pivotY);
      ctx.rotate(-spinProgress * Math.PI * 2);
      ctx.translate(0, -pivotY);
    }

    if (actor.invulnFrames > 0 && actor.invulnFrames % 4 < 2 && actor.hitFlashFrames === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Hit-Flash de 2 frames de alto contraste (Frame 1: Branco Puro -> Frame 2: Ciano Elétrico)
    const isHitFlash = actor.airTechSpinFrames >= 9 || actor.hitFlashFrames > 0;
    const imgToDraw =
      actor.airTechSpinFrames >= 9
        ? frame.whiteFlashCanvas
        : actor.hitFlashFrames >= 2
          ? frame.whiteFlashCanvas
          : actor.hitFlashFrames === 1
            ? frame.cyanFlashCanvas
            : palFrame;

    if (isHitFlash) {
      ctx.drawImage(
        imgToDraw,
        -frame.anchorOffsetX,
        -frame.anchorOffsetY,
        frame.drawWidth,
        frame.drawHeight
      );
    } else {
      const groundContact = Math.max(0, 1 - Math.abs(actor.y) / 14);
      drawIntegratedFighterFrame(
        ctx,
        imgToDraw,
        -frame.anchorOffsetX,
        -frame.anchorOffsetY,
        frame.drawWidth,
        frame.drawHeight,
        theme,
        groundContact,
        this.lowFxMode
      );
    }

    // Brilho pulsante do AVISO DE GOLPE
    if (actor.telegraphHeld > 0 && actor.hitFlashFrames === 0 && !this.paused) {
      const tg = CHARACTERS_DB[actor.characterId].sheets[actor.state].telegraph;
      if (tg && actor.frameIndex === tg.frameIndex) {
        const glow = spriteNormalizer.getTintedAfterimage(
          actor.characterId,
          actor.state,
          shown,
          tg.flashColor
        );
        if (glow) {
          ctx.save();
          ctx.globalAlpha = 0.1 + 0.22 * Math.abs(Math.sin(actor.telegraphHeld * 16));
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(glow, -frame.anchorOffsetX, -frame.anchorOffsetY, frame.drawWidth, frame.drawHeight);
          ctx.restore();
        }
      }
    }

    // Escudo de luz do lado defendido: mostra que o golpe comum não passa pela frente
    if (actor.isBlocking && actor.team === 'p2' && CHARACTERS_DB[actor.characterId].aiGuard) {
      const reach = frame.drawHeight * 0.44;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(reach * 0.12, -frame.drawHeight * 0.5, reach, -1.05, 1.05);
      ctx.strokeStyle = 'rgba(140, 231, 255, 0.3)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#D8F6FF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Pisca em Carmesim/Âmbar durante atordoamento de GUARD CRUSH!
    if (actor.guardCrushFrames > 0 && actor.state !== 'death' && actor.hitFlashFrames === 0) {
      if (Math.floor(this.matchSeconds * 18) % 2 === 0) {
        const crushTint = spriteNormalizer.getTintedAfterimage(
          actor.characterId,
          actor.state,
          shown,
          '#FF3864'
        );
        if (crushTint) {
          ctx.globalAlpha = 0.55;
          ctx.drawImage(
            crushTint,
            -frame.anchorOffsetX,
            -frame.anchorOffsetY,
            frame.drawWidth,
            frame.drawHeight
          );
        }
      }
    }

    // 2. Filtro Iluminado estilo Mega Man X direto no sprite ao carregar golpe!
    if (actor.chargeTime >= CHARGE_START_SEC && actor.state !== 'death' && actor.hitFlashFrames === 0) {
      const cRatio = Math.min(
        1,
        (actor.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
      );
      const isMax = cRatio >= 1;
      const blinkOn = Math.floor(this.matchSeconds * (isMax ? 26 : 16)) % 2 === 0;
      if (blinkOn) {
        const glowColor = isMax ? '#66F6FF' : cRatio > 0.55 ? '#FFE066' : '#FF922B';
        const chargeTint = spriteNormalizer.getTintedAfterimage(
          actor.characterId,
          actor.state,
          shown,
          glowColor
        );
        if (chargeTint) {
          ctx.globalAlpha = isMax ? 0.62 : 0.44;
          ctx.drawImage(
            chargeTint,
            -frame.anchorOffsetX,
            -frame.anchorOffsetY,
            frame.drawWidth,
            frame.drawHeight
          );
        }
      }
    }

    // 3. Pisca em Verde Tóxico no próprio sprite quando envenenado
    const isPoisoned = actor.statuses.some((s) => s.type === 'poison');
    if (isPoisoned && actor.state !== 'death' && actor.hitFlashFrames === 0) {
      if (Math.floor(this.matchSeconds * 14) % 2 === 0) {
        const poisonTint = spriteNormalizer.getTintedAfterimage(
          actor.characterId,
          actor.state,
          shown,
          '#3BFF6F'
        );
        if (poisonTint) {
          ctx.globalAlpha = 0.58;
          ctx.drawImage(
            poisonTint,
            -frame.anchorOffsetX,
            -frame.anchorOffsetY,
            frame.drawWidth,
            frame.drawHeight
          );
        }
      }
    }

    // 4. Brilho sutil de Parry no próprio sprite ao defender
    if (actor.isBlocking && actor.state !== 'death' && actor.parryWindowFrames > 0) {
      const parryTint = spriteNormalizer.getTintedAfterimage(
        actor.characterId,
        actor.state,
        shown,
        '#7CF9FF'
      );
      if (parryTint) {
        ctx.globalAlpha = 0.45;
        ctx.drawImage(
          parryTint,
          -frame.anchorOffsetX,
          -frame.anchorOffsetY,
          frame.drawWidth,
          frame.drawHeight
        );
      }
    }

    ctx.restore();
  }
}
