import type {
  DifficultyLevel,
  BiomeRecord,
  CampaignProgress,
  AchievementId,
  CharacterId,
  CharacterProgressStats,
  ControlSettings,
  GameMode,
  PaletteId,
  PlayerPreferences,
  SaveDataV1,
  SaveDataV2,
  SavedGamepadMap,
} from '../types/game';
import { HORDE_BIOMES, HORDE_CHESTS, HORDE_DIFFICULTIES, HORDE_ENDLESS, HORDE_LEVELS, getLevelInfo } from '../data/hordeConfig';
import { NO_RANKS, getSkillTracks, nextStepCost, skillPointsFor, spentPoints, type SkillRanks } from '../data/skillEvolution';
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { PALETTE_OPTIONS } from '../data/expansionPacks';
import { SAVE_DAMAGED_KEY, SAVE_STORAGE_KEY, readRev, writeNativeSave } from '../platform/nativeSave';
import { ACHIEVEMENT_MAP, evaluateUnlockedAchievements } from '../data/achievements';

/**
 * Formato do save. Campo novo não muda este número: basta um valor padrão em `makeDefaultSave` e a
 * conferência em `hydrateV2`. Só aumente se um campo antigo mudar de nome ou de sentido, e aí escreva
 * a conversão. `tests/fixtures/saves` guarda um save de cada versão lançada; todos precisam abrir.
 */
const SAVE_VERSION = 2;
/** Contadores do meio da luta esperam isto para gravar juntos, em vez de travar o quadro a cada golpe */
const LAZY_WRITE_MS = 2000;
/** Cópia do último progresso que abriu sem erro. Entra em cena se o principal estragar. */
const SAVE_BACKUP_KEY = 'grimm_mara_save_v2_backup';
/** Guarda o que estava salvo antes de um RESTAURAR, para nunca perder nada. */
const SAVE_BEFORE_IMPORT_KEY = 'grimm_mara_save_v2_before_import';
/** Começo do código de backup. O número é a versão do save. */
const BACKUP_PREFIX = 'GRIMMMARA';
const LEGACY_V1_SAVE_KEY = 'esoteric_battle_save_v1';
const LEGACY_CONTROLS_KEY = 'esoteric_battle_controls_v1';

const BASE_PALETTES: PaletteId[] = ['original', 'eclipse', 'solar'];
const ALL_VALID_PALETTES: PaletteId[] = ['original', 'eclipse', 'solar', 'astral', 'nebula'];
/** Sai da ficha dos lutadores: quem for criado lá já tem o progresso salvo, sem lista para lembrar. */
const VALID_CHARACTER_IDS = Object.keys(CHARACTERS_DB) as CharacterId[];

const VALID_TOUCH_SCALES = new Set(['xs', 'sm', 'md', 'lg', 'xl', 'xxl']);

export const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  touchScale: 'md',
  touchOpacity: 0.9,
  flipTouchSides: false,
  touchVisibility: 'auto',
  gamepadDeadzone: 0.22,
  moveControlMode: 'joystick',
  joystickUpJump: true,
  jumpButtonPlacement: 'off',
};

export const DEFAULT_GAMEPAD_MAP: SavedGamepadMap = {
  attack: [2],
  special1: [3],
  special2: [1],
  special3: [5],
  dash: [4, 0],
  block: [6],
  throwBtn: [7],
  jump: [12],
  pause: [9],
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function sanitizeControlSettings(raw: unknown): ControlSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CONTROL_SETTINGS };
  const obj = raw as Partial<ControlSettings>;
  const moveControlMode =
    obj.moveControlMode === 'joystick' || obj.moveControlMode === 'pill'
      ? obj.moveControlMode
      : DEFAULT_CONTROL_SETTINGS.moveControlMode;
  const joystickUpJump =
    typeof obj.joystickUpJump === 'boolean'
      ? obj.joystickUpJump
      : DEFAULT_CONTROL_SETTINGS.joystickUpJump;
  const jumpButtonPlacement =
    obj.jumpButtonPlacement === 'off' ||
    obj.jumpButtonPlacement === 'left' ||
    obj.jumpButtonPlacement === 'right' ||
    obj.jumpButtonPlacement === 'both'
      ? obj.jumpButtonPlacement
      : DEFAULT_CONTROL_SETTINGS.jumpButtonPlacement;

  return {
    touchScale:
      typeof obj.touchScale === 'string' && VALID_TOUCH_SCALES.has(obj.touchScale)
        ? (obj.touchScale as ControlSettings['touchScale'])
        : DEFAULT_CONTROL_SETTINGS.touchScale,
    touchOpacity:
      typeof obj.touchOpacity === 'number' && Number.isFinite(obj.touchOpacity)
        ? clamp(obj.touchOpacity, 0.3, 1)
        : DEFAULT_CONTROL_SETTINGS.touchOpacity,
    flipTouchSides: Boolean(obj.flipTouchSides),
    touchVisibility:
      obj.touchVisibility === 'auto' ||
      obj.touchVisibility === 'show' ||
      obj.touchVisibility === 'hide'
        ? obj.touchVisibility
        : DEFAULT_CONTROL_SETTINGS.touchVisibility,
    gamepadDeadzone:
      typeof obj.gamepadDeadzone === 'number' && Number.isFinite(obj.gamepadDeadzone)
        ? Math.round(clamp(obj.gamepadDeadzone, 0.1, 0.45) * 100) / 100
        : DEFAULT_CONTROL_SETTINGS.gamepadDeadzone,
    moveControlMode,
    joystickUpJump,
    jumpButtonPlacement,
  };
}

function sanitizeBtnIndices(raw: unknown, fallback: number[]): number[] {
  if (!Array.isArray(raw)) return [...fallback];
  const clean = raw
    .filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 31)
    .slice(0, 4);
  return clean.length > 0 ? clean : [...fallback];
}

