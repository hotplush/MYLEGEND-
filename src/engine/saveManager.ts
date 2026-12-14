import type {
  CharacterId,
  CharacterProgressStats,
  ControlSettings,
  GameMode,
  PaletteId,
  PlayerPreferences,
  SaveDataV1,
  SavedGamepadMap,
} from '../types/game';

const SAVE_STORAGE_KEY = 'esoteric_battle_save_v1';
const LEGACY_CONTROLS_KEY = 'esoteric_battle_controls_v1';

const BASE_PALETTES: PaletteId[] = ['original', 'eclipse', 'solar'];
const ALL_VALID_PALETTES: PaletteId[] = ['original', 'eclipse', 'solar', 'astral', 'nebula'];

export const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  touchScale: 'md',
  touchOpacity: 0.9,
  flipTouchSides: false,
  touchVisibility: 'auto',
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
  return {
    touchScale:
      obj.touchScale === 'sm' || obj.touchScale === 'md' || obj.touchScale === 'lg'
        ? obj.touchScale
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

function makeDefaultSave(): SaveDataV1 {
  return {
    version: 1,
    hordeHighScore: 0,
    hordeMaxStage: 1,
    hordeMaxWave: 1,
    hordeCleared: false,
    totalFightWins: 0,
    characterStats: {},
    unlockedPalettes: [...BASE_PALETTES],
    lote03Unlocked: false,
    preferences: {
      bgmVolume: 0.78,
      sfxVolume: 0.92,
      bgmEnabled: true,
      sfxMuted: false,
      hapticsEnabled: true,
      crtEnabled: true,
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

function loadValidatedSave(): SaveDataV1 {
  const fallback = makeDefaultSave();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      const legacy = readLegacyControls();
      if (legacy) {
        fallback.preferences.controlSettings = legacy;
      }
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return fallback;
    }

    const prefsRaw = (parsed.preferences ?? {}) as Partial<PlayerPreferences>;
    const hydrated: SaveDataV1 = {
      version: 1,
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
      characterStats: sanitizeCharacterStats(parsed.characterStats),
      unlockedPalettes: sanitizePalettes(parsed.unlockedPalettes),
      lote03Unlocked: Boolean(parsed.lote03Unlocked),
      preferences: {
        bgmVolume:
          typeof prefsRaw.bgmVolume === 'number' && Number.isFinite(prefsRaw.bgmVolume)
            ? clamp(prefsRaw.bgmVolume, 0, 1)
            : fallback.preferences.bgmVolume,
        sfxVolume:
          typeof prefsRaw.sfxVolume === 'number' && Number.isFinite(prefsRaw.sfxVolume)
            ? clamp(prefsRaw.sfxVolume, 0, 1)
            : fallback.preferences.sfxVolume,
        bgmEnabled:
          typeof prefsRaw.bgmEnabled === 'boolean'
            ? prefsRaw.bgmEnabled
            : fallback.preferences.bgmEnabled,
        sfxMuted:
          typeof prefsRaw.sfxMuted === 'boolean'
            ? prefsRaw.sfxMuted
            : fallback.preferences.sfxMuted,
        hapticsEnabled:
          typeof prefsRaw.hapticsEnabled === 'boolean'
            ? prefsRaw.hapticsEnabled
            : fallback.preferences.hapticsEnabled,
        crtEnabled:
          typeof prefsRaw.crtEnabled === 'boolean'
            ? prefsRaw.crtEnabled
            : fallback.preferences.crtEnabled,
        controlSettings: sanitizeControlSettings(prefsRaw.controlSettings),
        gamepadMap: sanitizeGamepadMap(prefsRaw.gamepadMap),
        tutorialCompleted: Boolean(prefsRaw.tutorialCompleted),
      },
    };

    // Reavalia desbloqueios coerentes com recordes já salvos
    if (hydrated.hordeCleared || hydrated.totalFightWins >= 3) {
      hydrated.lote03Unlocked = true;
      if (!hydrated.unlockedPalettes.includes('astral')) hydrated.unlockedPalettes.push('astral');
      if (!hydrated.unlockedPalettes.includes('nebula')) hydrated.unlockedPalettes.push('nebula');
    } else if (hydrated.totalFightWins >= 1 || hydrated.hordeHighScore >= 1500) {
      if (!hydrated.unlockedPalettes.includes('astral')) hydrated.unlockedPalettes.push('astral');
    }

    return hydrated;
  } catch {
    return fallback;
  }
}

export interface MatchOutcomeRecordResult {
  newlyUnlockedLote03: boolean;
  newlyUnlockedPalettes: PaletteId[];
}

class VersionedSaveManager {
  private data: SaveDataV1 = loadValidatedSave();
  private listeners = new Set<(save: SaveDataV1) => void>();

  public getSave(): SaveDataV1 {
    return this.data;
  }

  public subscribe(cb: (save: SaveDataV1) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private persistAndNotify(): void {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
      } catch {
        // Fallback silencioso em WebViews restritas / modo privado sem cota
      }
    }
    const snapshot = { ...this.data };
    for (const cb of this.listeners) {
      cb(snapshot);
    }
  }

  public getCharacterStats(charId: CharacterId): CharacterProgressStats {
    return this.data.characterStats[charId] ?? { wins: 0, bestCombo: 0, matches: 0 };
  }

  public isPaletteUnlocked(palette: PaletteId): boolean {
    if (BASE_PALETTES.includes(palette)) return true;
    return this.data.unlockedPalettes.includes(palette);
  }

  public isLote03Unlocked(): boolean {
    return this.data.lote03Unlocked;
  }

  public updatePreferences(patch: Partial<PlayerPreferences>): SaveDataV1 {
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

    const nextPalettes = [...this.data.unlockedPalettes];
    if (cleanScore >= 1500 && !nextPalettes.includes('astral')) {
      nextPalettes.push('astral');
    }

    this.data = {
      ...this.data,
      hordeHighScore: Math.max(this.data.hordeHighScore, cleanScore),
      hordeMaxStage: betterStage ? cleanStage : this.data.hordeMaxStage,
      hordeMaxWave: betterStage ? cleanWave : this.data.hordeMaxWave,
      unlockedPalettes: nextPalettes,
    };
    this.persistAndNotify();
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
  }): MatchOutcomeRecordResult {
    const newlyUnlockedPalettes: PaletteId[] = [];
    let newlyUnlockedLote03 = false;

    const prevChar = this.getCharacterStats(params.charId);
    const nextChar: CharacterProgressStats = {
      wins: prevChar.wins + (params.victory ? 1 : 0),
      bestCombo: Math.max(prevChar.bestCombo, Math.max(0, Math.floor(params.maxCombo))),
      matches: prevChar.matches + 1,
    };

    const nextFightWins =
      this.data.totalFightWins + (params.mode === 'fight' && params.victory ? 1 : 0);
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

    const nextPalettes = [...this.data.unlockedPalettes];
    const addPalette = (pal: PaletteId) => {
      if (!nextPalettes.includes(pal)) {
        nextPalettes.push(pal);
        newlyUnlockedPalettes.push(pal);
      }
    };

    // Paleta ASTRAL: desbloqueada ao conquistar 1ª vitória ou atingir 1.500 pts no Modo Horda
    if (nextFightWins >= 1 || nextHighScore >= 1500 || nextHordeCleared) {
      addPalette('astral');
    }

    // LOTE 03 (Ruínas Estelares) + Paleta NEBULA: vencer Modo Horda OU acumular 3 vitórias no Fight 1x1
    let nextLote03 = this.data.lote03Unlocked;
    if (!nextLote03 && (nextHordeCleared || nextFightWins >= 3)) {
      nextLote03 = true;
      newlyUnlockedLote03 = true;
      addPalette('astral');
      addPalette('nebula');
    }

    this.data = {
      ...this.data,
      hordeHighScore: nextHighScore,
      hordeMaxStage: nextStage,
      hordeMaxWave: nextWave,
      hordeCleared: nextHordeCleared,
      totalFightWins: nextFightWins,
      characterStats: {
        ...this.data.characterStats,
        [params.charId]: nextChar,
      },
      unlockedPalettes: nextPalettes,
      lote03Unlocked: nextLote03,
    };
    this.persistAndNotify();

    return { newlyUnlockedLote03, newlyUnlockedPalettes };
  }
}

export const saveManager = new VersionedSaveManager();
