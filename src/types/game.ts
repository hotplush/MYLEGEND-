import type { AttackSwing } from '../data/attackStyles';
import type { AttackEvolution, SkillRanks } from '../data/skillEvolution';
export type GameScene =
  | 'title'
  | 'horde_map'
  | 'select'
  | 'vs'
  | 'combat'
  | 'arcade_story'
  | 'arcade_ending'
  | 'gallery';

export type GameMode = 'horde' | 'fight' | 'training' | 'arcade' | 'boss_rush';

export type InputDeviceType = 'touch' | 'keyboard' | 'gamepad';

export type TouchDisplayMode = 'auto' | 'show' | 'hide';

export type TouchScalePreset = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

export type MoveControlMode = 'joystick' | 'pill';

export type JumpButtonPlacement = 'off' | 'left' | 'right' | 'both';

export interface ControlSettings {
  touchScale: TouchScalePreset;
  touchOpacity: number;
  flipTouchSides: boolean;
  touchVisibility: TouchDisplayMode;
  gamepadDeadzone?: number;
  moveControlMode: MoveControlMode;
  joystickUpJump: boolean;
  jumpButtonPlacement: JumpButtonPlacement;
}

export type FightOpponentType = 'cpu' | 'p2';

export type DifficultyLevel = 'normal' | 'hard' | 'insane';

export type PaletteId = 'original' | 'eclipse' | 'solar' | 'astral' | 'nebula';

export type ComboRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export type AiProfileId = 'rushdown' | 'zoner' | 'bruiser' | 'boss_multiphase' | 'flyer';

export type StatusEffectType = 'burn' | 'slow' | 'stun' | 'superArmor' | 'lifesteal' | 'poison';

export interface ActiveStatusEffect {
  type: StatusEffectType;
  remaining: number;
  power: number;
  tickTimer: number;
}

export type SkillModule =
  | {
      kind: 'melee_launcher';
      range: number;
      damageMult?: number;
      knockup: number;
      armorBreak?: boolean;
    }
  | {
      kind: 'projectile';
      trajectory: 'straight' | 'arc' | 'homing';
      speed: number;
      piercing?: boolean;
      reflectable?: boolean;
      count?: number;
      bilateral?: boolean;
      explosiveRadius?: number;
      vfxHeight?: number;
      beamVfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
      onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    }
  | {
      kind: 'dash_attack';
      speed: number;
      duration: number;
      hitInterval: number;
      range: number;
      /** 0 = investida simples, sem explosão no fim */
      finalExplosionRadius: number;
      vfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
      armorBreak?: boolean;
      onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    }
  | {
      kind: 'ground_eruptions';
      countSingle: number;
      countMulti: number;
      radius: number;
      duration?: number;
      vfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
      vfxHeight?: number;
      armorBreak?: boolean;
      onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    }
  | {
      kind: 'multi_slash';
      hits: number;
      duration: number;
      range: number;
      offsetX?: number;
      vfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
      vfxHeight?: number;
      armorBreak?: boolean;
      targetNearestEnemy?: boolean;
      /** Apaga os tiros inimigos que tocam a área */
      erasesShots?: boolean;
      onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    }
  | {
      kind: 'beam';
      length: number;
      thickness: number;
      duration: number;
      beamVfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
      onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    }
  | {
      kind: 'ground_hazard';
      hazardKind: 'lava_pool' | 'thorns' | 'toxic_mist';
      radius: number;
      duration: number;
      dps: number;
      slowFactor?: number;
      color: string;
      secondaryColor: string;
      offsetX?: number;
      vfxSrc?: string;
      vfxCols?: number;
      vfxRows?: number;
      vfxFrames?: number;
    }
  | {
      kind: 'status_effect';
      effect: StatusEffectType;
      target: 'self' | 'enemy';
      duration: number;
      power?: number;
    }
  | {
      kind: 'summon';
      characterId: CharacterId;
      duration: number;
      offsetX: number;
    }
  | {
      kind: 'screen_smoke';
      duration: number;
      color: string;
      dps: number;
    };

export interface ExpansionPackUnlockSpec {
  label: string;
  targetFightWins: number;
  orHordeClear: boolean;
  rewardSummary: string;
  unlockedPalettes: PaletteId[];
}