function sanitizeGamepadMap(raw: unknown): SavedGamepadMap {
  if (!raw || typeof raw !== 'object') {
    return {
      attack: [...DEFAULT_GAMEPAD_MAP.attack],
      special1: [...DEFAULT_GAMEPAD_MAP.special1],
      special2: [...DEFAULT_GAMEPAD_MAP.special2],
      special3: [...DEFAULT_GAMEPAD_MAP.special3],
      dash: [...DEFAULT_GAMEPAD_MAP.dash],
      block: [...DEFAULT_GAMEPAD_MAP.block],
      throwBtn: [...DEFAULT_GAMEPAD_MAP.throwBtn],
      jump: [...DEFAULT_GAMEPAD_MAP.jump],
      pause: [...DEFAULT_GAMEPAD_MAP.pause],
    };
  }
  const obj = raw as Partial<SavedGamepadMap>;
  return {
    attack: sanitizeBtnIndices(obj.attack, DEFAULT_GAMEPAD_MAP.attack),
    special1: sanitizeBtnIndices(obj.special1, DEFAULT_GAMEPAD_MAP.special1),
    special2: sanitizeBtnIndices(obj.special2, DEFAULT_GAMEPAD_MAP.special2),
    special3: sanitizeBtnIndices(obj.special3, DEFAULT_GAMEPAD_MAP.special3),
    dash: sanitizeBtnIndices(obj.dash, DEFAULT_GAMEPAD_MAP.dash),
    block: sanitizeBtnIndices(obj.block, DEFAULT_GAMEPAD_MAP.block),
    throwBtn: sanitizeBtnIndices(obj.throwBtn, DEFAULT_GAMEPAD_MAP.throwBtn),
    jump: sanitizeBtnIndices(obj.jump, DEFAULT_GAMEPAD_MAP.jump),
    pause: sanitizeBtnIndices(obj.pause, DEFAULT_GAMEPAD_MAP.pause),
  };
}

function sanitizeCharacterStats(raw: unknown): Record<string, CharacterProgressStats> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, CharacterProgressStats> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const item = v as Partial<CharacterProgressStats>;
    result[k] = {
      wins: typeof item.wins === 'number' && Number.isFinite(item.wins) ? Math.max(0, Math.floor(item.wins)) : 0,
      bestCombo:
        typeof item.bestCombo === 'number' && Number.isFinite(item.bestCombo)
          ? Math.max(0, Math.floor(item.bestCombo))
          : 0,
      matches:
        typeof item.matches === 'number' && Number.isFinite(item.matches)
          ? Math.max(0, Math.floor(item.matches))
          : 0,
    };
  }
  return result;
}

function sanitizePalettes(raw: unknown): PaletteId[] {
  const set = new Set<PaletteId>(BASE_PALETTES);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && (ALL_VALID_PALETTES as string[]).includes(item)) {
        set.add(item as PaletteId);
      }
    }
  }
  return Array.from(set);
}

function sanitizeCharacterList(raw: unknown): CharacterId[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<CharacterId>();
  for (const item of raw) {
    if (typeof item === 'string' && (VALID_CHARACTER_IDS as string[]).includes(item)) {
      set.add(item as CharacterId);
    }
  }
  return Array.from(set);
}

function sanitizeAchievements(raw: unknown): AchievementId[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<AchievementId>();
  for (const item of raw) {
    if (typeof item === 'string' && item in ACHIEVEMENT_MAP) {
      set.add(item as AchievementId);
    }
  }
  return Array.from(set);
}

const emptyRecord = (): BiomeRecord => ({
  stars: [false, false, false],
  bestTimeSec: null,
  bestScore: 0,
  topDifficulty: null,
});

function sanitizeRecord(raw: unknown, cleared: boolean): BiomeRecord {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<BiomeRecord>;
  const st: unknown[] = Array.isArray(obj.stars) ? obj.stars : [];
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  return {
    stars: [cleared, cleared && st[1] === true, cleared && st[2] === true],
    bestTimeSec: num(obj.bestTimeSec) || null,
    bestScore: Math.floor(num(obj.bestScore)),
    // Vitória de antes das dificuldades conta como Normal
    topDifficulty: cleared
      ? (HORDE_DIFFICULTIES.find((d) => d.id === obj.topDifficulty)?.id ?? 'normal')
      : null,
  };
}

function sanitizeCampaign(raw: unknown): CampaignProgress {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<CampaignProgress>;
  const list: unknown[] = Array.isArray(obj.cleared) ? obj.cleared : [];
  const cleared = HORDE_BIOMES.map((_, i) => list[i] === true);
  const wanted =
    typeof obj.selected === 'number' && Number.isFinite(obj.selected)
      ? clamp(Math.floor(obj.selected), 0, HORDE_BIOMES.length - 1)
      : 0;
  const playable =
    HORDE_BIOMES[wanted].waves.length > 0 && (wanted === 0 || cleared[wanted - 1]);
  const recs: unknown[] = Array.isArray(obj.records) ? obj.records : [];
  const records = cleared.map((done, i) => sanitizeRecord(recs[i], done));
  const xp: CampaignProgress['xp'] = {};
  const rawXp = (obj.xp && typeof obj.xp === 'object' ? obj.xp : {}) as Record<string, unknown>;
  for (const id of VALID_CHARACTER_IDS) {
    const v = rawXp[id];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) xp[id] = Math.floor(v);
  }
  const chests =
    typeof obj.chests === 'number' && Number.isFinite(obj.chests)
      ? clamp(Math.floor(obj.chests), 0, HORDE_CHESTS.length)
      : 0;
  const stars = records.reduce((sum, r) => sum + r.stars.filter(Boolean).length, 0);
  const skills: CampaignProgress['skills'] = {};
  const rawSkills = (obj.skills && typeof obj.skills === 'object' ? obj.skills : {}) as Record<string, unknown>;
  for (const id of VALID_CHARACTER_IDS) {
    const list = rawSkills[id];
    if (!Array.isArray(list)) continue;
    const ranks = NO_RANKS.map((_, i) => {
      const v = Number(list[i]);
      return Number.isFinite(v) ? clamp(Math.floor(v), 0, getSkillTracks(id)[i]?.length ?? 0) : 0;
    }) as SkillRanks;
    // Se os custos mudarem numa atualização, devolve os pontos em vez de deixar o lutador no negativo
    if (spentPoints(ranks) <= skillPointsFor(getLevelInfo(xp[id] ?? 0).level, stars)) skills[id] = ranks;
  }
  const rawEndless = (obj.endless && typeof obj.endless === 'object' ? obj.endless : {}) as unknown as Record<string, unknown>;
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const endless = { bestWave: count(rawEndless.bestWave), bestScore: count(rawEndless.bestScore) };
  return { selected: playable ? wanted : 0, cleared, records, xp, chests, skills, endless };
}

