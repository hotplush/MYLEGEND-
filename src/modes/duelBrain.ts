import type { CharacterId, DifficultyLevel, FighterActor, SpecialMoveSpec } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import type { Random } from '../engine/dice';

/**
 * ============================================================================
 * CÉREBRO DO RIVAL (1x1, Arcade e desafiantes da Horda)
 * ============================================================================
 * Três camadas, sem truque de ler o botão do jogador:
 *   1. PERCEBER: vê o jogador com atraso (`seeDelay`), como uma pessoa.
 *   2. APRENDER: conta o que o jogador costuma fazer de perto e de longe, e lembra entre os rounds.
 *   3. DECIDIR: sorteia entre jogadas com peso (rondar, isca, entrar, pular, agarrar, defender...).
 * Dificuldade muda o tempo de reação, a leitura e os erros. Vida e dano ficam no motor.
 */
export interface DuelSkill {
  /** Quadros até enxergar o que o jogador fez (15 = 0,25 s) */
  seeDelay: number;
  /** Chance de reagir a um golpe que deu tempo de ver */
  react: number;
  /** Chance de a defesa por reflexo sair perfeita (PARRY) */
  parry: number;
  /** Quanto usa o que aprendeu sobre o jogador para adivinhar a próxima ação */
  read: number;
  /** Chance de castigar um golpe que o jogador errou */
  punish: number;
  /** Quadros em que o revide depois de defender não é interrompido por golpe comum */
  counterArmor: number;
  /** Chance de emendar um especial depois de acertar a sequência */
  cancel: number;
  /** Chance de hesitar em vez de agir: é a abertura do jogador */
  hesitate: number;
  /** Segundos entre decisões */
  think: number;
}

export const DUEL_SKILLS: Record<DifficultyLevel, DuelSkill> = {
  normal: { seeDelay: 16, react: 0.42, parry: 0.06, read: 0.3, punish: 0.4, counterArmor: 10, cancel: 0.25, hesitate: 0.24, think: 0.3 },
  hard: { seeDelay: 12, react: 0.62, parry: 0.14, read: 0.5, punish: 0.65, counterArmor: 14, cancel: 0.45, hesitate: 0.1, think: 0.22 },
  insane: { seeDelay: 9, react: 0.8, parry: 0.24, read: 0.7, punish: 0.85, counterArmor: 18, cancel: 0.65, hesitate: 0.03, think: 0.15 },
};

type Habit = 'attack' | 'throw' | 'block' | 'jump' | 'retreat' | 'shoot';
type Plan = 'neutral' | 'strafe' | 'bait' | 'enter' | 'dashIn' | 'jumpIn' | 'throw' | 'guard' | 'retreat' | 'punish';

interface Snapshot {
  x: number;
  y: number;
  vy: number;
  state: FighterActor['state'];
  fired: boolean;
  blocking: boolean;
  charging: boolean;
  open: boolean;
  /** Muda a cada ação nova do jogador, para reagir uma vez só */
  actionId: number;
}

interface Brain {
  seen: Snapshot[];
  habits: Record<Habit, number>;
  lastState: FighterActor['state'];
  lastFrame: number;
  lastFired: boolean;
  actionId: number;
  handledId: number;
  punishedId: number;
  handledShots: WeakSet<object>;
  plan: Plan;
  planTimer: number;
  guardTimer: number;
  gaugeAtGuard: number;
  /** Enquanto > 0, está no revide e não volta a se encolher */
  commit: number;
  wasHit: boolean;
  strafeDir: 1 | -1;
  strafeTimer: number;
  /** Golpes que ainda quer encadear nesta sequência */
  chain: number;
  hpAtSwing: number;
  lastPlans: Plan[];
}

export interface DuelContext {
  skill: DuelSkill;
  actor: FighterActor;
  target: FighterActor;
  dt: number;
  random: Random;
  arenaHalf: number;
  /** Mais rápido nas fases finais de um chefe */
  tempo: number;
  shots: ReadonlyArray<{ team: string; x: number; y: number; vx: number }>;
  dash: (dir: 1 | -1) => void;
  attack: () => void;
  heavy: (max: boolean) => void;
  grab: () => void;
  block: (perfect: boolean) => void;
  special: (idx: 0 | 1 | 2) => boolean;
  jump: (dir: number) => void;
  setState: (state: 'idle' | 'walk' | 'run' | 'block') => void;
}

