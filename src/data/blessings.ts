import type { HordeUpgradeId } from '../types/game';
import { t } from '../i18n';

/**
 * BÊNÇÃOS DA HORDA: entre as ondas o jogador escolhe uma de três cartas sorteadas. Valem para a equipe
 * toda, até o fim da partida. Para criar uma, some uma entrada aqui e o efeito em `combatEngine.ts`
 * (procure por `blessing(`).
 */
export interface BlessingSpec {
  id: HordeUpgradeId;
  title: string;
  /** Texto da carta. Recebe o nível que a carta vai dar (1, 2...) */
  text: (rank: number) => string;
  /** Número do efeito em cada nível */
  power: number[];
  accent: string;
  /** Só melhora os números; as outras mudam o jeito de lutar */
  stat?: boolean;
  /** Arte emprestada das 3 cartas prontas, até a arte própria chegar (ver docs/SPRITES_DO_DONO.md) */
  art: 'power_surge' | 'swift_flow' | 'vital_heart';
}

const pct = (v: number) => Math.round(v * 100);

export const BLESSINGS: BlessingSpec[] = [
  {
    id: 'power_surge',
    stat: true,
    title: t('FÚRIA RUBI'),
    text: (r) => t`+${pct(at('power_surge', r))}% de dano em golpes e especiais`,
    power: [0.25, 0.25, 0.25, 0.2, 0.2, 0.15],
    accent: '#FF4E78',
    art: 'power_surge',
  },
  {
    id: 'swift_flow',
    stat: true,
    title: t('FLUXO ARCANO'),
    text: (r) => t`${pct(at('swift_flow', r))}% menos recarga e mais velocidade`,
    power: [0.2, 0.15, 0.1],
    accent: '#FFBE33',
    art: 'swift_flow',
  },
  {
    id: 'vital_heart',
    stat: true,
    title: t('CORAÇÃO ANCESTRAL'),
    text: (r) => t`+${at('vital_heart', r)} de vida máxima e cura total`,
    power: [220, 220, 220, 220, 220, 220],
    accent: '#54FFE8',
    art: 'vital_heart',
  },
  {
    id: 'fire_trail',
    title: t('RASTRO DE FOGO'),
    text: () => t('O dash deixa fogo no chão, que queima quem pisar'),
    power: [130, 180, 240],
    accent: '#FF7A2E',
    art: 'power_surge',
  },
  {
    id: 'ground_shock',
    title: t('ABALO'),
    text: () => t('O 3º golpe da sequência faz o chão explodir em volta'),
    power: [95, 135, 175],
    accent: '#FFB347',
    art: 'power_surge',
  },
  {
    id: 'cutting_wave',
    title: t('ONDA CORTANTE'),
    text: () => t('O 3º golpe da sequência atira uma onda para a frente'),
    power: [95, 135, 175],
    accent: '#8FD8FF',
    art: 'swift_flow',
  },
  {
    id: 'venom',
    title: t('GOLPE VENENOSO'),
    text: () => t('Os golpes comuns envenenam por 3 segundos'),
    power: [20, 28, 36],
    accent: '#5BE07A',
    art: 'vital_heart',
  },
  {
    id: 'chill',
    title: t('TOQUE GELADO'),
    text: (r) => t`O 3º golpe deixa o inimigo ${pct(1 - at('chill', r))}% mais lento`,
    power: [0.65, 0.5],
    accent: '#9FE3FF',
    art: 'swift_flow',
  },
  {
    id: 'last_blast',
    title: t('EXPLOSÃO FINAL'),
    text: () => t('Inimigo derrotado explode e fere quem está perto'),
    power: [90, 130, 170],
    accent: '#FF8A5C',
    art: 'power_surge',
  },
  {
    id: 'thirst',
    title: t('SEDE'),
    text: (r) => t`Os golpes comuns devolvem ${pct(at('thirst', r))}% do dano em vida`,
    power: [0.1, 0.13, 0.16],
    accent: '#FF5C6E',
    art: 'vital_heart',
  },
  {
    id: 'riposte',
    title: t('CONTRAGOLPE'),
    text: () => t('Parry e esquiva perfeita soltam uma explosão em volta'),
    power: [180, 240, 300],
    accent: '#54FFE8',
    art: 'swift_flow',
  },
  {
    id: 'sky_hunter',
    title: t('CAÇADOR DO AR'),
    text: (r) => t`+${pct(at('sky_hunter', r))}% de dano em quem está no ar; mergulho maior`,
    power: [0.5, 0.8, 1.1],
    accent: '#C7B4FF',
    art: 'swift_flow',
  },
  {
    id: 'mercy',
    title: t('GOLPE FINAL'),
    text: (r) => t`+${pct(at('mercy', r))}% de dano em quem tem menos de 1/3 da vida`,
    power: [0.7, 1, 1.3],
    accent: '#FF6B86',
    art: 'power_surge',
  },
  {
    id: 'catalyst',
    title: t('COMBUSTÃO'),
    text: (r) => t`+${pct(at('catalyst', r))}% de dano em quem está queimando, envenenado ou lento`,
    power: [0.4, 0.6, 0.8],
    accent: '#FFD166',
    art: 'power_surge',
  },
];

const BY_ID = new Map(BLESSINGS.map((b) => [b.id, b]));

function at(id: HordeUpgradeId, rank: number): number {
  const { power } = BY_ID.get(id)!;
  return power[Math.min(rank, power.length) - 1] ?? 0;
}

export type BlessingRanks = Partial<Record<HordeUpgradeId, number>>;

export const getBlessing = (id: HordeUpgradeId): BlessingSpec => BY_ID.get(id)!;

/** Número do efeito no nível atual (0 = não tem a bênção). */
export const blessingPower = (ranks: BlessingRanks, id: HordeUpgradeId): number => at(id, ranks[id] ?? 0);

/** Três cartas: uma de números e duas que mudam os golpes. Carta no nível máximo não volta. */
export function drawBlessings(ranks: BlessingRanks, random: () => number = Math.random): BlessingSpec[] {
  const pool = BLESSINGS.filter((b) => (ranks[b.id] ?? 0) < b.power.length);
  const take = (list: BlessingSpec[]) => list[Math.floor(random() * list.length)];
  const picked: BlessingSpec[] = [];
  for (const stat of [true, false, false]) {
    const left = pool.filter((b) => !picked.includes(b));
    const kind = left.filter((b) => Boolean(b.stat) === stat);
    const card = take(kind.length > 0 ? kind : left);
    if (card) picked.push(card);
  }
  return picked;
}