export interface ExpansionPackSpec {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  visualDna: string;
  biomeRule: string;
  bannerBg: string;
  bannerAccent: string;
  rowTint: string;
  crestSrc?: string;
  maxSlots: number;
  characterIds: CharacterId[];
  /** Nomes anunciados: ocupam slots bloqueados depois dos lutadores já lançados */
  upcoming?: string[];
  unlockRequirement?: ExpansionPackUnlockSpec;
}

export type CombatMilestoneEvent =
  | 'combo_dash'
  | 'charged_hit'
  | 'parry'
  | 'throw_or_special';

export interface CharacterProgressStats {
  wins: number;
  bestCombo: number;
  matches: number;
}

export interface SavedGamepadMap {
  attack: number[];
  special1: number[];
  special2: number[];
  special3: number[];
  dash: number[];
  block: number[];
  throwBtn: number[];
  jump: number[];
  pause: number[];
}

export interface PlayerPreferences {
  bgmVolume: number;
  sfxVolume: number;
  bgmEnabled: boolean;
  sfxMuted: boolean;
  hapticsEnabled: boolean;
  crtEnabled: boolean;
  /** 0 = AUTO (responsivo para celular/tablet), ou escala manual entre 0.65 e 1.25 */
  uiScale: number;
  lowFxMode: boolean;
  screenShakeEnabled: boolean;
  /** Mostra os números de desempenho durante a luta */
  perfPanel: boolean;
  controlSettings: ControlSettings;
  gamepadMap: SavedGamepadMap;
  tutorialCompleted: boolean;
}

export type AchievementId =
  | 'first_blood'
  | 'combo_master'
  | 'perfect_parry'
  | 'guard_breaker'
  | 'perfect_round'
  | 'horde_conqueror'
  | 'arcade_champion'
  | 'folklore_hero'
  | 'boss_slayer'
  | 'bestiary_scholar';

export interface SaveDataV1 {
  version: 1;
  hordeHighScore: number;
  hordeMaxStage: number;
  hordeMaxWave: number;
  hordeCleared: boolean;
  totalFightWins: number;
  characterStats: Record<string, CharacterProgressStats>;
  unlockedPalettes: PaletteId[];
  lote03Unlocked: boolean;
  preferences: PlayerPreferences;
}

export interface SaveDataV2 {
  version: 2;
  /** Cresce a cada gravação: diz qual de duas cópias é a mais nova */
  rev: number;
  hordeHighScore: number;
  hordeMaxStage: number;
  hordeMaxWave: number;
  hordeCleared: boolean;
  totalFightWins: number;
  arcadeClearedCharacters: CharacterId[];
  bossRushCleared: boolean;
  bossRushBestTimeSec: number | null;
  unlockedAchievements: AchievementId[];
  perfectRounds: number;
  totalParries: number;
  totalGuardCrushes: number;
  characterStats: Record<string, CharacterProgressStats>;
  unlockedPalettes: PaletteId[];
  lote03Unlocked: boolean;
  campaign: CampaignProgress;
  preferences: PlayerPreferences;
}

export type CharacterSizeTier = 'minion' | 'hero' | 'boss';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'attack'
  | 'heavy'
  | 'block'
  | 'dash'
  | 'special1'
  | 'special2'
  | 'special3'
  | 'hit'
  | 'death';

export type CharacterId =
  | 'neon_crab'
  | 'soul_reaper'
  | 'musg'
  | 'curupira'
  | 'cuca'
  | 'crab_drone'
  | 'crab_medium'
  | 'crab_giant'
  | 'reaper_boss'
  | 'bucha'
  | 'corredor'
  | 'guarda_lamina'
  | 'bruto'
  | 'atirador'
  | 'urubu';

export type ArenaTheme =
  | 'gothic_castle'
  | 'gothic_jungle'
  | 'gothic_oasis'
  | 'crimson_citadel'
  | 'crystal_cavern'
  | 'sunset_abyss'
  | 'enchanted_igapo';

export type VfxKind =
  | 'magma_beam'
  | 'eruption_wave'
  | 'obsidian_nova'
  | 'plasma_beam'
  | 'crescent_wave'
  | 'abyssal_slam';

/**
 * Configuração individual de uma ficha de sprite (suporta 1 linha ou grade multi-linha cols x rows).
 */