const brains = new WeakMap<FighterActor, Brain>();

function newBrain(): Brain {
  return {
    seen: [],
    // Palpite inicial: quem joga costuma bater
    habits: { attack: 2, throw: 0.6, block: 1, jump: 0.6, retreat: 0.6, shoot: 0.8 },
    lastState: 'idle',
    lastFrame: 0,
    lastFired: false,
    actionId: 0,
    handledId: 0,
    punishedId: 0,
    handledShots: new WeakSet(),
    plan: 'neutral',
    planTimer: 0.3,
    guardTimer: 0,
    gaugeAtGuard: 0,
    commit: 0,
    wasHit: false,
    strafeDir: 1,
    strafeTimer: 0,
    chain: 0,
    hpAtSwing: 0,
    lastPlans: [],
  };
}

const isSwing = (s: string) => s === 'attack' || s === 'heavy' || s.startsWith('special');

/** Distâncias em que cada especial costuma acertar, tiradas da própria ficha do golpe. */
const rangeCache = new Map<string, [number, number]>();
export function specialRange(id: CharacterId, move: SpecialMoveSpec): [number, number] {
  const key = `${id}:${move.id}`;
  const cached = rangeCache.get(key);
  if (cached) return cached;
  let min = 0;
  let max = 0;
  const muzzle = move.muzzleOffsetX ?? 22;
  if (move.vfxKind === 'plasma_beam' || move.vfxKind === 'magma_beam') max = 330;
  for (const m of move.modules ?? []) {
    if (m.kind === 'projectile') {
      if (m.trajectory === 'arc') {
        min = 50;
        max = Math.max(max, 190);
      } else {
        max = Math.max(max, Math.min(290, m.speed * 0.8));
      }
    } else if (m.kind === 'ground_eruptions') max = Math.max(max, 300);
    else if (m.kind === 'multi_slash') max = Math.max(max, m.targetNearestEnemy ? 220 : (m.offsetX ?? 62) + m.range * 0.75);
    else if (m.kind === 'dash_attack') max = Math.max(max, m.speed * m.duration * 0.85);
    else if (m.kind === 'melee_launcher') max = Math.max(max, m.range);
  }
  if (max === 0) max = muzzle + 95;
  const range: [number, number] = [min, max];
  rangeCache.set(key, range);
  return range;
}

function learn(brain: Brain, habit: Habit): void {
  for (const k of Object.keys(brain.habits) as Habit[]) brain.habits[k] = Math.max(0.15, brain.habits[k] * 0.93);
  brain.habits[habit] += 1;
}

/** Dá para bater nele agora: errou, foi quebrado ou o golpe já passou. */
export const estaAberto = (target: FighterActor): boolean =>
  target.guardCrushFrames > 4 ||
  target.throwWhiffFrames > 4 ||
  (target.hitstunFrames > 12 && target.y > -6) ||
  (isSwing(target.state) && target.stateTriggerFired && !target.swing?.live);

/** Tira uma "foto" do jogador e aprende com cada ação nova. */
function observe(brain: Brain, actor: FighterActor, target: FighterActor, delay: number): Snapshot | null {
  const fresh =
    target.state !== brain.lastState ||
    (isSwing(target.state) && (target.frameIndex < brain.lastFrame || (brain.lastFired && !target.stateTriggerFired)));
  if (fresh) {
    brain.actionId += 1;
    const dist = Math.abs(target.x - actor.x);
    const away = (target.x - actor.x) * target.vx > 0;
    if (target.throwStartupFrames > 0) learn(brain, 'throw');
    else if (target.state === 'attack' || target.state === 'heavy') learn(brain, 'attack');
    else if (target.state.startsWith('special')) learn(brain, dist > 120 ? 'shoot' : 'attack');
    else if (target.state === 'block') learn(brain, 'block');
    else if (target.state === 'jump' && target.vy < 0 && brain.lastState !== 'hit') learn(brain, 'jump');
    else if (target.state === 'dash' && away) learn(brain, 'retreat');
  }
  brain.lastState = target.state;
  brain.lastFrame = target.frameIndex;
  brain.lastFired = target.stateTriggerFired;
  brain.seen.push({
    x: target.x,
    y: target.y,
    vy: target.vy,
    state: target.state,
    fired: target.stateTriggerFired,
    blocking: target.isBlocking,
    charging: target.chargeTime > 0.3,
    open: estaAberto(target),
    actionId: brain.actionId,
  });
  while (brain.seen.length > delay + 1) brain.seen.shift();
  return brain.seen.length > delay ? brain.seen[0] : null;
}

