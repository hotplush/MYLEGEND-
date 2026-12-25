import type { DifficultyLevel, FighterActor } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import type { HordeOrder } from './hordeDirector';
import { DUEL_SKILLS, runDuelBrain, type DuelContext } from './duelBrain';

export interface AiSkill {
  /** Chance de reagir a cada golpe do jogador, antes de ele acertar */
  react: number;
  /** Somado à chance a cada golpe seguido que já levou: quem só aperta rápido é lido */
  reactPerHit: number;
  maxReact: number;
  /** Quando reage: parte que vira esquiva; o resto vira defesa */
  dodgeShare: number;
  /** Chance de a defesa sair perfeita (PARRY) */
  parry: number;
  /** Multiplica a chance de esquivar de projéteis e especiais */
  dodgeShots: number;
  /** Segundos até revidar depois de esquivar ou defender */
  counterDelay: number;
  /** Quadros em que o revide não é interrompido por golpe comum */
  counterArmor: number;
  /** Chance de o revide ser um especial, se houver um pronto */
  counterSpecial: number;
}

/** Defesa da CPU por dificuldade (valores provisórios). Vida e dano ficam em DIFFICULTY_TUNING. */
export const AI_SKILLS: Record<DifficultyLevel, AiSkill> = {
  normal: { react: 0.3, reactPerHit: 0.12, maxReact: 0.6, dodgeShare: 0, parry: 0.12, dodgeShots: 0, counterDelay: 0.08, counterArmor: 18, counterSpecial: 0.3 },
  hard: { react: 0.56, reactPerHit: 0.15, maxReact: 0.9, dodgeShare: 0.45, parry: 0.28, dodgeShots: 1, counterDelay: 0.05, counterArmor: 20, counterSpecial: 0.4 },
  insane: { react: 0.72, reactPerHit: 0.15, maxReact: 0.95, dodgeShare: 0.45, parry: 0.4, dodgeShots: 1.4, counterDelay: 0.03, counterArmor: 20, counterSpecial: 0.45 },
};

/** Inimigo comum da Horda reage menos que um lutador, porque vem em grupo. */
const MOB_REACT_SCALE = 0.45;

export interface AiEvalContext {
  skill: AiSkill;
  /** Lutador rival, chefe ou desafiante (não inimigo comum) */
  isRival: boolean;
  actor: FighterActor;
  target: FighterActor;
  dt: number;
  thinkScale: number;
  incomingThreat: boolean;
  isHordeMode?: boolean;
  onStartDash: (actor: FighterActor, dir: 1 | -1) => void;
  onStartAttack: (actor: FighterActor) => void;
  onStartThrow: (actor: FighterActor) => void;
  onAirTech: (actor: FighterActor) => void;
  onStartBlock: (actor: FighterActor, perfect: boolean) => void;
  onStartSpecial: (actor: FighterActor, idx: 0 | 1 | 2) => boolean;
  onSetState: (actor: FighterActor, state: 'idle' | 'walk' | 'run' | 'block') => void;
  onBossPhaseChange: (boss: FighterActor, newPhase: 2 | 3) => void;
  /** Horda: ordem do diretor (atacar ou cercar). `null` = age sozinho */
  order?: HordeOrder | null;
  /** Só no rival de verdade (1x1, Arcade, desafiante, chefe): liga o cérebro de duelo */
  duel?: Pick<DuelContext, 'arenaHalf' | 'shots' | 'heavy' | 'jump'> & { difficulty: DifficultyLevel };
}

function canUseHordeSpecial(actor: FighterActor, idx: 0 | 1 | 2, isHordeMode: boolean): boolean {
  if (!isHordeMode) return true;
  if (actor.isBoss) return true;
  if (!actor.canUseSpecialsInHorde) return false;
  if (actor.allowedHordeSpecials.length === 0) return true;
  const moveId: 'special1' | 'special2' | 'special3' =
    idx === 0 ? 'special1' : idx === 1 ? 'special2' : 'special3';
  return actor.allowedHordeSpecials.includes(moveId);
}

/**
 * ============================================================================
 * AI_PROFILES — PERFIS MODULARES E REUTILIZÁVEIS DE INTELIGÊNCIA ARTIFICIAL
 * ============================================================================
 * Basta definir `aiProfile: 'rushdown' | 'zoner' | 'bruiser' | 'boss_multiphase'`
 * no CHARACTERS_DB de qualquer lutador, inimigo ou chefe!
 */
