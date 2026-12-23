import type { AchievementId, SaveDataV2 } from '../types/game';
import { t } from '../i18n';

export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'crimson';

export interface AchievementSpec {
  id: AchievementId;
  title: string;
  description: string;
  rarity: AchievementRarity;
  glyph: string;
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'first_blood',
    title: t('PRIMEIRO SANGUE'),
    description: t('Vença sua primeira luta em qualquer modo (1x1, Horda ou Arcade).'),
    rarity: 'bronze',
    glyph: '⚔',
  },
  {
    id: 'combo_master',
    title: t('FÚRIA ENCADEADA'),
    description: t('Acerte um combo de 5 ou mais golpes consecutivos em combate.'),
    rarity: 'silver',
    glyph: '⚡',
  },
  {
    id: 'perfect_parry',
    title: t('REFLEXO DE OBSIDIANA'),
    description: t('Execute 3 Parrys perfeitos no momento exato do impacto.'),
    rarity: 'silver',
    glyph: '◈',
  },
  {
    id: 'guard_breaker',
    title: t('ESMAGA-ESCUDOS'),
    description: t('Quebre a defesa de um adversário provocando Guard Crush.'),
    rarity: 'bronze',
    glyph: '❖',
  },
  {
    id: 'perfect_round',
    title: t('INTOCÁVEL'),
    description: t('Vença um round no Modo 1x1 ou Arcade sem sofrer nenhum dano.'),
    rarity: 'gold',
    glyph: '✦',
  },
  {
    id: 'horde_conqueror',
    title: t('SENHOR DOS 7 BIOMAS'),
    description: t('Vença os 7 biomas da Horda e derrote o Ceifador.'),
    rarity: 'gold',
    glyph: '♛',
  },
  {
    id: 'arcade_champion',
    title: t('LENDA DA ARENA'),
    description: t('Complete a escada de 5 lutas do Modo Arcade com qualquer lutador.'),
    rarity: 'silver',
    glyph: '⚜',
  },
  {
    id: 'folklore_hero',
    title: t('GUARDIÃO DO IGAPÓ'),
    description: t("Complete o Modo Arcade com ambos os espíritos da mata: Curupira e Caboclo d'Água."),
    rarity: 'gold',
    glyph: '☾',
  },
  {
    id: 'boss_slayer',
    title: t('CAÇADOR DE TITÃS'),
    description: t('Domine a sequência de chefes e conclua o modo extra Boss Rush.'),
    rarity: 'crimson',
    glyph: '☠',
  },
  {
    id: 'bestiary_scholar',
    title: t('ERUDITO DO GRIMM MARÃ'),
    description: t('Libere o Lote 03 completo e acumule pelo menos 4 outras conquistas.'),
    rarity: 'crimson',
    glyph: '✧',
  },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementSpec> = ACHIEVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AchievementId, AchievementSpec>
);

export function evaluateUnlockedAchievements(save: SaveDataV2): AchievementId[] {
  const result = new Set<AchievementId>(save.unlockedAchievements);
  const stats = Object.values(save.characterStats);
  const anyWins = stats.some((s) => s.wins >= 1);
  const bestCombo = stats.reduce((max, s) => Math.max(max, s.bestCombo), 0);

  if (
    save.totalFightWins >= 1 ||
    save.hordeCleared ||
    save.arcadeClearedCharacters.length > 0 ||
    save.bossRushCleared ||
    anyWins
  ) {
    result.add('first_blood');
  }

  if (bestCombo >= 5) {
    result.add('combo_master');
  }

  if (save.totalParries >= 3) {
    result.add('perfect_parry');
  }

  if (save.totalGuardCrushes >= 1) {
    result.add('guard_breaker');
  }

  if (save.perfectRounds >= 1) {
    result.add('perfect_round');
  }

  if (save.hordeCleared) {
    result.add('horde_conqueror');
  }

  if (save.arcadeClearedCharacters.length >= 1) {
    result.add('arcade_champion');
  }

  if (
    save.arcadeClearedCharacters.includes('curupira') &&
    save.arcadeClearedCharacters.includes('musg')
  ) {
    result.add('folklore_hero');
  }

  if (save.bossRushCleared) {
    result.add('boss_slayer');
  }

  const othersCount = Array.from(result).filter((id) => id !== 'bestiary_scholar').length;
  if (save.lote03Unlocked && othersCount >= 4) {
    result.add('bestiary_scholar');
  }

  return ACHIEVEMENTS.map((a) => a.id).filter((id) => result.has(id));
}
