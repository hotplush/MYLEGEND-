export type GameScene = 'title' | 'select' | 'combat';

export type GameMode = 'horde' | 'fight';

export type FightOpponentType = 'cpu' | 'p2';

export type DifficultyLevel = 'normal' | 'hard' | 'insane';

export type PaletteId = 'original' | 'eclipse' | 'solar';

export type ComboRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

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
  maxSlots: number;
  characterIds: CharacterId[];
}

export type CharacterSizeTier = 'minion' | 'hero' | 'boss';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'attack'
  | 'dash'
  | 'special1'
  | 'special2'
  | 'special3'
  | 'hit'
  | 'death';

export type CharacterId = 'lava_knight' | 'neon_crab' | 'crab_drone' | 'obsidian_titan';

export type ArenaTheme = 'crimson_citadel' | 'crystal_cavern' | 'sunset_abyss';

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
  /** Mini-ficha VFX opcional (ex: raio 3 linhas crab_beam_vfx.jpg) */
  beamVfxSrc?: string;
  /** Ponto exato de disparo relativo ao centro do corpo e chão (px lógicos 640x360) */
  muzzleOffsetX?: number;
  muzzleOffsetY?: number;
  primaryColor: string;
  secondaryColor: string;
  lungeSpeed?: number;
  invulnerable?: boolean;
}

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  title: string;
  qualityTag: string;
  playable: boolean;
  sizeTier: CharacterSizeTier;
  targetHeight: number;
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
  sheets: Record<AnimationState, SpriteSheetSpec>;
  specials: [SpecialMoveSpec, SpecialMoveSpec, SpecialMoveSpec];
}

export interface NormalizedFrame {
  canvas: HTMLCanvasElement;
  whiteFlashCanvas: HTMLCanvasElement;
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
  timer: number;
  duration: number;
  hitUids: Set<string>;
}

export interface PixelProjectile {
  id: number;
  ownerUid: string;
  team: 'p1' | 'p2';
  kind: 'eruption_wave' | 'crescent_wave' | 'neon_bolt';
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
  life: number;
  maxLife: number;
  piercing: boolean;
  hitUids: Set<string>;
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

/**
 * Hitspark direcional pixel-art (3 quadros nítidos no exato ponto do impacto)
 */
export interface PixelHitspark {
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  secondaryColor: string;
  heavy: boolean;
  frame: number;
  timer: number;
}

/**
 * Drops de Recompensa Variável (Game Design Core Loop: Action -> Feedback -> Reward -> Repeat)
 */
export interface PixelLootDrop {
  id: number;
  kind: 'health_heart' | 'energy_orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bobPhase: number;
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

export interface FighterActor {
  uid: string;
  characterId: CharacterId;
  palette: PaletteId;
  team: 'p1' | 'p2';
  isBoss: boolean;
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
  comboResetTimer: number;
  hitstunChainCount: number;
  hitstunChainResetTimer: number;
  attackCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  specialCooldowns: [number, number, number];
  hitstunFrames: number;
  hitFlashFrames: number;
  invulnFrames: number;
  superArmorFrames: number;
  chargeTime: number;
  chargeReleaseLevel: 0 | 1 | 2;
  chargePulseTimer: number;
  chargeMaxNotified: boolean;
  afterimageCounter: number;
  deathHoldTimer: number;
  aiDecisionTimer: number;
  aiPreferredDist: number;
  aiStrafeDir: 1 | -1;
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
}

export type HordeUpgradeId = 'power_surge' | 'swift_flow' | 'vital_heart';

export interface HordeUpgradeChoice {
  id: HordeUpgradeId;
  title: string;
  subtitle: string;
  accent: string;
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
    overdriveReady: boolean;
    chargeRatio: number;
    dashCd: number;
    dashMaxCd: number;
    specialCds: [number, number, number];
    specialMaxCds: [number, number, number];
    comboCount: number;
    comboRank: ComboRank;
    score: number;
  };
  p2?: {
    characterId: CharacterId;
    name: string;
    hp: number;
    trailHp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    comboCount: number;
  };
  horde: {
    stageIndex: number;
    stageName: string;
    totalStages: number;
    waveIndex: number;
    totalWaves: number;
    kills: number;
    remainingEnemies: number;
    bannerText: string;
    bannerTimer: number;
    pendingUpgrade: boolean;
    upgradeChoices: HordeUpgradeChoice[];
  };
  matchSeconds: number;
  outcome: null | {
    victory: boolean;
    headline: string;
    detail: string;
    rank: ComboRank;
    score: number;
  };
}
