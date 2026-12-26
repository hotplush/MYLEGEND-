import type { ArenaTheme, CharacterId, DifficultyLevel, HordeBiome, StageConfig } from '../types/game';
import { t } from '../i18n';

/**
 * ============================================================================
 * CONFIGURAÇÃO DA HORDA — ajuste os números aqui, sem mexer no motor
 * ============================================================================
 * Cada bioma tem 3 ondas. Um bioma sem ondas aparece como "em breve".
 *
 * Inimigos:  bucha (bando) · corredor (investida) · atirador (longe) · urubu (voa)
 *            guarda_lamina (bloqueia de frente) · bruto (pesado com aviso)
 * Entrada:   'left' | 'right' | 'both' (alterna os lados)
 */

export const HORDE_RULES = {
  /** Vida recuperada ao vencer uma onda (0.16 = 16%) */
  waveHealRatio: 0.16,
  /** Oferece uma carta de bênção entre as ondas */
  blessingBetweenWaves: true,
  /** Pontos extras ao concluir o bioma */
  clearScoreBonus: 5000,
  /** Mostra a barra de vida sobre os inimigos */
  enemyHealthBars: true,
  /** Duração da borda vermelha ao levar dano, em segundos */
  hurtFlashSec: 0.35,
};

/**
 * EQUIPE: a Horda cresce com a quantidade de lutadores (1 a 4), com CPU ou controle em cada vaga.
 *   mobs = quantos inimigos vêm · hp / bossHp = vida · damage = dano que eles causam
 *   onScreen = quantos cabem na tela · attackers = quantos atacam ao mesmo tempo, além do normal
 *   xp = quanto rende a luta inteira (os inimigos a mais não multiplicam o XP)
 */
export const HORDE_TEAM = [
  { mobs: 1, hp: 1, bossHp: 1, damage: 1, onScreen: 7, attackers: 0, xp: 1 },
  { mobs: 1.4, hp: 1.3, bossHp: 1.8, damage: 1.15, onScreen: 9, attackers: 1, xp: 1.1 },
  { mobs: 1.8, hp: 1.55, bossHp: 2.7, damage: 1.3, onScreen: 11, attackers: 3, xp: 1.2 },
  { mobs: 2.2, hp: 1.8, bossHp: 3.6, damage: 1.45, onScreen: 12, attackers: 4, xp: 1.3 },
];

/**
 * Metas das estrelas (cada uma vale sozinha e fica guardada, mesmo em partidas diferentes):
 *   1ª concluir as ondas · 2ª terminar com esta vida ou mais · 3ª fazer este combo ou mais
 */
const DEFAULT_STARS = { minHpRatio: 0.5, minCombo: 20 };

/**
 * XP e NÍVEL (por lutador, só na Horda)
 * Os bônus rendem menos a cada nível: bônus = teto × passos ÷ (passos + metade).
 */
export const HORDE_LEVELS = {
  maxLevel: 10,
  /** XP para sair do nível N: base + passo × (N - 1) → 200, 300, 400... */
  xpBase: 200,
  xpStep: 100,
  /** Vida e dano extras (0.3 = até +30%); `half` = quantos níveis até metade do teto */
  hpBonusCap: 0.3,
  attackBonusCap: 0.24,
  half: 6,
  /** Nível que libera SP1, SP2 e ULT */
  specialLevels: [1, 3, 5] as const,
  /** XP por inimigo; quem não está na lista vale `xpDefaultKill` */
  xpPerKill: {
    bucha: 8,
    corredor: 12,
    atirador: 12,
    urubu: 14,
    guarda_lamina: 20,
    bruto: 30,
  } as Partial<Record<CharacterId, number>>,
  xpDefaultKill: 10,
  xpBoss: 120,
  /** Bônus por concluir o bioma e por cada estrela nova */
  xpClear: 60,
  xpNewStar: 40,
};

