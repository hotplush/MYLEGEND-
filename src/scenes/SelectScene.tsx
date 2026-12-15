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
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { EXPANSION_PACKS, PALETTE_OPTIONS, getPaletteSpec } from '../data/expansionPacks';
import { FIGHTER_MEDIA } from '../data/fighterMedia';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import {
  GothicBannerCrest,
  GothicDivider,
  GothicGem,
  GothicHexButton,
  GothicPanel,
  GothicPedestal,
  GothicPixelIcon,
  type GothicIconKind,
} from '../components/pixel-ui/GothicChrome';
import { soundEngine } from '../audio/soundEngine';

interface SelectSceneProps {
  mode: GameMode;
  initialP1: CharacterId;
  initialP2: CharacterId;
  initialP1Palette: PaletteId;
  initialP2Palette: PaletteId;
  initialOpponentType: FightOpponentType;
  initialDifficulty: DifficultyLevel;
  initialFightTheme: ArenaTheme;
  onBack: () => void;
  onStart: (
    p1: CharacterId,
    p2: CharacterId,
    p1Palette: PaletteId,
    p2Palette: PaletteId,
    opponentType: FightOpponentType,
    difficulty: DifficultyLevel,
    fightTheme: ArenaTheme
  ) => void;
}

const ARENA_LABELS: Array<{
  id: ArenaTheme;
  label: string;
  bgPreview?: string;
  baseUnlocked?: boolean;
}> = [
  {
    id: 'gothic_castle',
    label: 'CASTELO',
    bgPreview: './backgrounds/gothic_castle.jpg',
    baseUnlocked: true,
  },
  {
    id: 'gothic_jungle',
    label: 'SELVA',
    bgPreview: './backgrounds/gothic_jungle.jpg',
    baseUnlocked: true,
  },
  {
    id: 'enchanted_igapo',
    label: 'IGAPÓ',
    bgPreview: './backgrounds/enchanted_igapo.jpg',
    baseUnlocked: true,
  },
  {
    id: 'gothic_oasis',
    label: 'OÁSIS',
    bgPreview: './backgrounds/gothic_oasis.jpg',
    baseUnlocked: true,
  },
  {
    id: 'crystal_cavern',
    label: 'CRISTAIS',
    bgPreview: './backgrounds/crystal_cavern.jpg',
    baseUnlocked: true,
  },
  {
    id: 'crimson_citadel',
    label: 'CIDADELA',
    bgPreview: './backgrounds/crimson_citadel.jpg',
    baseUnlocked: true,
  },
  {
    id: 'sunset_abyss',
    label: 'ABISMO',
    bgPreview: './backgrounds/sunset_abyss.jpg',
    baseUnlocked: true,
  },
];

const DIFFICULTY_LABELS: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'hard', label: 'DIFÍCIL' },
  { id: 'insane', label: 'INSANO' },
];

const STAT_SEGMENTS = 10;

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

function cycleArena(current: ArenaTheme, allowAllSeven: boolean): ArenaTheme {
  const pool = allowAllSeven ? ARENA_LABELS : ARENA_LABELS.filter((a) => a.baseUnlocked);
  const idx = pool.findIndex((a) => a.id === current);
  return pool[(idx + 1 + pool.length) % pool.length].id;
}

function iconForSkill(vfxKind: string): GothicIconKind {
  if (vfxKind === 'crescent_wave' || vfxKind === 'eruption_wave') return 'wave';
  if (vfxKind === 'abyssal_slam' || vfxKind === 'obsidian_nova') return 'claw';
  return 'beam';
}