function pickWeighted<T>(random: Random, options: Array<[T, number]>): T {
  let total = 0;
  for (const [, w] of options) total += Math.max(0, w);
  let roll = random() * total;
  for (const [value, w] of options) {
    roll -= Math.max(0, w);
    if (roll <= 0) return value;
  }
  return options[0][0];
}

/** Adivinha o que o jogador faz agora, de perto, pelo costume dele. */
function guess(random: Random, brain: Brain): Habit {
  const { habits } = brain;
  return pickWeighted<Habit>(random, [
    ['attack', habits.attack],
    ['throw', habits.throw],
    ['block', habits.block],
    ['jump', habits.jump],
    ['retreat', habits.retreat],
  ]);
}

/** Melhor especial pronto para esta distância; `spend` libera o mais forte. */
function readySpecial(random: Random, actor: FighterActor, dist: number, spend: boolean): 0 | 1 | 2 | null {
  const { specials } = CHARACTERS_DB[actor.characterId];
  const order = (spend ? [2, 1, 0] : random() < 0.5 ? [0, 1] : [1, 0]) as Array<0 | 1 | 2>;
  for (const idx of order) {
    if (actor.specialCooldowns[idx] > 0) continue;
    const [min, max] = specialRange(actor.characterId, specials[idx]);
    if (dist >= min && dist <= max) return idx;
  }
  return null;
}