export interface SpriteSheetSpec {
  src: string;
  cols: number;
  rows: number;
  frames: number;
  /** Quadro inicial (0-indexed) caso a ficha compartilhe hit + death na mesma imagem */
  startFrame?: number;
  fps: number;
  loop: boolean;
  /** Quadro exato (0-indexed) em que o ataque/feixe/projétil dispara sua hitbox ou BeamVFX */
  triggerFrame?: number;
  /** Aviso do golpe (só inimigos): congela no quadro `frameIndex` (0-indexed) por `holdMs` brilhando em `flashColor` */
  telegraph?: { frameIndex: number; holdMs: number; flashColor: string };
  /** Ajuste fino opcional de escala relativo ao idle (ex: 0.85 se a animação foi desenhada maior) */
  scaleOverride?: number;
}

export interface SpecialMoveSpec {
  id: 'special1' | 'special2' | 'special3';
  keyHint: string;
  name: string;
  shortLabel: string;
  description: string;
  cooldown: number; // segundos
  energyCost: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  vfxKind: VfxKind;
  /** Mini-ficha VFX opcional (ex: raio 1x3, projétil 4x1 ou hazard 4x1) */
  beamVfxSrc?: string;
  vfxCols?: number;
  vfxRows?: number;
  vfxFrames?: number;
  /** Ponto exato de disparo relativo ao centro do corpo e chão (px lógicos 640x360) */
  muzzleOffsetX?: number;
  muzzleOffsetY?: number;
  primaryColor: string;
  secondaryColor: string;
  lungeSpeed?: number;
  invulnerable?: boolean;
  armorBreak?: boolean;
  /** Biblioteca Plug-and-Play SKILL_MODULES combináveis */
  modules?: SkillModule[];
}

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  shortCode: string;
  title: string;
  lore?: string;
  portraitSrc?: string;
  qualityTag: string;
  playable: boolean;
  sizeTier: CharacterSizeTier;
  targetHeight: number;
  visualScaleBoost?: number;
  contrastBoost?: number;
  /** Ativa renderização 2x HD supersampled com filtro limpo (sem compactar/enfeiar detalhes V2) */
  hdSprite?: boolean;
  /** Mantém escala uniforme entre folhas (evita encolher corpo do Ceifador quando abre as asas) */
  preserveUniformScale?: boolean;
  aiProfile?: AiProfileId;
  primaryColor: string;
  secondaryColor: string;
  afterimageColor: string;
  baseHp: number;
  walkSpeed: number;
  runSpeed: number;
  jumpVelocity: number;
  dashSpeed: number;
  dashDuration: number;
  dashCooldown: number;
  attackDamage: number;
  attackRange: number;
  attackKnockback: number;
  statsDisplay: {
    atk: number;
    spd: number;
    rng: number;
    spc: number;
  };
  introQuote: string;
  winQuote: string;
  loseQuote: string;
  isBoss: boolean;
  /** Voa: sem gravidade nem âncora de chão, ataca em mergulho (perfil de IA `flyer`) */
  isFlying?: boolean;
  /** Congelamento mínimo (ms) do impacto quando este inimigo é atingido */
  hitstopMs?: number;
  /** Filtro de cor por módulo do jogo (1 Mata, 2 Águas, 3 Bruxa, 4 Juízo Final) */
  moduleTints?: Partial<Record<1 | 2 | 3 | 4, string>>;
  /** Inimigo que levanta a guarda quando atacado. Exige ficha `block` de 4 quadros: 0-1 guarda, 2-3 guarda quebrada. */
  aiGuard?: { chance: number; duration: number; guardMax: number };
  canUseSpecialsInHorde: boolean;
  allowedHordeSpecials: Array<'special1' | 'special2' | 'special3'>;
  sheets: Record<AnimationState, SpriteSheetSpec>;
  specials: [SpecialMoveSpec, SpecialMoveSpec, SpecialMoveSpec];
}

export interface NormalizedFrame {
  canvas: HTMLCanvasElement;
  whiteFlashCanvas: HTMLCanvasElement;
  cyanFlashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  footY: number;
  centerX: number;
  scaleMultiplier: number;
  drawWidth: number;
  drawHeight: number;
  anchorOffsetX: number;
  anchorOffsetY: number;
}

export interface NormalizedSheet {
  state: AnimationState;
  fps: number;
  loop: boolean;
  triggerFrame: number;
  frames: NormalizedFrame[];
}