export const SelectScene: React.FC<SelectSceneProps> = ({
  mode,
  initialP1,
  initialP2,
  initialP1Palette,
  initialP2Palette,
  initialOpponentType,
  initialDifficulty,
  initialFightTheme,
  onBack,
  onStart,
}) => {
  const [saveData, setSaveData] = useState<SaveDataV2>(() => saveManager.getSave());
  const [p1, setP1] = useState<CharacterId>(initialP1);
  const [p2, setP2] = useState<CharacterId>(initialP2);
  const [p1Palette, setP1Palette] = useState<PaletteId>(() =>
    saveManager.isPaletteUnlocked(initialP1Palette) ? initialP1Palette : 'original'
  );
  const [p2Palette, setP2Palette] = useState<PaletteId>(() =>
    saveManager.isPaletteUnlocked(initialP2Palette) ? initialP2Palette : 'original'
  );
  const [activeSlotCursor, setActiveSlotCursor] = useState<'p1' | 'p2'>('p1');
  const [opponentType, setOpponentType] = useState<FightOpponentType>(initialOpponentType);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [fightTheme, setFightTheme] = useState<ArenaTheme>(initialFightTheme);
  const [activePackTab, setActivePackTab] = useState<string>('all');
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2 | 3>(1);
  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );
  const [statusNotice, setStatusNotice] = useState<string>(
    'ESCOLHA SUA LENDA · TROQUE DE LOTE PELAS ABAS OU LB/RB'
  );

  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubSave = saveManager.subscribe(setSaveData);
    return () => {
      unsubDev();
      unsubSave();
    };
  }, []);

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
  const diffLabel = DIFFICULTY_LABELS.find((d) => d.id === difficulty)?.label ?? 'NORMAL';
  const arenaEntry = ARENA_LABELS.find((a) => a.id === fightTheme) ?? ARENA_LABELS[0];
  const canPickArena = mode === 'fight' || mode === 'training';
  const backdropSrc =
    canPickArena && arenaEntry.bgPreview
      ? arenaEntry.bgPreview
      : './backgrounds/gothic_castle.jpg';

  const handlePickCharacter = (charId: CharacterId, packTitle: string) => {
    soundEngine.playModeSwitch();
    const picked = CHARACTERS_DB[charId];
    if (mode === 'fight' && activeSlotCursor === 'p2') {
      setP2(charId);
      setStatusNotice(`P2 · ${picked.name} (${packTitle})`);
    } else {
      setP1(charId);
      setStatusNotice(`P1 · ${picked.name} (${packTitle})`);
    }
  };

  const handleRandomPick = () => {
    if (PLAYABLE_CHARACTERS.length === 0) return;
    soundEngine.playModeSwitch();
    const choices = PLAYABLE_CHARACTERS.filter((c) => c.id !== focusCharId);
    const pool = choices.length > 0 ? choices : PLAYABLE_CHARACTERS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (focusIsP2) {
      setP2(picked.id);
      setStatusNotice(`ALEATÓRIO P2 · ${picked.name}`);
    } else {
      setP1(picked.id);
      setStatusNotice(`ALEATÓRIO P1 · ${picked.name}`);
    }
  };

  const handleLockedSlotClick = (packCode: string, packTitle: string, visualDna: string) => {
    soundEngine.playUiClick();
    setStatusNotice(`${packCode} · ${packTitle} — ${visualDna}`);
  };

  useEffect(() => {
    const stepFighter = (delta: number) => {
      const idx = PLAYABLE_CHARACTERS.findIndex((c) => c.id === focusCharId);
      const next =
        PLAYABLE_CHARACTERS[
          (idx + delta + PLAYABLE_CHARACTERS.length) % PLAYABLE_CHARACTERS.length
        ];
      if (next) {
        soundEngine.playModeSwitch();
        if (focusIsP2) setP2(next.id);
        else setP1(next.id);
        setStatusNotice(`${focusIsP2 ? 'P2' : 'P1'} · ${next.name}`);
      }
    };

    const stepPackTab = (delta: number) => {
      soundEngine.playUiClick();
      const idx = packTabIds.indexOf(activePackTab);
      const nextTab = packTabIds[(idx + delta + packTabIds.length) % packTabIds.length];
      setActivePackTab(nextTab);
      const found = EXPANSION_PACKS.find((pk) => pk.id === nextTab);
      setStatusNotice(
        found
          ? `${found.code} · ${found.title} — ${found.visualDna}`
          : `TODOS OS LOTES · ${PLAYABLE_CHARACTERS.length} LENDAS DESBLOQUEADAS`
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        onBack();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        handleRandomPick();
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
        onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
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
    activePackTab,
  ]);

  const hpStatPct = Math.min(100, Math.round((focusSpec.baseHp / 1150) * 100));
  const statRows: Array<{
    key: string;
    icon: GothicIconKind;
    val: number;
    tone: string;
  }> = [
    { key: 'HP', icon: 'heart', val: hpStatPct, tone: 'is-hp' },
    { key: 'ATK', icon: 'sword', val: focusSpec.statsDisplay.atk, tone: 'is-atk' },
    { key: 'SPD', icon: 'boot', val: focusSpec.statsDisplay.spd, tone: 'is-spd' },
    { key: 'RNG', icon: 'shield', val: focusSpec.statsDisplay.rng, tone: 'is-rng' },
    { key: 'SPC', icon: 'crystal', val: focusSpec.statsDisplay.spc, tone: 'is-spc' },
  ];

  const spHints: [string, string, string] = [hints.sp1, hints.sp2, hints.sp3];

  const activeSkillInfo =
    activeSkillIdx === 0
      ? {
          title: `COMBO & SOCÃO [${hints.attack} / SEGURE]`,
          meta: `DANO ${focusSpec.attackDamage} · SUPER-ARMOR NA CARGA`,
          desc: focusSpec.lore ?? focusSpec.title,
        }
      : {
          title: `${focusSpec.specials[activeSkillIdx - 1].name} [${spHints[activeSkillIdx - 1]}]`,
          meta: `CD ${focusSpec.specials[activeSkillIdx - 1].cooldown.toFixed(1)}s · ${focusSpec.specials[activeSkillIdx - 1].shortLabel}`,
          desc: focusSpec.specials[activeSkillIdx - 1].description,
        };

  // Monta os 8 slots GRANDES (grade 4x2 generosa) para a aba ativa (`TODOS` ou um Lote específico!)
  const visibleSlots: Array<{
    key: string;
    charId?: CharacterId;
    packCode: string;
    packTitle: string;
    packAccent: string;
    visualDna: string;
  }> = [];

  if (activePackTab === 'all') {
    for (const pack of EXPANSION_PACKS) {
      for (const charId of pack.characterIds) {
        visibleSlots.push({
          key: `all-${charId}`,
          charId,
          packCode: pack.code,
          packTitle: pack.title,
          packAccent: pack.bannerAccent,
          visualDna: pack.visualDna,
        });
      }
    }
    // Completa até 8 slots grandes com prévias trancadas dos lotes futuros
    let lockIdx = 0;
    while (visibleSlots.length < 8) {
      const pack = EXPANSION_PACKS[(lockIdx % EXPANSION_PACKS.length)];
      visibleSlots.push({
        key: `all-lock-${lockIdx}`,
        packCode: pack.code,
        packTitle: pack.title,
        packAccent: pack.bannerAccent,
        visualDna: pack.visualDna,
      });
      lockIdx++;
    }
  } else {
    const selectedPack =
      EXPANSION_PACKS.find((pk) => pk.id === activePackTab) ?? EXPANSION_PACKS[0];
    for (let i = 0; i < Math.max(selectedPack.maxSlots, 6); i++) {
      const charId = selectedPack.characterIds[i];
      visibleSlots.push({
        key: `${selectedPack.id}-slot-${i}`,
        charId,
        packCode: selectedPack.code,
        packTitle: selectedPack.title,
        packAccent: selectedPack.bannerAccent,
        visualDna: selectedPack.visualDna,
      });
    }
  }

  const activePackObj = EXPANSION_PACKS.find((pk) => pk.id === activePackTab);

  return (
    <div
      className="goth-select-screen"
      style={{ backgroundImage: `url(${backdropSrc})` }}
      onPointerDown={() => soundEngine.startMenuBgm()}
    >
      <div className="goth-select-scrim" aria-hidden="true" />

      {/* ==================== TOPO ESCULPIDO COM BANNER DE CRISTAIS ==================== */}
      <header className="goth-select-header">
        <button
          type="button"
          className={`goth-header-wing is-left ${!focusIsP2 ? 'is-focused' : ''}`}
          onClick={() => {
            if (mode === 'fight') {
              soundEngine.playUiClick();
              setActiveSlotCursor('p1');
            }
          }}
        >
          <span className="goth-wing-tag is-p1 font-arcade">P1</span>
          <span className="goth-wing-text font-arcade">
            {mode === 'fight' ? 'EDITAR P1' : 'ESCOLHA SEU LUTADOR'}
          </span>
        </button>

        <GothicBannerCrest
          title="CHARACTER SELECT"
          subtitle={
            mode === 'horde'
              ? `HORDA · 7 BIOMAS · ${PLAYABLE_CHARACTERS.length} LENDAS`
              : mode === 'boss_rush'
                ? 'BOSS RUSH · 4 CHEFES CONSECUTIVOS'
                : mode === 'arcade'
                  ? 'MODO ARCADE · ESCADA DE 5 LUTAS'
                  : mode === 'training'
                    ? 'SANDBOX · ESCOLHA LUTADOR E MAPA'
                    : `FIGHT 1x1 · ${opponentType === 'p2' ? 'VS P2' : 'VS CPU'}`
          }
          size="header"
        />

        <div className="goth-header-wing is-right">
          {mode === 'fight' ? (
            <>
              <button
                type="button"
                className={`goth-mini-pill ${focusIsP2 ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p2');
                }}
              >
                {opponentType === 'p2' ? 'EDIT P2' : 'EDIT CPU'}
              </button>
              <button
                type="button"
                className="goth-mini-pill"
                onClick={() => {
                  soundEngine.playUiClick();
                  setOpponentType((prev) => (prev === 'cpu' ? 'p2' : 'cpu'));
                }}
              >
                {opponentType === 'cpu' ? 'VS CPU' : 'VS P2'}
              </button>
            </>
          ) : mode === 'training' ? (
            <button
              type="button"
              className="goth-mini-pill is-active"
              onClick={() => {
                soundEngine.playUiClick();
                setFightTheme((prev) => cycleArena(prev, allArenasUnlocked));
              }}
              title="Escolher mapa do Modo Sandbox"
            >
              MAPA: {arenaEntry.label} ↻
            </button>
          ) : mode === 'boss_rush' ? (
            <span className="goth-wing-text font-arcade">4 CHEFES · 4 BIOMAS</span>
          ) : mode === 'arcade' ? (
            <span className="goth-wing-text font-arcade">5 LUTAS · EPÍLOGO</span>
          ) : (
            <span className="goth-wing-text font-arcade">7 BIOMAS · 7 FASES</span>
          )}
        </div>
      </header>

      {/* ==================== CORPO 3 COLUNAS GENEROSO ==================== */}
      <div className="goth-select-body">
        {/* COLUNA ESQUERDA: DOSSIÊ ESCULPIDO EM OURO + AMETISTA */}
        <GothicPanel className="goth-dossier-card" cornerSize={24} ariaLabel="Status do Lutador">
          <div className="goth-dossier-head">
            <div className="goth-dossier-id">
              <div
                className="goth-dossier-name font-arcade"
                style={{ color: focusSpec.primaryColor }}
              >
                {focusSpec.name}
              </div>
              <div className="goth-dossier-sub font-pixel">// {focusSpec.title}</div>
            </div>
            <div className="goth-emblem-crest" title={focusSpec.qualityTag}>
              <GothicPixelIcon kind="crystal" size={22} />
            </div>
          </div>

          <div className="goth-dossier-records" aria-label="Estatísticas do lutador">
            <span className="goth-record-chip font-arcade tabular-nums">
              ★ {focusCharStats.wins} VITÓRIA{focusCharStats.wins === 1 ? '' : 'S'}
            </span>
            <span className="goth-record-chip is-combo font-arcade tabular-nums">
              MAX {focusCharStats.bestCombo} HITS
            </span>
            <span className="goth-record-chip font-arcade tabular-nums">
              CORES {unlockedPalettes.length}/{PALETTE_OPTIONS.length}
            </span>
          </div>

          <div className="goth-stat-list">
            {statRows.map((row) => {
              const lit = Math.round((row.val / 100) * STAT_SEGMENTS);
              return (
                <div key={row.key} className="goth-stat-row">
                  <GothicPixelIcon kind={row.icon} size={14} />
                  <span className="goth-stat-lbl font-arcade">{row.key}</span>
                  <div className="goth-stat-segs" aria-label={`${row.key} ${row.val}`}>
                    {Array.from({ length: STAT_SEGMENTS }).map((_, i) => (
                      <span
                        key={i}
                        className={`goth-stat-cell ${i < lit ? row.tone : 'is-off'}`}
                      />
                    ))}
                  </div>
                  <span className="goth-stat-num font-arcade tabular-nums">{row.val}</span>
                </div>
              );
            })}
          </div>

          <GothicDivider />

          {/* 4 Módulos de Habilidade Octogonais Grandes */}
          <div className="goth-skill-squares" role="tablist" aria-label="Habilidades do lutador">
            <button
              type="button"
              role="tab"
              aria-selected={activeSkillIdx === 0}
              className={`goth-skill-sq ${activeSkillIdx === 0 ? 'is-selected' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setActiveSkillIdx(0);
              }}
              title="Ataque Básico & Golpe Carregado"
            >
              <GothicPixelIcon kind="sword" size={18} />
              <span className="goth-sq-key font-arcade">{hints.attack}</span>
            </button>
            {focusSpec.specials.map((sp, i) => {
              const tabIndex = (i + 1) as 1 | 2 | 3;
              return (
                <button
                  key={sp.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSkillIdx === tabIndex}
                  className={`goth-skill-sq ${activeSkillIdx === tabIndex ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveSkillIdx(tabIndex);
                  }}
                  title={sp.name}
                >
                  <GothicPixelIcon kind={iconForSkill(sp.vfxKind)} size={18} />
                  <span className="goth-sq-key font-arcade">{spHints[i]}</span>
                </button>
              );
            })}
          </div>

          {/* Caixa de Lore / Skill Legível */}
          <div className="goth-lore-box">
            <div className="goth-lore-title font-arcade">{activeSkillInfo.title}</div>
            <div className="goth-lore-meta font-pixel">{activeSkillInfo.meta}</div>
            <p className="goth-lore-desc font-pixel">{activeSkillInfo.desc}</p>
          </div>
        </GothicPanel>

        {/* COLUNA CENTRAL: PALCO DO PEDESTAL CYBER-GÓTICO */}
        <section className="goth-pedestal-stage" aria-label="Prévia do Lutador">
          {mode === 'fight' ? (
            <div className="goth-versus-stage">
              <div
                className={`goth-fighter-stand ${activeSlotCursor === 'p1' ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p1');
                }}
              >
                <span className="goth-stand-badge is-p1 font-arcade">
                  1P · {palP1.label}
                </span>
                <div className="goth-stand-sprite">
                  <PixelPortrait
                    characterId={p1}
                    palette={p1Palette}
                    facing={1}
                    width={120}
                    height={132}
                    scale={1.32}
                    showFloor={false}
                  />
                </div>
                <GothicPedestal accentColor={specP1.primaryColor} active={activeSlotCursor === 'p1'} />
              </div>

              <div className="goth-vs-emblem font-arcade" aria-hidden="true">VS</div>

              <div
                className={`goth-fighter-stand ${activeSlotCursor === 'p2' ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p2');
                }}
              >
                <span className="goth-stand-badge is-p2 font-arcade">
                  {opponentType === 'p2' ? '2P' : 'CPU'} · {palP2.label}
                </span>
                <div className="goth-stand-sprite">
                  <PixelPortrait
                    characterId={p2}
                    palette={p2Palette}
                    facing={-1}
                    width={120}
                    height={132}
                    scale={1.32}
                    showFloor={false}
                  />
                </div>
                <GothicPedestal accentColor={specP2.primaryColor} active={activeSlotCursor === 'p2'} />
              </div>
            </div>
          ) : (
            <div className="goth-solo-stage">
              <span className="goth-stand-badge is-p1 font-arcade">
                <span className="bbtag-swatch" style={{ background: focusPal.swatch }} />
                {focusSpec.qualityTag} · {focusPal.label}
              </span>
              <div className="goth-solo-sprite">
                <PixelPortrait
                  characterId={p1}
                  palette={p1Palette}
                  facing={1}
                  width={176}
                  height={176}
                  scale={1.88}
                  showFloor={false}
                />
              </div>
              <GothicPedestal accentColor={focusSpec.primaryColor} active />
            </div>
          )}

          {/* Seletor de Paletas em Gemas sob o Pedestal */}
          <div className="gm-gem-palette-row" role="group" aria-label="Selecionar paleta de cor">
            {PALETTE_OPTIONS.map((pal) => {
              const isUnlocked = unlockedPalettes.includes(pal.id);
              const isSelected = (focusIsP2 ? p2Palette : p1Palette) === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  className={`gm-palette-gem-btn ${isSelected ? 'is-selected' : ''} ${
                    isUnlocked ? 'is-open' : 'is-locked'
                  }`}
                  title={isUnlocked ? `Paleta ${pal.label}` : `${pal.label}: ${pal.unlockHint ?? 'Bloqueada'}`}
                  onClick={() => {
                    if (!isUnlocked) {
                      soundEngine.playUiClick();
                      setStatusNotice(`PALETA ${pal.label} BLOQUEADA · ${pal.unlockHint ?? 'LOTE 03'}`);
                      return;
                    }
                    soundEngine.playModeSwitch();
                    if (focusIsP2) setP2Palette(pal.id);
                    else setP1Palette(pal.id);
                    setStatusNotice(`${focusIsP2 ? 'P2' : 'P1'} · PALETA ${pal.label}`);
                  }}
                >
                  <span
                    className="gm-gem-facet"
                    style={{ background: isUnlocked ? pal.swatch : '#3a334e' }}
                    aria-hidden="true"
                  />
                  {!isUnlocked && <span className="gm-gem-lock">🔒</span>}
                </button>
              );
            })}
          </div>

          <div className="goth-press-confirm font-arcade">
            <GothicGem color="gold" size={11} />
            <span>
              [{hints.confirm}]{' '}
              {mode === 'fight'
                ? `ARENA: ${arenaEntry.label}`
                : mode === 'training'
                  ? `SANDBOX: ${arenaEntry.label}`
                  : mode === 'arcade'
                    ? 'ESCALADA ARCADE (5 LUTAS)'
                    : mode === 'boss_rush'
                      ? 'BOSS RUSH (4 CHEFES)'
                      : 'HORDA · 7 BIOMAS'}
            </span>
            <GothicGem color="gold" size={11} />
          </div>
        </section>

        {/* COLUNA DIREITA: JANELA DE LOTES COM ABAS GÓTICAS ARQUEADAS + SLOTS GRANDES! */}
        <section className="goth-roster-column" aria-label="Grade de Personagens por Lotes">
          {/* Abas Arqueadas com Gema no Topo (Ref. ACTION BUTTONS & TABS) */}
          <div className="goth-arch-tabs" role="tablist" aria-label="Lotes Temáticos">
            <button
              type="button"
              role="tab"
              aria-selected={activePackTab === 'all'}
              className={`goth-arch-tab ${activePackTab === 'all' ? 'is-active' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setActivePackTab('all');
                setStatusNotice(`TODOS OS LOTES · ${PLAYABLE_CHARACTERS.length} LENDAS DESBLOQUEADAS`);
              }}
            >
              {activePackTab === 'all' && (
                <span className="goth-tab-gem" aria-hidden="true">
                  <GothicGem color="amethyst" size={11} />
                </span>
              )}
              <span className="font-arcade">TODOS</span>
            </button>
            {EXPANSION_PACKS.map((pack) => {
              const isAct = activePackTab === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="tab"
                  aria-selected={isAct}
                  className={`goth-arch-tab ${isAct ? 'is-active' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActivePackTab(pack.id);
                    setStatusNotice(`${pack.code} · ${pack.title} — ${pack.visualDna}`);
                  }}
                >
                  {isAct && (
                    <span className="goth-tab-gem" aria-hidden="true">
                      <GothicGem color="amethyst" size={11} />
                    </span>
                  )}
                  <span className="font-arcade">{pack.code}</span>
                </button>
              );
            })}
          </div>

          <GothicPanel className="goth-roster-window" cornerSize={22} showCenterGems={false}>
            <div className="goth-roster-subhead">
              <span className="font-arcade goth-roster-pack-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {activePackObj?.crestSrc && (
                  <img
                    src={activePackObj.crestSrc}
                    alt={activePackObj.title}
                    style={{ width: 20, height: 20, objectFit: 'contain', imageRendering: 'pixelated' }}
                  />
                )}
                {activePackObj
                  ? `${activePackObj.title} · ${activePackObj.subtitle}`
                  : `LOTES TEMÁTICOS (${hints.tabSwitch})`}
              </span>
              <span className="font-pixel goth-roster-count tabular-nums">
                {activePackObj?.unlockRequirement
                  ? saveData.lote03Unlocked
                    ? 'SELO LIBERADO ★'
                    : `${Math.min(
                        activePackObj.unlockRequirement.targetFightWins,
                        saveData.totalFightWins
                      )}/${activePackObj.unlockRequirement.targetFightWins} 1x1`
                  : `${PLAYABLE_CHARACTERS.length}/15`}
              </span>
            </div>

            {activePackObj?.unlockRequirement && activePackObj.characterIds.length === 0 ? (
              <div className="goth-lote3-panel">
                <div className="goth-lote3-head">
                  <span
                    className={`goth-lote3-badge font-arcade ${
                      saveData.lote03Unlocked ? 'is-unlocked' : 'is-locked'
                    }`}
                  >
                    <GothicGem
                      color={saveData.lote03Unlocked ? 'gold' : 'amethyst'}
                      size={11}
                    />
                    <span>
                      {saveData.lote03Unlocked
                        ? 'RUÍNAS ESTELARES · DESBLOQUEADO!'
                        : 'EXPANSÃO BLOQUEADA · EM PROGRESSO'}
                    </span>
                  </span>
                </div>

                <p className="goth-lote3-rule font-pixel">
                  CRITÉRIO: {activePackObj.unlockRequirement.label}
                </p>

                <div className="goth-lote3-progress-wrap">
                  <div className="goth-lote3-bar-track">
                    <div
                      className={`goth-lote3-bar-fill ${saveData.lote03Unlocked ? 'is-full' : ''}`}
                      style={{
                        width: `${
                          saveData.lote03Unlocked
                            ? 100
                            : Math.min(
                                100,
                                Math.round(
                                  (saveData.totalFightWins /
                                    Math.max(1, activePackObj.unlockRequirement.targetFightWins)) *
                                    100
                                )
                              )
                        }%`,
                      }}
                    />
                  </div>
                  <div className="goth-lote3-metrics font-arcade tabular-nums">
                    <span>
                      FIGHT 1x1: {Math.min(3, saveData.totalFightWins)}/
                      {activePackObj.unlockRequirement.targetFightWins}
                    </span>
                    <span>HORDA: {saveData.hordeCleared ? 'CONCLUÍDA ✓' : `F${saveData.hordeMaxStage}·O${saveData.hordeMaxWave}`}</span>
                  </div>
                </div>

                <div className="goth-lote3-rewards">
                  <div className="goth-lote3-reward-title font-arcade">
                    PALETAS ASTRAIS (PARA TODAS AS LENDAS):
                  </div>
                  <div className="goth-lote3-palette-row">
                    {activePackObj.unlockRequirement.unlockedPalettes.map((palId) => {
                      const spec = getPaletteSpec(palId);
                      const isOpen = unlockedPalettes.includes(palId);
                      const isEquipped = focusPal.id === palId;
                      return (
                        <button
                          key={palId}
                          type="button"
                          className={`goth-astral-pill ${isOpen ? 'is-open' : 'is-locked'} ${
                            isEquipped ? 'is-equipped' : ''
                          }`}
                          onClick={() => {
                            if (isOpen) {
                              soundEngine.playUiConfirm();
                              if (focusIsP2) setP2Palette(palId);
                              else setP1Palette(palId);
                              setStatusNotice(
                                `PALETA ${spec.label} EQUIPADA EM ${focusIsP2 ? 'P2' : 'P1'}!`
                              );
                            } else {
                              soundEngine.playUiClick();
                              setStatusNotice(
                                `BLOQUEADA · ${spec.unlockHint ?? activePackObj.unlockRequirement?.label}`
                              );
                            }
                          }}
                        >
                          <span className="bbtag-swatch" style={{ background: spec.swatch }} />
                          <span className="font-arcade">{spec.label}</span>
                          <span className="font-pixel goth-astral-state">
                            {isOpen ? (isEquipped ? 'ATIVA' : 'USAR') : '🔒'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="goth-lote3-slots-preview font-pixel">
                  ◆ 5 NOVOS GUARDIÕES ASTRAIS EM DESENVOLVIMENTO · DNA: {activePackObj.visualDna}
                </div>
              </div>
            ) : (
              <div
                className={`goth-big-roster-grid ${activePackTab === 'all' ? 'cols-4' : 'cols-3'}`}
              >
                {visibleSlots.map((slot) => {
                  if (!slot.charId) {
                    return (
                      <button
                        key={slot.key}
                        type="button"
                        className="goth-big-slot is-locked"
                        onClick={() =>
                          handleLockedSlotClick(slot.packCode, slot.packTitle, slot.visualDna)
                        }
                        aria-label={`Slot bloqueado ${slot.packCode}`}
                        title={`${slot.packCode} · ${slot.packTitle} — ${slot.visualDna}`}
                      >
                        <GothicPixelIcon kind="lock" size={22} />
                        <span className="goth-locked-tag font-arcade">{slot.packCode}</span>
                      </button>
                    );
                  }

                  const charSpec = CHARACTERS_DB[slot.charId];
                  const isP1Selected = p1 === slot.charId;
                  const isP2Selected = mode === 'fight' && p2 === slot.charId;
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
                      className={`goth-big-slot is-unlocked ${slotTileSrc ? 'has-tile-art' : ''} ${
                        isP1Selected ? 'is-p1' : ''
                      } ${isP2Selected ? 'is-p2' : ''}`}
                      onClick={() => handlePickCharacter(slot.charId!, slot.packTitle)}
                      aria-label={`Selecionar ${charSpec.name}`}
                      title={charSpec.name}
                    >
                      <span className="goth-slot-corner-gem is-t" aria-hidden="true">
                        <GothicGem color={isP1Selected ? 'amethyst' : 'gold'} size={9} />
                      </span>
                      {slotTileSrc ? (
                        <div className="goth-slot-tile-frame">
                          <img
                            src={slotTileSrc}
                            alt={charSpec.name}
                            className="goth-slot-tile-img"
                            style={{ filter: slotFilter }}
                          />
                        </div>
                      ) : (
                        <div className="goth-slot-portrait">
                          <PixelPortrait
                            characterId={slot.charId}
                            palette={previewPal}
                            facing={1}
                            width={62}
                            height={62}
                            scale={0.68}
                            showFloor={false}
                          />
                        </div>
                      )}
                      <span className="goth-big-slot-name font-arcade">{charSpec.shortCode}</span>
                      {isP1Selected && <span className="goth-slot-pill is-p1">P1</span>}
                      {isP2Selected && (
                        <span className="goth-slot-pill is-p2">
                          {opponentType === 'p2' ? 'P2' : 'CPU'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="goth-status-ticker font-pixel" role="status">
              {statusNotice}
            </div>
          </GothicPanel>
        </section>
      </div>

      {/* ==================== RODAPÉ COM BOTÕES HEXAGONAIS GRANDES ==================== */}
      <footer className="goth-select-footer">
        <div className="goth-footer-left">
          <GothicHexButton
            variant="obsidian"
            size="sm"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
          >
            <span>VOLTAR</span>
            <kbd className="goth-kbd">{hints.back}</kbd>
          </GothicHexButton>

          <GothicHexButton
            variant="obsidian"
            size="sm"
            onClick={() => {
              soundEngine.playModeSwitch();
              setP1Palette((prev) => cyclePalette(prev, unlockedPalettes));
            }}
            title="Trocar paleta de cor do P1"
          >
            <span className="bbtag-swatch" style={{ background: palP1.swatch }} />
            <span>COR 1P ({unlockedPalettes.length}/{PALETTE_OPTIONS.length})</span>
          </GothicHexButton>

          {mode === 'fight' && (
            <GothicHexButton
              variant="obsidian"
              size="sm"
              onClick={() => {
                soundEngine.playModeSwitch();
                setP2Palette((prev) => cyclePalette(prev, unlockedPalettes));
              }}
              title="Trocar paleta de cor do P2/CPU"
            >
              <span className="bbtag-swatch" style={{ background: palP2.swatch }} />
              <span>COR 2P</span>
            </GothicHexButton>
          )}

          <GothicHexButton
            variant="obsidian"
            size="sm"
            onClick={() => {
              soundEngine.playUiClick();
              setDifficulty((prev) => cycleDifficulty(prev));
            }}
          >
            <span>DIF: {diffLabel}</span>
          </GothicHexButton>

          {canPickArena && (
            <GothicHexButton
              variant="amethyst"
              size="sm"
              onClick={() => {
                soundEngine.playUiClick();
                setFightTheme((prev) => cycleArena(prev, allArenasUnlocked));
              }}
              title={
                allArenasUnlocked
                  ? 'Trocar mapa / arena (7 biomas liberados)'
                  : 'Desbloqueie o Lote 03 para liberar todas as 7 arenas no Fight 1x1'
              }
            >
              <span>
                ARENA: {arenaEntry.label} ({allArenasUnlocked ? '7' : '3'})
              </span>
            </GothicHexButton>
          )}

          <GothicHexButton
            variant="obsidian"
            size="sm"
            onClick={handleRandomPick}
            title="Escolher lutador aleatório"
          >
            <GothicPixelIcon kind="dice" size={14} />
            <span>ALEATÓRIO</span>
          </GothicHexButton>
        </div>

        <GothicHexButton
          variant="gold"
          size="md"
          className="goth-confirm-cta"
          onClick={() => {
            soundEngine.playUiConfirm();
            onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
          }}
        >
          <GothicPixelIcon kind="sword" size={16} />
          <span>CONFIRMAR</span>
          <kbd className="goth-kbd is-gold">{hints.confirm}</kbd>
        </GothicHexButton>
      </footer>
    </div>
  );
};
