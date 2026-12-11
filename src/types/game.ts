export type SceneId = 'intro' | 'select' | 'combat';

export type GameMode = 'survival' | 'versus';

export type FighterId = 'lava_knight' | 'neon_crab';

export type FighterQuality = 'HERÓI' | 'MONSTRO';

export type FighterAction =
  | 'idle'
  | 'run'
  | 'jump'
  | 'dash'
  | 'basic'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'hurt'
  | 'ko';

export type SkillIconType =
  | 'magma_cleave'
  | 'eruption_wave'
  | 'obsidian_nova'
  | 'plasma_flurry'
  | 'phase_blitz'
  | 'neon_singularity';

export interface SkillDefinition {
  id: 'skill1' | 'skill2' | 'skill3';
  keyHint: string;
  name: string;
  shortTag: string;
  description: string;
  icon: SkillIconType;
  cooldown: number;
  energyCost: number;
  damage: number;
  range: number;
  duration: number;
  accentColor: string;
}

export interface FighterStatsDisplay {
  ataque: number;
  velocidade: number;
  alcance: number;
  especial: number;
}

export interface FighterPhysicsProfile {
  baseHp: number;
  moveSpeed: number;
  dashSpeed: number;
  dashDuration: number;
  dashCooldown: number;
  jumpVelocity: number;
  basicDamage: number;
  basicRange: number;
  basicDuration: number;
  basicCooldown: number;
  basicKnockback: number;
  comboWindow: number;
  spriteHeight: number;
  footOffsetX: number;
  hitRadiusX: number;
  hitHeight: number;
  breathSpeed: number;
  breathAmplitude: number;
}

export interface FighterDefinition {
  id: FighterId;
  name: string;
  subtitle: string;
  quality: FighterQuality;
  qualityBadge: string;
  archetype: string;
  spriteUrl: string;
  primaryColor: string;
  secondaryColor: string;
  glowRgb: string;
  afterimageColor: string;
  stats: FighterStatsDisplay;
  physics: FighterPhysicsProfile;
  skills: [SkillDefinition, SkillDefinition, SkillDefinition];
}

export interface AfterimageFrame {
  x: number;
  y: number;
  facing: 1 | -1;
  scaleX: number;
  scaleY: number;
  rotation: number;
  alpha: number;
  color: string;
  fighterId: FighterId;
}

export interface FighterEntity {
  uid: string;
  fighterId: FighterId;
  team: 'player' | 'enemy';
  isBoss?: boolean;
  scaleMultiplier: number;
  x: number;
  y: number; // 0 = standing on ground; negative = airborne
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  actionHitApplied: boolean;
  comboStep: number;
  comboResetTimer: number;
  basicCooldown: number;
  dashCooldown: number;
  skillCooldowns: [number, number, number];
  invulnTimer: number;
  hitFlashTimer: number;
  stunTimer: number;
  breathPhase: number;
  afterimageTimer: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
  aiAggression: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  glow?: boolean;
  gravity?: number;
  kind: 'spark' | 'ember' | 'ring' | 'slash' | 'spore' | 'debris';
  angle?: number;
  arcSpread?: number;
  facing?: 1 | -1;
}

export interface Projectile {
  id: string;
  ownerUid: string;
  team: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockback: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  piercing: boolean;
  hitUids: Set<string>;
  style: 'magma_wave' | 'neon_bolt' | 'nova_pillar';
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  vy: number;
  value: string;
  color: string;
  life: number;
  maxLife: number;
  crit: boolean;
}

export interface InputState {
  moveX: number; // -1 to 1
  jumpPressed: boolean;
  dashPressed: boolean;
  basicPressed: boolean;
  skill1Pressed: boolean;
  skill2Pressed: boolean;
  skill3Pressed: boolean;
}

export interface CombatHudSnapshot {
  mode: GameMode;
  player: {
    fighterId: FighterId;
    name: string;
    hp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    skillCooldowns: [number, number, number];
    skillMaxCooldowns: [number, number, number];
    comboCount: number;
  };
  opponent?: {
    fighterId: FighterId;
    name: string;
    hp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
  };
  survival: {
    wave: number;
    kills: number;
    waveBannerTimer: number;
    remainingInWave: number;
  };
  matchTime: number;
  result: MatchResult | null;
}

export interface MatchResult {
  victory: boolean;
  mode: GameMode;
  kills: number;
  waveReached: number;
  durationSeconds: number;
  winnerName: string;
}