function sanitizeUiScale(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  if (raw <= 0) return 0; // 0 = AUTO
  return Math.round(clamp(raw, 0.65, 1.25) * 100) / 100;
}

function sanitizePreferences(raw: unknown, fallback: PlayerPreferences): PlayerPreferences {
  const prefsRaw = (raw ?? {}) as Partial<PlayerPreferences>;
  return {
    bgmVolume:
      typeof prefsRaw.bgmVolume === 'number' && Number.isFinite(prefsRaw.bgmVolume)
        ? clamp(prefsRaw.bgmVolume, 0, 1)
        : fallback.bgmVolume,
    sfxVolume:
      typeof prefsRaw.sfxVolume === 'number' && Number.isFinite(prefsRaw.sfxVolume)
        ? clamp(prefsRaw.sfxVolume, 0, 1)
        : fallback.sfxVolume,
    bgmEnabled:
      typeof prefsRaw.bgmEnabled === 'boolean'
        ? prefsRaw.bgmEnabled
        : fallback.bgmEnabled,
    sfxMuted:
      typeof prefsRaw.sfxMuted === 'boolean'
        ? prefsRaw.sfxMuted
        : fallback.sfxMuted,
    hapticsEnabled:
      typeof prefsRaw.hapticsEnabled === 'boolean'
        ? prefsRaw.hapticsEnabled
        : fallback.hapticsEnabled,
    crtEnabled:
      typeof prefsRaw.crtEnabled === 'boolean'
        ? prefsRaw.crtEnabled
        : fallback.crtEnabled,
    uiScale: sanitizeUiScale(prefsRaw.uiScale, fallback.uiScale),
    lowFxMode:
      typeof prefsRaw.lowFxMode === 'boolean' ? prefsRaw.lowFxMode : fallback.lowFxMode,
    screenShakeEnabled:
      typeof prefsRaw.screenShakeEnabled === 'boolean'
        ? prefsRaw.screenShakeEnabled
        : fallback.screenShakeEnabled,
    perfPanel: typeof prefsRaw.perfPanel === 'boolean' ? prefsRaw.perfPanel : fallback.perfPanel,
    controlSettings: sanitizeControlSettings(prefsRaw.controlSettings),
    gamepadMap: sanitizeGamepadMap(prefsRaw.gamepadMap),
    tutorialCompleted: Boolean(prefsRaw.tutorialCompleted),
  };
}

function makeDefaultSave(): SaveDataV2 {
  return {
    version: 2,
    rev: 0,
    hordeHighScore: 0,
    hordeMaxStage: 1,
    hordeMaxWave: 1,
    hordeCleared: false,
    totalFightWins: 0,
    arcadeClearedCharacters: [],
    bossRushCleared: false,
    bossRushBestTimeSec: null,
    unlockedAchievements: [],
    perfectRounds: 0,
    totalParries: 0,
    totalGuardCrushes: 0,
    characterStats: {},
    unlockedPalettes: [...BASE_PALETTES],
    lote03Unlocked: false,
    campaign: { selected: 0, cleared: HORDE_BIOMES.map(() => false), records: HORDE_BIOMES.map(emptyRecord), xp: {}, chests: 0, skills: {}, endless: { bestWave: 0, bestScore: 0 } },
    preferences: {
      bgmVolume: 0.78,
      sfxVolume: 0.92,
      bgmEnabled: true,
      sfxMuted: false,
      hapticsEnabled: true,
      crtEnabled: true,
      uiScale: 0,
      lowFxMode: false,
      screenShakeEnabled: true,
      perfPanel: false,
      controlSettings: { ...DEFAULT_CONTROL_SETTINGS },
      gamepadMap: sanitizeGamepadMap(null),
      tutorialCompleted: false,
    },
  };
}

function readLegacyControls(): ControlSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_CONTROLS_KEY);
    if (!raw) return null;
    return sanitizeControlSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

function reconcileDerivedUnlocks(save: SaveDataV2): SaveDataV2 {
  const palettes = new Set<PaletteId>(sanitizePalettes(save.unlockedPalettes));
  let lote03 = save.lote03Unlocked;

  if (
    save.hordeCleared ||
    save.totalFightWins >= 3 ||
    save.arcadeClearedCharacters.length >= 1 ||
    save.bossRushCleared
  ) {
    lote03 = true;
    palettes.add('astral');
    palettes.add('nebula');
  } else if (save.totalFightWins >= 1 || save.hordeHighScore >= 1500) {
    palettes.add('astral');
  }

  const next: SaveDataV2 = {
    ...save,
    lote03Unlocked: lote03,
    unlockedPalettes: Array.from(palettes),
  };
  next.unlockedAchievements = evaluateUnlockedAchievements(next);
  return next;
}

