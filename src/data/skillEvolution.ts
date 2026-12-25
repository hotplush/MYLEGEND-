import type { CharacterId, SkillModule, SpecialMoveSpec, StatusEffectType } from '../types/game';
import { CHARACTERS_DB } from './charactersDb';
import { t } from '../i18n';

/**
 * ============================================================================
 * EVOLUÇÃO DAS HABILIDADES (só na Horda)
 * ============================================================================
 * Cada lutador tem 4 trilhas, na ordem: ATAQUE, SP1, SP2, ULT. Cada trilha é uma lista de passos.
 * Para dar mais passos a uma habilidade, acrescente um item na lista e um custo em `costs`.
 * O texto diz o que o jogador ganha; `move` e `attack` dizem o que muda de verdade.
 */
export const SKILL_RULES = {
  /** Custo do 1º, 2º e 3º passo de cada trilha */
  costs: [1, 1, 2],
  /** Pontos por nível do lutador acima do 1 */
  pointsPerLevel: 1,
  /** A cada tantas estrelas no mapa, 1 ponto a mais para todos os lutadores */
  starsPerPoint: 3,
};

export const SKILL_TRACKS = 4;
/** Passos já comprados em cada trilha: [ATAQUE, SP1, SP2, ULT] */
export type SkillRanks = [number, number, number, number];
export const NO_RANKS: SkillRanks = [0, 0, 0, 0];

type HitStatus = { effect: StatusEffectType; duration: number; power?: number };

/** O que um passo muda num especial. `area` aumenta o desenho e o dano juntos. */
interface MovePatch {
  damage?: number;
  cooldown?: number;
  area?: number;
  /** Projéteis ou erupções a mais, cada um com a força de sempre */
  count?: number;
  /** Golpes a mais na sequência, cada um com a força de sempre */
  hits?: number;
  statusTime?: number;
  statusPower?: number;
  addStatus?: HitStatus;
  selfStatus?: HitStatus;
  /** Tempo do campo no chão */
  fieldTime?: number;
  dashTime?: number;
  /** Intervalo entre acertos da investida */
  hitInterval?: number;
  bothSides?: boolean;
  armorBreak?: boolean;
}

/** O que muda no ataque comum e no golpe carregado. */
export interface AttackEvolution {
  /** 1.35 = carrega 35% mais rápido */
  chargeSpeed: number;
  /** 3º golpe da sequência e golpe carregado */
  finisherDamage: number;
  /** Só o golpe carregado */
  chargedStatus?: HitStatus;
  /** Parte do dano do golpe carregado que volta como vida */
  chargedHeal: number;
}
export const BASE_ATTACK: AttackEvolution = { chargeSpeed: 1, finisherDamage: 1, chargedHeal: 0 };

export interface SkillStep {
  text: string;
  move?: MovePatch;
  attack?: Partial<AttackEvolution>;
}

const fastCharge: SkillStep = { text: t('O golpe carregado fica pronto 35% mais rápido.'), attack: { chargeSpeed: 1.35 } };
const strongFinish: SkillStep = { text: t('3º golpe e golpe carregado com 20% mais dano.'), attack: { finisherDamage: 1.2 } };

