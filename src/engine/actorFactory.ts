/** Lutador novo e lutador de volta ao começo do round. */
import type { CharacterId, FighterActor, PaletteId } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';

const GUARD_MAX = 100;

/** Parado, no chão, sem nada em andamento. Vale para quem acabou de entrar e para quem começa um round. */
const atRest = () => ({
  y: 0,
  vx: 0,
  vy: 0,
  comboStep: 0,
  repeatedAttacks: 0,
  throwEscapeTimer: 0,
  comboResetTimer: 0,
  hitstunChainCount: 0,
  hitstunChainResetTimer: 0,
  attackCooldown: 0,
  dashCooldown: 0,
  dashTimer: 0,
  specialCooldowns: [0, 0, 0] as FighterActor['specialCooldowns'],
  hitstunFrames: 0,
  hitFlashFrames: 0,
  invulnFrames: 0,
  superArmorFrames: 0,
  isBlocking: false,
  parryWindowFrames: 0,
  parryCounterFrames: 0,
  blockCooldown: 0,
  consecutiveBlockTime: 0,
  guardCrushFrames: 0,
  guardRegenDelay: 0,
  throwStartupFrames: 0,
  throwTechWindowFrames: 0,
  throwWhiffFrames: 0,
  throwCooldown: 0,
  airTechReady: false,
  airTechCooldown: 0,
  airTechSpinFrames: 0,
  airHits: 0,
  launching: false,
  diving: false,
  landLagFrames: 0,
  statuses: [] as FighterActor['statuses'],
  chargeTime: 0,
  chargeReleaseLevel: 0 as const,
  chargePulseTimer: 0,
  chargeMaxNotified: false,
  deathHoldTimer: 0.75,
});

export interface NewActor {
  uid: string;
  characterId: CharacterId;
  team: 'p1' | 'p2';
  x: number;
  facing: 1 | -1;
  isBoss: boolean;
  palette: PaletteId;
  maxHp: number;
  tintFilter?: string;
}

export function newActor(who: NewActor): FighterActor {
  const { characterId, team, maxHp } = who;
  const spec = CHARACTERS_DB[characterId];
  const isBoss = who.isBoss || spec.isBoss;
  const guardMax = spec.aiGuard && team === 'p2' ? spec.aiGuard.guardMax : GUARD_MAX;
  return {
    ...atRest(),
    ...who,
    isBoss,
    hp: maxHp,
    trailHp: maxHp,
    energy: team === 'p1' ? 40 : 20,
    maxEnergy: 100,
    guardGauge: guardMax,
    guardMax,
    canUseSpecialsInHorde: spec.canUseSpecialsInHorde,
    allowedHordeSpecials: [...spec.allowedHordeSpecials],
    bossPhase: 1,
    drawScale: 1,
    state: 'idle',
    frameIndex: 0,
    frameTimer: 0,
    stateTriggerFired: false,
    moveHoldTime: 0,
    swing: null,
    telegraphHeld: 0,
    dropThroughTimer: 0,
    diveFrames: 0,
    afterimageCounter: 0,
    aiProfile: spec.aiProfile ?? (isBoss ? 'boss_multiphase' : 'rushdown'),
    aiGuardTimer: 0,
    aiReadSwing: false,
    aiCounter: false,
    aiDecisionTimer: 0.25,
    aiPreferredDist: spec.attackRange * 0.85,
    aiStrafeDir: 1,
  };
}

/** Volta ao começo do round. Quem chama ainda precisa pôr a animação de parado (`setActorState`). */
export function resetActor(actor: FighterActor, x: number, facing: 1 | -1, energy: number): void {
  Object.assign(actor, atRest(), {
    x,
    facing,
    energy,
    hp: actor.maxHp,
    trailHp: actor.maxHp,
    guardGauge: actor.guardMax,
    impactFrames: 0,
    activeDashRush: null,
  } satisfies Partial<FighterActor>);
}
