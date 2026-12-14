import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  CombatMilestoneEvent,
  CombatSnapshot,
  ControlSettings,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  InputDeviceType,
  PaletteId,
  SkillModule,
  TouchDisplayMode,
  TouchScalePreset,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { PixelCombatEngine } from '../engine/combatEngine';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { ArcadeHud } from '../components/pixel-ui/ArcadeHud';
import {
  GothicBannerCrest,
  GothicDivider,
  GothicHexButton,
  GothicPanel,
} from '../components/pixel-ui/GothicChrome';
import { soundEngine } from '../audio/soundEngine';

interface CombatSceneProps {
  mode: GameMode;
  opponentType: FightOpponentType;
  difficulty: DifficultyLevel;
  fightTheme: ArenaTheme;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  arcadeIsFinal?: boolean;
  onArcadeAdvance?: () => void;
  onCycleTrainingFighter?: () => void;
  onExitToSelect: () => void;
  onExitToTitle: () => void;
}

const SCALE_CYCLE: TouchScalePreset[] = ['sm', 'md', 'lg'];
const SCALE_LABELS: Record<TouchScalePreset, string> = {
  sm: 'PEQUENO',
  md: 'MÉDIO',
  lg: 'GRANDE',
};
const OPACITY_STEPS = [0.3, 0.55, 0.8, 1.0];
const DEADZONE_STEPS = [0.15, 0.22, 0.3, 0.38];
const VOLUME_STEPS = [0, 0.25, 0.5, 0.78, 1.0];
const VIS_CYCLE: TouchDisplayMode[] = ['auto', 'show', 'hide'];
const VIS_LABELS: Record<TouchDisplayMode, string> = {
  auto: 'AUTO',
  show: 'MOSTRAR',
  hide: 'OCULTAR',
};

const TUTORIAL_MILESTONES: CombatMilestoneEvent[] = [
  'combo_dash',
  'charged_hit',
  'parry',
  'throw_or_special',
];

function formatSkillModuleTag(mod: SkillModule): string {
  switch (mod.kind) {
    case 'melee_launcher':
      return mod.armorBreak ? 'LANÇADOR · QUEBRA GUARDA' : 'LANÇADOR AÉREO';
    case 'projectile':
      return mod.trajectory === 'homing'
        ? 'PROJÉTIL TELEGUIADO'
        : mod.trajectory === 'arc'
          ? 'PROJÉTIL EM ARCO'
          : mod.piercing
            ? 'PROJÉTIL PERFURANTE'
            : 'PROJÉTIL';
    case 'beam':
      return 'FEIXE CONTÍNUO';
    case 'ground_hazard':
      return mod.hazardKind === 'lava_pool'
        ? 'ZONA LAVA'
        : mod.hazardKind === 'toxic_mist'
          ? 'NÉVOA TÓXICA'
          : 'ESPINHOS SOLO';
    case 'status_effect': {
      const lbl =
        mod.effect === 'burn'
          ? 'QUEIMADURA'
          : mod.effect === 'slow'
            ? 'LENTIDÃO'
            : mod.effect === 'stun'
              ? 'ATORDOA'
              : mod.effect === 'superArmor'
                ? 'SUPER ARMOR'
                : mod.effect === 'lifesteal'
                  ? 'ROUBO VIDA'
                  : 'VENENO';
      return mod.target === 'self' ? `BUFF: ${lbl}` : `DEBUFF: ${lbl}`;
    }
    case 'summon':
      return 'INVOCAÇÃO';
    case 'screen_smoke':
      return 'FUMAÇA DE TELA';
  }
}