export function evaluateModularAI(ctx: AiEvalContext): void {
  const { actor, target, dt, thinkScale, incomingThreat } = ctx;
  const isHordeMode = Boolean(ctx.isHordeMode);
  if (actor.state === 'death') return;

  // 1. AIR TECH: quando lançado ao ar e o hitstun inicial está terminando, tenta recuperação aérea por perfil!
  if (
    actor.y < -10 &&
    actor.airTechReady &&
    actor.hitstunFrames <= 2 &&
    actor.airTechCooldown <= 0 &&
    actor.guardCrushFrames <= 0
  ) {
    const techChance =
      actor.aiProfile === 'rushdown'
        ? 0.48
        : actor.aiProfile === 'zoner'
          ? 0.42
          : actor.aiProfile === 'boss_multiphase'
            ? actor.bossPhase >= 3
              ? 0.55
              : 0.35
            : 0.28;
    // Consome a tentativa deste lançamento (evita rolar 60x por segundo)
    actor.airTechReady = false;
    if (Math.random() < techChance) {
      ctx.onAirTech(actor);
      return;
    }
  }

  const stunned =
    actor.hitstunFrames > 0 || actor.guardCrushFrames > 0 || actor.throwWhiffFrames > 0 || actor.throwStartupFrames > 0;
  if (stunned && !ctx.duel) {
    actor.aiCounter = false;
    return;
  }

  // Chefe multi-fase verifica transições em 60% e 30% de HP
  if (actor.aiProfile === 'boss_multiphase' && actor.hp > 0 && !stunned) {
    const ratio = actor.hp / Math.max(1, actor.maxHp);
    if (ratio <= 0.3 && actor.bossPhase < 3) {
      actor.bossPhase = 3;
      ctx.onBossPhaseChange(actor, 3);
      return;
    }
    if (ratio <= 0.6 && actor.bossPhase < 2) {
      actor.bossPhase = 2;
      ctx.onBossPhaseChange(actor, 2);
      return;
    }
  }

  if (ctx.duel) {
    const { difficulty, ...tools } = ctx.duel;
    runDuelBrain({
      ...tools,
      skill: DUEL_SKILLS[difficulty],
      actor,
      target,
      dt,
      tempo: actor.bossPhase === 3 ? 0.6 : actor.bossPhase === 2 ? 0.8 : 1,
      dash: (dir) => ctx.onStartDash(actor, dir),
      attack: () => ctx.onStartAttack(actor),
      grab: () => ctx.onStartThrow(actor),
      block: (perfect) => ctx.onStartBlock(actor, perfect),
      special: (idx) => ctx.onStartSpecial(actor, idx),
      setState: (state) => ctx.onSetState(actor, state),
    });
    return;
  }

  const busy = actor.state === 'attack' || actor.state === 'heavy' || actor.state === 'dash' || actor.state.startsWith('special');
  if (busy) return;

  const spec = CHARACTERS_DB[actor.characterId];
  const dx = target.x - actor.x;
  const dist = Math.abs(dx);
  const dir: 1 | -1 = dx >= 0 ? 1 : -1;
  // Com a guarda erguida não vira: dá para passar com Dash e acertar pelas costas
  if (!(actor.aiGuardTimer > 0 && actor.isBlocking)) actor.facing = dir;

  // Guarda levantada (ex.: Bruto): segura parado até o tempo acabar ou a guarda quebrar
  if (actor.aiGuardTimer > 0) {
    actor.aiGuardTimer = actor.isBlocking ? Math.max(0, actor.aiGuardTimer - dt) : 0;
    if (actor.aiGuardTimer > 0) {
      actor.vx *= 0.5;
      if (actor.y === 0) ctx.onSetState(actor, 'block');
      return;
    }
    actor.isBlocking = false;
    ctx.onSetState(actor, 'idle');
  }

  // Voador: paira a meia distância e mergulha; nunca agarra nem usa dash de chão
  if (spec.isFlying) {
    ctx.onSetState(actor, 'walk');
    if (dist > 118) actor.vx = dir * spec.runSpeed;
    else if (dist < 64) actor.vx = -dir * spec.walkSpeed;
    else actor.vx *= 0.86;
    actor.aiDecisionTimer -= dt;
    if (actor.aiDecisionTimer <= 0 && actor.y < -55 && dist <= 124) {
      actor.aiDecisionTimer = (1.3 + Math.random() * 0.9) * thinkScale;
      ctx.onStartAttack(actor);
    }
    return;
  }

  // Lê o golpe do jogador: uma tentativa por golpe, antes de ele acertar
  const swinging =
    (target.state === 'attack' || target.state === 'heavy') && !target.stateTriggerFired;
  if (!swinging) {
    actor.aiReadSwing = false;
  } else if (
    !actor.aiReadSwing &&
    actor.y === 0 &&
    dist <= CHARACTERS_DB[target.characterId].attackRange + 34 &&
    dx * target.facing <= 0
  ) {
    actor.aiReadSwing = true;
    const chance =
      Math.min(ctx.skill.maxReact, ctx.skill.react + ctx.skill.reactPerHit * actor.hitstunChainCount) *
      (ctx.isRival ? 1 : MOB_REACT_SCALE);
    if (Math.random() < chance) {
      const canDodge = actor.dashCooldown <= 0;
      // Golpe pesado quebra a defesa; inimigo comum só esquiva
      const canBlock =
        ctx.isRival && target.state !== 'heavy' && actor.guardGauge >= actor.guardMax * 0.3;
      if (canDodge && (!canBlock || Math.random() < ctx.skill.dodgeShare)) {
        actor.aiDecisionTimer = ctx.skill.counterDelay;
        actor.aiCounter = true;
        // Passa por trás do jogador; quem luta de longe recua
        ctx.onStartDash(actor, actor.aiProfile === 'zoner' ? (-dir as 1 | -1) : dir);
        return;
      }
      if (canBlock) {
        actor.aiDecisionTimer = ctx.skill.counterDelay;
        actor.aiCounter = true;
        actor.aiGuardTimer = 0.26;
        ctx.onStartBlock(actor, Math.random() < ctx.skill.parry);
        return;
      }
    }
  }

  // Revide: defendeu ou esquivou, agora a vez é dele
  if (actor.aiCounter && actor.y === 0 && dist <= spec.attackRange + 10) {
    actor.aiDecisionTimer -= dt;
    if (actor.aiDecisionTimer > 0) return;
    actor.aiCounter = false;
    actor.aiDecisionTimer = 0.1;
    if (ctx.isRival && Math.random() < ctx.skill.counterSpecial) {
      for (const idx of [0, 1, 2] as const) {
        if (actor.specialCooldowns[idx] <= 0 && ctx.onStartSpecial(actor, idx)) return;
      }
    }
    actor.superArmorFrames = Math.max(actor.superArmorFrames, ctx.skill.counterArmor);
    ctx.onStartAttack(actor);
    return;
  }

  // Sem a vez de atacar: cerca o jogador. Se ele chegar perto, briga
  if (ctx.order && !ctx.order.attack && dist > spec.attackRange * 0.8) {
    const gap = ctx.order.waitX - actor.x;
    if (Math.abs(gap) > 12) {
      const far = Math.abs(gap) > 70;
      actor.vx = Math.sign(gap) * (far ? spec.runSpeed * 0.94 : spec.walkSpeed);
      if (far) actor.facing = gap > 0 ? 1 : -1;
      if (actor.y === 0) ctx.onSetState(actor, far ? 'run' : 'walk');
    } else {
      actor.vx *= 0.6;
      if (actor.y === 0) ctx.onSetState(actor, 'idle');
    }
    return;
  }

  const specialsLockedInHorde = isHordeMode && !actor.isBoss && !actor.canUseSpecialsInHorde;

  // Movimento contínuo conforme o perfil (inimigos comuns sem especiais avançam para corpo-a-corpo)
  const effectiveProfile = specialsLockedInHorde && actor.aiProfile === 'zoner' ? 'rushdown' : actor.aiProfile;
  switch (effectiveProfile) {
    case 'rushdown': {
      if (dist > spec.attackRange * 0.8) {
        actor.vx = dir * spec.runSpeed * 0.94;
        if (actor.y === 0) ctx.onSetState(actor, 'run');
      } else {
        actor.vx *= 0.68;
        if (actor.y === 0) ctx.onSetState(actor, 'idle');
      }
      break;
    }

    case 'zoner': {
      const minComfort = 128;
      const maxComfort = 230;
      if (dist < minComfort) {
        // Recua mantendo o rosto virado para o alvo
        actor.vx = -dir * spec.runSpeed * 0.78;
        if (actor.y === 0) ctx.onSetState(actor, 'walk');
      } else if (dist > maxComfort) {
        actor.vx = dir * spec.walkSpeed * 1.05;
        if (actor.y === 0) ctx.onSetState(actor, 'walk');
      } else {
        actor.vx *= 0.65;
        if (actor.y === 0) ctx.onSetState(actor, 'idle');
      }
      break;
    }

    case 'bruiser': {
      if (dist > spec.attackRange * 0.88) {
        actor.vx = dir * spec.walkSpeed * 1.18;
        if (actor.y === 0) ctx.onSetState(actor, 'walk');
      } else {
        actor.vx *= 0.7;
        if (actor.y === 0) ctx.onSetState(actor, 'idle');
      }
      break;
    }

    case 'boss_multiphase': {
      const speedMult = actor.bossPhase === 3 ? 1.18 : actor.bossPhase === 2 ? 1.0 : 0.82;
      if (dist > spec.attackRange * 0.86) {
        actor.vx = dir * spec.runSpeed * speedMult;
        if (actor.y === 0) ctx.onSetState(actor, actor.bossPhase >= 2 ? 'run' : 'walk');
      } else {
        actor.vx *= 0.7;
        if (actor.y === 0) ctx.onSetState(actor, 'idle');
      }
      break;
    }
  }

  actor.aiDecisionTimer -= dt;
  if (actor.aiDecisionTimer > 0) return;

  // Ritmo de decisão por perfil (boss acelera nas fases 2 e 3!)
  const phaseScale =
    actor.aiProfile === 'boss_multiphase'
      ? actor.bossPhase === 3
        ? 0.58
        : actor.bossPhase === 2
          ? 0.76
          : 1.0
      : 1.0;

  actor.aiDecisionTimer =
    (actor.aiProfile === 'rushdown'
      ? 0.18 + Math.random() * 0.16
      : actor.aiProfile === 'zoner'
        ? 0.32 + Math.random() * 0.25
        : actor.aiProfile === 'bruiser'
          ? 0.26 + Math.random() * 0.2
          : 0.34 + Math.random() * 0.22) *
    thinkScale *
    phaseScale;

  // Inimigos com guarda reagem a golpes próximos (contra-jogo: insistir até quebrar, agarrar ou golpe carregado)
  if (spec.aiGuard && actor.y === 0 && dist <= 120 && actor.guardGauge >= actor.guardMax * 0.5) {
    const underAttack = target.state === 'attack' || target.state === 'heavy' || incomingThreat;
    if (underAttack && Math.random() < spec.aiGuard.chance) {
      actor.isBlocking = true;
      actor.aiGuardTimer = spec.aiGuard.duration;
      ctx.onSetState(actor, 'block');
      return;
    }
  }

  // 2. PUNIÇÃO DE AGARRÃO (THROW) CONTRA JOGADORES EXCESSIVAMENTE DEFENSIVOS!
  if (dist <= 54 && actor.y === 0 && target.y === 0 && actor.throwCooldown <= 0) {
    const targetTurtling = target.isBlocking && target.consecutiveBlockTime >= 0.38;
    const throwChance = targetTurtling
      ? actor.aiProfile === 'rushdown'
        ? 0.65
        : actor.aiProfile === 'bruiser'
          ? 0.58
          : actor.aiProfile === 'boss_multiphase'
            ? 0.52
            : 0.3
      : actor.aiProfile === 'rushdown' || actor.aiProfile === 'bruiser'
        ? 0.14
        : 0.06;
    if (Math.random() < throwChance) {
      ctx.onStartThrow(actor);
      return;
    }
  }

  // Reação defensiva / esquiva contra ameaças
  if (incomingThreat && actor.dashCooldown <= 0) {
    const dodgeChance =
      actor.aiProfile === 'rushdown' ? 0.64 : actor.aiProfile === 'zoner' ? 0.52 : 0.3;
    if (Math.random() < dodgeChance * ctx.skill.dodgeShots) {
      ctx.onStartDash(actor, actor.aiProfile === 'zoner' ? (-dir as 1 | -1) : dir);
      return;
    }
  }

  // Escolha de ações conforme perfil (respeitando bloqueio de especiais no Modo Horda)
  if (effectiveProfile === 'rushdown') {
    if (dist > 155 && actor.dashCooldown <= 0 && Math.random() < 0.55) {
      ctx.onStartDash(actor, dir);
      return;
    }
    if (canUseHordeSpecial(actor, 1, isHordeMode) && dist < 130 && actor.specialCooldowns[1] <= 0 && Math.random() < 0.45) {
      if (ctx.onStartSpecial(actor, 1)) return;
    }
    if (dist <= spec.attackRange + 8 && actor.attackCooldown <= 0) {
      ctx.onStartAttack(actor);
      return;
    }
    if (canUseHordeSpecial(actor, 0, isHordeMode) && dist < 240 && actor.specialCooldowns[0] <= 0 && Math.random() < 0.4) {
      if (ctx.onStartSpecial(actor, 0)) return;
    }
    if (canUseHordeSpecial(actor, 2, isHordeMode) && dist < 210 && actor.specialCooldowns[2] <= 0 && Math.random() < 0.32) {
      ctx.onStartSpecial(actor, 2);
    }
    return;
  }

  if (effectiveProfile === 'zoner') {
    if (ctx.skill.dodgeShots > 0 && dist < 78 && actor.dashCooldown <= 0 && Math.random() < 0.55) {
      ctx.onStartDash(actor, -dir as 1 | -1);
      return;
    }
    if (canUseHordeSpecial(actor, 0, isHordeMode) && dist >= 90 && dist <= 310 && actor.specialCooldowns[0] <= 0 && Math.random() < 0.65) {
      if (ctx.onStartSpecial(actor, 0)) return;
    }
    if (canUseHordeSpecial(actor, 2, isHordeMode) && dist >= 110 && dist <= 340 && actor.specialCooldowns[2] <= 0 && Math.random() < 0.35) {
      if (ctx.onStartSpecial(actor, 2)) return;
    }
    if (dist <= spec.attackRange + 6 && actor.attackCooldown <= 0) {
      ctx.onStartAttack(actor);
    }
    return;
  }

  if (effectiveProfile === 'bruiser') {
    if (canUseHordeSpecial(actor, 2, isHordeMode) && dist < 165 && actor.specialCooldowns[2] <= 0 && Math.random() < 0.46) {
      if (ctx.onStartSpecial(actor, 2)) return;
    }
    if (canUseHordeSpecial(actor, 1, isHordeMode) && dist > 75 && dist < 290 && actor.specialCooldowns[1] <= 0 && Math.random() < 0.5) {
      if (ctx.onStartSpecial(actor, 1)) return;
    }
    if (canUseHordeSpecial(actor, 0, isHordeMode) && dist < 210 && actor.specialCooldowns[0] <= 0 && Math.random() < 0.48) {
      if (ctx.onStartSpecial(actor, 0)) return;
    }
    if (dist <= spec.attackRange + 8 && actor.attackCooldown <= 0) {
      ctx.onStartAttack(actor);
    }
    return;
  }

  // boss_multiphase (alterna padrões de acordo com Fase 1 / 2 / 3)
  if (canUseHordeSpecial(actor, 2, isHordeMode) && actor.bossPhase >= 2 && dist < 175 && actor.specialCooldowns[2] <= 0 && Math.random() < 0.52) {
    if (ctx.onStartSpecial(actor, 2)) return;
  }
  if (canUseHordeSpecial(actor, 1, isHordeMode) && dist > 80 && dist < 300 && actor.specialCooldowns[1] <= 0 && Math.random() < 0.5) {
    if (ctx.onStartSpecial(actor, 1)) return;
  }
  if (canUseHordeSpecial(actor, 0, isHordeMode) && dist < 240 && actor.specialCooldowns[0] <= 0 && Math.random() < 0.55) {
    if (ctx.onStartSpecial(actor, 0)) return;
  }
  if (actor.bossPhase === 3 && dist > 160 && actor.dashCooldown <= 0 && Math.random() < 0.45) {
    ctx.onStartDash(actor, dir);
    return;
  }
  if (dist <= spec.attackRange + 10 && actor.attackCooldown <= 0) {
    ctx.onStartAttack(actor);
  }
}