const TRACKS: Partial<Record<CharacterId, SkillStep[][]>> = {
  soul_reaper: [
    [fastCharge, strongFinish, { text: t('O golpe carregado devolve 20% do dano como vida.'), attack: { chargedHeal: 0.2 } }],
    [
      { text: t('Lança 4 túmulos em vez de 3.'), move: { count: 1 } },
      { text: t('A lentidão é mais forte e dura 50% mais.'), move: { statusTime: 1.5, statusPower: 0.8 } },
      { text: t('Lança 5 túmulos e recarrega 15% mais rápido.'), move: { count: 1, cooldown: 0.85 } },
    ],
    [
      { text: t('Uma erupção a mais.'), move: { count: 1 } },
      { text: t('Rouba mais vida: 35% do dano, por 5 segundos.'), move: { selfStatus: { effect: 'lifesteal', duration: 5, power: 0.35 } } },
      { text: t('Erupções 20% maiores.'), move: { area: 1.2 } },
    ],
    [
      { text: t('Uma chicotada a mais.'), move: { hits: 1 } },
      { text: t('O atordoamento dura 60% mais.'), move: { statusTime: 1.6 } },
      { text: t('Foice 15% maior, com 15% mais dano.'), move: { area: 1.15, damage: 1.15 } },
    ],
  ],
  musg: [
    [fastCharge, strongFinish, { text: t('O golpe carregado deixa o inimigo lento por 2,5 segundos.'), attack: { chargedStatus: { effect: 'slow', duration: 2.5, power: 0.55 } } }],
    [
      { text: t('Explosão 18% maior.'), move: { area: 1.18 } },
      { text: t('As ondas deixam os inimigos lentos.'), move: { addStatus: { effect: 'slow', duration: 2.2, power: 0.55 } } },
      { text: t('A armadura dura 1,5 segundo e recarrega 15% mais rápido.'), move: { selfStatus: { effect: 'superArmor', duration: 1.5 }, cooldown: 0.85 } },
    ],
    [
      { text: t('Explosão 25% maior.'), move: { area: 1.25 } },
      { text: t('A queimadura é mais forte e dura 50% mais.'), move: { statusTime: 1.5, statusPower: 1.4 } },
      { text: t('Lança 2 fogos.'), move: { count: 1 } },
    ],
    [
      { text: t('As raízes ficam no chão 60% mais tempo.'), move: { fieldTime: 1.6 } },
      { text: t('Um esmagamento a mais.'), move: { hits: 1 } },
      { text: t('Monstro 15% maior e atordoamento 50% mais longo.'), move: { area: 1.15, statusTime: 1.5 } },
    ],
  ],
  curupira: [
    [fastCharge, strongFinish, { text: t('O golpe carregado queima o inimigo.'), attack: { chargedStatus: { effect: 'burn', duration: 3, power: 20 } } }],
    [
      { text: t('A queimadura é mais forte e dura 50% mais.'), move: { statusTime: 1.5, statusPower: 1.4 } },
      { text: t('25% mais dano.'), move: { damage: 1.25 } },
      { text: t('A onda sai para os dois lados.'), move: { bothSides: true } },
    ],
    [
      { text: t('Recarrega 20% mais rápido.'), move: { cooldown: 0.8 } },
      { text: t('A lança quebra a defesa e queima.'), move: { armorBreak: true, addStatus: { effect: 'burn', duration: 2.6, power: 10 } } },
      { text: t('Arremessa 2 lanças.'), move: { count: 1 } },
    ],
    [
      { text: t('Uma mordida a mais.'), move: { hits: 1 } },
      { text: t('Rouba 30% do dano como vida.'), move: { selfStatus: { effect: 'lifesteal', duration: 1.6, power: 0.3 } } },
      { text: t('Onça 15% maior, com 15% mais dano.'), move: { area: 1.15, damage: 1.15 } },
    ],
  ],
  cuca: [
    [fastCharge, strongFinish, { text: t('O golpe carregado envenena o inimigo.'), attack: { chargedStatus: { effect: 'poison', duration: 3.5, power: 18 } } }],
    [
      { text: t('Joga 4 bombas em vez de 3.'), move: { count: 1 } },
      { text: t('Explosões 20% maiores.'), move: { area: 1.2 } },
      { text: t('Joga 5 bombas e recarrega 15% mais rápido.'), move: { count: 1, cooldown: 0.85 } },
    ],
    [
      { text: t('A vassoura voa 30% mais longe.'), move: { dashTime: 1.3 } },
      { text: t('Explosão final 25% maior.'), move: { area: 1.25 } },
      { text: t('Acerta mais vezes durante o voo.'), move: { hitInterval: 0.65 } },
    ],
    [
      { text: t('O atordoamento dura 60% mais.'), move: { statusTime: 1.6 } },
      { text: t('Uma pancada a mais.'), move: { hits: 1 } },
      { text: t('Cauda 15% maior, com 15% mais dano.'), move: { area: 1.15, damage: 1.15 } },
    ],
  ],
};

/** Trilhas do lutador, ou lista vazia se ele ainda não evolui. */
export const getSkillTracks = (id: CharacterId): SkillStep[][] => TRACKS[id] ?? [];

export const skillPointsFor = (level: number, stars: number): number =>
  (level - 1) * SKILL_RULES.pointsPerLevel + Math.floor(stars / SKILL_RULES.starsPerPoint);