export function runDuelBrain(ctx: DuelContext): void {
  const { actor, target, dt, skill, random } = ctx;
  let brain = brains.get(actor);
  if (!brain) brains.set(actor, (brain = newBrain()));

  const view = observe(brain, actor, target, skill.seeDelay);
  if (actor.hitstunFrames > 0 || actor.guardCrushFrames > 0 || actor.throwWhiffFrames > 0 || actor.throwStartupFrames > 0) {
    brain.guardTimer = 0;
    brain.chain = 0;
    brain.plan = 'neutral';
    brain.planTimer = Math.min(brain.planTimer, 0.08);
    brain.wasHit = actor.hitstunFrames > 0;
    return;
  }
  if (!view || target.state === 'death') {
    actor.vx *= 0.7;
    if (actor.y === 0) ctx.setState('idle');
    return;
  }

  const spec = CHARACTERS_DB[actor.characterId];
  const foeSpec = CHARACTERS_DB[target.characterId];
  const dx = target.x - actor.x;
  const dist = Math.abs(dx);
  const dir: 1 | -1 = dx >= 0 ? 1 : -1;
  const reach = spec.attackRange;
  const foeReach = foeSpec.attackRange;
  const grounded = actor.y === 0;
  const zoner = actor.aiProfile === 'zoner';
  const cornered = ctx.arenaHalf - Math.abs(actor.x) < 60 && Math.sign(actor.x) === -dir;

  // ---------- No meio de um golpe: decide só se continua a sequência ----------
  if (actor.state === 'attack') {
    if (!actor.stateTriggerFired || actor.frameIndex < 2 || !grounded) return;
    const hit = target.hitstunFrames > 0 && target.hp < brain.hpAtSwing;
    const guarded = view.blocking || target.isBlocking;
    if (hit && target.invulnFrames <= 0 && brain.chain > 0 && dist <= reach + 6) {
      if (actor.attackCooldown > 0) return;
      brain.chain -= 1;
      brain.hpAtSwing = target.hp;
      actor.facing = dir;
      ctx.attack();
      return;
    }
    if (hit && brain.chain === 0 && random() < skill.cancel) {
      brain.chain = -1;
      const sp = readySpecial(random, actor, dist + 24, actor.hp < actor.maxHp * 0.5 || target.hp < target.maxHp * 0.3);
      if (sp !== null && ctx.special(sp)) return;
    }
    if (guarded && brain.chain > 0) {
      // Bateu na defesa: para de insistir. O agarrão resolve, se estiver perto
      brain.chain = -1;
      brain.plan = dist <= 50 && random() < 0.35 + skill.read * 0.5 ? 'throw' : 'retreat';
      brain.planTimer = 0.35;
    }
    return;
  }
  if (actor.state === 'heavy' || actor.state === 'dash' || actor.state.startsWith('special')) return;

  // ---------- Defendendo ----------
  if (brain.guardTimer > 0) {
    brain.guardTimer -= dt;
    if (actor.guardGauge < brain.gaugeAtGuard - 1) {
      // Defendeu um golpe: agora a vez é dele, se tiver reflexo para isso
      brain.gaugeAtGuard = -1;
      brain.guardTimer = 0;
      if (random() < skill.punish + 0.15) {
        actor.superArmorFrames = Math.max(actor.superArmorFrames, skill.counterArmor);
        brain.plan = 'punish';
        brain.planTimer = 0.4;
        brain.commit = 0.45;
      }
    }
    // Solta a guarda se o jogador só está esperando ou veio agarrar
    const stillThreat = isSwing(view.state) || dist < foeReach + 26;
    if (brain.guardTimer > 0 && stillThreat && actor.guardGauge > actor.guardMax * 0.14) {
      actor.vx *= 0.5;
      ctx.setState('block');
      return;
    }
    brain.guardTimer = 0;
    actor.isBlocking = false;
    ctx.setState('idle');
    // Depois de defender, castiga quem ficou exposto
    if (view.open && dist < reach + 46 && random() < skill.punish) {
      brain.plan = 'punish';
      brain.planTimer = 0.4;
    }
  }
  actor.isBlocking = false;
  actor.facing = dir;

  const startGuard = (seconds: number, perfect = false) => {
    brain.guardTimer = seconds;
    brain.gaugeAtGuard = actor.guardGauge;
    brain.plan = 'neutral';
    ctx.block(perfect);
  };
  const swing = (hits: number) => {
    brain.chain = hits - 1;
    brain.hpAtSwing = target.hp;
    actor.facing = dir;
    ctx.attack();
  };

  // Se soltou da sequência do jogador (REAÇÃO!): parte para cima
  if (actor.aiCounter) {
    actor.aiCounter = false;
    brain.wasHit = false;
    brain.plan = 'punish';
    brain.planTimer = 0.45;
    brain.commit = 0.45;
  }

  // ---------- No ar: bate na descida ----------
  if (!grounded) {
    if (brain.plan === 'jumpIn') {
      actor.vx = dir * spec.runSpeed * (dist > 26 ? 0.92 : 0.2);
      if (actor.vy > 20 && actor.y > -56 && dist <= reach + 4 && actor.attackCooldown <= 0) {
        swing(1);
        brain.plan = 'enter';
        brain.planTimer = 0.4;
      }
    }
    return;
  }

  // Acabou de apanhar: sabe que vem mais, então defende, sai ou devolve
  if (brain.wasHit) {
    brain.wasHit = false;
    if (dist < foeReach + 30 && random() < skill.react + 0.15) {
      const roll = random();
      const sp = readySpecial(random, actor, dist, true);
      if (roll < 0.5) startGuard(0.24, random() < skill.parry);
      else if (roll < 0.72 && actor.dashCooldown <= 0) ctx.dash((cornered ? dir : -dir) as 1 | -1);
      else if (sp !== null && ctx.special(sp)) return;
      else if (dist <= reach && actor.attackCooldown <= 0) swing(3);
      return;
    }
  }

  // ---------- Reflexos: o que já deu tempo de enxergar ----------
  for (const shot of ctx.shots) {
    if (shot.team === actor.team || brain.handledShots.has(shot) || (actor.x - shot.x) * shot.vx <= 0) continue;
    const eta = Math.abs(actor.x - shot.x) / Math.max(60, Math.abs(shot.vx));
    if (eta > 0.34) continue;
    brain.handledShots.add(shot);
    if (random() > skill.react + 0.12) continue;
    const roll = random();
    if (roll < 0.4 && eta > 0.16) {
      brain.plan = dist < 210 ? 'jumpIn' : 'neutral';
      ctx.jump(dir);
    } else if (roll < 0.68 && actor.dashCooldown <= 0) {
      ctx.dash(dir);
      brain.plan = 'enter';
      brain.planTimer = 0.5;
    } else startGuard(0.34, random() < skill.parry);
    return;
  }

  brain.commit -= dt;
  if (brain.commit <= 0 && view.actionId !== brain.handledId) {
    const inReach = dist <= foeReach + 34;
    if (view.y < -24 && view.vy > -120 && dist < 100) {
      // Antiaéreo: acerta quem cai em cima; se não der, defende
      brain.handledId = view.actionId;
      if (random() < skill.react) {
        if (Math.abs(target.y - actor.y) <= 56 && dist <= reach && actor.attackCooldown <= 0) swing(2);
        else startGuard(0.3);
        return;
      }
    } else if (view.charging && dist < foeReach + 80) {
      // Golpe carregado quebra defesa: sai de perto ou interrompe
      brain.handledId = view.actionId;
      if (random() < skill.react) {
        if (dist <= reach && actor.attackCooldown <= 0) swing(3);
        else if (actor.dashCooldown <= 0) ctx.dash((cornered ? dir : -dir) as 1 | -1);
        return;
      }
    } else if (view.state.startsWith('special') && dist < 210) {
      brain.handledId = view.actionId;
      if (random() < skill.react) {
        if (actor.dashCooldown <= 0 && random() < 0.5) ctx.dash(dist < 120 ? dir : ((cornered ? dir : -dir) as 1 | -1));
        else startGuard(0.5, random() < skill.parry);
        return;
      }
    } else if (view.state === 'attack' && inReach && (target.x - actor.x) * target.facing <= 0) {
      // Vê o primeiro golpe e defende o resto da sequência; quem repete é mais lido
      brain.handledId = view.actionId;
      const spam = Math.min(0.3, brain.habits.attack * 0.025);
      if (random() < skill.react + spam && actor.guardGauge > actor.guardMax * 0.25) {
        startGuard(0.24, random() < skill.parry);
        return;
      }
    }
  }

  // ---------- Castigo: o jogador errou ou ficou aberto ----------
  if (view.open && target.invulnFrames <= 0 && brain.punishedId !== view.actionId && dist < reach + 120) {
    brain.punishedId = view.actionId;
    if (random() < skill.punish) {
      brain.plan = 'punish';
      brain.planTimer = 0.42;
    }
  }

  const wantsKill = target.hp < target.maxHp * 0.22;
  brain.planTimer -= dt;

  // ---------- Executa o plano atual ----------
  switch (brain.plan) {
    case 'punish':
    case 'enter': {
      if (dist <= reach * 0.92) {
        if (actor.attackCooldown > 0) break;
        const longOpen = target.guardCrushFrames > 16 || target.hitstunFrames > 22;
        if (brain.plan === 'punish' && longOpen && random() < 0.6) ctx.heavy(true);
        else swing(brain.plan === 'punish' || random() < 0.6 ? 3 : 2);
        brain.plan = 'neutral';
        brain.planTimer = ctx.skill.think * 0.5;
        return;
      }
      if (brain.planTimer > 0) {
        if (brain.plan === 'punish' && dist > reach + 34 && actor.dashCooldown <= 0) {
          ctx.dash(dir);
          return;
        }
        actor.vx = dir * spec.runSpeed;
        ctx.setState('run');
        return;
      }
      break;
    }
    case 'dashIn':
      brain.plan = 'enter';
      brain.planTimer = 0.45;
      if (actor.dashCooldown <= 0) {
        ctx.dash(dir);
        return;
      }
      break;
    case 'throw':
      if (dist <= 44 && target.y > -10 && actor.throwCooldown <= 0) {
        ctx.grab();
        brain.plan = 'neutral';
        brain.planTimer = 0.2;
        return;
      }
      if (brain.planTimer > 0) {
        actor.vx = dir * spec.runSpeed * 0.9;
        ctx.setState('run');
        return;
      }
      break;
    case 'bait': {
      // Entra no alcance do jogador e sai, para ele errar o golpe
      const edge = foeReach + 12;
      if (brain.planTimer > 0) {
        const goingIn = dist > edge && brain.strafeDir === 1;
        if (!goingIn) brain.strafeDir = -1;
        actor.vx = (goingIn ? dir : -dir) * spec.walkSpeed * (goingIn ? 1.25 : 1.35);
        ctx.setState('walk');
        return;
      }
      break;
    }
    case 'retreat':
      if (brain.planTimer > 0 && !cornered && dist < 230) {
        actor.vx = -dir * spec.walkSpeed * 1.3;
        ctx.setState('walk');
        return;
      }
      break;
    default: {
      // Ronda: nunca fica plantado. Procura a distância em que o jogador não alcança
      brain.strafeTimer -= dt;
      const ideal = zoner ? 175 : foeReach + 40;
      if (brain.strafeTimer <= 0) {
        brain.strafeTimer = 0.18 + random() * 0.34;
        const drift = dist > ideal + 26 ? 0.85 : dist < ideal - 14 ? 0.2 : 0.5;
        brain.strafeDir = random() < (cornered ? 1 : drift) ? 1 : -1;
      }
      const fast = dist > ideal + 130;
      actor.vx = dir * brain.strafeDir * (fast ? spec.runSpeed * 0.95 : spec.walkSpeed);
      ctx.setState(fast && brain.strafeDir === 1 ? 'run' : 'walk');
    }
  }

  if (brain.planTimer > 0) return;

  // ---------- Nova decisão ----------
  brain.planTimer = skill.think * ctx.tempo * (0.7 + random() * 0.7);
  brain.strafeDir = 1;
  if (random() < skill.hesitate) {
    brain.plan = 'strafe';
    brain.planTimer += 0.22;
    return;
  }

  const setPlan = (plan: Plan, seconds: number) => {
    brain.plan = plan;
    brain.planTimer = seconds;
    brain.lastPlans.push(plan);
    if (brain.lastPlans.length > 3) brain.lastPlans.shift();
  };
  /** Repetir a mesma jogada vale menos: é o que deixa a luta variada */
  const fresh = (plan: Plan) => 1 - 0.3 * brain.lastPlans.filter((p) => p === plan).length;
  const sp = readySpecial(random, actor, dist, wantsKill || actor.hp < actor.maxHp * 0.55);
  const foeBusy = view.open || view.y < -20;

  // Perto: pedra, papel e tesoura com o costume do jogador
  if (dist <= foeReach + 8) {
    const expected = random() < skill.read ? guess(random, brain) : null;
    if (expected === 'attack') {
      if (random() < 0.55) startGuard(0.22, random() < skill.parry * 0.6);
      else setPlan(cornered ? 'enter' : 'bait', 0.34);
      return;
    }
    if (expected === 'block') {
      if (random() < 0.68) setPlan('throw', 0.32);
      else ctx.heavy(false);
      return;
    }
    if (expected === 'throw') {
      setPlan(cornered ? 'enter' : 'retreat', 0.26);
      return;
    }
    if (expected === 'retreat') {
      setPlan('dashIn', 0.3);
      return;
    }
    const plan = pickWeighted<Plan>(random, [
      ['enter', 2.4 * fresh('enter')],
      ['throw', (view.blocking ? 1.4 : 0.32) * fresh('throw')],
      ['guard', 0.25],
      ['bait', cornered ? 0 : 0.6 * fresh('bait')],
      ['retreat', (cornered ? 0 : zoner ? 0.9 : 0.35) * fresh('retreat')],
    ]);
    if (sp !== null && random() < (foeBusy ? 0.5 : 0.16) && ctx.special(sp)) return;
    if (plan === 'guard') startGuard(0.2);
    else setPlan(plan, plan === 'enter' ? 0.3 : 0.34);
    return;
  }

  // Meia distância e longe. Quem atira muito é pressionado; quem pula muito é esperado
  const far = dist > 215;
  const shooter = brain.habits.shoot > 2.2;
  if (sp !== null && random() < (foeBusy ? 0.55 : far ? 0.4 : 0.22) * (zoner ? 1.35 : 1) && ctx.special(sp)) return;
  const plan = pickWeighted<Plan>(random, [
    ['strafe', (far ? 0.4 : 0.55) * (zoner ? 1.4 : 1)],
    ['enter', (shooter ? 1.6 : 1.1) * (zoner ? 0.6 : 1) * fresh('enter')],
    ['dashIn', (actor.dashCooldown <= 0 ? 0.65 : 0) * (shooter ? 1.5 : 1) * fresh('dashIn')],
    ['jumpIn', (dist > 95 && dist < 215 ? 0.36 : 0) * (shooter ? 1.8 : 1) * fresh('jumpIn')],
    ['bait', (far ? 0 : 0.55 + skill.read * 0.4) * fresh('bait')],
    ['retreat', zoner && dist < 140 && !cornered ? 0.9 : 0.12],
  ]);
  if (plan === 'jumpIn') {
    setPlan('jumpIn', 0.9);
    ctx.jump(dir);
    return;
  }
  setPlan(plan, plan === 'enter' ? 0.7 : plan === 'strafe' ? 0.3 + random() * 0.25 : 0.42);
}
