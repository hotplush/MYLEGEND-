export type GameScene = 'title' | 'select' | 'combat';

export type GameMode = 'horde' | 'fight';

export type FightOpponentType = 'cpu' | 'p2';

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

export type VfxKind =
  | 'magma_beam'
  | 'eruption_wave'
  | 'obsidian_nova'
  | 'plasma_beam'
  | 'phase_slash'
  | 'neon_barrage';

/**
 * Configuração individual de uma ficha de sprite (suporta 1 linha ou grade multi-linha cols x rows).
 */
export interface SpriteSheetSpec {
  src: string;
  cols: number;
  rows: number;
  frames: number;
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
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstunFrames: number;
  vfxKind: VfxKind;
  primaryColor: string;
  secondaryColor: string;
  /** Avanço horizontal aplicado no momento do golpe (ex: Dash-slash) */
  lungeSpeed?: number;
  /** Se concede invulnerabilidade breve durante a execução */
  invulnerable?: boolean;
}

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  title: string;
  qualityTag: string;
  playable: boolean;
  sizeTier: CharacterSizeTier;
  /** Altura visual alvo em pixels lógicos (640x360): 72 herói, 88 chefe, 52 inimigo menor */
  targetHeight: number;
  primaryColor: string;
  secondaryColor: string;
  afterimageColor: string;
  /** Estatísticas de combate base (normalizadas automaticamente pelo FightBalancer no Modo Fight) */
  baseHp: number;
  walkSpeed: number; // px lógicos/s
  runSpeed: number; // px lógicos/s
  jumpVelocity: number; // px lógicos/s (negativo = sobe)
  dashSpeed: number;
  dashDuration: number; // segundos
  dashCooldown: number; // segundos
  attackDamage: number;
  attackRange: number; // px lógicos
  attackKnockback: number;
  statsDisplay: {
    atk: number;
    spd: number;
    rng: number;
    spc: number;
  };
  /** Mapa completo de fichas de animação por estado */
  sheets: Record<AnimationState, SpriteSheetSpec>;
  /** 3 golpes especiais com cooldowns e VFX desacoplados no Canvas */
  specials: [SpecialMoveSpec, SpecialMoveSpec, SpecialMoveSpec];
}

export interface NormalizedFrame {
  canvas: HTMLCanvasElement;
  whiteFlashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Pixel opaco mais baixo do frame (em pixels originais da célula) */
  footY: number;
  /** Centro horizontal do tronco (em pixels originais da célula) */
  centerX: number;
  /** Escala já normalizada para atingir targetHeight sem distorcer por armas/auras */
  scaleMultiplier: number;
  /** Dimensões inteiras finais no espaço lógico 640x360 */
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
  kind: 'magma_beam' | 'plasma_beam' | 'obsidian_nova';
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
  timer: number;
  duration: number;
  hitTickTimer: number;
  hitUids: Set<string>;
}

export interface PixelProjectile {
  id: number;
  ownerUid: string;
  team: 'p1' | 'p2';
  kind: 'eruption_wave' | 'neon_bolt' | 'phase_wave';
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
  team: 'p1' | 'p2';
  isBoss: boolean;
  x: number;
  y: number; // 0 = chão; negativo = no ar
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: AnimationState;
  frameIndex: number;
  frameTimer: number;
  stateTriggerFired: boolean;
  /** Tempo de movimento contínuo para transição walk -> run */
  moveHoldTime: number;
  comboStep: number;
  comboResetTimer: number;
  /** Proteção anti-combo infinito no Modo Fight */
  hitstunChainCount: number;
  hitstunChainResetTimer: number;
  attackCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  specialCooldowns: [number, number, number];
  /** Frames exatos a 60 FPS */
  hitstunFrames: number;
  hitFlashFrames: number;
  invulnFrames: number;
  afterimageCounter: number;
  deathHoldTimer: number;
  /** Estado da IA */
  aiDecisionTimer: number;
  aiPreferredDist: number;
  aiStrafeDir: 1 | -1;
}

export interface PlayerInputState {
  moveX: number; // -1, 0, 1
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
  arenaTheme: 'twilight' | 'bioluminescent' | 'obsidian_forge';
  waves: StageWaveConfig[];
  clearHealRatio: number;
}

export interface CombatSnapshot {
  mode: GameMode;
  opponentType: FightOpponentType;
  p1: {
    characterId: CharacterId;
    name: string;
    hp: number;
    maxHp: number;
    dashCd: number;
    dashMaxCd: number;
    specialCds: [number, number, number];
    specialMaxCds: [number, number, number];
    comboCount: number;
  };
  p2?: {
    characterId: CharacterId;
    name: string;
    hp: number;
    maxHp: number;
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
  };
  matchSeconds: number;
  outcome: null | {
    victory: boolean;
    headline: string;
    detail: string;
  };
}
