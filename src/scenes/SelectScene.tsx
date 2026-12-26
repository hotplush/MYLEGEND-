import React, { useEffect, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  InputDeviceType,
  PaletteId,
  SaveDataV2,
} from '../types/game';
import { attackStyleOf } from '../data/attackStyles';
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { HORDE_BIOMES, HORDE_LEVELS, HORDE_TEAM, countWaves, getLevelInfo } from '../data/hordeConfig';
import { evolveMoves, getSkillTracks } from '../data/skillEvolution';
import { SkillEvolution } from '../components/pixel-ui/SkillEvolution';
import { EXPANSION_PACKS, PALETTE_OPTIONS, getPaletteSpec } from '../data/expansionPacks';
import { FIGHTER_MEDIA, getFighterActionIcons, shouldMirrorFighterMedia } from '../data/fighterMedia';
import type { SquadMember } from '../engine/combatEngine';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { LockIcon } from '../components/pixel-ui/LockIcon';
import { soundEngine } from '../audio/soundEngine';
import { t } from '../i18n';

interface SelectSceneProps {
  /** Horda Infinita */
  endless: boolean;
  mode: GameMode;
  initialP1: CharacterId;
  initialP2: CharacterId;
  initialP1Palette: PaletteId;
  initialP2Palette: PaletteId;
  initialOpponentType: FightOpponentType;
  initialDifficulty: DifficultyLevel;
  initialFightTheme: ArenaTheme;
  initialSquad: SquadMember[];
  onBack: () => void;
  onStart: (
    p1: CharacterId,
    p2: CharacterId,
    p1Palette: PaletteId,
    p2Palette: PaletteId,
    opponentType: FightOpponentType,
    difficulty: DifficultyLevel,
    fightTheme: ArenaTheme,
    squad: SquadMember[]
  ) => void;
}

const ARENA_LABELS: Array<{
  id: ArenaTheme;
  label: string;
  bgPreview: string;
  baseUnlocked: boolean;
}> = [
  {
    id: 'gothic_castle',
    label: t('CASTELO'),
    bgPreview: './backgrounds/gothic_castle.jpg',
    baseUnlocked: true,
  },
  {
    id: 'gothic_jungle',
    label: t('SELVA'),
    bgPreview: './backgrounds/gothic_jungle.jpg',
    baseUnlocked: true,
  },
  {
    id: 'enchanted_igapo',
    label: t('IGAPÓ'),
    bgPreview: './backgrounds/enchanted_igapo.jpg',
    baseUnlocked: true,
  },
  {
    id: 'gothic_oasis',
    label: t('OÁSIS'),
    bgPreview: './backgrounds/gothic_oasis.jpg',
    baseUnlocked: true,
  },
  {
    id: 'crystal_cavern',
    label: t('CRISTAIS'),
    bgPreview: './backgrounds/crystal_cavern.jpg',
    baseUnlocked: true,
  },
  {
    id: 'crimson_citadel',
    label: t('CIDADELA'),
    bgPreview: './backgrounds/crimson_citadel.jpg',
    baseUnlocked: true,
  },
  {
    id: 'sunset_abyss',
    label: t('ABISMO'),
    bgPreview: './backgrounds/sunset_abyss.jpg',
    baseUnlocked: true,
  },
];

const FIGHTER_STAGE_BACKGROUNDS: Partial<Record<CharacterId, string>> = {
  soul_reaper: './backgrounds/gothic_castle.jpg',
  neon_crab: './backgrounds/crystal_cavern.jpg',
  musg: './backgrounds/gothic_jungle.jpg',
  curupira: './backgrounds/enchanted_igapo.jpg',
  cuca: './backgrounds/enchanted_igapo.jpg',
  reaper_boss: './backgrounds/gothic_castle.jpg',
};

const DIFFICULTY_LABELS: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'hard', label: t('DIFÍCIL') },
  { id: 'insane', label: t('INSANO') },
];

function cyclePalette(current: PaletteId, unlocked: PaletteId[]): PaletteId {
  const pool = PALETTE_OPTIONS.filter((p) => unlocked.includes(p.id));
  const safePool = pool.length > 0 ? pool : PALETTE_OPTIONS.slice(0, 3);
  const idx = safePool.findIndex((p) => p.id === current);
  return safePool[(idx + 1 + safePool.length) % safePool.length].id;
}

function cycleDifficulty(current: DifficultyLevel): DifficultyLevel {
  const idx = DIFFICULTY_LABELS.findIndex((d) => d.id === current);
  return DIFFICULTY_LABELS[(idx + 1) % DIFFICULTY_LABELS.length].id;
}

/** Dá a cada lutador repetido uma cor diferente, para não confundir quem é quem. */
function buildSquad(
  mode: GameMode,
  partners: CharacterId[],
  taken: Array<{ id: CharacterId; palette: PaletteId }>
): SquadMember[] {
  const used = [...taken];
  return partners.map((characterId, i) => {
    const palette =
      PALETTE_OPTIONS.find((p) => !used.some((u) => u.id === characterId && u.palette === p.id))?.id ?? 'original';
    used.push({ id: characterId, palette });
    return { characterId, palette, team: mode === 'fight' && i === 1 ? 'p2' : 'p1' };
  });
}

function cycleArena(current: ArenaTheme, allowAllSeven: boolean): ArenaTheme {
  const pool = allowAllSeven ? ARENA_LABELS : ARENA_LABELS.filter((a) => a.baseUnlocked);
  const idx = pool.findIndex((a) => a.id === current);
  return pool[(idx + 1 + pool.length) % pool.length].id;
}

/** Ao voltar do Arcade o P2 pode ser um chefe: nunca deixa um não-jogável selecionado. */
function ensurePlayable(id: CharacterId, fallback: CharacterId): CharacterId {
  return CHARACTERS_DB[id]?.playable ? id : fallback;
}