export interface NormalizedCharacterSprites {
  id: CharacterId;
  ready: boolean;
  sheets: Record<AnimationState, NormalizedSheet>;
  portraitCanvas: HTMLCanvasElement | null;
}

export interface PixelAfterimage {
  characterId: CharacterId;
  palette: PaletteId;
  state: AnimationState;
  frameIndex: number;
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
}

export interface BeamVfx {
  id: number;
  ownerUid: string;
  /** De qual especial saiu: o acerto conta como ele, mesmo que o lutador já esteja fazendo outra coisa. */
  moveId?: 'special1' | 'special2' | 'special3';
  team: 'p1' | 'p2';
  kind: 'magma_beam' | 'plasma_beam' | 'obsidian_nova' | 'abyssal_slam';
  x: number;
  y: number;
  facing: 1 | -1;
  length: number;
  thickness: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  primaryColor: string;
  secondaryColor: string;
  beamVfxSrc?: string;
  vfxHeight?: number;
  /** Opacidade do efeito (1 = cheio). Efeito de rotina brilha menos que especial */
  strength?: number;
  anchorGround?: boolean;
  multiHitCount?: number;
  multiHitsDone?: number;
  multiHitInterval?: number;
  multiHitTimer?: number;
  armorBreak?: boolean;
  erasesShots?: boolean;
  onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
  timer: number;
  duration: number;
  hitUids: Set<string>;
  /** Filtro CSS da paleta do lutador aplicado a sprites de VFX. */
  paletteFilter?: string;
}

export interface PixelProjectile {
  id: number;
  ownerUid: string;
  /** De qual especial saiu: o acerto conta como ele, mesmo que o lutador já esteja fazendo outra coisa. */
  moveId?: 'special1' | 'special2' | 'special3';
  team: 'p1' | 'p2';
  kind: 'eruption_wave' | 'crescent_wave' | 'neon_bolt';
  trajectory?: 'straight' | 'arc' | 'homing';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  primaryColor: string;
  secondaryColor: string;
  beamVfxSrc?: string;
  vfxHeight?: number;
  explosiveRadius?: number;
  armorBreak?: boolean;
  onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
  life: number;
  maxLife: number;
  piercing: boolean;
  hitUids: Set<string>;
  /** Parry devolve o projétil para quem atirou */
  reflectable?: boolean;
  /** Filtro CSS da paleta do lutador aplicado a sprites de VFX. */
  paletteFilter?: string;
}

export interface GroundHazardZone {
  id: number;
  ownerUid: string;
  team: 'p1' | 'p2';
  hazardKind: 'lava_pool' | 'thorns' | 'toxic_mist';
  x: number;
  radius: number;
  duration: number;
  maxDuration: number;
  dps: number;
  slowFactor: number;
  color: string;
  secondaryColor: string;
  vfxSrc?: string;
  paletteFilter?: string;
  tickTimer: number;
}

export interface StagePlatform {
  x: number;
  y: number; // relativo ao chão (negativo = acima do chão, ex: -66)
  width: number;
  /** Vai sumir: pisca */
  warn?: boolean;
  /** Fora do lugar: 0 = sumiu, perto de 1 = voltando. Sem valor = firme */
  fade?: number;
}

/** Água que sobe no chão e atrasa quem pisa (regra do Igapó). */
export interface StagePool {
  x: number;
  radius: number;
  /** Segundos de aviso que faltam; em 0 a água já vale */
  warn: number;
  warnMax: number;
  life: number;
  maxLife: number;
  /** Velocidade de quem está dentro (0.55 = 55%) */
  slow: number;
}

export interface StageCrystal {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  reward: 'heal' | 'cooldown_reset';
  color: string;
  hitFlash: number;
}

export interface StageEruption {
  id: number;
  x: number;
  radius: number;
  telegraphTimer: number;
  activeTimer: number;
  damage: number;
  hitUids: Set<string>;
}

export interface StageHazardConfig {
  platforms: StagePlatform[];
  crystalPositions: Array<{ x: number; reward: 'heal' | 'cooldown_reset' }>;
  eruptionsEnabled: boolean;
  eruptionInterval: number;
}

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export type HitsparkKind = 'light' | 'heavy' | 'parry' | 'guard_crush';

