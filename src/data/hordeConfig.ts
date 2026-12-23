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
  soon(2, 'IGAPÓ ASSOMBRADO', 'Águas negras e névoa', 'enchanted_igapo', 'musg'),
  soon(3, 'OÁSIS CREPUSCULAR', 'Cascatas douradas', 'gothic_oasis'),
  soon(4, 'CAVERNA DE CRISTAIS', 'Gruta de ametista', 'crystal_cavern'),
  soon(5, 'CIDADELA CARMESIM', 'Bastião de ferro e sangue', 'crimson_citadel', 'cuca'),
  soon(6, 'ABISMO CREPUSCULAR', 'O sol que não termina de cair', 'sunset_abyss'),
  soon(7, 'CASTELO ARCANO', 'O trono do Ceifador', 'gothic_castle', 'soul_reaper'),
];