function makeInitialSnapshot(
  mode: GameMode,
  opponentType: FightOpponentType,
  difficulty: DifficultyLevel,
  p1Id: CharacterId,
  p2Id: CharacterId
): CombatSnapshot {
  const s1 = CHARACTERS_DB[p1Id];
  return {
    mode,
    opponentType,
    difficulty,
    p1: {
      characterId: p1Id,
      name: s1.name,
      hp: 1000,
      trailHp: 1000,
      maxHp: 1000,
      energy: 35,
      maxEnergy: 100,
      guardGauge: 100,
      guardMax: 100,
      guardCrushed: false,
      overdriveReady: false,
      chargeRatio: 0,
      blocking: false,
      dashCd: 0,
      dashMaxCd: s1.dashCooldown,
      specialCds: [0, 0, 0],
      specialMaxCds: [
        s1.specials[0].cooldown,
        s1.specials[1].cooldown,
        s1.specials[2].cooldown,
      ],
      comboCount: 0,
      comboRank: 'D',
      score: 0,
    },
    p2:
      mode === 'fight' || mode === 'arcade' || mode === 'training'
        ? {
            characterId: p2Id,
            name: mode === 'training' ? 'BONECO DE TESTES' : CHARACTERS_DB[p2Id].name,
            hp: mode === 'training' ? 9999 : 1000,
            trailHp: mode === 'training' ? 9999 : 1000,
            maxHp: mode === 'training' ? 9999 : 1000,
            energy: 25,
            maxEnergy: 100,
            guardGauge: 100,
            guardMax: 100,
            guardCrushed: false,
            comboCount: 0,
          }
        : undefined,
    fight:
      mode === 'fight' || mode === 'arcade'
        ? {
            roundNumber: 1,
            maxRounds: 3,
            p1Wins: 0,
            p2Wins: 0,
            phase: 'intro',
            bannerTitle: 'ROUND 1',
            bannerSubtitle: 'MELHOR DE 3 · PLACAR 0 - 0',
            bannerTimer: 1.68,
            perfectRound: false,
          }
        : undefined,
    horde: {
      stageIndex: 0,
      stageName: mode === 'boss_rush' ? 'DESAFIO I: GUARDIÕES DA MATA' : 'FASE 1: SELVA GÓTICA',
      totalStages: mode === 'boss_rush' ? 4 : 7,
      waveIndex: 0,
      totalWaves: mode === 'boss_rush' ? 1 : 3,
      kills: 0,
      remainingEnemies: mode === 'boss_rush' ? 2 : 3,
      bannerText: mode === 'boss_rush' ? 'CHEFE! FASE 1 · ONDA 1/1' : 'FASE 1 · ONDA 1/3',
      bannerTimer: 2,
      pendingUpgrade: false,
      upgradeChoices: [],
      isBossWave: mode === 'boss_rush',
    },
    training:
      mode === 'training'
        ? { lastHitDamage: 0, comboDamage: 0, totalDamage: 0, dummyAttacking: false }
        : undefined,
    matchSeconds: 0,
    outcome: null,
  };
}