function migrateFromV1(rawV1: Partial<SaveDataV1>, fallback: SaveDataV2): SaveDataV2 {
  const hydrated: SaveDataV2 = {
    ...fallback,
    version: 2,
    hordeHighScore:
      typeof rawV1.hordeHighScore === 'number' && Number.isFinite(rawV1.hordeHighScore)
        ? Math.max(0, Math.floor(rawV1.hordeHighScore))
        : 0,
    hordeMaxStage:
      typeof rawV1.hordeMaxStage === 'number' && Number.isFinite(rawV1.hordeMaxStage)
        ? clamp(Math.floor(rawV1.hordeMaxStage), 1, 99)
        : 1,
    hordeMaxWave:
      typeof rawV1.hordeMaxWave === 'number' && Number.isFinite(rawV1.hordeMaxWave)
        ? clamp(Math.floor(rawV1.hordeMaxWave), 1, 99)
        : 1,
    hordeCleared: Boolean(rawV1.hordeCleared),
    totalFightWins:
      typeof rawV1.totalFightWins === 'number' && Number.isFinite(rawV1.totalFightWins)
        ? Math.max(0, Math.floor(rawV1.totalFightWins))
        : 0,
    characterStats: sanitizeCharacterStats(rawV1.characterStats),
    unlockedPalettes: sanitizePalettes(rawV1.unlockedPalettes),
    lote03Unlocked: Boolean(rawV1.lote03Unlocked),
    preferences: sanitizePreferences(rawV1.preferences, fallback.preferences),
  };
  return reconcileDerivedUnlocks(hydrated);
}

/** Confere campo por campo: o que vier estranho volta ao padrão, sem derrubar o resto. */
function hydrateV2(parsed: Partial<SaveDataV2>, fallback: SaveDataV2): SaveDataV2 {
  const hydrated: SaveDataV2 = {
    version: 2,
    rev: typeof parsed.rev === 'number' && Number.isFinite(parsed.rev) ? Math.max(0, Math.floor(parsed.rev)) : 0,
    hordeHighScore:
      typeof parsed.hordeHighScore === 'number' && Number.isFinite(parsed.hordeHighScore)
        ? Math.max(0, Math.floor(parsed.hordeHighScore))
        : 0,
    hordeMaxStage:
      typeof parsed.hordeMaxStage === 'number' && Number.isFinite(parsed.hordeMaxStage)
        ? clamp(Math.floor(parsed.hordeMaxStage), 1, 99)
        : 1,
    hordeMaxWave:
      typeof parsed.hordeMaxWave === 'number' && Number.isFinite(parsed.hordeMaxWave)
        ? clamp(Math.floor(parsed.hordeMaxWave), 1, 99)
        : 1,
    hordeCleared: Boolean(parsed.hordeCleared),
    totalFightWins:
      typeof parsed.totalFightWins === 'number' && Number.isFinite(parsed.totalFightWins)
        ? Math.max(0, Math.floor(parsed.totalFightWins))
        : 0,
    arcadeClearedCharacters: sanitizeCharacterList(parsed.arcadeClearedCharacters),
    bossRushCleared: Boolean(parsed.bossRushCleared),
    bossRushBestTimeSec:
      typeof parsed.bossRushBestTimeSec === 'number' &&
      Number.isFinite(parsed.bossRushBestTimeSec) &&
      parsed.bossRushBestTimeSec > 0
        ? Math.round(parsed.bossRushBestTimeSec * 10) / 10
        : null,
    unlockedAchievements: sanitizeAchievements(parsed.unlockedAchievements),
    perfectRounds:
      typeof parsed.perfectRounds === 'number' && Number.isFinite(parsed.perfectRounds)
        ? Math.max(0, Math.floor(parsed.perfectRounds))
        : 0,
    totalParries:
      typeof parsed.totalParries === 'number' && Number.isFinite(parsed.totalParries)
        ? Math.max(0, Math.floor(parsed.totalParries))
        : 0,
    totalGuardCrushes:
      typeof parsed.totalGuardCrushes === 'number' && Number.isFinite(parsed.totalGuardCrushes)
        ? Math.max(0, Math.floor(parsed.totalGuardCrushes))
        : 0,
    characterStats: sanitizeCharacterStats(parsed.characterStats),
    unlockedPalettes: sanitizePalettes(parsed.unlockedPalettes),
    lote03Unlocked: Boolean(parsed.lote03Unlocked),
    campaign: sanitizeCampaign(parsed.campaign),
    preferences: sanitizePreferences(parsed.preferences, fallback.preferences),
  };
  return reconcileDerivedUnlocks(hydrated);
}

function readV2(raw: string | null, fallback: SaveDataV2): SaveDataV2 | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV2>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) return null;
    return hydrateV2(parsed, fallback);
  } catch {
    return null;
  }
}

/** Save feito por uma versão do jogo mais nova que esta. */
function isNewer(raw: string | null): boolean {
  try {
    return Number((JSON.parse(raw ?? '{}') as { version?: unknown } | null)?.version) > SAVE_VERSION;
  } catch {
    return false;
  }
}

/** O que contar ao jogador: não gravou, save de versão mais nova, voltou para a cópia ou perdeu a leitura. */
export type SaveProblem = 'full' | 'newer' | 'recovered' | 'damaged';
let loadProblem: SaveProblem | null = null;
/** Havia progresso para ler (jogo novo não grava nada até a primeira mudança) */
let hadSave = false;