/** DIFICULDADE: quanto mais difícil, mais XP. A maior já vencida fica marcada em cada bioma. */
export const HORDE_DIFFICULTIES: Array<{ id: DifficultyLevel; name: string; xpMult: number }> = [
  { id: 'normal', name: 'NORMAL', xpMult: 1 },
  { id: 'hard', name: t('DIFÍCIL'), xpMult: 1.35 },
  { id: 'insane', name: t('INSANO'), xpMult: 1.75 },
];

/**
 * BAÚS: abrem no mapa, em ordem, ao juntar estrelas. Cada um guarda uma relíquia
 * que vale para sempre, para todos os lutadores, só na Horda.
 */
export const HORDE_CHESTS = [
  {
    stars: 6,
    relic: t('SEMENTE DA MATA'),
    text: t('Você recupera mais vida entre as ondas.'),
    gem: '#6BE08A',
  },
  {
    stars: 12,
    relic: t('OLHO DA CUCA'),
    text: t('Seus especiais e o dash recarregam 15% mais rápido.'),
    gem: '#B77BFF',
  },
  {
    stars: 18,
    relic: t('CHAMA DO CEIFADOR'),
    text: t('Uma vez por fase, você volta da derrota com um terço da vida.'),
    gem: '#54E6FF',
  },
];

export const HORDE_RELICS = {
  /** 1ª: somado à cura entre ondas (0.1 = +10% da vida) */
  extraWaveHeal: 0.1,
  /** 2ª: multiplica a recarga */
  cooldownMult: 0.85,
  /** 3ª: vida ao voltar e segundos sem levar dano */
  reviveHp: 0.33,
  reviveInvulnSec: 1.8,
};

export interface LevelInfo {
  level: number;
  /** 0-1 até o próximo nível (1 no nível máximo) */
  progress: number;
  hpMult: number;
  attackMult: number;
}

export function getLevelInfo(totalXp: number): LevelInfo {
  const { maxLevel, xpBase, xpStep, hpBonusCap, attackBonusCap, half } = HORDE_LEVELS;
  let level = 1;
  let rest = Math.max(0, totalXp);
  while (level < maxLevel && rest >= xpBase + xpStep * (level - 1)) {
    rest -= xpBase + xpStep * (level - 1);
    level += 1;
  }
  const curve = (level - 1) / (level - 1 + half);
  return {
    level,
    progress: level >= maxLevel ? 1 : rest / (xpBase + xpStep * (level - 1)),
    hpMult: 1 + hpBonusCap * curve,
    attackMult: 1 + attackBonusCap * curve,
  };
}

type Spawn = StageConfig['waves'][number]['enemies'][number];
const sp = (characterId: CharacterId, count: number, side: Spawn['side'] = 'both'): Spawn => ({
  characterId,
  count,
  side,
});
/** Líder: maior e com 50% mais vida. Fecha a última onda. */
const leader = (characterId: CharacterId, side: Spawn['side'] = 'right'): Spawn => ({
  ...sp(characterId, 1, side),
  elite: true,
});

/** Ceifador, chefe do bioma 07. Muda de fase com 60% e 30% de vida e chama reforços. */
export const HORDE_BOSS = {
  hpMult: 1.45,
  /** Dano extra em cada fase */
  damageMult: { 1: 0.95, 2: 1.05, 3: 1.2 } as Record<1 | 2 | 3, number>,
  reinforcements: {
    2: [sp('bucha', 2), sp('corredor', 1)],
    3: [sp('urubu', 1), sp('corredor', 1)],
  } as Record<2 | 3, Spawn[]>,
};

/**
 * DESAFIO: depois das ondas, o lutador que o bioma libera entra na arena. Só ganha quem vencer.
 * `hpMult` e `damageMult` valem para os desafiantes do 02 e do 05; o Ceifador usa HORDE_BOSS.
 */
export const HORDE_CHALLENGE = { hpMult: 0.85, damageMult: 0.85 };

const challenge = (characterId: CharacterId): StageConfig['waves'][number] => ({
  spawnInterval: 0.9,
  enemies: [{ ...sp(characterId, 1, 'right'), isBoss: true }],
});

