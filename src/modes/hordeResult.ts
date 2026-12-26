/**
 * Tela de resultado da Horda: metas, recordes, o que abriu e o nível do lutador.
 * Na vitória também grava as estrelas e os recordes no save.
 */
import type { BiomeRecord, CharacterId, DifficultyLevel, HordeResult } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { HORDE_BIOMES, HORDE_DIFFICULTIES, HORDE_LEVELS, countWaves, getChallenger, getLevelInfo } from '../data/hordeConfig';
import { saveManager } from '../engine/saveManager';
import { t } from '../i18n';
import { FightBalancer } from './fightBalancer';

/** Como a luta acabou. */
export interface HordeFight {
  difficulty: DifficultyLevel;
  victory: boolean;
  score: number;
  /** Vida de P1 no fim, de 0 a 1 */
  hpRatio: number;
  timeSec: number;
  maxCombo: number;
  waveIndex: number;
  enemiesLeft: number;
}

/** Entrega o XP da luta, sabendo quantas estrelas são novas. */
type GrantXp = (newStars: number) => HordeResult['level'];

export function hordeDifficulty(id: DifficultyLevel): (typeof HORDE_DIFFICULTIES)[number] {
  return HORDE_DIFFICULTIES.find((d) => d.id === id) ?? HORDE_DIFFICULTIES[0];
}

function difficultyLabel(id: DifficultyLevel): HordeResult['difficulty'] {
  const { name, xpMult } = hordeDifficulty(id);
  return { name, xpBonusPct: Math.round((xpMult - 1) * 100) };
}

export function biomeResult(biomeIndex: number, fight: HordeFight, grantXp: GrantXp): HordeResult {
  const { victory, score, hpRatio, timeSec, maxCombo } = fight;
  const biome = HORDE_BIOMES[biomeIndex];
  const { minHpRatio, minCombo } = biome.stars;
  const done: BiomeRecord['stars'] = [victory, victory && hpRatio >= minHpRatio, victory && maxCombo >= minCombo];
  const saved = saveManager.getSave().campaign.records[biomeIndex];
  const chestBefore = saveManager.isChestReady();
  const { before, after } = victory
    ? saveManager.recordBiomeClear(biomeIndex, { stars: done, timeSec, score, difficulty: fight.difficulty })
    : { before: saved, after: saved };
  const firstWin = victory && !before.stars[0];
  const next = biomeIndex + 1;
  const nextOpen = victory && saveManager.isBiomeOpen(next);
  const news = firstWin
    ? [
        biome.unlocks && t`LUTADOR NOVO: ${CHARACTERS_DB[biome.unlocks].name}`,
        nextOpen && t`${HORDE_BIOMES[next].name} ABERTO`,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  const waves = countWaves(biome.waves);
  const wavesDone = Math.min(waves, victory ? waves : fight.waveIndex);
  const goals = [
    [getChallenger(biome) ? t('Vencer o desafio') : t`Vencer as ${waves} ondas`, t`${wavesDone} de ${waves} ondas`],
    [t`${Math.round(minHpRatio * 100)}% de vida no fim`, victory ? `${Math.floor(hpRatio * 100)}%` : ''],
    [t`Combo de ${minCombo}`, t`${maxCombo} de ${minCombo}`],
  ];
  return {
    biomeLabel: t`BIOMA ${String(biome.id).padStart(2, '0')} · ${biome.name}`,
    timeSec,
    maxCombo,
    enemiesLeft: fight.enemiesLeft,
    goals: goals.map(([label, progress], i) => ({
      label,
      progress,
      done: done[i],
      owned: after.stars[i],
      isNew: after.stars[i] && !before.stars[i],
    })),
    record: after,
    newBestTime: victory && before.bestTimeSec !== null && timeSec < before.bestTimeSec,
    newBestScore: victory && before.bestScore > 0 && score > before.bestScore,
    news: news || null,
    isFinal: next === HORDE_BIOMES.length,
    openedBiome: nextOpen && firstWin ? next : null,
    newFighter: firstWin ? (biome.unlocks ?? null) : null,
    chestReady: !chestBefore && saveManager.isChestReady(),
    difficulty: difficultyLabel(fight.difficulty),
    level: grantXp(after.stars.filter((on, i) => on && !before.stars[i]).length),
    nextBiome: nextOpen ? next : null,
  };
}

/** Horda Infinita: sem estrelas, vale a onda alcançada. `best` é o recorde de antes da luta. */
export function endlessResult(best: { bestWave: number; bestScore: number }, fight: HordeFight, grantXp: GrantXp): HordeResult {
  const { score } = fight;
  const wave = fight.waveIndex + 1;
  saveManager.recordEndless(wave, score);
  return {
    biomeLabel: t('HORDA INFINITA'),
    timeSec: fight.timeSec,
    maxCombo: fight.maxCombo,
    enemiesLeft: 0,
    goals: [],
    endless: { wave, bestBefore: best.bestWave },
    record: { stars: [false, false, false], bestTimeSec: null, bestScore: Math.max(best.bestScore, score), topDifficulty: null },
    newBestTime: false,
    newBestScore: best.bestScore > 0 && score > best.bestScore,
    news: null,
    nextBiome: null,
    isFinal: false,
    openedBiome: null,
    newFighter: null,
    chestReady: false,
    difficulty: difficultyLabel(fight.difficulty),
    level: grantXp(0),
  };
}

/** Nível do lutador antes e depois de ganhar este XP, com os golpes que abriram. */
export function levelResult(fighterId: CharacterId, startXp: number, gained: number): HordeResult['level'] {
  const a = getLevelInfo(startXp);
  const b = getLevelInfo(startXp + gained);
  const baseHp = FightBalancer.getNormalizedHp('horde', fighterId, false);
  const { specials } = CHARACTERS_DB[fighterId];
  const levels = HORDE_LEVELS.specialLevels;
  const opened = specials.filter((_, i) => levels[i] > a.level && levels[i] <= b.level);
  const nextIdx = levels.findIndex((need) => need > b.level);
  return {
    before: a.level,
    after: b.level,
    gained,
    progressBefore: a.progress,
    progressAfter: b.progress,
    hp: [Math.round(baseHp * a.hpMult), Math.round(baseHp * b.hpMult)],
    attackPct: [Math.round((a.attackMult - 1) * 100), Math.round((b.attackMult - 1) * 100)],
    newMoveSlots: opened.map((m) => specials.indexOf(m)),
    newMove: opened.length > 0 ? opened.map((m) => m.name).join(' e ') : null,
    nextMove: nextIdx < 0 ? null : { name: specials[nextIdx].name, level: levels[nextIdx] },
    skillPoints: saveManager.getSkillPoints(fighterId),
  };
}