const stepCost = (step: number): number => SKILL_RULES.costs[Math.min(step, SKILL_RULES.costs.length - 1)];
/** Custo do próximo passo da trilha, ou null se ela já está completa. */
export function nextStepCost(id: CharacterId, track: number, rank: number): number | null {
  return rank < (getSkillTracks(id)[track]?.length ?? 0) ? stepCost(rank) : null;
}
export const spentPoints = (ranks: SkillRanks): number =>
  ranks.reduce((sum, rank) => {
    for (let i = 0; i < rank; i++) sum += stepCost(i);
    return sum;
  }, 0);

/** O motor divide a força entre os projéteis (×1.25) e entre os golpes; isto mantém a força de cada um. */
const shotShare = (n: number): number => (n > 1 ? 1.25 / n : 1);
const hitShare = (n: number): number => (n > 1 ? 1.15 / n : 1);
const boost = (s: HitStatus | undefined, p: MovePatch): HitStatus | undefined =>
  s && {
    ...s,
    duration: s.duration * (p.statusTime ?? 1),
    power: s.power === undefined ? undefined : s.power * (p.statusPower ?? 1),
  };

function patchMove(move: SpecialMoveSpec, p: MovePatch): SpecialMoveSpec {
  const area = p.area ?? 1;
  const px = (n: number) => Math.round(n * area);
  let damage = move.damage * (p.damage ?? 1);
  const modules = (move.modules ?? []).map((m): SkillModule => {
    switch (m.kind) {
      case 'projectile': {
        const before = m.count ?? 1;
        const count = before + (p.count ?? 0);
        damage *= shotShare(before) / shotShare(count);
        return {
          ...m,
          count,
          bilateral: m.bilateral || p.bothSides,
          explosiveRadius: m.explosiveRadius && px(m.explosiveRadius),
          onHitStatus: boost(m.onHitStatus, p) ?? p.addStatus,
        };
      }
      case 'multi_slash': {
        const hits = m.hits + (p.hits ?? 0);
        damage *= hitShare(m.hits) / hitShare(hits);
        return { ...m, hits, range: px(m.range), vfxHeight: m.vfxHeight && px(m.vfxHeight), onHitStatus: boost(m.onHitStatus, p) };
      }
      case 'ground_eruptions':
        return {
          ...m,
          countSingle: m.countSingle + (p.count ?? 0),
          countMulti: m.countMulti + (p.count ?? 0),
          radius: px(m.radius),
          vfxHeight: m.vfxHeight && px(m.vfxHeight),
          onHitStatus: boost(m.onHitStatus, p),
        };
      case 'dash_attack':
        return {
          ...m,
          duration: m.duration * (p.dashTime ?? 1),
          hitInterval: m.hitInterval * (p.hitInterval ?? 1),
          finalExplosionRadius: px(m.finalExplosionRadius),
          onHitStatus: boost(m.onHitStatus, p),
        };
      case 'ground_hazard':
        return { ...m, duration: m.duration * (p.fieldTime ?? 1), radius: px(m.radius) };
      default:
        return m;
    }
  });
  if (p.selfStatus) {
    const same = modules.findIndex((m) => m.kind === 'status_effect' && m.target === 'self' && m.effect === p.selfStatus!.effect);
    const buff: SkillModule = { kind: 'status_effect', target: 'self', ...p.selfStatus };
    if (same >= 0) modules[same] = buff;
    else modules.unshift(buff);
  }
  return {
    ...move,
    damage: Math.round(damage),
    cooldown: +(move.cooldown * (p.cooldown ?? 1)).toFixed(2),
    armorBreak: move.armorBreak || p.armorBreak,
    modules,
  };
}

/** Os 3 especiais com os passos comprados. */
export function evolveMoves(id: CharacterId, ranks: SkillRanks): SpecialMoveSpec[] {
  const tracks = getSkillTracks(id);
  return CHARACTERS_DB[id].specials.map((move, i) =>
    (tracks[i + 1] ?? []).slice(0, ranks[i + 1]).reduce((m, step) => (step.move ? patchMove(m, step.move) : m), move)
  );
}

export function evolveAttack(id: CharacterId, ranks: SkillRanks): AttackEvolution {
  return (getSkillTracks(id)[0] ?? []).slice(0, ranks[0]).reduce((a, step) => ({ ...a, ...step.attack }), BASE_ATTACK);
}