function formatPackShortCode(code: string): string {
  const match = code.match(/\d+/);
  return match ? match[0].padStart(2, '0') : code;
}

function formatTitleCase(text: string): string {
  const lower = text.toLocaleLowerCase('pt-BR');
  return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
}

interface RosterDiamondSlot {
  key: string;
  charId?: CharacterId;
  packCode: string;
  packShortNum: string;
  packTitle: string;
  packAccent: string;
  visualDna: string;
  upcomingName?: string;
}

/**
 * Distribui até 18 slots em fileiras intercaladas de losangos (4, 3, 4, 3, 4)
 * preservando a geometria exata do redesign mobile e escalando com novos lotes.
 */
function buildDiamondRows(slots: RosterDiamondSlot[]): RosterDiamondSlot[][] {
  const rows: RosterDiamondSlot[][] = [];
  let cursor = 0;
  let rowIdx = 0;
  while (cursor < slots.length) {
    const capacity = rowIdx % 2 === 0 ? 4 : 3;
    rows.push(slots.slice(cursor, cursor + capacity));
    cursor += capacity;
    rowIdx++;
  }
  return rows;
}

export const SelectScene: React.FC<SelectSceneProps> = ({
  endless,
  mode,
  initialP1,
  initialP2,
  initialP1Palette,
  initialP2Palette,
  initialOpponentType,
  initialDifficulty,
  initialFightTheme,
  initialSquad,
  onBack,
  onStart,
}) => {
  const [saveData, setSaveData] = useState<SaveDataV2>(() => saveManager.getSave());
  const [p1, setP1] = useState<CharacterId>(() => {
    const id = ensurePlayable(initialP1, 'curupira');
    return saveManager.isFighterUnlocked(id) ? id : 'curupira';
  });
  const [p2, setP2] = useState<CharacterId>(() => {
    const id = ensurePlayable(initialP2, 'cuca');
    return initialOpponentType === 'cpu' || saveManager.isFighterUnlocked(id) ? id : 'curupira';
  });
  const [p1Palette, setP1Palette] = useState<PaletteId>(() =>
    saveManager.isPaletteUnlocked(initialP1Palette) ? initialP1Palette : 'original'
  );
  const [p2Palette, setP2Palette] = useState<PaletteId>(() =>
    saveManager.isPaletteUnlocked(initialP2Palette) ? initialP2Palette : 'original'
  );
  const [activeSlotCursor, setActiveSlotCursor] = useState<'p1' | 'p2'>('p1');
  const [opponentType, setOpponentType] = useState<FightOpponentType>(initialOpponentType);
  /** A escolha de dificuldade não aparece para o jogador: ele joga sempre no Normal */
  const devMode = saveManager.isDevMode();
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(devMode ? initialDifficulty : 'normal');
  const [fightTheme, setFightTheme] = useState<ArenaTheme>(initialFightTheme);
  const [activePackTab, setActivePackTab] = useState<string>('all');
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2 | 3>(1);
  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubSave = saveManager.subscribe(setSaveData);
    return () => {
      unsubDev();
      unsubSave();
    };
  }, []);

  /** Tela de evolução aberta (só na Horda) */
  const [evolving, setEvolving] = useState(false);

  /** Parceiros além de P1 e P2: até 3 na Horda, um de cada lado na luta 2x2 */
  const [partners, setPartners] = useState<CharacterId[]>(() =>
    mode === 'horde'
      ? initialSquad.map((m) => m.characterId).filter((id) => saveManager.isFighterUnlocked(id))
      : mode === 'fight' && initialSquad.length === 2
        ? initialSquad.map((m) => m.characterId)
        : []
  );
  const canTeamUp = mode === 'horde' || mode === 'fight';
  const squad = buildSquad(mode, partners, [
    { id: p1, palette: p1Palette },
    ...(mode === 'fight' ? [{ id: p2, palette: p2Palette }] : []),
  ]);

  const partnerPool = (index: number) =>
    PLAYABLE_CHARACTERS.filter(
      (c) => (mode === 'fight' && index === 1 && opponentType === 'cpu') || saveManager.isFighterUnlocked(c.id)
    ).map((c) => c.id);

  const cycleTeamSize = () => {
    soundEngine.playModeSwitch();
    setPartners((prev) => {
      const pick = (index: number, busy: CharacterId[]) => {
        const pool = partnerPool(index);
        return pool.find((id) => !busy.includes(id)) ?? pool[0] ?? 'curupira';
      };
      if (mode === 'fight') {
        if (prev.length > 0) return [];
        const mate = pick(0, [p1, p2]);
        return [mate, pick(1, [p1, p2, mate])];
      }
      if (prev.length >= 3) return [];
      return [...prev, pick(prev.length, [p1, ...prev])];
    });
  };

  const cyclePartner = (index: number) => {
    soundEngine.playUiClick();
    setPartners((prev) =>
      prev.map((id, i) => {
        if (i !== index) return id;
        const pool = partnerPool(index);
        return pool[(pool.indexOf(id) + 1) % pool.length] ?? id;
      })
    );
  };

  const hints = inputManager.getHints(activeDevice);
  const packTabIds = ['all', ...EXPANSION_PACKS.map((pk) => pk.id)];
  const unlockedPalettes = saveData.unlockedPalettes;

  const specP1 = CHARACTERS_DB[p1];
  const specP2 = CHARACTERS_DB[p2];
  const palP1 = getPaletteSpec(p1Palette);
  const palP2 = getPaletteSpec(p2Palette);

  const focusIsP2 = mode === 'fight' && activeSlotCursor === 'p2';
  const focusCharId: CharacterId = focusIsP2 ? p2 : p1;
  const focusSpec = focusIsP2 ? specP2 : specP1;
  const focusPal = focusIsP2 ? palP2 : palP1;
  const focusCharStats = saveData.characterStats[focusCharId] ?? {
    wins: 0,
    bestCombo: 0,
    matches: 0,
  };

  const allArenasUnlocked = mode === 'training' || saveData.lote03Unlocked;
  const diff = DIFFICULTY_LABELS.find((d) => d.id === difficulty) ?? DIFFICULTY_LABELS[0];
  const arenaEntry = ARENA_LABELS.find((a) => a.id === fightTheme) ?? ARENA_LABELS[0];
  const canPickArena = mode === 'fight' || mode === 'training';

  // Fundo real de cenário de batalha (nunca roxo chapado)
  const backdropSrc = canPickArena
    ? arenaEntry.bgPreview
    : (FIGHTER_STAGE_BACKGROUNDS[focusCharId] ?? './backgrounds/gothic_castle.jpg');

  const biomeIdx = saveData.campaign.selected;
  const activeBiome = HORDE_BIOMES[biomeIdx];
  const biomeRecord = saveData.campaign.records[biomeIdx];
  const biomeStars = biomeRecord.stars.filter(Boolean).length;
  const biomeLabel = endless ? t('HORDA INFINITA') : t`BIOMA ${String(activeBiome.id).padStart(2, '0')}`;

  // Quem joga só usa lutador liberado na Horda; a CPU pode ser qualquer rival
  const pickPool = PLAYABLE_CHARACTERS.filter(
    (c) => (focusIsP2 && opponentType === 'cpu') || saveManager.isFighterUnlocked(c.id)
  );

  const nextUnlock =
    mode === 'horde' ? HORDE_BIOMES.find((b, i) => b.unlocks && !saveData.campaign.cleared[i]) : undefined;

  const handlePickCharacter = (charId: CharacterId, packTitle: string) => {
    if (!pickPool.some((c) => c.id === charId)) {
      soundEngine.playUiClick();
      const biome = HORDE_BIOMES[saveManager.getUnlockBiome(charId)];
      setStatusNotice(t`${CHARACTERS_DB[charId].name} · vença o bioma ${String(biome.id).padStart(2, '0')}${mode === 'horde' ? '' : t(' da Horda')}`);
      return;
    }
    soundEngine.playModeSwitch();
    const picked = CHARACTERS_DB[charId];
    if (mode === 'fight' && activeSlotCursor === 'p2') {
      setP2(charId);
      setStatusNotice(`P2 · ${picked.name} (${packTitle})`);
    } else {
      setP1(charId);
      setStatusNotice(null);
    }
  };

  const handleRandomPick = () => {
    if (pickPool.length === 0) return;
    soundEngine.playModeSwitch();
    const choices = pickPool.filter((c) => c.id !== focusCharId);
    const pool = choices.length > 0 ? choices : pickPool;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (focusIsP2) {
      setP2(picked.id);
      setStatusNotice(t`Aleatório P2 · ${picked.name}`);
    } else {
      setP1(picked.id);
      setStatusNotice(t`Aleatório P1 · ${picked.name}`);
    }
  };

  const handleLockedSlotClick = (
    packCode: string,
    packTitle: string,
    visualDna: string,
    upcomingName?: string
  ) => {
    soundEngine.playUiClick();
    setStatusNotice(
      upcomingName
        ? t`${upcomingName} · EM BREVE — ${packTitle}`
        : `${packCode} · ${packTitle} — ${visualDna}`
    );
  };

  useEffect(() => {
    if (evolving) return; // a tela de evolução tem os próprios controles
    const stepFighter = (delta: number) => {
      const idx = pickPool.findIndex((c) => c.id === focusCharId);
      const next = pickPool[(idx + delta + pickPool.length) % pickPool.length];
      if (next) {
        soundEngine.playModeSwitch();
        if (focusIsP2) setP2(next.id);
        else setP1(next.id);
        setStatusNotice(null);
      }
    };

    const stepPackTab = (delta: number) => {
      soundEngine.playUiClick();
      const idx = packTabIds.indexOf(activePackTab);
      const nextTab = packTabIds[(idx + delta + packTabIds.length) % packTabIds.length];
      setActivePackTab(nextTab);
      const found = EXPANSION_PACKS.find((pk) => pk.id === nextTab);
      setStatusNotice(found ? `${found.code} · ${found.title}` : null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        onBack();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme, squad);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        handleRandomPick();
      } else if (e.code === 'KeyV' && mode === 'horde') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        setEvolving(true);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        stepPackTab(-1);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        stepPackTab(1);
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        soundEngine.playModeSwitch();
        if (focusIsP2) setP2Palette((prev) => cyclePalette(prev, unlockedPalettes));
        else setP1Palette((prev) => cyclePalette(prev, unlockedPalettes));
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        stepFighter(1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        stepFighter(-1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playUiClick();
        setActiveSkillIdx((prev) => ((prev + 3) % 4) as 0 | 1 | 2 | 3);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playUiClick();
        setActiveSkillIdx((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'right') stepFighter(1);
      else if (act === 'left') stepFighter(-1);
      else if (act === 'up') {
        soundEngine.playUiClick();
        setActiveSkillIdx((prev) => ((prev + 3) % 4) as 0 | 1 | 2 | 3);
      } else if (act === 'down') {
        soundEngine.playUiClick();
        setActiveSkillIdx((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
      } else if (act === 'tabPrev' && mode === 'horde') {
        soundEngine.playUiConfirm();
        setEvolving(true);
      } else if (act === 'tabPrev') stepPackTab(-1);
      else if (act === 'tabNext') stepPackTab(1);
      else if (act === 'altAction') {
        soundEngine.playModeSwitch();
        if (focusIsP2) setP2Palette((prev) => cyclePalette(prev, unlockedPalettes));
        else setP1Palette((prev) => cyclePalette(prev, unlockedPalettes));
      } else if (act === 'random') handleRandomPick();
      else if (act === 'back') {
        soundEngine.playUiClick();
        onBack();
      } else if (act === 'confirm' || act === 'pause') {
        soundEngine.playUiConfirm();
        onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme, squad);
      }
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [
    p1,
    p2,
    p1Palette,
    p2Palette,
    unlockedPalettes,
    opponentType,
    difficulty,
    fightTheme,
    focusCharId,
    focusIsP2,
    evolving,
    activePackTab,
    pickPool.length,
    onBack,
    onStart,
  ]);

  const hpStatPct = Math.min(100, Math.round((focusSpec.baseHp / 1150) * 100));
  const statRows: Array<{
    key: string;
    val: number;
    tone: 'is-hp' | 'is-atk' | 'is-spd' | 'is-rng' | 'is-spc';
  }> = [
    { key: 'HP', val: hpStatPct, tone: 'is-hp' },
    { key: 'ATK', val: focusSpec.statsDisplay.atk, tone: 'is-atk' },
    { key: 'SPD', val: focusSpec.statsDisplay.spd, tone: 'is-spd' },
    { key: 'RNG', val: focusSpec.statsDisplay.rng, tone: 'is-rng' },
    { key: 'SPC', val: focusSpec.statsDisplay.spc, tone: 'is-spc' },
  ];

  const skillTabs: Array<{ idx: 0 | 1 | 2 | 3; label: string }> = [
    { idx: 0, label: 'ATK' },
    { idx: 1, label: 'SP1' },
    { idx: 2, label: 'SP2' },
    { idx: 3, label: 'ULT' },
  ];

  // Horda: nível do lutador em foco e nível que falta para cada especial
  const focusLevel = mode === 'horde' ? getLevelInfo(saveManager.getHordeXp(focusCharId)) : null;
  const skillLock = (idx: number): number => {
    if (!focusLevel || idx === 0) return 0;
    const need = HORDE_LEVELS.specialLevels[idx - 1];
    return focusLevel.level >= need ? 0 : need;
  };

  // Horda: os golpes já aparecem com as evoluções compradas
  const ranks = saveManager.getSkillRanks(focusCharId);
  const shownMoves = focusLevel ? evolveMoves(focusCharId, ranks) : focusSpec.specials;
  const canEvolve = focusLevel !== null && getSkillTracks(focusCharId).length > 0;
  const freePoints = canEvolve ? saveManager.getSkillPoints(focusCharId) : 0;

  const focusStyle = attackStyleOf(focusCharId);
  const activeSkillInfo =
    activeSkillIdx === 0
      ? {
          title: focusStyle.name || t('COMBO & GOLPE CARREGADO'),
          meta: t`Dano ${focusSpec.attackDamage} · ${hints.charge}`,
          desc: focusStyle.text ? `${focusStyle.text} ${focusStyle.hold}` : focusSpec.title,
        }
      : {
          title: focusSpec.specials[activeSkillIdx - 1].name,
          meta: skillLock(activeSkillIdx)
            ? t`libera no nível ${skillLock(activeSkillIdx)}`
            : `CD ${shownMoves[activeSkillIdx - 1].cooldown.toFixed(1)}s · ${
                ranks[activeSkillIdx] > 0 && canEvolve
                  ? t`Evolução ${ranks[activeSkillIdx]}`
                  : formatTitleCase(focusSpec.specials[activeSkillIdx - 1].shortLabel)
              }`,
          desc: focusSpec.specials[activeSkillIdx - 1].description,
        };

  // Monta os slots de losango (na aba TODOS: todos os desbloqueados + prévias de lotes 01/02/03)
  const visibleSlots: RosterDiamondSlot[] = [];
  if (activePackTab === 'all') {
    for (const pack of EXPANSION_PACKS) {
      for (const charId of pack.characterIds) {
        visibleSlots.push({
          key: `all-${charId}`,
          charId,
          packCode: pack.code,
          packShortNum: formatPackShortCode(pack.code),
          packTitle: pack.title,
          packAccent: pack.bannerAccent,
          visualDna: pack.visualDna,
        });
      }
    }
    // Completa a fileira inferior com as prévias bloqueadas dos lotes futuros (até 7 na vista compacta ou 18 conforme cresce)
    const targetSlots = Math.max(
      7,
      visibleSlots.length +
        EXPANSION_PACKS.reduce((sum, pack) => sum + (pack.upcoming?.length ?? 1), 0)
    );
    const cappedTarget = Math.min(18, targetSlots);
    const lockQueue = EXPANSION_PACKS.flatMap((pack) =>
      (pack.upcoming ?? [undefined]).map((upcomingName) => ({ pack, upcomingName }))
    );
    let lockIdx = 0;
    while (visibleSlots.length < cappedTarget) {
      const { pack, upcomingName } = lockQueue[lockIdx % lockQueue.length];
      visibleSlots.push({
        key: `all-lock-${lockIdx}`,
        upcomingName,
        packCode: pack.code,
        packShortNum: formatPackShortCode(pack.code),
        packTitle: pack.title,
        packAccent: pack.bannerAccent,
        visualDna: pack.visualDna,
      });
      lockIdx++;
    }
  } else {
    const selectedPack =
      EXPANSION_PACKS.find((pk) => pk.id === activePackTab) ?? EXPANSION_PACKS[0];
    const totalSlots = Math.max(selectedPack.maxSlots, selectedPack.characterIds.length, 5);
    for (let i = 0; i < totalSlots; i++) {
      const charId = selectedPack.characterIds[i];
      visibleSlots.push({
        key: `${selectedPack.id}-slot-${i}`,
        upcomingName: selectedPack.upcoming?.[i - selectedPack.characterIds.length],
        charId,
        packCode: selectedPack.code,
        packShortNum: formatPackShortCode(selectedPack.code),
        packTitle: selectedPack.title,
        packAccent: selectedPack.bannerAccent,
        visualDna: selectedPack.visualDna,
      });
    }
  }

  const diamondRows = buildDiamondRows(visibleSlots);
  const activePackObj = EXPANSION_PACKS.find((pk) => pk.id === activePackTab);

  const modeHeaderLabel =
    mode === 'horde'
      ? endless
        ? t('HORDA INFINITA')
        : t`HORDA · ${activeBiome.name}`
      : mode === 'arcade'
        ? t('MODO ARCADE · 5 LUTAS')
        : mode === 'boss_rush'
          ? t('BOSS RUSH · 4 CHEFES')
          : mode === 'training'
            ? t`TREINO SANDBOX · ${arenaEntry.label}`
            : t`FIGHT 1x1 · ${opponentType === 'p2' ? 'VS P2' : 'VS CPU'}`;

  return (
    <div
      className="gm-sel-screen"
      style={{ backgroundImage: `url(${backdropSrc})` }}
      onPointerDown={() => soundEngine.startMenuBgm()}
    >
      <div className="gm-sel-scrim" aria-hidden="true" />

      <div className={`gm-sel-layout ${mode === 'fight' ? 'is-fight' : ''}`}>
        {/* ==================== COLUNA ESQUERDA: DOSSIÊ EDITORIAL ==================== */}
        <section className="gm-sel-left" aria-label={t('Status do Lutador')}>
          <div className="gm-sel-kicker-row">
            <button
              type="button"
              className={`gm-sel-kicker-btn ${!focusIsP2 ? 'is-active' : ''}`}
              onClick={() => {
                if (mode === 'fight') {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p1');
                }
              }}
            >
              <span className="gm-sel-p-tag">P1</span>
              <span className="gm-sel-kicker-rule" aria-hidden="true" />
              <span className="gm-sel-kicker-txt">
                {mode === 'fight' ? t('EDITAR P1') : t('ESCOLHA SEU LUTADOR')}
              </span>
            </button>

            {mode === 'fight' && (
              <div className="gm-sel-fight-toggles">
                <button
                  type="button"
                  className={`gm-sel-inline-tab ${focusIsP2 ? 'is-active' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveSlotCursor('p2');
                  }}
                >
                  {opponentType === 'p2' ? 'P2' : 'CPU'}
                </button>
                <button
                  type="button"
                  className="gm-sel-inline-tab"
                  onClick={() => {
                    soundEngine.playUiClick();
                    if (opponentType === 'cpu' && !saveManager.isFighterUnlocked(p2)) setP2('curupira');
                    setOpponentType((prev) => (prev === 'cpu' ? 'p2' : 'cpu'));
                  }}
                >
                  {opponentType === 'cpu' ? 'VS CPU' : 'VS P2'}
                </button>
              </div>
            )}
          </div>

          <h1 className="gm-sel-fighter-name">{focusSpec.name}</h1>
          <p className="gm-sel-fighter-title">{formatTitleCase(focusSpec.title)}</p>
          {focusLevel && (
            <div className="gm-sel-level">
              <span className="tabular-nums">{t('NÍVEL')} {focusLevel.level}</span>
              <span className="gm-sel-level-bar" aria-hidden="true">
                <span style={{ width: `${focusLevel.progress * 100}%` }} />
              </span>
              <span className="tabular-nums">
                {focusLevel.level >= HORDE_LEVELS.maxLevel
                  ? t('MÁX.')
                  : `${Math.floor(focusLevel.progress * 100)}%`}
              </span>
            </div>
          )}

          <div className="gm-sel-divider" aria-hidden="true">
            <span className="gm-sel-div-line" />
            <span className="gm-sel-div-gem" />
            <span className="gm-sel-div-line is-fade" />
          </div>

          <div className="gm-sel-stats" aria-label={t('Atributos')}>
            {statRows.map((row) => (
              <div key={row.key} className="gm-sel-stat-row">
                <span className="gm-sel-stat-lbl">{row.key}</span>
                <span className="gm-sel-stat-track" aria-hidden="true">
                  <span
                    className={`gm-sel-stat-fill ${row.tone}`}
                    style={{ width: `${Math.max(4, Math.min(100, row.val))}%` }}
                  />
                </span>
                <span className="gm-sel-stat-val tabular-nums">{row.val}</span>
              </div>
            ))}
          </div>

          {(() => {
            const focusIcons = getFighterActionIcons(focusCharId);
            const iconByIdx: [string, string, string, string] = [
              focusIcons.atk,
              focusIcons.special1,
              focusIcons.special2,
              focusIcons.special3,
            ];
            return (
              <div className="gm-sel-skill-tabs" role="tablist" aria-label={t('Golpes do Lutador')}>
                {skillTabs.map((tab) => (
                  <button
                    key={tab.idx}
                    type="button"
                    role="tab"
                    aria-selected={activeSkillIdx === tab.idx}
                    className={`gm-sel-skill-tab is-icon-tab ${
                      activeSkillIdx === tab.idx ? 'is-active' : ''
                    } ${skillLock(tab.idx) ? 'is-level-locked' : ''}`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveSkillIdx(tab.idx);
                    }}
                  >
                    <span className="gm-sel-skill-orb" aria-hidden="true">
                      <img src={iconByIdx[tab.idx]} alt="" draggable={false} />
                    </span>
                    <span>{skillLock(tab.idx) ? t`NV ${skillLock(tab.idx)}` : tab.label}</span>
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="gm-sel-skill-info">
            <div className="gm-sel-skill-head">
              <span className="gm-sel-skill-name">{activeSkillInfo.title}</span>
              <span className="gm-sel-skill-meta"> · {activeSkillInfo.meta}</span>
            </div>
            <p className="gm-sel-skill-desc">{activeSkillInfo.desc}</p>
          </div>
        </section>

        {/* ==================== COLUNA CENTRAL: BANNER 4:5 HD DO LUTADOR ==================== */}
        <section className="gm-sel-center" aria-label={t('Prévia do Lutador')}>
          {(() => {
            const p1BannerSrc =
              FIGHTER_MEDIA[p1]?.bannerSrc ?? FIGHTER_MEDIA[p1]?.tileSrc ?? specP1.portraitSrc;
            const p2BannerSrc =
              FIGHTER_MEDIA[p2]?.bannerSrc ?? FIGHTER_MEDIA[p2]?.tileSrc ?? specP2.portraitSrc;
            const mirrorP1 = shouldMirrorFighterMedia(p1, 'left');
            const mirrorP2 = shouldMirrorFighterMedia(p2, 'right');

            if (mode === 'fight') {
              return (
                <div className="gm-sel-versus-stage">
                  <button
                    type="button"
                    className={`gm-sel-stand ${activeSlotCursor === 'p1' ? 'is-active' : ''}`}
                    style={{ '--glow-color': specP1.primaryColor } as React.CSSProperties}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveSlotCursor('p1');
                    }}
                  >
                    <span className="gm-sel-stand-tag">1P · {formatTitleCase(palP1.label)}</span>
                    <div className="gm-sel-banner-card is-duel">
                      {p1BannerSrc && (
                        <img
                          src={p1BannerSrc}
                          alt={specP1.name}
                          className={`gm-sel-banner-img ${mirrorP1 ? 'is-mirrored' : ''}`}
                          style={{ filter: palP1.filterCss }}
                          draggable={false}
                        />
                      )}
                      <div className="gm-sel-banner-vignette" aria-hidden="true" />
                      <div className="gm-sel-banner-caption">
                        <span className="gm-sel-banner-name">{specP1.shortCode}</span>
                      </div>
                    </div>
                    <span
                      className="gm-sel-floor-glow"
                      style={{ '--glow-color': specP1.primaryColor } as React.CSSProperties}
                      aria-hidden="true"
                    />
                  </button>

                  <span className="gm-sel-vs-mark" aria-hidden="true">
                    VS
                  </span>

                  <button
                    type="button"
                    className={`gm-sel-stand ${activeSlotCursor === 'p2' ? 'is-active' : ''}`}
                    style={{ '--glow-color': specP2.primaryColor } as React.CSSProperties}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveSlotCursor('p2');
                    }}
                  >
                    <span className="gm-sel-stand-tag">
                      {opponentType === 'p2' ? '2P' : 'CPU'} · {formatTitleCase(palP2.label)}
                    </span>
                    <div className="gm-sel-banner-card is-duel">
                      {p2BannerSrc && (
                        <img
                          src={p2BannerSrc}
                          alt={specP2.name}
                          className={`gm-sel-banner-img ${mirrorP2 ? 'is-mirrored' : ''}`}
                          style={{ filter: palP2.filterCss }}
                          draggable={false}
                        />
                      )}
                      <div className="gm-sel-banner-vignette" aria-hidden="true" />
                      <div className="gm-sel-banner-caption">
                        <span className="gm-sel-banner-name">{specP2.shortCode}</span>
                      </div>
                    </div>
                    <span
                      className="gm-sel-floor-glow"
                      style={{ '--glow-color': specP2.primaryColor } as React.CSSProperties}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              );
            }

            return (
              <div className="gm-sel-solo-stage">
                <div
                  className="gm-sel-banner-card is-hero"
                  style={{ '--glow-color': focusSpec.primaryColor } as React.CSSProperties}
                >
                  {p1BannerSrc && (
                    <img
                      src={p1BannerSrc}
                      alt={specP1.name}
                      className={`gm-sel-banner-img ${mirrorP1 ? 'is-mirrored' : ''}`}
                      style={{ filter: palP1.filterCss }}
                      draggable={false}
                    />
                  )}
                  <div className="gm-sel-banner-vignette" aria-hidden="true" />
                  <div className="gm-sel-banner-caption">
                    <span className="gm-sel-banner-kicker">{formatTitleCase(palP1.label)}</span>
                    <span className="gm-sel-banner-name">{specP1.shortCode}</span>
                  </div>
                </div>
                <span
                  className="gm-sel-floor-glow is-hero"
                  style={{ '--glow-color': focusSpec.primaryColor } as React.CSSProperties}
                  aria-hidden="true"
                />
              </div>
            );
          })()}
        </section>

        {/* ==================== COLUNA DIREITA: LOSANGOS & PALETA ==================== */}
        <section className="gm-sel-right" aria-label={t('Grade de Lendas')}>
          <div className="gm-sel-mode-label">{modeHeaderLabel}</div>

          <div className="gm-sel-roster-head">
            <span className="gm-sel-roster-title">{t('LENDAS')}</span>
            <span className="gm-sel-roster-line" aria-hidden="true" />
            <div className="gm-sel-pack-filters" role="tablist" aria-label={t('Filtrar por lote')}>
              <button
                type="button"
                role="tab"
                aria-selected={activePackTab === 'all'}
                className={`gm-sel-pack-btn ${activePackTab === 'all' ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActivePackTab('all');
                  setStatusNotice(null);
                }}
              >
                {t('TODOS')}
              </button>
              {EXPANSION_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  role="tab"
                  aria-selected={activePackTab === pack.id}
                  className={`gm-sel-pack-btn ${activePackTab === pack.id ? 'is-active' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActivePackTab(pack.id);
                    setStatusNotice(
                      pack.unlockRequirement && !saveData.lote03Unlocked
                        ? `${pack.code}: ${pack.unlockRequirement.label}`
                        : `${pack.code} · ${pack.title}`
                    );
                  }}
                >
                  {formatPackShortCode(pack.code)}
                </button>
              ))}
            </div>
          </div>

          <div className="gm-sel-diamond-scroll">
            <div className="gm-sel-diamond-lattice" role="listbox" aria-label={t('Lutadores')}>
              {diamondRows.map((row, rIdx) => (
                <div
                  key={`row-${rIdx}`}
                  className={`gm-sel-diamond-row ${rIdx % 2 === 1 ? 'is-offset' : ''}`}
                >
                  {row.map((slot) => {
                    if (!slot.charId) {
                      return (
                        <button
                          key={slot.key}
                          type="button"
                          className="gm-sel-diamond is-locked"
                          aria-label={t`Bloqueado, ${slot.upcomingName ?? slot.packCode}`}
                          title={`${slot.packCode} · ${slot.packTitle} — ${slot.visualDna}`}
                          onClick={() =>
                            handleLockedSlotClick(
                              slot.packCode,
                              slot.packTitle,
                              slot.visualDna,
                              slot.upcomingName
                            )
                          }
                        >
                          <span className="gm-sel-diamond-inner">
                            <span className="gm-sel-diamond-locknum">{slot.packShortNum}</span>
                          </span>
                        </button>
                      );
                    }

                    const charSpec = CHARACTERS_DB[slot.charId];
                    const isOpen = pickPool.some((c) => c.id === slot.charId);
                    const isP1Selected = p1 === slot.charId;
                    const isP2Selected = mode === 'fight' && p2 === slot.charId;
                    const isFocusSelected = focusCharId === slot.charId;
                    const previewPal: PaletteId = isP1Selected
                      ? p1Palette
                      : isP2Selected
                        ? p2Palette
                        : 'original';
                    const slotTileSrc = FIGHTER_MEDIA[slot.charId]?.tileSrc;
                    const slotFilter = getPaletteSpec(previewPal).filterCss;

                    return (
                      <button
                        key={slot.key}
                        type="button"
                        role="option"
                        aria-selected={isFocusSelected}
                        aria-label={`${charSpec.name}${isFocusSelected ? t(', selecionado') : ''}${
                          isOpen ? '' : t(', bloqueado')
                        }`}
                        title={charSpec.name}
                        className={`gm-sel-diamond is-open ${
                          isFocusSelected ? 'is-selected' : ''
                        } ${isOpen ? '' : 'is-sealed'} ${isP1Selected ? 'is-p1' : ''} ${isP2Selected ? 'is-p2' : ''}`}
                        style={{ '--fighter-accent': charSpec.primaryColor } as React.CSSProperties}
                        onClick={() => handlePickCharacter(slot.charId!, slot.packTitle)}
                      >
                        <span className="gm-sel-diamond-inner">
                          {slotTileSrc ? (
                            <img
                              src={slotTileSrc}
                              alt={charSpec.name}
                              className="gm-sel-diamond-art"
                              style={{ filter: slotFilter }}
                            />
                          ) : (
                            <span className="gm-sel-diamond-code">
                              {charSpec.shortCode.slice(0, 2)}
                            </span>
                          )}
                        </span>
                        {!isOpen && (
                          <span className="gm-sel-diamond-seal" aria-hidden="true">
                            <LockIcon />
                            {String(HORDE_BIOMES[saveManager.getUnlockBiome(slot.charId)].id).padStart(2, '0')}
                          </span>
                        )}
                        {mode === 'fight' && (isP1Selected || isP2Selected) && (
                          <span className="gm-sel-diamond-badge">
                            {isP1Selected && isP2Selected
                              ? '1·2'
                              : isP1Selected
                                ? 'P1'
                                : opponentType === 'p2'
                                  ? 'P2'
                                  : 'CPU'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="gm-sel-meta-line">
            {statusNotice ? (
              <span className="gm-sel-notice">{statusNotice}</span>
            ) : activePackObj?.unlockRequirement && activePackObj.characterIds.length === 0 ? (
              <span className="gm-sel-notice">
                {saveData.lote03Unlocked
                  ? t('Lote 03 desbloqueado · Paletas astrais liberadas')
                  : t`Lote 03 · ${Math.min(3, saveData.totalFightWins)}/3 vitórias 1x1 ou Horda`}
              </span>
            ) : endless ? (
              <span className="tabular-nums">
                {saveData.campaign.endless.bestWave > 0
                  ? t`Seu recorde: onda ${saveData.campaign.endless.bestWave}`
                  : t('Ondas sem fim, com um desafiante a cada 5')}
              </span>
            ) : mode === 'horde' ? (
              <span>
                <span className="gm-sel-stars" aria-label={t`${biomeStars} de 3 estrelas`}>
                  {'★'.repeat(biomeStars)}
                  <i>{'★'.repeat(3 - biomeStars)}</i>
                </span>{' '}
                {nextUnlock?.unlocks
                  ? t`Próximo lutador: ${CHARACTERS_DB[nextUnlock.unlocks].name} · bioma ${String(nextUnlock.id).padStart(2, '0')}`
                  : biomeRecord.bestTimeSec === null
                  ? t`${activeBiome.subtitle} · ${countWaves(activeBiome.waves)} ondas`
                  : t`melhor tempo ${Math.floor(biomeRecord.bestTimeSec / 60)}min ${String(Math.floor(biomeRecord.bestTimeSec % 60)).padStart(2, '0')}s · score ${biomeRecord.bestScore}`}
              </span>
            ) : (
              <span>
                {formatTitleCase(focusSpec.qualityTag)} · {formatTitleCase(focusPal.label)}
                {focusCharStats.wins > 0 ? t` · ${focusCharStats.wins}V` : ''}
              </span>
            )}
          </div>

          <div className="gm-sel-palette-bar" role="group" aria-label={t('Paleta de cor')}>
            <span className="gm-sel-palette-lbl tabular-nums">
              {t('COR')} {unlockedPalettes.length}/{PALETTE_OPTIONS.length}
            </span>
            <div className="gm-sel-palette-dots">
              {PALETTE_OPTIONS.map((pal) => {
                const isUnlocked = unlockedPalettes.includes(pal.id);
                const isSelected = (focusIsP2 ? p2Palette : p1Palette) === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    className={`gm-sel-color-btn ${isSelected ? 'is-selected' : ''} ${
                      isUnlocked ? '' : 'is-locked'
                    }`}
                    aria-label={
                      isUnlocked ? t`Cor ${pal.label}` : t`Cor ${pal.label} bloqueada`
                    }
                    title={
                      isUnlocked
                        ? t`Paleta ${pal.label}`
                        : `${pal.label}: ${pal.unlockHint ?? t('Lote 03')}`
                    }
                    onClick={() => {
                      if (!isUnlocked) {
                        soundEngine.playUiClick();
                        setStatusNotice(
                          t`Paleta ${formatTitleCase(pal.label)} bloqueada · ${
                            pal.unlockHint ?? t('Lote 03')
                          }`
                        );
                        return;
                      }
                      soundEngine.playModeSwitch();
                      if (focusIsP2) setP2Palette(pal.id);
                      else setP1Palette(pal.id);
                      setStatusNotice(null);
                    }}
                  >
                    <span
                      className="gm-sel-color-dot"
                      style={{ background: isUnlocked ? pal.swatch : '#3a334e' }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== RODAPÉ LIMPO (3 ZONAS) ==================== */}
        {canTeamUp && (
          <div className="gm-sel-team" role="group" aria-label={t('Equipe')}>
            <button
              type="button"
              className="gm-sel-team-btn is-size"
              onClick={cycleTeamSize}
              title={t('Mudar quantos lutam juntos')}
            >
              {mode === 'fight'
                ? partners.length > 0
                  ? t('LUTA 2x2')
                  : t('LUTA 1x1')
                : partners.length > 0
                  ? t`EQUIPE DE ${partners.length + 1}`
                  : t('SÓ EU')}{' '}
              ↻
            </button>
            {squad.map((m, i) => (
              <button
                key={i}
                type="button"
                className={`gm-sel-team-btn is-slot-${mode === 'fight' ? i + 3 : i + 2}`}
                onClick={() => cyclePartner(i)}
                title={t('Trocar parceiro')}
              >
                {m.team === 'p2' ? t('RIVAL') : t('PARCEIRO')} · {CHARACTERS_DB[m.characterId].name}
              </button>
            ))}
            {partners.length > 0 && (
              <span className="gm-sel-team-note">
                {mode === 'horde' &&
                  t`Inimigos: +${Math.round((HORDE_TEAM[partners.length].mobs - 1) * 100)}% em número, +${Math.round((HORDE_TEAM[partners.length].hp - 1) * 100)}% de vida · `}
                {t('Controle conectado entra no lugar da CPU')}
              </span>
            )}
          </div>
        )}

        <footer className="gm-sel-footer">
          <div className="gm-sel-footer-left">
            <button
              type="button"
              className="gm-sel-back-btn"
              onClick={() => {
                soundEngine.playUiClick();
                onBack();
              }}
            >
              ‹ &nbsp;{t('VOLTAR')}
            </button>
          </div>

          <div className="gm-sel-footer-center">
            {canEvolve && (
              <button
                type="button"
                className={`gm-sel-subtle-btn gm-sel-evolve tabular-nums ${freePoints > 0 ? 'has-points' : ''}`}
                onClick={() => {
                  soundEngine.playUiConfirm();
                  setEvolving(true);
                }}
              >
                {t('EVOLUIR GOLPES')} ◆ {freePoints}
              </button>
            )}

            {devMode && (
              <button
                type="button"
                className="gm-sel-subtle-btn is-gold"
                onClick={() => {
                  soundEngine.playUiClick();
                  setDifficulty((prev) => cycleDifficulty(prev));
                }}
                title={t('Alterar dificuldade')}
              >
                {diff.label} ↻
              </button>
            )}

            {mode === 'horde' && (
              <button
                type="button"
                className="gm-sel-subtle-btn is-gold"
                onClick={() => {
                  soundEngine.playUiClick();
                  onBack();
                }}
                title={t('Abrir o mapa')}
              >
                {biomeLabel} {t('· MAPA')}
              </button>
            )}

            {canPickArena && (
              <button
                type="button"
                className="gm-sel-subtle-btn is-gold"
                onClick={() => {
                  soundEngine.playUiClick();
                  setFightTheme((prev) => cycleArena(prev, allArenasUnlocked));
                }}
                title={t('Alterar arena de batalha')}
              >
                ARENA · {arenaEntry.label} ↻
              </button>
            )}

            <button
              type="button"
              className="gm-sel-subtle-btn"
              onClick={handleRandomPick}
              title={t('Sortear lutador')}
            >
              {t('ALEATÓRIO')}
            </button>
          </div>

          <div className="gm-sel-footer-right">
            <button
              type="button"
              className="gm-sel-confirm-btn"
              onClick={() => {
                soundEngine.playUiConfirm();
                onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme, squad);
              }}
            >
              {t('CONFIRMAR')}
            </button>
          </div>
        </footer>
      </div>

      {evolving && <SkillEvolution charId={focusCharId} onClose={() => setEvolving(false)} />}
    </div>
  );
};
