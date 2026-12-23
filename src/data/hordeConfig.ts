import type { ArenaTheme, CharacterId, HordeBiome, StageConfig } from '../types/game';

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

const soon = (
  id: number,
  name: string,
  subtitle: string,
  theme: ArenaTheme,
  unlocks?: CharacterId
): HordeBiome => ({ id, name, subtitle, theme, unlocks, enemyHpMult: 1, stars: DEFAULT_STARS, waves: [] });

export const HORDE_BIOMES: HordeBiome[] = [
  {
    id: 1,
    name: 'SELVA GÓTICA',
    subtitle: 'Ruínas antigas e cristais ciano',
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
    // PROVISÓRIO: ondas simples para o mapa ter para onde ir. Ajuste fino na etapa 5.
    id: 2,
    name: 'IGAPÓ ASSOMBRADO',
    subtitle: 'Águas negras e névoa',
    theme: 'enchanted_igapo',
    unlocks: 'musg',
    enemyHpMult: 1.3,
    stars: DEFAULT_STARS,
    waves: [
      // Onda 1: o Urubu ensina a olhar para cima
      { spawnInterval: 0.9, enemies: [sp('bucha', 4), sp('urubu', 1, 'right'), sp('bucha', 2), sp('urubu', 1, 'left')] },
      // Onda 2: o Bruto avisa antes de bater
      { spawnInterval: 0.9, enemies: [sp('bucha', 3), sp('bruto', 1, 'right'), sp('atirador', 1, 'left'), sp('corredor', 2)] },
      // Onda 3: tudo junto
      {
        spawnInterval: 0.85,
        enemies: [sp('corredor', 2), sp('urubu', 1, 'right'), sp('bruto', 1, 'left'), sp('bucha', 3), sp('atirador', 1, 'right')],
      },
    ],
  },
  soon(3, 'OÁSIS CREPUSCULAR', 'Cascatas douradas', 'gothic_oasis'),
  soon(4, 'CAVERNA DE CRISTAIS', 'Gruta de ametista', 'crystal_cavern'),
  soon(5, 'CIDADELA CARMESIM', 'Bastião de ferro e sangue', 'crimson_citadel', 'cuca'),
  soon(6, 'ABISMO CREPUSCULAR', 'O sol que não termina de cair', 'sunset_abyss'),
  soon(7, 'CASTELO ARCANO', 'O trono do Ceifador', 'gothic_castle', 'soul_reaper'),
];