export const CombatScene: React.FC<CombatSceneProps> = ({
  mode,
  opponentType,
  difficulty,
  fightTheme,
  p1Id,
  p2Id,
  p1Palette,
  p2Palette,
  arcadeIsFinal = false,
  onArcadeAdvance,
  onCycleTrainingFighter,
  onExitToSelect,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelCombatEngine | null>(null);
  const outcomeRef = useRef<CombatSnapshot['outcome']>(null);

  const [rematchId, setRematchId] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pauseTab, setPauseTab] = useState<'settings' | 'movelist'>('settings');
  const [pauseFocusIdx, setPauseFocusIdx] = useState(0);
  const [outcomeFocusIdx, setOutcomeFocusIdx] = useState(0);
  const [tutorialStepIndex, setTutorialStepIndex] = useState<number | null>(() =>
    saveManager.getSave().preferences.tutorialCompleted ? null : 0
  );
  const tutorialStepRef = useRef<number | null>(tutorialStepIndex);
  tutorialStepRef.current = tutorialStepIndex;

  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );
  const [controlSettings, setControlSettings] = useState<ControlSettings>(() =>
    inputManager.getSettings()
  );
  const [fullscreenOn, setFullscreenOn] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const [bgmOn, setBgmOn] = useState(() => soundEngine.isBgmEnabled());
  const [sfxMuted, setSfxMuted] = useState(() => soundEngine.isMuted());
  const [bgmVol, setBgmVol] = useState(() => soundEngine.getBgmVolume());
  const [sfxVol, setSfxVol] = useState(() => soundEngine.getSfxVolume());
  const [hapticsOn, setHapticsOn] = useState(() => soundEngine.isHapticsEnabled());
  const [shakeOn, setShakeOn] = useState(true);
  const [lowFxOn, setLowFxOn] = useState(false);

  const [snapshot, setSnapshot] = useState<CombatSnapshot>(() =>
    makeInitialSnapshot(mode, opponentType, difficulty, p1Id, p2Id)
  );

  outcomeRef.current = snapshot.outcome;

  const advanceTutorial = useCallback(() => {
    setTutorialStepIndex((prev) => {
      if (prev === null) return null;
      if (prev >= TUTORIAL_MILESTONES.length - 1) {
        saveManager.markTutorialCompleted(true);
        return null;
      }
      return prev + 1;
    });
  }, []);

  const dismissTutorial = useCallback(() => {
    saveManager.markTutorialCompleted(true);
    setTutorialStepIndex(null);
  }, []);

  const handleCombatMilestone = useCallback((event: CombatMilestoneEvent) => {
    const cur = tutorialStepRef.current;
    if (cur === null) return;
    if (TUTORIAL_MILESTONES[cur] === event) {
      soundEngine.playUiConfirm();
      setTutorialStepIndex((prev) => {
        if (prev === null || prev !== cur) return prev;
        if (prev >= TUTORIAL_MILESTONES.length - 1) {
          saveManager.markTutorialCompleted(true);
          return null;
        }
        return prev + 1;
      });
    }
  }, []);

  const togglePause = useCallback(() => {
    if (outcomeRef.current) return;
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
      if (next) {
        setPauseFocusIdx(0);
        setPauseTab('settings');
      }
      return next;
    });
  }, []);

  // Subscrições do UnifiedInputManager (dispositivo ativo + preferências de controle)
  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubCfg = inputManager.subscribeSettings(setControlSettings);
    const onFsChange = () => {
      setFullscreenOn(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      unsubDev();
      unsubCfg();
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Auto-Pause seguro ao alternar aba ou perder foco no Android/PC
  useEffect(() => {
    const autoPauseIfRunning = () => {
      if (outcomeRef.current) return;
      setPaused((prev) => {
        if (prev) return prev;
        engineRef.current?.setPaused(true);
        setPauseFocusIdx(0);
        return true;
      });
    };

    const onVisibility = () => {
      if (document.hidden) autoPauseIfRunning();
    };
    const onBlur = () => {
      autoPauseIfRunning();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Loop de combate + teclado
  useEffect(() => {
    setPaused(false);
    setPauseTab('settings');
    setPauseFocusIdx(0);
    setOutcomeFocusIdx(0);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new PixelCombatEngine(canvas, {
      mode,
      opponentType,
      difficulty,
      fightTheme,
      p1Id,
      p2Id,
      p1Palette,
      p2Palette,
      arcadeIsFinal,
      onSnapshot: setSnapshot,
      onRequestPause: () => {
        soundEngine.playUiClick();
        togglePause();
      },
      onCombatMilestone: handleCombatMilestone,
    });
    engine.setScreenShakeEnabled(shakeOn);
    engine.setLowFxMode(lowFxOn);
    engineRef.current = engine;
    engine.start();

    const held = new Set<string>();
    const localP2 = mode === 'fight' && opponentType === 'p2';

    const syncAxes = () => {
      const p1Left = held.has('KeyA') || (!localP2 && held.has('ArrowLeft'));
      const p1Right = held.has('KeyD') || (!localP2 && held.has('ArrowRight'));
      engine.setMoveX('p1', (p1Right ? 1 : 0) - (p1Left ? 1 : 0));

      if (localP2) {
        const p2Left = held.has('ArrowLeft');
        const p2Right = held.has('ArrowRight');
        engine.setMoveX('p2', (p2Right ? 1 : 0) - (p2Left ? 1 : 0));
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape' || (e.code === 'KeyP' && !localP2)) {
        if (outcomeRef.current) return;
        e.preventDefault();
        soundEngine.playUiClick();
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          if (next) setPauseFocusIdx(0);
          return next;
        });
        return;
      }

      if (outcomeRef.current) return;

      held.add(e.code);
      syncAxes();

      if (e.code === 'KeyW' || (!localP2 && e.code === 'ArrowUp')) {
        engine.triggerAction('p1', 'jump');
      }
      if (e.code === 'KeyS' || (!localP2 && e.code === 'ArrowDown')) {
        engine.setBlockHold('p1', true);
      }
      if (e.code === 'ShiftLeft' || e.code === 'Space') {
        e.preventDefault();
        engine.triggerAction('p1', 'dash');
      }
      if (e.code === 'KeyJ') engine.setAttackHold('p1', true);
      if (e.code === 'KeyH') engine.triggerAction('p1', 'throw');
      if (e.code === 'KeyK') engine.triggerAction('p1', 'special1');
      if (e.code === 'KeyL') engine.triggerAction('p1', 'special2');
      if (e.code === 'KeyU') engine.triggerAction('p1', 'special3');

      if (localP2) {
        if (e.code === 'ArrowUp') engine.triggerAction('p2', 'jump');
        if (e.code === 'ArrowDown') engine.setBlockHold('p2', true);
        if (e.code === 'KeyM' || e.code === 'Numpad0' || e.code === 'ShiftRight') {
          engine.triggerAction('p2', 'dash');
        }
        if (e.code === 'KeyN' || e.code === 'Numpad5') engine.triggerAction('p2', 'throw');
        if (e.code === 'KeyI' || e.code === 'Numpad1') engine.setAttackHold('p2', true);
        if (e.code === 'KeyO' || e.code === 'Numpad2') engine.triggerAction('p2', 'special1');
        if (e.code === 'KeyP' || e.code === 'Numpad3') engine.triggerAction('p2', 'special2');
        if (e.code === 'Enter' || e.code === 'Numpad4') engine.triggerAction('p2', 'special3');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.code);
      syncAxes();
      if (e.code === 'KeyJ') engine.setAttackHold('p1', false);
      if (e.code === 'KeyS' || (!localP2 && e.code === 'ArrowDown')) {
        engine.setBlockHold('p1', false);
      }
      if (localP2 && (e.code === 'KeyI' || e.code === 'Numpad1')) {
        engine.setAttackHold('p2', false);
      }
      if (localP2 && e.code === 'ArrowDown') {
        engine.setBlockHold('p2', false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.stop();
      engineRef.current = null;
    };
  }, [
    mode,
    opponentType,
    difficulty,
    fightTheme,
    p1Id,
    p2Id,
    p1Palette,
    p2Palette,
    arcadeIsFinal,
    rematchId,
    togglePause,
    handleCombatMilestone,
  ]);

  // Navegação completa via Teclado e Gamepad nos modais de Pause e Vitória/Derrota
  useEffect(() => {
    const inPause = paused && !snapshot.outcome;
    const inOutcome = Boolean(snapshot.outcome);
    if (!inPause && !inOutcome) return;

    const executePauseAction = (idx: number) => {
      if (idx === 0) {
        soundEngine.playUiConfirm();
        togglePause();
      } else if (idx === 1) {
        soundEngine.playUiClick();
        engineRef.current?.setPaused(false);
        onExitToSelect();
      } else {
        soundEngine.playUiClick();
        engineRef.current?.setPaused(false);
        onExitToTitle();
      }
    };

    const arcadeWinAdvance = Boolean(
      mode === 'arcade' && snapshot.outcome?.victory && onArcadeAdvance
    );
    const executeOutcomeAction = (idx: number) => {
      if (idx === 0) {
        soundEngine.playUiConfirm();
        if (arcadeWinAdvance && onArcadeAdvance) {
          onArcadeAdvance();
        } else {
          setRematchId((n) => n + 1);
        }
      } else if (idx === 1) {
        soundEngine.playUiClick();
        onExitToSelect();
      } else {
        soundEngine.playUiClick();
        onExitToTitle();
      }
    };

    const onModalKey = (e: KeyboardEvent) => {
      if (inPause) {
        if (e.code === 'KeyQ' || e.code === 'KeyE') {
          e.preventDefault();
          soundEngine.playUiClick();
          setPauseTab((t) => (t === 'settings' ? 'movelist' : 'settings'));
        } else if (
          e.code === 'ArrowUp' ||
          e.code === 'KeyW' ||
          e.code === 'ArrowLeft' ||
          e.code === 'KeyA'
        ) {
          e.preventDefault();
          soundEngine.playUiClick();
          setPauseFocusIdx((p) => (p + 2) % 3);
        } else if (
          e.code === 'ArrowDown' ||
          e.code === 'KeyS' ||
          e.code === 'ArrowRight' ||
          e.code === 'KeyD'
        ) {
          e.preventDefault();
          soundEngine.playUiClick();
          setPauseFocusIdx((p) => (p + 1) % 3);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          executePauseAction(pauseFocusIdx);
        }
      } else if (inOutcome) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 2) % 3);
        } else if (
          e.code === 'ArrowRight' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowDown' ||
          e.code === 'KeyS'
        ) {
          e.preventDefault();
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 1) % 3);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          executeOutcomeAction(outcomeFocusIdx);
        } else if (e.code === 'Escape') {
          e.preventDefault();
          soundEngine.playUiClick();
          onExitToSelect();
        }
      }
    };

    window.addEventListener('keydown', onModalKey);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (inPause) {
        if (act === 'tabPrev' || act === 'tabNext') {
          soundEngine.playUiClick();
          setPauseTab((t) => (t === 'settings' ? 'movelist' : 'settings'));
        } else if (act === 'up' || act === 'left') {
          soundEngine.playUiClick();
          setPauseFocusIdx((p) => (p + 2) % 3);
        } else if (act === 'down' || act === 'right') {
          soundEngine.playUiClick();
          setPauseFocusIdx((p) => (p + 1) % 3);
        } else if (act === 'confirm') {
          executePauseAction(pauseFocusIdx);
        } else if (act === 'back' || act === 'pause') {
          soundEngine.playUiClick();
          togglePause();
        }
      } else if (inOutcome) {
        if (act === 'left' || act === 'up') {
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 2) % 3);
        } else if (act === 'right' || act === 'down') {
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 1) % 3);
        } else if (act === 'confirm' || act === 'pause') {
          executeOutcomeAction(outcomeFocusIdx);
        } else if (act === 'back') {
          soundEngine.playUiClick();
          onExitToSelect();
        }
      }
    });

    return () => {
      window.removeEventListener('keydown', onModalKey);
      unsubPad();
    };
  }, [
    paused,
    snapshot.outcome,
    mode,
    onArcadeAdvance,
    pauseFocusIdx,
    outcomeFocusIdx,
    togglePause,
    onExitToSelect,
    onExitToTitle,
  ]);

  const cycleTouchScale = () => {
    soundEngine.playUiClick();
    const idx = SCALE_CYCLE.indexOf(controlSettings.touchScale);
    const next = SCALE_CYCLE[(idx + 1) % SCALE_CYCLE.length];
    inputManager.updateSettings({ touchScale: next });
  };

  const cycleTouchOpacity = () => {
    soundEngine.playUiClick();
    const curIdx = OPACITY_STEPS.findIndex((v) => Math.abs(v - controlSettings.touchOpacity) < 0.08);
    const next = OPACITY_STEPS[(curIdx + 1 + OPACITY_STEPS.length) % OPACITY_STEPS.length];
    inputManager.updateSettings({ touchOpacity: next });
  };

  const cycleBgmVolume = () => {
    soundEngine.playUiClick();
    const curIdx = VOLUME_STEPS.findIndex((v) => Math.abs(v - bgmVol) < 0.09);
    const next = VOLUME_STEPS[(curIdx + 1 + VOLUME_STEPS.length) % VOLUME_STEPS.length];
    setBgmVol(soundEngine.setBgmVolume(next));
  };

  const cycleSfxVolume = () => {
    const curIdx = VOLUME_STEPS.findIndex((v) => Math.abs(v - sfxVol) < 0.09);
    const next = VOLUME_STEPS[(curIdx + 1 + VOLUME_STEPS.length) % VOLUME_STEPS.length];
    setSfxVol(soundEngine.setSfxVolume(next));
    soundEngine.playUiClick();
  };

  const toggleFlipSides = () => {
    soundEngine.playUiClick();
    inputManager.updateSettings({ flipTouchSides: !controlSettings.flipTouchSides });
  };

  const cycleTouchVisibility = () => {
    soundEngine.playUiClick();
    const idx = VIS_CYCLE.indexOf(controlSettings.touchVisibility);
    const next = VIS_CYCLE[(idx + 1) % VIS_CYCLE.length];
    inputManager.updateSettings({ touchVisibility: next });
  };

  const cycleGamepadDeadzone = () => {
    soundEngine.playUiClick();
    const cur = controlSettings.gamepadDeadzone ?? 0.22;
    const curIdx = DEADZONE_STEPS.findIndex((v) => Math.abs(v - cur) < 0.04);
    const next = DEADZONE_STEPS[(curIdx + 1 + DEADZONE_STEPS.length) % DEADZONE_STEPS.length];
    inputManager.setDeadzone(next);
  };

  const toggleFullscreen = () => {
    soundEngine.playUiClick();
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Fallback silencioso em WebViews Android sem Fullscreen API
    }
  };

  const launchCombatGuide = () => {
    soundEngine.playUiConfirm();
    setTutorialStepIndex(0);
    setPaused(false);
    engineRef.current?.setPaused(false);
  };

  const hints = inputManager.getHints(activeDevice);
  const spHints: [string, string, string] = [hints.sp1, hints.sp2, hints.sp3];
  const activeFighterSpec = CHARACTERS_DB[snapshot.p1.characterId];
  const opacityPct = Math.round(controlSettings.touchOpacity * 100);
  const deadzonePct = Math.round((controlSettings.gamepadDeadzone ?? 0.22) * 100);
  const bgmVolPct = Math.round(bgmVol * 100);
  const sfxVolPct = Math.round(sfxVol * 100);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="pixel-canvas"
      />

      <ArcadeHud
        snapshot={snapshot}
        p1Palette={p1Palette}
        p2Palette={p2Palette}
        activeDevice={activeDevice}
        controlSettings={controlSettings}
        isPaused={paused}
        tutorialStepIndex={tutorialStepIndex}
        onAdvanceTutorial={advanceTutorial}
        onDismissTutorial={dismissTutorial}
        onTogglePause={togglePause}
        onMoveP1={(dir) => engineRef.current?.setMoveX('p1', dir)}
        onActionP1={(act) => engineRef.current?.triggerAction('p1', act)}
        onAttackHoldP1={(held) => engineRef.current?.setAttackHold('p1', held)}
        onBlockHoldP1={(held) => engineRef.current?.setBlockHold('p1', held)}
        onChooseUpgrade={(id) => engineRef.current?.applyHordeUpgrade(id)}
        onTrainingResetCd={() => engineRef.current?.resetTrainingCooldowns()}
        onTrainingToggleDummy={() => engineRef.current?.toggleTrainingDummyAttack()}
        onTrainingSpawnCrystal={() => engineRef.current?.spawnTrainingCrystal()}
        onCycleTrainingFighter={onCycleTrainingFighter}
      />

      {/* PAUSE MENU ESCULPIDO (Abas: Geral & Controles | Lista de Golpes Dinâmica + Guia de Combate) */}
      {paused && !snapshot.outcome && (
        <div className="outcome-backdrop">
          <div className="goth-modal-wrap">
            <GothicBannerCrest
              title="JOGO PAUSADO"
              subtitle={`DISPOSITIVO: ${activeDevice.toUpperCase()} · [${hints.tabSwitch}] ABAS`}
              size="header"
            />
            <GothicPanel className="goth-modal pause-modal" cornerSize={26}>
              <div className="pause-tab-row" role="tablist" aria-label="Abas do Menu de Pause">
                <button
                  type="button"
                  role="tab"
                  aria-selected={pauseTab === 'settings'}
                  className={`goth-mini-pill pause-tab-btn ${
                    pauseTab === 'settings' ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPauseTab('settings');
                  }}
                >
                  ⚙ GERAL &amp; CONTROLES
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pauseTab === 'movelist'}
                  className={`goth-mini-pill pause-tab-btn ${
                    pauseTab === 'movelist' ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPauseTab('movelist');
                  }}
                >
                  ⚔ LISTA DE GOLPES
                </button>
              </div>

              <GothicHexButton
                variant="gold"
                size="lg"
                className={pauseFocusIdx === 0 ? 'is-nav-focused' : ''}
                onClick={() => {
                  soundEngine.playUiConfirm();
                  togglePause();
                }}
              >
                ▶ RETOMAR LUTA
              </GothicHexButton>

              {pauseTab === 'settings' ? (
                <>
                  <div className="pause-section-title font-arcade">ÁUDIO &amp; DESEMPENHO</div>
                  <div className="pause-settings-grid">
                    <button
                      type="button"
                      className={`goth-mini-pill ${bgmOn ? 'is-active' : ''}`}
                      onClick={() => setBgmOn(soundEngine.toggleBgm())}
                    >
                      BGM: {bgmOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${!sfxMuted ? 'is-active' : ''}`}
                      onClick={() => setSfxMuted(soundEngine.toggleMute())}
                    >
                      SFX: {sfxMuted ? 'OFF' : 'ON'}
                    </button>
                    <button
                      type="button"
                      className="goth-mini-pill is-active tabular-nums"
                      onClick={cycleBgmVolume}
                    >
                      VOL BGM: {bgmVolPct}%
                    </button>
                    <button
                      type="button"
                      className="goth-mini-pill is-active tabular-nums"
                      onClick={cycleSfxVolume}
                    >
                      VOL SFX: {sfxVolPct}%
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${hapticsOn ? 'is-active' : ''}`}
                      onClick={() => setHapticsOn(soundEngine.toggleHaptics())}
                    >
                      VIBRA: {hapticsOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${shakeOn ? 'is-active' : ''}`}
                      onClick={() => {
                        soundEngine.playUiClick();
                        setShakeOn((prev) => {
                          const next = !prev;
                          engineRef.current?.setScreenShakeEnabled(next);
                          return next;
                        });
                      }}
                    >
                      SHAKE: {shakeOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${lowFxOn ? 'is-active' : ''}`}
                      style={{ gridColumn: 'span 2' }}
                      onClick={() => {
                        soundEngine.playUiClick();
                        setLowFxOn((prev) => {
                          const next = !prev;
                          engineRef.current?.setLowFxMode(next);
                          return next;
                        });
                      }}
                    >
                      MODO LEVE (BATERIA): {lowFxOn ? 'ATIVADO' : 'NORMAL'}
                    </button>
                  </div>

                  <div className="pause-section-title font-arcade">CONTROLES &amp; TELA</div>
                  <div className="pause-settings-grid">
                    <button
                      type="button"
                      className="goth-mini-pill is-active"
                      onClick={cycleTouchScale}
                    >
                      ESCALA TOUCH: {SCALE_LABELS[controlSettings.touchScale]}
                    </button>
                    <button
                      type="button"
                      className="goth-mini-pill is-active tabular-nums"
                      onClick={cycleTouchOpacity}
                    >
                      OPACIDADE: {opacityPct}%
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${controlSettings.flipTouchSides ? 'is-active' : ''}`}
                      onClick={toggleFlipSides}
                    >
                      LADOS: {controlSettings.flipTouchSides ? 'INVERTIDO' : 'NORMAL'}
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${controlSettings.touchVisibility !== 'hide' ? 'is-active' : ''}`}
                      onClick={cycleTouchVisibility}
                    >
                      TOUCH: {VIS_LABELS[controlSettings.touchVisibility]}
                    </button>
                    <button
                      type="button"
                      className="goth-mini-pill is-active tabular-nums"
                      onClick={cycleGamepadDeadzone}
                    >
                      DEADZONE: {deadzonePct}%
                    </button>
                    <button
                      type="button"
                      className={`goth-mini-pill ${fullscreenOn ? 'is-active' : ''}`}
                      onClick={toggleFullscreen}
                    >
                      TELA CHEIA: {fullscreenOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      className="goth-mini-pill is-active is-guide-btn"
                      onClick={launchCombatGuide}
                    >
                      ★ GUIA DE COMBATE
                    </button>
                  </div>
                </>
              ) : (
                <div className="pause-movelist-panel" aria-label="Lista de Golpes do Lutador">
                  <div className="pause-section-title font-arcade">
                    {activeFighterSpec.name} · FUNDAMENTOS ({activeDevice.toUpperCase()})
                  </div>
                  <div className="movelist-basics-grid">
                    <div className="movelist-basic-item">
                      <kbd className="movelist-key font-arcade">{hints.attack}</kbd>
                      <span className="font-pixel">Combo 3x · Segure = Golpe Carregado (Super Armor)</span>
                    </div>
                    <div className="movelist-basic-item">
                      <kbd className="movelist-key font-arcade">{hints.dash}</kbd>
                      <span className="font-pixel">Dash Cancel &amp; Esquiva Perfeita (+22 Energia)</span>
                    </div>
                    <div className="movelist-basic-item">
                      <kbd className="movelist-key font-arcade">{hints.block}</kbd>
                      <span className="font-pixel">Defesa · No impacto = Parry Ciano (+15 Guarda)</span>
                    </div>
                    <div className="movelist-basic-item">
                      <kbd className="movelist-key font-arcade">{hints.throwKey}</kbd>
                      <span className="font-pixel">Agarrão (quebra defesa) · Pulo no ar = Air Tech</span>
                    </div>
                  </div>

                  <div className="pause-section-title font-arcade">
                    ESPECIAIS &amp; SKILL_MODULES
                  </div>
                  <div className="movelist-specials-list">
                    {activeFighterSpec.specials.map((sp, i) => (
                      <div key={sp.id} className="movelist-special-card">
                        <div className="movelist-sp-head">
                          <kbd
                            className="movelist-key font-arcade"
                            style={{ borderColor: sp.primaryColor, color: sp.secondaryColor }}
                          >
                            {spHints[i]}
                          </kbd>
                          <strong
                            className="font-arcade movelist-sp-name"
                            style={{ color: sp.secondaryColor }}
                          >
                            {sp.name}
                          </strong>
                          <span className="font-arcade movelist-sp-cd tabular-nums">
                            CD {sp.cooldown.toFixed(1)}s
                          </span>
                        </div>
                        <p className="font-pixel movelist-sp-desc">{sp.description}</p>
                        {sp.modules && sp.modules.length > 0 && (
                          <div className="movelist-mod-tags">
                            {sp.modules.map((mod, mIdx) => (
                              <span key={mIdx} className="movelist-mod-chip font-arcade">
                                {formatSkillModuleTag(mod)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <GothicDivider />

              <div className="goth-modal-actions">
                <GothicHexButton
                  variant="obsidian"
                  size="sm"
                  className={pauseFocusIdx === 1 ? 'is-nav-focused' : ''}
                  onClick={() => {
                    soundEngine.playUiClick();
                    engineRef.current?.setPaused(false);
                    onExitToSelect();
                  }}
                >
                  LUTADORES
                </GothicHexButton>
                <GothicHexButton
                  variant="obsidian"
                  size="sm"
                  className={pauseFocusIdx === 2 ? 'is-nav-focused' : ''}
                  onClick={() => {
                    soundEngine.playUiClick();
                    engineRef.current?.setPaused(false);
                    onExitToTitle();
                  }}
                >
                  TÍTULO
                </GothicHexButton>
              </div>
            </GothicPanel>
          </div>
        </div>
      )}

      {snapshot.outcome && (
        <div className="outcome-backdrop">
          <div className="goth-modal-wrap">
            <GothicBannerCrest
              title={snapshot.outcome.headline}
              subtitle={`RANK ${snapshot.outcome.rank} · SCORE ${snapshot.outcome.score}`}
              size="header"
            />
            <GothicPanel className="goth-modal" cornerSize={28}>
              <p className="font-pixel goth-modal-sub">{snapshot.outcome.detail}</p>
              <GothicDivider />
              <div className="goth-modal-actions">
                <GothicHexButton
                  variant="gold"
                  size="md"
                  className={outcomeFocusIdx === 0 ? 'is-nav-focused' : ''}
                  onClick={() => {
                    soundEngine.playUiConfirm();
                    if (mode === 'arcade' && snapshot.outcome?.victory && onArcadeAdvance) {
                      onArcadeAdvance();
                    } else {
                      setRematchId((n) => n + 1);
                    }
                  }}
                >
                  {mode === 'arcade' && snapshot.outcome?.victory && onArcadeAdvance
                    ? arcadeIsFinal
                      ? 'VER EPÍLOGO'
                      : 'PRÓXIMA LUTA'
                    : 'REVANCHE'}
                </GothicHexButton>
                <GothicHexButton
                  variant="amethyst"
                  size="md"
                  className={outcomeFocusIdx === 1 ? 'is-nav-focused' : ''}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onExitToSelect();
                  }}
                >
                  LUTADORES
                </GothicHexButton>
                <GothicHexButton
                  variant="obsidian"
                  size="md"
                  className={outcomeFocusIdx === 2 ? 'is-nav-focused' : ''}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onExitToTitle();
                  }}
                >
                  TÍTULO
                </GothicHexButton>
              </div>
            </GothicPanel>
          </div>
        </div>
      )}
    </>
  );
};