/**
 * Hitspark direcional pixel-art (4 quadros nítidos no exato ponto do impacto)
 */
export interface PixelHitspark {
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  secondaryColor: string;
  heavy: boolean;
  kind?: HitsparkKind;
  /** Tamanho desenhado, para explosões que causam dano em área */
  size?: number;
  frame: number;
  timer: number;
}

/**
 * Drops de Recompensa Variável (Game Design Core Loop: Action -> Feedback -> Reward -> Repeat)
 */
export type LootDropKind = 'health_heart' | 'energy_orb' | 'star' | 'rage' | 'shield';

export interface PixelLootDrop {
  id: number;
  kind: LootDropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bobPhase: number;
}

export interface PixelDustEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  kind: 'dash' | 'land';
  frame: number;
  timer: number;
}

export interface FloatingPixelNumber {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface GroundDecal {
  x: number;
  kind: 'scorch' | 'crack';
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface AdditiveLightSource {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
  floorReflect?: boolean;
}

export interface FighterActor {
  uid: string;
  characterId: CharacterId;
  palette: PaletteId;
  team: 'p1' | 'p2';
  isBoss: boolean;
  canUseSpecialsInHorde: boolean;
  allowedHordeSpecials: Array<'special1' | 'special2' | 'special3'>;
  aiProfile: AiProfileId;
  bossPhase: 1 | 2 | 3;
  /** Tempo restante (s) da guarda levantada pela IA */
  aiGuardTimer: number;
  /** A CPU já decidiu se reage ao golpe em andamento */
  aiReadSwing: boolean;
  /** A CPU acabou de se defender e vai revidar */
  aiCounter: boolean;
  /** Tempo (s) já segurado no quadro de aviso do golpe atual */
  telegraphHeld: number;
  /** Filtro CSS de cor do módulo (inimigos da Horda) */
  tintFilter?: string;
  /** Escala visual (mini-chefes) */
  drawScale: number;
  isSummon?: boolean;
  /** Quem invocou esta criatura */
  ownerUid?: string;
  /** Horda: especiais e ataque já com as evoluções compradas */
  moves?: SpecialMoveSpec[];
  attackEvo?: AttackEvolution;
  summonLife?: number;
  isTrainingDummy?: boolean;
  dummyRegenTimer?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  /** Barra de HP atrasada (efeito DEPLETING estilo barra pixel-art retrô) */
  trailHp: number;
  energy: number;
  maxEnergy: number;
  state: AnimationState;
  frameIndex: number;
  frameTimer: number;
  stateTriggerFired: boolean;
  moveHoldTime: number;
  comboStep: number;
  /** Ataque comum ou carregado em andamento */
  swing: AttackSwing | null;
  /** Ataques comuns seguidos, sem variar o golpe */
  repeatedAttacks: number;
  /** Rival da CPU que acabou de ser agarrado escapa do próximo agarrão, em segundos */
  throwEscapeTimer: number;
  comboResetTimer: number;
  hitstunChainCount: number;
  hitstunChainResetTimer: number;
  attackCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  specialCooldowns: [number, number, number];
  hitstunFrames: number;
  hitFlashFrames: number;
  /** Quadros de reação visual ao impacto (achatar/inclinar). */
  impactFrames?: number;
  invulnFrames: number;
  superArmorFrames: number;
  isBlocking: boolean;
  parryWindowFrames: number;
  parryCounterFrames?: number;
  blockCooldown: number;
  consecutiveBlockTime: number;
  guardGauge: number;
  guardMax: number;
  guardCrushFrames: number;
  guardRegenDelay: number;
  throwStartupFrames: number;
  throwTechWindowFrames: number;
  throwWhiffFrames: number;
  throwCooldown: number;
  airTechReady: boolean;
  /** Acertos dados desde que saiu do chão */
  airHits: number;
  /** O ataque atual é o que levanta */
  launching: boolean;
  /** Mergulho: caindo, quadros parado antes de cair e quadros parado depois */
  diving: boolean;
  diveFrames: number;
  landLagFrames: number;
  airTechCooldown: number;
  airTechSpinFrames: number;
  dropThroughTimer: number;
  statuses: ActiveStatusEffect[];
  chargeTime: number;
  chargeReleaseLevel: 0 | 1 | 2;
  chargePulseTimer: number;
  chargeMaxNotified: boolean;
  afterimageCounter: number;
  deathHoldTimer: number;
  aiDecisionTimer: number;
  aiPreferredDist: number;
  aiStrafeDir: 1 | -1;
  /** Botão do especial ainda apertado com a barra cheia: o golpe espera para saber se sai forte */
  strongWait?: boolean;
  activeDashRush?: {
    remaining: number;
    duration: number;
    speed: number;
    range: number;
    hitInterval: number;
    hitCooldowns: Map<string, number>;
    finalExplosionRadius: number;
    damage: number;
    knockbackX: number;
    knockbackY: number;
    hitstunFrames: number;
    color: string;
    secondaryColor: string;
    vfxSrc?: string;
    /** Quebra a defesa só na explosão do fim */
    armorBreak?: boolean;
    /** Versão forte: quebra também no contato */
    contactBreak?: boolean;
    onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    moveId: 'special1' | 'special2' | 'special3';
  } | null;
}

export interface PlayerInputState {
  moveX: number;
  jump: boolean;
  attack: boolean;
  dash: boolean;
  special1: boolean;
  special2: boolean;
  special3: boolean;
}

export interface StageWaveConfig {
  enemies: Array<{
    characterId: CharacterId;
    count: number;
    side: 'left' | 'right' | 'both';
    isBoss?: boolean;
    /** Mini-chefe: 1,2x maior e 1,5x mais vida */
    elite?: boolean;
  }>;
  spawnInterval: number;
}

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  arenaTheme: ArenaTheme;
  waves: StageWaveConfig[];
  clearHealRatio: number;
  /** Multiplicador de vida dos inimigos comuns da fase */
  enemyHpMult?: number;
  /** Multiplica o dano dos inimigos (Horda Infinita) */
  enemyDamageMult?: number;
}

export interface HordeBiome {
  /** 1-7, na ordem do mapa */
  id: number;
  name: string;
  subtitle: string;
  theme: ArenaTheme;
  /** Lutador liberado (só na Horda) ao concluir o bioma */
  /** Dica curta do desafio, mostrada no mapa */
  tip: string;
  unlocks?: CharacterId;
  enemyHpMult: number;
  /** Metas das 3 estrelas; a 1ª é sempre concluir a fase */
  stars: { minHpRatio: number; minCombo: number };
  /** Vazio = bioma ainda não lançado */
  waves: StageConfig['waves'];
}

export interface CampaignProgress {
  /** Índice (0-6) do bioma escolhido */
  selected: number;
  /** Biomas já concluídos, na ordem do mapa */
  cleared: boolean[];
  /** Estrelas e recordes, na ordem do mapa */
  records: BiomeRecord[];
  /** XP total de cada lutador na Horda */
  xp: Partial<Record<CharacterId, number>>;
  /** Quantos baús já foram abertos (0-3, sempre em ordem) */
  chests: number;
  /** Passos de evolução comprados por lutador: [ATAQUE, SP1, SP2, ULT] */
  skills: Partial<Record<CharacterId, SkillRanks>>;
  /** Recorde da Horda Infinita */
  endless: EndlessRecord;
}

export interface EndlessRecord {
  /** Maior onda alcançada (0 = nunca jogou) */
  bestWave: number;
  bestScore: number;
}

export interface BiomeRecord {
  /** [concluir, vida, combo] — meta conquistada não se perde */
  stars: [boolean, boolean, boolean];
  bestTimeSec: number | null;
  bestScore: number;
  /** Maior dificuldade vencida */
  topDifficulty: DifficultyLevel | null;
}

export interface HordeResult {
  biomeLabel: string;
  timeSec: number;
  maxCombo: number;
  /** Quantos inimigos faltavam na onda em que o jogador caiu */
  enemiesLeft: number;
  goals: Array<{ label: string; done: boolean; owned: boolean; isNew: boolean; progress: string }>;
  record: BiomeRecord;
  newBestTime: boolean;
  newBestScore: boolean;
  /** Novidades da 1ª vitória: lutador liberado e bioma aberto */
  news: string | null;
  nextBiome: number | null;
  /** Último bioma da Horda */
  isFinal: boolean;
  /** Bioma aberto agora (só na primeira vitória) */
  openedBiome: number | null;
  /** Lutador liberado agora */
  newFighter: CharacterId | null;
  /** Esta vitória juntou as estrelas de um baú */
  chestReady: boolean;
  /** Só na Horda Infinita: onda em que a equipe caiu e o recorde anterior */
  endless?: { wave: number; bestBefore: number };
  /** Nome da dificuldade e XP extra em % */
  difficulty: { name: string; xpBonusPct: number };
  level: {
    before: number;
    after: number;
    gained: number;
    progressBefore: number;
    progressAfter: number;
    /** [antes, depois] */
    hp: [number, number];
    attackPct: [number, number];
    /** Golpe liberado agora */
    newMove: string | null;
    /** 0 = SP1, 1 = SP2, 2 = ULT */
    newMoveSlots: number[];
    nextMove: { name: string; level: number } | null;
    /** Pontos de evolução livres depois desta luta */
    skillPoints: number;
  };
}

export type HordeUpgradeId =
  | 'power_surge'
  | 'swift_flow'
  | 'vital_heart'
  | 'fire_trail'
  | 'ground_shock'
  | 'cutting_wave'
  | 'venom'
  | 'chill'
  | 'last_blast'
  | 'thirst'
  | 'riposte'
  | 'sky_hunter'
  | 'mercy'
  | 'catalyst';

export interface HordeUpgradeChoice {
  id: HordeUpgradeId;
  title: string;
  subtitle: string;
  accent: string;
  /** Imagem da carta */
  art: string;
  /** Nível que a carta dá; `max` é o último */
  rank: number;
  max: number;
}

export type FightRoundPhase = 'intro' | 'fighting' | 'round_ko' | 'match_over';

export interface FightRoundSnapshot {
  roundNumber: number;
  maxRounds: number;
  p1Wins: number;
  p2Wins: number;
  phase: FightRoundPhase;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerTimer: number;
  perfectRound?: boolean;
}

export interface CombatSnapshot {
  mode: GameMode;
  opponentType: FightOpponentType;
  difficulty: DifficultyLevel;
  p1: {
    characterId: CharacterId;
    name: string;
    hp: number;
    trailHp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    guardGauge: number;
    guardMax: number;
    guardCrushed: boolean;
    overdriveReady: boolean;
    /** Apanhando com energia bastante: o Dash agora escapa */
    escapeReady: boolean;
    chargeRatio: number;
    blocking: boolean;
    dashCd: number;
    dashMaxCd: number;
    specialCds: [number, number, number];
    specialMaxCds: [number, number, number];
    comboCount: number;
    comboRank: ComboRank;
    score: number;
    /** Só na Horda; o XP ganho na luta já conta na barra */
    level?: { level: number; progress: number };
    /** Nível que falta para cada especial (0 = liberado) */
    specialLocks: [number, number, number];
  };
  p2?: {
    characterId: CharacterId;
    name: string;
    hp: number;
    trailHp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    guardGauge: number;
    guardMax: number;
    guardCrushed: boolean;
    comboCount: number;
  };
  fight?: FightRoundSnapshot;
  horde: {
    stageIndex: number;
    stageName: string;
    totalStages: number;
    waveIndex: number;
    /** 0 na Horda Infinita */
    totalWaves: number;
    /** Bênçãos já escolhidas nesta partida */
    blessings: Array<{ title: string; text: string; rank: number; accent: string }>;
    kills: number;
    remainingEnemies: number;
    bannerText: string;
    bannerTimer: number;
    /** Regra do bioma, só na onda em que o cenário começa */
    rule?: { name: string; text: string };
    pendingUpgrade: boolean;
    upgradeChoices: HordeUpgradeChoice[];
    isBossWave?: boolean;
    /** Desafiante da Horda: vida (0-1) e fase (só o chefe final tem fases) */
    boss?: { name: string; hp: number; phase: 1 | 2 | 3 | null };
    /** 1 → 0 logo depois de levar dano (borda vermelha) */
    hurtFlash: number;
  };
  training?: {
    lastHitDamage: number;
    comboDamage: number;
    totalDamage: number;
    dummyAttacking: boolean;
  };
  matchSeconds: number;
  outcome: null | {
    victory: boolean;
    headline: string;
    detail: string;
    rank: ComboRank;
    score: number;
    /** Só na Horda: detalhes da fase */
    horde?: HordeResult;
  };
}