/**
 * HORDA INFINITA: ondas sorteadas que nunca acabam. A cada 5 ondas entra um desafiante e depois o
 * cenário muda. Vida e dano dos inimigos sobem a cada onda; vale a maior onda alcançada.
 */
export const HORDE_ENDLESS = {
  /** Abre ao concluir este bioma */
  unlockBiome: 3,
  /** Ondas em cada cenário; a última é do desafiante */
  cycle: 5,
  themes: ['gothic_jungle', 'crystal_cavern', 'enchanted_igapo', 'crimson_citadel', 'gothic_oasis', 'gothic_castle', 'sunset_abyss'] as ArenaTheme[],
  challengers: ['musg', 'cuca', 'curupira', 'soul_reaper'] as CharacterId[],
  /** Tamanho da onda em pontos: começo, quanto soma por onda e o limite */
  budget: { base: 8, perWave: 1.1, max: 26 },
  hp: { base: 1.25, growth: 1.075 },
  damage: { base: 1.15, growth: 1.055 },
  /** O desafiante começa mais leve que na campanha e cresce no mesmo ritmo */
  boss: { hp: 0.55, damage: 0.5 },
  /** Peso de cada inimigo na onda, onda em que começa a aparecer e quantos cabem */
  mobs: [
    { id: 'bucha', cost: 1, from: 1, max: 9 },
    { id: 'corredor', cost: 1.3, from: 1, max: 6 },
    { id: 'atirador', cost: 1.6, from: 2, max: 3 },
    { id: 'urubu', cost: 1.8, from: 3, max: 3 },
    { id: 'guarda_lamina', cost: 2.6, from: 4, max: 3 },
    { id: 'bruto', cost: 3.6, from: 6, max: 3 },
  ] as Array<{ id: CharacterId; cost: number; from: number; max: number }>,
};

/** Fase da onda `wave` (a primeira é 0). A mesma sequência de sorteios dá a mesma onda. */
export function endlessStage(wave: number, random: () => number = Math.random): StageConfig {
  const { cycle, themes, challengers, budget, hp, damage, mobs } = HORDE_ENDLESS;
  const round = Math.floor(wave / cycle);
  const bossWave = wave % cycle === cycle - 1;
  const enemies: Spawn[] = [];
  let points = Math.min(budget.max, budget.base + budget.perWave * wave) * (bossWave ? 0.35 : 1);
  if (!bossWave || round > 0) {
    const count = new Map<CharacterId, number>();
    while (points > 0) {
      const pool = mobs.filter((m) => m.from <= wave + 1 && (count.get(m.id) ?? 0) < m.max);
      const mob = pool[Math.floor(random() * pool.length)];
      if (!mob) break;
      // A onda abre com inimigos leves; os pesados entram no meio
      const pick = enemies.length < 2 ? mobs[0] : mob;
      count.set(pick.id, (count.get(pick.id) ?? 0) + 1);
      enemies.push(sp(pick.id, 1));
      points -= pick.cost;
    }
    // A onda antes do desafiante fecha com um líder
    if (wave % cycle === cycle - 2) {
      const heavy = mobs.filter((m) => m.from <= wave + 1);
      enemies.push(leader(heavy[heavy.length - 1 - Math.floor(random() * Math.min(3, heavy.length))].id));
    }
  }
  if (bossWave) enemies.unshift({ ...sp(challengers[round % challengers.length], 1, 'right'), isBoss: true });
  return {
    id: round + 1,
    name: t('HORDA INFINITA'),
    subtitle: t`Onda ${wave + 1}`,
    arenaTheme: themes[round % themes.length],
    clearHealRatio: HORDE_RULES.waveHealRatio,
    enemyHpMult: hp.base * hp.growth ** wave,
    enemyDamageMult: damage.base * damage.growth ** wave,
    waves: [{ spawnInterval: 0.85, enemies }],
  };
}