function loadValidatedSave(): SaveDataV2 {
  const fallback = makeDefaultSave();
  if (typeof window === 'undefined') return fallback;

  try {
    const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY);
    const main = readV2(rawV2, fallback);
    if (main && rawV2) {
      hadSave = true;
      try {
        window.localStorage.setItem(SAVE_BACKUP_KEY, rawV2);
      } catch {
        // Sem espaço para a cópia: segue com o principal
      }
      return main;
    }
    if (isNewer(rawV2)) {
      loadProblem = 'newer';
      return fallback;
    }
    // Principal estragado ou sumido: guarda o que sobrou dele e volta para a cópia
    if (rawV2) {
      loadProblem = 'damaged';
      try {
        window.localStorage.setItem(SAVE_DAMAGED_KEY, rawV2);
      } catch {
        // Sem espaço: a cópia boa vem primeiro
      }
    }
    const spare = readV2(window.localStorage.getItem(SAVE_BACKUP_KEY), fallback);
    if (spare) {
      hadSave = true;
      loadProblem = 'recovered';
      return spare;
    }

    // Migração automática do save v1 sem perda de progresso
    const rawV1 = window.localStorage.getItem(LEGACY_V1_SAVE_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Partial<SaveDataV1>;
      if (parsedV1 && typeof parsedV1 === 'object' && parsedV1.version === 1) {
        const migrated = migrateFromV1(parsedV1, fallback);
        try {
          window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(migrated));
        } catch {
          // Ignora erro de cota
        }
        return migrated;
      }
    }

    const legacy = readLegacyControls();
    if (legacy) {
      fallback.preferences.controlSettings = legacy;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/** Marca de que o modo desenvolvedor continua ligado ao reabrir o jogo */
const DEV_MODE_KEY = 'grimm_mara_dev';
/** Fora dos pacotes de divulgação (itch.io e Y8). TIRAR também antes de publicar na loja. */
export const DEV_MODE_AVAILABLE = import.meta.env.VITE_BUILD_TARGET !== 'y8';

/** Tudo aberto, com o nível máximo e nenhum ponto gasto. */
function makeDevSave(real: SaveDataV2): SaveDataV2 {
  const xp = Object.fromEntries(PLAYABLE_CHARACTERS.map((c) => [c.id, 1_000_000]));
  return reconcileDerivedUnlocks({
    ...makeDefaultSave(),
    hordeCleared: true,
    bossRushCleared: true,
    unlockedPalettes: PALETTE_OPTIONS.map((p) => p.id),
    campaign: {
      ...makeDefaultSave().campaign,
      cleared: HORDE_BIOMES.map(() => true),
      records: HORDE_BIOMES.map(() => ({ ...emptyRecord(), stars: [true, true, true], topDifficulty: 'normal' })),
      xp,
    },
    preferences: { ...real.preferences, tutorialCompleted: true },
  });
}

export type BackupError = 'invalid' | 'damaged' | 'newer';

function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

export interface MatchOutcomeRecordResult {
  newlyUnlockedLote03: boolean;
  newlyUnlockedPalettes: PaletteId[];
  newlyUnlockedAchievements: AchievementId[];
}

class VersionedSaveManager {
  private data: SaveDataV2 = loadValidatedSave();
  private listeners = new Set<(save: SaveDataV2) => void>();
  private achievementListeners = new Set<(achievementId: AchievementId) => void>();
  private problem: SaveProblem | null = loadProblem;
  private lazyTimer: number | undefined;
  /** Com o modo desenvolvedor ligado, o progresso de verdade espera aqui e `data` é só de teste */
  private real: SaveDataV2 | null = null;

  constructor() {
    if (typeof window === 'undefined') return;
    // O Android pode fechar o app sem avisar assim que ele sai da tela
    window.addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => document.hidden && this.flush());
    // Já deixa a cópia do aplicativo em dia, mesmo que o jogador só abra e feche
    if (hadSave) this.write();
    try {
      if (DEV_MODE_AVAILABLE && window.localStorage.getItem(DEV_MODE_KEY) === '1') this.enterDevMode();
    } catch {
      // Sem acesso ao armazenamento: começa no modo normal
    }
  }

  public isDevMode(): boolean {
    return this.real !== null;
  }

  /** Abre tudo para testar. O progresso de verdade fica guardado e só as configurações passam de um para o outro. */
  public enterDevMode(): void {
    if (this.real) return;
    this.flush();
    this.real = this.data;
    this.data = makeDevSave(this.real);
    this.markDevMode(true);
    this.notify();
  }

  public leaveDevMode(): void {
    if (!this.real) return;
    this.write();
    this.data = this.real;
    this.real = null;
    this.markDevMode(false);
    this.notify();
  }

  private markDevMode(on: boolean): void {
    try {
      if (on) window.localStorage.setItem(DEV_MODE_KEY, '1');
      else window.localStorage.removeItem(DEV_MODE_KEY);
    } catch {
      // Vale só até fechar o jogo
    }
  }

  public getProblem(): SaveProblem | null {
    return this.problem;
  }

  /** Grava agora o que estiver esperando. */
  public flush(): void {
    if (this.lazyTimer !== undefined) this.write();
  }

  private write(): void {
    window.clearTimeout(this.lazyTimer);
    this.lazyTimer = undefined;
    // Nunca grava por cima de um progresso que esta versão não sabe ler
    if (this.problem === 'newer') return;
    if (this.real) {
      const { tutorialCompleted } = this.real.preferences;
      this.real = { ...this.real, rev: this.real.rev + 1, preferences: { ...this.data.preferences, tutorialCompleted } };
    } else this.data = { ...this.data, rev: this.data.rev + 1 };
    const text = JSON.stringify(this.real ?? this.data);
    const inApp = writeNativeSave(text);
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, text);
      if (this.problem === 'full') this.problem = null;
    } catch {
      if (!inApp) this.problem = 'full';
    }
  }

  public getSave(): SaveDataV2 {
    return this.data;
  }

  /** Código de texto com todo o progresso, para guardar fora do aparelho. */
  public exportBackup(): string {
    const body = btoa(unescape(encodeURIComponent(JSON.stringify(this.real ?? this.data))));
    return `${BACKUP_PREFIX}.${SAVE_VERSION}.${checksum(body)}.${body}`;
  }

  /** Confere o código antes de trocar qualquer coisa. Com erro, o progresso atual fica como está. */
  public importBackup(code: string): { ok: true } | { ok: false; error: BackupError } {
    const [prefix, version, sum, body] = code.replace(/\s+/g, '').split('.');
    if (prefix !== BACKUP_PREFIX || !body) return { ok: false, error: 'invalid' };
    if (Number(version) > SAVE_VERSION) return { ok: false, error: 'newer' };
    if (checksum(body) !== sum) return { ok: false, error: 'damaged' };
    let next: SaveDataV2 | null = null;
    try {
      next = readV2(decodeURIComponent(escape(atob(body))), makeDefaultSave());
    } catch {
      next = null;
    }
    if (!next) return { ok: false, error: 'damaged' };
    this.leaveDevMode();
    try {
      const before = this.problem === 'newer' ? window.localStorage.getItem(SAVE_STORAGE_KEY) : null;
      window.localStorage.setItem(SAVE_BEFORE_IMPORT_KEY, before ?? JSON.stringify(this.data));
    } catch {
      // Sem espaço para guardar o anterior: a troca continua valendo
    }
    // O número da gravação só cresce, senão a cópia do aplicativo desfaria a troca
    this.data = { ...next, rev: Math.max(next.rev, this.savedRev()) };
    this.problem = null;
    this.persistAndNotify();
    return { ok: true };
  }

  private savedRev(): number {
    try {
      return Math.max(this.data.rev, readRev(window.localStorage.getItem(SAVE_STORAGE_KEY)) ?? 0);
    } catch {
      return this.data.rev;
    }
  }

  public subscribe(cb: (save: SaveDataV2) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public subscribeAchievements(cb: (achievementId: AchievementId) => void): () => void {
    this.achievementListeners.add(cb);
    return () => {
      this.achievementListeners.delete(cb);
    };
  }

  private notify(): void {
    const snapshot = { ...this.data };
    for (const cb of this.listeners) {
      cb(snapshot);
    }
  }

  private persistAndNotify(when: 'now' | 'soon' = 'now'): AchievementId[] {
    const prevAchievements = new Set<AchievementId>(this.data.unlockedAchievements);
    this.data = reconcileDerivedUnlocks(this.data);
    const newlyUnlocked = this.data.unlockedAchievements.filter((id) => !prevAchievements.has(id));

    if (typeof window !== 'undefined') {
      if (when === 'now') this.write();
      else this.lazyTimer ??= window.setTimeout(() => this.write(), LAZY_WRITE_MS);
    }

    this.notify();
    for (const achievementId of newlyUnlocked) {
      for (const cb of this.achievementListeners) {
        cb(achievementId);
      }
    }
    return newlyUnlocked;
  }

  public getCharacterStats(charId: CharacterId): CharacterProgressStats {
    return this.data.characterStats[charId] ?? { wins: 0, bestCombo: 0, matches: 0 };
  }

  public isPaletteUnlocked(palette: PaletteId): boolean {
    if (BASE_PALETTES.includes(palette)) return true;
    return this.data.unlockedPalettes.includes(palette);
  }

  /** O 1º bioma é sempre aberto; os outros abrem ao concluir o anterior, se já tiverem ondas. */
  public isBiomeOpen(index: number): boolean {
    const biome = HORDE_BIOMES[index];
    if (!biome || biome.waves.length === 0) return false;
    return index === 0 || this.data.campaign.cleared[index - 1];
  }

  public selectBiome(index: number): void {
    if (!this.isBiomeOpen(index)) return;
    this.data = { ...this.data, campaign: { ...this.data.campaign, selected: index } };
    this.persistAndNotify();
  }

  /** Guarda a vitória: estrelas somam entre partidas; tempo e score só melhoram. */
  public recordBiomeClear(
    index: number,
    run: {
      stars: BiomeRecord['stars'];
      timeSec: number;
      score: number;
      difficulty: DifficultyLevel;
    }
  ): { before: BiomeRecord; after: BiomeRecord } {
    const { campaign } = this.data;
    const before = campaign.records[index];
    const rank = (d: DifficultyLevel | null) => HORDE_DIFFICULTIES.findIndex((x) => x.id === d);
    const after: BiomeRecord = {
      topDifficulty:
        rank(run.difficulty) > rank(before.topDifficulty) ? run.difficulty : before.topDifficulty,
      stars: [
        before.stars[0] || run.stars[0],
        before.stars[1] || run.stars[1],
        before.stars[2] || run.stars[2],
      ],
      bestTimeSec: before.bestTimeSec === null ? run.timeSec : Math.min(before.bestTimeSec, run.timeSec),
      bestScore: Math.max(before.bestScore, Math.floor(run.score)),
    };
    this.data = {
      ...this.data,
      campaign: {
        ...campaign,
        cleared: campaign.cleared.map((done, i) => done || i === index),
        records: campaign.records.map((rec, i) => (i === index ? after : rec)),
      },
    };
    this.persistAndNotify();
    return { before, after };
  }

  public isEndlessOpen(): boolean {
    return this.data.campaign.cleared[HORDE_ENDLESS.unlockBiome - 1] === true;
  }

  /** Chamado a cada onda vencida: sair no meio não apaga o recorde. */
  public recordEndless(wave: number, score: number): void {
    const { campaign } = this.data;
    const { bestWave, bestScore } = campaign.endless;
    const endless = {
      bestWave: Math.max(bestWave, Math.floor(wave)),
      bestScore: Math.max(bestScore, Math.floor(score)),
    };
    if (endless.bestWave === bestWave && endless.bestScore === bestScore) return;
    this.data = { ...this.data, campaign: { ...campaign, endless } };
    this.persistAndNotify();
  }

  public getTotalStars(): number {
    return this.data.campaign.records.reduce((sum, r) => sum + r.stars.filter(Boolean).length, 0);
  }

  /** Há um baú fechado com estrelas suficientes para abrir. */
  public isChestReady(): boolean {
    const chest = HORDE_CHESTS[this.data.campaign.chests];
    return Boolean(chest) && this.getTotalStars() >= chest.stars;
  }

  /** Abre o próximo baú e devolve o índice da relíquia (-1 se nenhum está pronto). */
  public openChest(): number {
    if (!this.isChestReady()) return -1;
    const { campaign } = this.data;
    this.data = { ...this.data, campaign: { ...campaign, chests: campaign.chests + 1 } };
    this.persistAndNotify();
    return campaign.chests;
  }

  public getHordeXp(charId: CharacterId): number {
    return this.data.campaign.xp[charId] ?? 0;
  }

  public addHordeXp(charId: CharacterId, amount: number): void {
    const { campaign } = this.data;
    const xp = { ...campaign.xp, [charId]: this.getHordeXp(charId) + Math.max(0, Math.round(amount)) };
    this.data = { ...this.data, campaign: { ...campaign, xp } };
    this.persistAndNotify();
  }

  public getSkillRanks(charId: CharacterId): SkillRanks {
    return this.data.campaign.skills[charId] ?? NO_RANKS;
  }

  /** Pontos de evolução que o lutador ainda pode gastar. */
  public getSkillPoints(charId: CharacterId): number {
    const { level } = getLevelInfo(this.getHordeXp(charId));
    return skillPointsFor(level, this.getTotalStars()) - spentPoints(this.getSkillRanks(charId));
  }

  /** Nível que falta para a trilha abrir (0 = aberta). O ataque não tem trava. */
  public getSkillLock(charId: CharacterId, track: number): number {
    const need = track === 0 ? 1 : HORDE_LEVELS.specialLevels[track - 1];
    return getLevelInfo(this.getHordeXp(charId)).level >= need ? 0 : need;
  }

  public canEvolveSkill(charId: CharacterId, track: number): boolean {
    const cost = nextStepCost(charId, track, this.getSkillRanks(charId)[track]);
    return cost !== null && cost <= this.getSkillPoints(charId) && this.getSkillLock(charId, track) === 0;
  }

  public evolveSkill(charId: CharacterId, track: number): boolean {
    if (!this.canEvolveSkill(charId, track)) return false;
    this.setSkillRanks(charId, this.getSkillRanks(charId).map((r, i) => (i === track ? r + 1 : r)) as SkillRanks);
    return true;
  }

  /** Devolve todos os pontos do lutador. */
  public resetSkills(charId: CharacterId): void {
    this.setSkillRanks(charId, NO_RANKS);
  }

  private setSkillRanks(charId: CharacterId, ranks: SkillRanks): void {
    const { campaign } = this.data;
    this.data = { ...this.data, campaign: { ...campaign, skills: { ...campaign.skills, [charId]: ranks } } };
    this.persistAndNotify();
  }

  /** Bioma da Horda que libera o lutador em todos os modos (-1 = livre desde o início, como o Curupira). */
  public getUnlockBiome(charId: CharacterId): number {
    return HORDE_BIOMES.findIndex((b) => b.unlocks === charId);
  }

  public isFighterUnlocked(charId: CharacterId): boolean {
    const idx = this.getUnlockBiome(charId);
    return idx < 0 || this.data.campaign.cleared[idx];
  }

  public isLote03Unlocked(): boolean {
    return this.data.lote03Unlocked;
  }

  public isAchievementUnlocked(id: AchievementId): boolean {
    return this.data.unlockedAchievements.includes(id);
  }

  public updatePreferences(patch: Partial<PlayerPreferences>): SaveDataV2 {
    const nextPrefs: PlayerPreferences = {
      ...this.data.preferences,
      ...patch,
      bgmVolume:
        patch.bgmVolume !== undefined
          ? clamp(patch.bgmVolume, 0, 1)
          : this.data.preferences.bgmVolume,
      sfxVolume:
        patch.sfxVolume !== undefined
          ? clamp(patch.sfxVolume, 0, 1)
          : this.data.preferences.sfxVolume,
      uiScale:
        patch.uiScale !== undefined
          ? sanitizeUiScale(patch.uiScale, this.data.preferences.uiScale)
          : this.data.preferences.uiScale,
      controlSettings: patch.controlSettings
        ? sanitizeControlSettings({
            ...this.data.preferences.controlSettings,
            ...patch.controlSettings,
          })
        : this.data.preferences.controlSettings,
      gamepadMap: patch.gamepadMap
        ? sanitizeGamepadMap({
            ...this.data.preferences.gamepadMap,
            ...patch.gamepadMap,
          })
        : this.data.preferences.gamepadMap,
    };

    this.data = {
      ...this.data,
      preferences: nextPrefs,
    };
    this.persistAndNotify();
    return this.data;
  }

  public updateControlSettings(patch: Partial<ControlSettings>): ControlSettings {
    const next = sanitizeControlSettings({
      ...this.data.preferences.controlSettings,
      ...patch,
    });
    this.updatePreferences({ controlSettings: next });
    return next;
  }

  public updateGamepadMap(patch: Partial<SavedGamepadMap>): SavedGamepadMap {
    const next = sanitizeGamepadMap({
      ...this.data.preferences.gamepadMap,
      ...patch,
    });
    this.updatePreferences({ gamepadMap: next });
    return next;
  }

  public markTutorialCompleted(completed = true): void {
    if (this.data.preferences.tutorialCompleted === completed) return;
    this.updatePreferences({ tutorialCompleted: completed });
  }

  public recordCombo(charId: CharacterId, combo: number): void {
    if (combo <= 1) return;
    const prev = this.getCharacterStats(charId);
    if (combo <= prev.bestCombo) return;
    this.data = {
      ...this.data,
      characterStats: {
        ...this.data.characterStats,
        [charId]: {
          ...prev,
          bestCombo: combo,
        },
      },
    };
    this.persistAndNotify('soon');
  }

  public recordParry(): void {
    this.data = {
      ...this.data,
      totalParries: this.data.totalParries + 1,
    };
    this.persistAndNotify('soon');
  }

  public recordGuardCrush(): void {
    this.data = {
      ...this.data,
      totalGuardCrushes: this.data.totalGuardCrushes + 1,
    };
    this.persistAndNotify('soon');
  }

  public recordPerfectRound(): void {
    this.data = {
      ...this.data,
      perfectRounds: this.data.perfectRounds + 1,
    };
    this.persistAndNotify();
  }

  public recordHordeProgress(
    score: number,
    stageOneBased: number,
    waveOneBased: number
  ): void {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanStage = Math.max(1, Math.floor(stageOneBased));
    const cleanWave = Math.max(1, Math.floor(waveOneBased));

    const betterStage =
      cleanStage > this.data.hordeMaxStage ||
      (cleanStage === this.data.hordeMaxStage && cleanWave > this.data.hordeMaxWave);
    const betterScore = cleanScore > this.data.hordeHighScore;

    if (!betterStage && !betterScore) return;

    this.data = {
      ...this.data,
      hordeHighScore: Math.max(this.data.hordeHighScore, cleanScore),
      hordeMaxStage: betterStage ? cleanStage : this.data.hordeMaxStage,
      hordeMaxWave: betterStage ? cleanWave : this.data.hordeMaxWave,
    };
    this.persistAndNotify();
  }

  public recordArcadeClear(charId: CharacterId): AchievementId[] {
    const nextArcade = this.data.arcadeClearedCharacters.includes(charId)
      ? this.data.arcadeClearedCharacters
      : [...this.data.arcadeClearedCharacters, charId];

    this.data = {
      ...this.data,
      arcadeClearedCharacters: nextArcade,
    };
    return this.persistAndNotify();
  }

  public recordBossRushClear(durationSec: number): AchievementId[] {
    const cleanTime = Math.max(1, Math.round(durationSec * 10) / 10);
    const prevBest = this.data.bossRushBestTimeSec;
    this.data = {
      ...this.data,
      bossRushCleared: true,
      bossRushBestTimeSec: prevBest === null ? cleanTime : Math.min(prevBest, cleanTime),
    };
    return this.persistAndNotify();
  }

  public recordMatchOutcome(params: {
    mode: GameMode;
    charId: CharacterId;
    victory: boolean;
    score: number;
    maxCombo: number;
    stageOneBased?: number;
    waveOneBased?: number;
    hordeCleared?: boolean;
    arcadeFinalCleared?: boolean;
    bossRushCleared?: boolean;
    elapsedSec?: number;
  }): MatchOutcomeRecordResult {
    const prevPalettes = new Set<PaletteId>(this.data.unlockedPalettes);
    const wasLote03 = this.data.lote03Unlocked;

    const prevChar = this.getCharacterStats(params.charId);
    const nextChar: CharacterProgressStats = {
      wins: prevChar.wins + (params.victory ? 1 : 0),
      bestCombo: Math.max(prevChar.bestCombo, Math.max(0, Math.floor(params.maxCombo))),
      matches: prevChar.matches + 1,
    };

    const nextFightWins =
      this.data.totalFightWins +
      ((params.mode === 'fight' || params.mode === 'arcade') && params.victory ? 1 : 0);
    const nextHordeCleared = this.data.hordeCleared || Boolean(params.hordeCleared);
    const cleanScore = Math.max(0, Math.floor(params.score));
    const nextHighScore =
      params.mode === 'horde'
        ? Math.max(this.data.hordeHighScore, cleanScore)
        : this.data.hordeHighScore;

    let nextStage = this.data.hordeMaxStage;
    let nextWave = this.data.hordeMaxWave;
    if (params.mode === 'horde' && params.stageOneBased && params.waveOneBased) {
      const s = Math.max(1, Math.floor(params.stageOneBased));
      const w = Math.max(1, Math.floor(params.waveOneBased));
      if (s > nextStage || (s === nextStage && w > nextWave)) {
        nextStage = s;
        nextWave = w;
      }
    }

    const nextArcade =
      params.arcadeFinalCleared && !this.data.arcadeClearedCharacters.includes(params.charId)
        ? [...this.data.arcadeClearedCharacters, params.charId]
        : this.data.arcadeClearedCharacters;

    const nextBossRushCleared = this.data.bossRushCleared || Boolean(params.bossRushCleared);
    let nextBossRushBest = this.data.bossRushBestTimeSec;
    if (params.bossRushCleared && typeof params.elapsedSec === 'number' && params.elapsedSec > 0) {
      const t = Math.round(params.elapsedSec * 10) / 10;
      nextBossRushBest = nextBossRushBest === null ? t : Math.min(nextBossRushBest, t);
    }

    this.data = {
      ...this.data,
      hordeHighScore: nextHighScore,
      hordeMaxStage: nextStage,
      hordeMaxWave: nextWave,
      hordeCleared: nextHordeCleared,
      totalFightWins: nextFightWins,
      arcadeClearedCharacters: nextArcade,
      bossRushCleared: nextBossRushCleared,
      bossRushBestTimeSec: nextBossRushBest,
      characterStats: {
        ...this.data.characterStats,
        [params.charId]: nextChar,
      },
    };

    const newlyUnlockedAchievements = this.persistAndNotify();
    const newlyUnlockedPalettes = this.data.unlockedPalettes.filter((p) => !prevPalettes.has(p));
    const newlyUnlockedLote03 = !wasLote03 && this.data.lote03Unlocked;

    return {
      newlyUnlockedLote03,
      newlyUnlockedPalettes,
      newlyUnlockedAchievements,
    };
  }
}

export const saveManager = new VersionedSaveManager();