/** Lutador que desafia o jogador no fim do bioma, se houver. */
export function getChallenger(biome: HordeBiome): CharacterId | undefined {
  return biome.waves.flatMap((w) => w.enemies).find((e) => e.isBoss)?.characterId;
}

/** Ondas comuns, sem contar o desafio. */
export function countWaves(waves: StageConfig['waves']): number {
  return waves.filter((w) => !w.enemies.some((e) => e.isBoss)).length;
}

export const HORDE_BIOMES: HordeBiome[] = [
  {
    id: 1,
    name: t('SELVA GÓTICA'),
    subtitle: t('Ruínas antigas e cristais ciano'),
    tip: t('Bando, tiros e escudos'),
    theme: 'gothic_jungle',
    enemyHpMult: 1.25,
    stars: { minHpRatio: 0.5, minCombo: 20 },
    waves: [
      // Onda 1: aprender a bater em bando
      { spawnInterval: 0.9, enemies: [sp('bucha', 7)] },
      // Onda 2: o atirador obriga a avançar
      {
        spawnInterval: 0.85,
        enemies: [sp('bucha', 3), sp('atirador', 1, 'right'), sp('corredor', 2), sp('bucha', 1), sp('atirador', 1, 'left')],
      },
      // Onda 3: o escudeiro pede agarrão, golpe carregado ou ataque pelas costas
      {
        spawnInterval: 0.8,
        enemies: [sp('bucha', 2), sp('guarda_lamina', 1, 'right'), sp('corredor', 2), sp('atirador', 1, 'left'), sp('bucha', 2), sp('guarda_lamina', 1, 'left')],
      },
    ],
  },
  {
    // O perigo vem de cima, e o Bruto aparece pela primeira vez
    id: 2,
    name: t('IGAPÓ ASSOMBRADO'),
    subtitle: t('Águas negras e névoa'),
    tip: t('Urubus mergulham; no fim, o Caboclo desafia'),
    theme: 'enchanted_igapo',
    unlocks: 'musg',
    enemyHpMult: 1.3,
    stars: DEFAULT_STARS,
    waves: [
      { spawnInterval: 0.9, enemies: [sp('bucha', 4), sp('urubu', 1, 'right'), sp('bucha', 2), sp('urubu', 1, 'left')] },
      { spawnInterval: 0.9, enemies: [sp('bucha', 3), sp('bruto', 1, 'right'), sp('urubu', 1, 'left'), sp('corredor', 2)] },
      {
        spawnInterval: 0.85,
        enemies: [sp('bucha', 2), sp('urubu', 2), sp('corredor', 2), sp('bucha', 2), leader('urubu')],
      },
      challenge('musg'),
    ],
  },
  {
    // Fogo cruzado dos dois lados e erupções no chão: não dá para ficar parado
    id: 3,
    name: t('OÁSIS CREPUSCULAR'),
    subtitle: t('Cascatas douradas'),
    tip: t('Fogo cruzado: não fique parado'),
    theme: 'gothic_oasis',
    enemyHpMult: 1.35,
    stars: DEFAULT_STARS,
    waves: [
      { spawnInterval: 0.85, enemies: [sp('corredor', 3), sp('atirador', 1, 'right'), sp('bucha', 3), sp('atirador', 1, 'left')] },
      { spawnInterval: 0.8, enemies: [sp('atirador', 2), sp('corredor', 3), sp('urubu', 1), sp('bucha', 2)] },
      {
        spawnInterval: 0.8,
        enemies: [sp('corredor', 2), sp('atirador', 2), sp('bucha', 3), sp('corredor', 1), leader('atirador')],
      },
    ],
  },
  {
    // Muralha: escudos na frente e tiros atrás. Agarrão, golpe carregado ou costas
    id: 4,
    name: t('CAVERNA DE CRISTAIS'),
    subtitle: t('Gruta de ametista'),
    tip: t('Escudos: use AGAR ou ataque pelas costas'),
    theme: 'crystal_cavern',
    enemyHpMult: 1.35,
    stars: { minHpRatio: 0.5, minCombo: 25 },
    waves: [
      { spawnInterval: 0.9, enemies: [sp('bucha', 3), sp('guarda_lamina', 1, 'right'), sp('bucha', 3), sp('guarda_lamina', 1, 'left')] },
      { spawnInterval: 0.9, enemies: [sp('guarda_lamina', 1, 'right'), sp('atirador', 1, 'right'), sp('corredor', 2), sp('guarda_lamina', 1, 'left'), sp('bucha', 3)] },
      {
        spawnInterval: 0.85,
        enemies: [sp('bucha', 3), sp('guarda_lamina', 1, 'left'), sp('atirador', 1, 'left'), sp('bucha', 2), leader('guarda_lamina')],
      },
    ],
  },
  {
    // Peso pesado: Brutos avisam antes de bater, a esquiva decide
    id: 5,
    name: t('CIDADELA CARMESIM'),
    subtitle: t('Bastião de ferro e sangue'),
    tip: t('Esquive dos Brutos; no fim, a Cuca desafia'),
    theme: 'crimson_citadel',
    unlocks: 'cuca',
    enemyHpMult: 1.4,
    stars: { minHpRatio: 0.5, minCombo: 25 },
    waves: [
      { spawnInterval: 0.9, enemies: [sp('bucha', 3), sp('bruto', 1, 'right'), sp('corredor', 3)] },
      { spawnInterval: 0.9, enemies: [sp('guarda_lamina', 1, 'left'), sp('bucha', 3), sp('bruto', 1, 'right'), sp('atirador', 1, 'left'), sp('corredor', 1)] },
      {
        spawnInterval: 0.9,
        enemies: [sp('bucha', 3), sp('bruto', 1, 'left'), sp('corredor', 2), sp('bucha', 2), leader('bruto')],
      },
      challenge('cuca'),
    ],
  },
  {
    // Prova final antes do Ceifador: todos os tipos juntos, com erupções
    id: 6,
    name: t('ABISMO CREPUSCULAR'),
    subtitle: t('O sol que não termina de cair'),
    tip: t('Todos os inimigos juntos'),
    theme: 'sunset_abyss',
    enemyHpMult: 1.35,
    stars: { minHpRatio: 0.5, minCombo: 30 },
    waves: [
      { spawnInterval: 0.8, enemies: [sp('corredor', 2), sp('urubu', 1), sp('bucha', 4), sp('atirador', 1)] },
      { spawnInterval: 0.85, enemies: [sp('guarda_lamina', 1, 'right'), sp('urubu', 1, 'left'), sp('bucha', 3), sp('bruto', 1, 'left'), sp('atirador', 1, 'right'), sp('corredor', 1)] },
      {
        spawnInterval: 0.85,
        enemies: [sp('corredor', 2), sp('urubu', 1, 'left'), sp('bucha', 3), leader('guarda_lamina', 'left'), sp('bucha', 1), leader('bruto')],
      },
    ],
  },
  {
    // Duas ondas de aquecimento e o Ceifador em 3 fases (ver HORDE_BOSS)
    id: 7,
    name: t('CASTELO ARCANO'),
    subtitle: t('O trono do Ceifador'),
    tip: t('Chefe final: o Ceifador luta em 3 fases'),
    theme: 'gothic_castle',
    unlocks: 'soul_reaper',
    enemyHpMult: 1.35,
    stars: { minHpRatio: 0.5, minCombo: 30 },
    waves: [
      { spawnInterval: 0.85, enemies: [sp('bucha', 3), sp('corredor', 2), sp('atirador', 1, 'right'), sp('urubu', 1, 'left')] },
      { spawnInterval: 0.9, enemies: [sp('guarda_lamina', 1, 'right'), sp('bucha', 3), sp('bruto', 1, 'left'), sp('corredor', 2)] },
      challenge('soul_reaper'),
    ],
  },
];
