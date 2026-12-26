import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  CombatMilestoneEvent,
  CombatSnapshot,
  ControlSettings,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  HordeResult,
  InputDeviceType,
  PaletteId,
  SkillModule,
} from '../types/game';
import { attackStyleOf } from '../data/attackStyles';
import { CHARACTERS_DB } from '../data/charactersDb';
import { evolveMoves, getSkillTracks } from '../data/skillEvolution';
import { COMMON_ACTION_ICONS, getFighterActionIcons } from '../data/fighterMedia';
import { PixelCombatEngine, type SquadMember } from '../engine/combatEngine';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, RENDER_SCALE } from '../renderer/pixelArenaRenderer';
import { RewardReveal, getHordeRewards } from '../components/pixel-ui/RewardReveal';
import { ArcadeHud } from '../components/pixel-ui/ArcadeHud';
import { PerfPanel, PerfSummaryRow } from '../components/pixel-ui/PerfPanel';
import { SkillEvolution } from '../components/pixel-ui/SkillEvolution';
import { SettingsPanels, type SettingsCategory } from '../components/pixel-ui/SettingsModal';
import { isAdBreakBusy, runAfterAdBreak } from '../platform/adBreak';
import { soundEngine } from '../audio/soundEngine';
import { t } from '../i18n';

interface CombatSceneProps {
  mode: GameMode;
  opponentType: FightOpponentType;
  difficulty: DifficultyLevel;
  fightTheme: ArenaTheme;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  squad: SquadMember[];
  /** Horda Infinita */
  endless?: boolean;
  arcadeIsFinal?: boolean;
  onArcadeAdvance?: () => void;
  onCycleTrainingFighter?: () => void;
  onExitToSelect: () => void;
  onExitToMap: () => void;
  onExitToTitle: () => void;
}

/** Tecla de cada especial. As do P2 só valem na luta entre duas pessoas. */
const SPECIAL_KEYS: Record<string, ['p1' | 'p2', 0 | 1 | 2]> = {
  KeyK: ['p1', 0],
  KeyL: ['p1', 1],
  KeyU: ['p1', 2],
  KeyO: ['p2', 0],
  Numpad2: ['p2', 0],
  KeyP: ['p2', 1],
  Numpad3: ['p2', 1],
  Enter: ['p2', 2],
  Numpad4: ['p2', 2],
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
      return mod.armorBreak ? t('LANÇADOR · QUEBRA GUARDA') : t('LANÇADOR AÉREO');
    case 'projectile':
      if (mod.bilateral) return t('ONDAS BILATERAIS (ESQ + DIR)');
      if (mod.explosiveRadius) return t('PROJÉTIL EXPLOSIVO');
      return mod.trajectory === 'homing'
        ? t('PROJÉTIL TELEGUIADO')
        : mod.trajectory === 'arc'
          ? t('PROJÉTIL EM ARCO')
          : mod.piercing
            ? t('PROJÉTIL PERFURANTE')
            : t('PROJÉTIL');
    case 'dash_attack':
      return t('AVANÇO + EXPLOSÃO FINAL');
    case 'ground_eruptions':
      return t('ERUPÇÕES NO SOLO');
    case 'multi_slash':
      return mod.hits > 1 ? t`SEQUÊNCIA ${mod.hits}× GOLPES` : t('IMPACTO COLOSSAL');
    case 'beam':
      return t('FEIXE CONTÍNUO');
    case 'ground_hazard':
      return mod.hazardKind === 'lava_pool'
        ? t('ZONA LAVA')
        : mod.hazardKind === 'toxic_mist'
          ? t('NÉVOA TÓXICA')
          : t('ESPINHOS SOLO');
    case 'status_effect': {
      const lbl =
        mod.effect === 'burn'
          ? t('QUEIMADURA')
          : mod.effect === 'slow'
            ? t('LENTIDÃO')
            : mod.effect === 'stun'
              ? t('ATORDOA')
              : mod.effect === 'superArmor'
                ? 'SUPER ARMOR'
                : mod.effect === 'lifesteal'
                  ? t('ROUBO VIDA')
                  : t('VENENO');
      return mod.target === 'self' ? `BUFF: ${lbl}` : `DEBUFF: ${lbl}`;
    }
    case 'summon':
      return t('INVOCAÇÃO');
    case 'screen_smoke':
      return t('FUMAÇA DE TELA');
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
      escapeReady: false,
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
      specialLocks: [0, 0, 0],
    },
    p2:
      mode === 'fight' || mode === 'arcade' || mode === 'training'
        ? {
            characterId: p2Id,
            name: mode === 'training' ? t('BONECO DE TESTES') : CHARACTERS_DB[p2Id].name,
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
            bannerSubtitle: t('MELHOR DE 3 · PLACAR 0 - 0'),
            bannerTimer: 1.68,
            perfectRound: false,
          }
        : undefined,
    horde: {
      stageIndex: 0,
      stageName: mode === 'boss_rush' ? t('DESAFIO I: GUARDIÕES DA MATA') : t('FASE 1: SELVA GÓTICA'),
      totalStages: mode === 'boss_rush' ? 4 : 1,
      hurtFlash: 0,
      waveIndex: 0,
      totalWaves: mode === 'boss_rush' ? 1 : 3,
      kills: 0,
      remainingEnemies: mode === 'boss_rush' ? 2 : 3,
      bannerText: mode === 'boss_rush' ? t('CHEFE! FASE 1 · ONDA 1/1') : t('FASE 1 · ONDA 1/3'),
      bannerTimer: 2,
      pendingUpgrade: false,
      upgradeChoices: [],
      blessings: [],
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

/** Linha de XP do resultado: nível, barra enchendo e o que melhorou. */
const LevelRow: React.FC<Pick<HordeResult, 'level' | 'difficulty'>> = ({ level, difficulty }) => {
  const up = level.after > level.before;
  return (
    <div className={`gm-level-row ${up ? 'is-up' : ''}`}>
      <strong className="tabular-nums">
        {up ? t`NÍVEL ${level.before} › ${level.after}` : t`NÍVEL ${level.after}`}
      </strong>
      <span className="gm-level-bar" aria-hidden="true">
        <span
          style={
            {
              width: `${level.progressAfter * 100}%`,
              '--from': `${up ? 0 : level.progressBefore * 100}%`,
            } as React.CSSProperties
          }
        />
      </span>
      <span className="gm-level-gain tabular-nums">
        +{level.gained} XP
        {difficulty.xpBonusPct > 0 && ` (${difficulty.name} +${difficulty.xpBonusPct}%)`}
      </span>
      <span className="gm-level-note tabular-nums">
        {up
          ? t`Vida ${level.hp[0]} › ${level.hp[1]} · Ataque +${level.attackPct[1]}%`
          : level.nextMove
            ? t`${level.nextMove.name} no nível ${level.nextMove.level}`
            : t('Todos os golpes liberados')}
        {level.skillPoints > 0 && t` · ◆ ${level.skillPoints} para evoluir`}
      </span>
    </div>
  );
};

function endlessText({ wave, bestBefore }: NonNullable<HordeResult['endless']>): string {
  if (bestBefore === 0) return t('sua primeira marca');
  return wave > bestBefore ? t`novo recorde! antes: onda ${bestBefore}` : t`seu recorde: onda ${bestBefore}`;
}

function formatClock(sec: number): string {
  const whole = Math.floor(sec);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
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
  squad,
  endless = false,
  arcadeIsFinal = false,
  onArcadeAdvance,
  onCycleTrainingFighter,
  onExitToSelect,
  onExitToMap,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelCombatEngine | null>(null);
  const outcomeRef = useRef<CombatSnapshot['outcome']>(null);

  const [rematchId, setRematchId] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pauseTab, setPauseTab] = useState<'settings' | 'movelist'>('settings');
  const [settingsCategory, setSettingsCategory] = useState<SettingsCategory>('controls');
  const [pauseFocusIdx, setPauseFocusIdx] = useState(0);
  const [outcomeFocusIdx, setOutcomeFocusIdx] = useState(0);
  const [perfPanel, setPerfPanel] = useState(() => saveManager.getSave().preferences.perfPanel);
  const readPerf = useCallback(() => engineRef.current?.perfStats() ?? null, []);
  const [crash, setCrash] = useState<{ error: unknown } | null>(null);
  // O motor desistiu da luta: o CrashGuard mostra a tela de erro
  if (crash) throw crash.error;
  /** Partida (rematchId) cujos prêmios já foram vistos */
  const [seenRewards, setSeenRewards] = useState(-1);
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

  // Subscrições do UnifiedInputManager e saveManager
  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubCfg = inputManager.subscribeSettings(setControlSettings);
    const unsubSave = saveManager.subscribe((s) => {
      engineRef.current?.setLowFxMode(s.preferences.lowFxMode);
      engineRef.current?.setScreenShakeEnabled(s.preferences.screenShakeEnabled);
      setPerfPanel(s.preferences.perfPanel);
    });
    return () => {
      unsubDev();
      unsubCfg();
      unsubSave();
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

    const savedPrefs = saveManager.getSave().preferences;
    const engine = new PixelCombatEngine(canvas, {
      mode,
      opponentType,
      difficulty,
      fightTheme,
      p1Id,
      p2Id,
      p1Palette,
      p2Palette,
      squad,
      endless,
      arcadeIsFinal,
      onSnapshot: setSnapshot,
      onRequestPause: () => {
        soundEngine.playUiClick();
        togglePause();
      },
      onCombatMilestone: handleCombatMilestone,
      onCrash: (error) => setCrash({ error }),
    });
    engine.setScreenShakeEnabled(savedPrefs.screenShakeEnabled);
    engine.setLowFxMode(savedPrefs.lowFxMode);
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

    const holdSpecial = (code: string, down: boolean) => {
      const key = SPECIAL_KEYS[code];
      if (key && (key[0] === 'p1' || localP2)) engine.setSpecialHold(key[0], key[1], down);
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
      holdSpecial(e.code, true);

      if (localP2) {
        if (e.code === 'ArrowUp') engine.triggerAction('p2', 'jump');
        if (e.code === 'ArrowDown') engine.setBlockHold('p2', true);
        if (e.code === 'KeyM' || e.code === 'Numpad0' || e.code === 'ShiftRight') {
          engine.triggerAction('p2', 'dash');
        }
        if (e.code === 'KeyN' || e.code === 'Numpad5') engine.triggerAction('p2', 'throw');
        if (e.code === 'KeyI' || e.code === 'Numpad1') engine.setAttackHold('p2', true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.code);
      syncAxes();
      if (e.code === 'KeyJ') engine.setAttackHold('p1', false);
      holdSpecial(e.code, false);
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
    squad,
    endless,
    arcadeIsFinal,
    rematchId,
    togglePause,
    handleCombatMilestone,
  ]);

  const [evolving, setEvolving] = useState(false);
  // Lido a cada desenho: os pontos caem ao evoluir aqui mesmo, no resultado
  const evolvePoints = snapshot.outcome?.horde && getSkillTracks(p1Id).length > 0 ? saveManager.getSkillPoints(p1Id) : 0;

  // Botões do resultado, na ordem da tela (o primeiro é o principal)
  const outcomeActions = useMemo(() => {
    const go = (label: string, run: () => void, confirm = false) => ({
      label,
      run: () => {
        if (isAdBreakBusy()) return;
        if (confirm) soundEngine.playUiConfirm();
        else soundEngine.playUiClick();
        run();
      },
    });
    const replay = () => runAfterAdBreak(() => setRematchId((n) => n + 1));
    const horde = snapshot.outcome?.horde;
    if (horde) {
      const next = horde.nextBiome;
      const evolve = evolvePoints > 0 ? [go(t`EVOLUIR GOLPES ◆ ${evolvePoints}`, () => setEvolving(true), true)] : [];
      return next !== null
        ? [
            go(
              t('PRÓXIMA FASE'),
              () => {
                saveManager.selectBiome(next);
                replay();
              },
              true
            ),
            go(t('REFAZER'), replay),
            ...evolve,
            go(t('MAPA'), onExitToMap),
          ]
        : [go(t('JOGAR DE NOVO'), replay, true), ...evolve, go(t('MAPA'), onExitToMap), go(t('TÍTULO'), onExitToTitle)];
    }
    const advance = mode === 'arcade' && snapshot.outcome?.victory ? onArcadeAdvance : undefined;
    return [
      advance
        ? go(arcadeIsFinal ? t('VER EPÍLOGO') : t('PRÓXIMA LUTA'), () => runAfterAdBreak(advance), true)
        : go(t('REVANCHE'), replay, true),
      go(t('LUTADORES'), onExitToSelect),
      go(t('TÍTULO'), onExitToTitle),
    ];
  }, [snapshot.outcome, evolvePoints, mode, arcadeIsFinal, onArcadeAdvance, onExitToMap, onExitToSelect, onExitToTitle]);

  // Prêmios em tela cheia antes do resultado
  const rewards = useMemo(
    () => getHordeRewards(snapshot.outcome?.horde, p1Id),
    [snapshot.outcome, p1Id]
  );
  const revealing = rewards.length > 0 && seenRewards !== rematchId;

  // Navegação completa via Teclado e Gamepad nos modais de Pause e Vitória/Derrota
  useEffect(() => {
    const inPause = paused && !snapshot.outcome;
    const inOutcome = Boolean(snapshot.outcome) && !revealing && !evolving;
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

    const executeOutcomeAction = (idx: number) => outcomeActions[idx]?.run();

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
          setOutcomeFocusIdx((p) => (p + outcomeActions.length - 1) % outcomeActions.length);
        } else if (
          e.code === 'ArrowRight' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowDown' ||
          e.code === 'KeyS'
        ) {
          e.preventDefault();
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 1) % outcomeActions.length);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          executeOutcomeAction(outcomeFocusIdx);
        } else if (e.code === 'Escape' && !isAdBreakBusy()) {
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
          setOutcomeFocusIdx((p) => (p + outcomeActions.length - 1) % outcomeActions.length);
        } else if (act === 'right' || act === 'down') {
          soundEngine.playUiClick();
          setOutcomeFocusIdx((p) => (p + 1) % outcomeActions.length);
        } else if (act === 'confirm' || act === 'pause') {
          executeOutcomeAction(outcomeFocusIdx);
        } else if (act === 'back' && !isAdBreakBusy()) {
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
    revealing,
    evolving,
    outcomeActions,
    pauseFocusIdx,
    outcomeFocusIdx,
    togglePause,
    onExitToSelect,
  onExitToMap,
    onExitToTitle,
  ]);

  // Um toque de som para cada estrela nova, junto com a animação
  const hordeResult = snapshot.outcome?.horde;
  const newStarKey = revealing
    ? ''
    : (hordeResult?.goals.map((g) => (g.isNew ? '1' : '0')).join('') ?? '');
  useEffect(() => {
    const timers = [...newStarKey].flatMap((flag, i) =>
      flag === '1' ? [window.setTimeout(() => soundEngine.playLootPickup('star'), 450 + i * 350)] : []
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [newStarKey]);

  const launchCombatGuide = () => {
    soundEngine.playUiConfirm();
    setTutorialStepIndex(0);
    setPaused(false);
    engineRef.current?.setPaused(false);
  };

  const hints = inputManager.getHints(activeDevice);
  const spHints: [string, string, string] = [hints.sp1, hints.sp2, hints.sp3];
  const activeFighterSpec = CHARACTERS_DB[snapshot.p1.characterId];
  const activeMoves =
    mode === 'horde'
      ? evolveMoves(activeFighterSpec.id, saveManager.getSkillRanks(activeFighterSpec.id))
      : activeFighterSpec.specials;

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH * RENDER_SCALE}
        height={LOGICAL_HEIGHT * RENDER_SCALE}
        className="pixel-canvas is-combat-canvas is-hd"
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
        onDownHoldP1={(held) => engineRef.current?.setDownHold('p1', held)}
        onActionP1={(act) => engineRef.current?.triggerAction('p1', act)}
        onAttackHoldP1={(held) => engineRef.current?.setAttackHold('p1', held)}
        onSpecialHoldP1={(idx, held) => engineRef.current?.setSpecialHold('p1', idx, held)}
        onBlockHoldP1={(held) => engineRef.current?.setBlockHold('p1', held)}
        onChooseUpgrade={(id) => engineRef.current?.applyHordeUpgrade(id)}
        onTrainingRestart={() => engineRef.current?.restartTraining()}
        onTrainingResetCd={() => engineRef.current?.resetTrainingCooldowns()}
        onTrainingToggleDummy={() => engineRef.current?.toggleTrainingDummyAttack()}
        onTrainingSpawnCrystal={() => engineRef.current?.spawnTrainingCrystal()}
        onCycleTrainingFighter={onCycleTrainingFighter}
      />

      {perfPanel && !snapshot.outcome && <PerfPanel read={readPerf} />}

      {/* PAUSE MENU EDITORIAL UNIFICADO (Configurações Completas | Lista de Golpes) */}
      {paused && !snapshot.outcome && (
        <div
          className="gm-settings-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('Jogo Pausado')}
        >
          <div className="gm-settings-sheet gm-pause-sheet">
            <div className="gm-settings-header">
              <div className="gm-settings-title-block">
                <h2 className="gm-settings-title">{t('JOGO PAUSADO')}</h2>
                <div className="gm-settings-hairline" aria-hidden="true" />
              </div>

              <div className="gm-pause-top-tabs" role="tablist" aria-label={t('Abas do Menu de Pause')}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pauseTab === 'settings'}
                  className={`gm-ed-gal-tab is-compact ${
                    pauseTab === 'settings' ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPauseTab('settings');
                  }}
                >
                  {t('CONFIGURAÇÕES')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pauseTab === 'movelist'}
                  className={`gm-ed-gal-tab is-compact ${
                    pauseTab === 'movelist' ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setPauseTab('movelist');
                  }}
                >
                  {t('LISTA DE GOLPES')}
                </button>
              </div>
            </div>

            {pauseTab === 'settings' ? (
              <SettingsPanels
                activeCategory={settingsCategory}
                onCategoryChange={setSettingsCategory}
                onSyncEngineFlags={(lowFx, shake) => {
                  engineRef.current?.setLowFxMode(lowFx);
                  engineRef.current?.setScreenShakeEnabled(shake);
                }}
                onLaunchCombatGuide={launchCombatGuide}
              />
            ) : (
              <div className="gm-settings-scroll gm-pause-movelist" aria-label={t('Lista de Golpes do Lutador')}>
                {(() => {
                  const activeIcons = getFighterActionIcons(activeFighterSpec.id);
                  const style = attackStyleOf(activeFighterSpec.id);
                  const activeSpIcons: [string, string, string] = [
                    activeIcons.special1,
                    activeIcons.special2,
                    activeIcons.special3,
                  ];
                  return (
                    <>
                      <div className="gm-movelist-head">
                        {activeFighterSpec.name} {t('· FUNDAMENTOS (')}{activeDevice.toUpperCase()})
                      </div>
                      <div className="gm-movelist-basics">
                        <div className="gm-movelist-row">
                          <img src={activeIcons.atk} alt="" aria-hidden="true" className="gm-movelist-icon" />
                          <kbd className="gm-movelist-key">{hints.attack}</kbd>
                          <span>
                            {style.name ? `${style.name}: ${style.text} ${style.hold}` : t('Combo 3× · Segure para Golpe Carregado (Super Armor)')}
                          </span>
                        </div>
                        <div className="gm-movelist-row">
                          <img src={COMMON_ACTION_ICONS.dash} alt="" aria-hidden="true" className="gm-movelist-icon" />
                          <kbd className="gm-movelist-key">{hints.dash}</kbd>
                          <span>{t('Dash Cancel & Esquiva Perfeita (+22 Energia)')}</span>
                        </div>
                        <div className="gm-movelist-row">
                          <img src={COMMON_ACTION_ICONS.def} alt="" aria-hidden="true" className="gm-movelist-icon" />
                          <kbd className="gm-movelist-key">{hints.block}</kbd>
                          <span>{t('Defesa · No impacto = Parry Ciano (+15 Guarda)')}</span>
                        </div>
                        <div className="gm-movelist-row">
                          <img src={COMMON_ACTION_ICONS.grab} alt="" aria-hidden="true" className="gm-movelist-icon" />
                          <kbd className="gm-movelist-key">{hints.throwKey}</kbd>
                          <span>{t('Agarrão (quebra defesa) · Pulo no ar = Air Tech')}</span>
                        </div>
                      </div>

                      <div className="gm-movelist-head">{t('ENERGIA: VOCÊ ESCOLHE')}</div>
                      <div className="gm-movelist-basics">
                        <div className="gm-movelist-row">
                          <kbd className="gm-movelist-key">{t('SEGURE')} {hints.sp1}</kbd>
                          <span>{t('Barra cheia: o especial bate 40% mais forte, quebra a defesa e gasta tudo')}</span>
                        </div>
                        <div className="gm-movelist-row">
                          <kbd className="gm-movelist-key">{hints.dash}</kbd>
                          <span>{t('Apanhando, com metade da barra: escapa do combo e empurra quem está perto')}</span>
                        </div>
                      </div>

                      <div className="gm-movelist-head">{t('NO AR')}</div>
                      <div className="gm-movelist-basics">
                        <div className="gm-movelist-row">
                          <kbd className="gm-movelist-key">{hints.jump} › {hints.attack}</kbd>
                          <span>{t('Levanta quem está na frente: ataque assim que pular')}</span>
                        </div>
                        <div className="gm-movelist-row">
                          <kbd className="gm-movelist-key">{hints.attack} › {hints.attack}</kbd>
                          <span>{t('No ar, continue atacando para segurar o inimigo no alto')}</span>
                        </div>
                        <div className="gm-movelist-row">
                          <kbd className="gm-movelist-key">
                            {activeDevice === 'keyboard' ? 'S' : t('BAIXO')} + {hints.attack}
                          </kbd>
                          <span>{t('Mergulho: cai e atinge todos em volta. Errou, fica aberto')}</span>
                        </div>
                      </div>

                      {snapshot.horde.blessings.length > 0 && (
                        <>
                          <div className="gm-movelist-head">{t('BÊNÇÃOS DESTA PARTIDA')}</div>
                          <div className="gm-movelist-basics">
                            {snapshot.horde.blessings.map((b) => (
                              <div key={b.title} className="gm-movelist-row">
                                <strong className="gm-movelist-blessing tabular-nums" style={{ color: b.accent }}>
                                  {b.title} {b.rank > 1 && b.rank}
                                </strong>
                                <span>{b.text}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      <div className="gm-movelist-head">{t('ESPECIAIS')}</div>
                      <div className="gm-movelist-specials">
                        {activeMoves.map((sp, i) => (
                          <div key={sp.id} className="gm-movelist-sp-row">
                            <div className="gm-movelist-sp-top">
                              <img
                                src={activeSpIcons[i]}
                                alt=""
                                aria-hidden="true"
                                className="gm-movelist-icon is-sp"
                                style={{ borderColor: sp.primaryColor }}
                              />
                              <kbd
                                className="gm-movelist-key"
                                style={{ borderColor: sp.primaryColor, color: sp.secondaryColor }}
                              >
                                {spHints[i]}
                              </kbd>
                              <strong className="gm-movelist-sp-name" style={{ color: sp.secondaryColor }}>
                                {sp.name}
                              </strong>
                              <span className="gm-movelist-sp-cd tabular-nums">
                                CD {sp.cooldown.toFixed(1)}s
                              </span>
                            </div>
                            <p className="gm-movelist-sp-desc">{sp.description}</p>
                            {sp.modules && sp.modules.length > 0 && (
                              <div className="gm-movelist-mods">
                                {sp.modules.map((mod, mIdx) => (
                                  <span key={mIdx} className="gm-movelist-mod">
                                    {formatSkillModuleTag(mod)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {activeFighterSpec.lore && (
                        <>
                          <div className="gm-movelist-head">{t('A LENDA')}</div>
                          <p className="gm-movelist-sp-desc">{activeFighterSpec.lore}</p>
                        </>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            <div className="gm-pause-footer">
              <button
                type="button"
                className={`gm-outcome-primary-cta is-compact ${
                  pauseFocusIdx === 0 ? 'is-focused' : ''
                }`}
                onClick={() => {
                  soundEngine.playUiConfirm();
                  togglePause();
                }}
              >
                {t('RETOMAR LUTA')}
              </button>
              <div className="gm-pause-footer-links">
                <button
                  type="button"
                  className={`gm-outcome-ghost-cta ${pauseFocusIdx === 1 ? 'is-focused' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    engineRef.current?.setPaused(false);
                    onExitToSelect();
                  }}
                >
                  {t('LUTADORES')}
                </button>
                <button
                  type="button"
                  className={`gm-outcome-ghost-cta ${pauseFocusIdx === 2 ? 'is-focused' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    engineRef.current?.setPaused(false);
                    onExitToTitle();
                  }}
                >
                  {t('TÍTULO')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER / VITÓRIA EDITORIAL */}
      {revealing && <RewardReveal rewards={rewards} onDone={() => setSeenRewards(rematchId)} />}

      {snapshot.outcome && !revealing && (
        <div className="gm-outcome-overlay" role="dialog" aria-modal="true" aria-label={snapshot.outcome.headline}>
          <div
            className={`gm-outcome-title ${snapshot.outcome.victory ? 'is-victory' : 'is-defeat'}`}
          >
            {snapshot.outcome.horde?.endless
              ? t`ONDA ${snapshot.outcome.horde.endless.wave}`
              : snapshot.outcome.victory
              ? snapshot.outcome.horde
                ? snapshot.outcome.horde.isFinal
                  ? t('HORDA CONCLUÍDA')
                  : t('FASE CONCLUÍDA')
                : t('VITÓRIA')
              : 'GAME OVER'}
          </div>

          <div className="gm-outcome-sub">
            {snapshot.outcome.horde && `${snapshot.outcome.horde.biomeLabel} — `}
            {snapshot.outcome.horde?.endless
              ? endlessText(snapshot.outcome.horde.endless)
              : snapshot.outcome.horde && !snapshot.outcome.victory
              ? snapshot.horde.isBossWave
                ? t('o desafiante venceu desta vez')
                : t`Onda ${snapshot.horde.waveIndex + 1}, faltavam ${snapshot.outcome.horde.enemiesLeft}`
              : snapshot.outcome.detail}
          </div>
          {snapshot.outcome.horde &&
            (snapshot.outcome.horde.news || snapshot.outcome.horde.level.newMove) && (
              <div className="gm-outcome-news">
                {[
                  snapshot.outcome.horde.level.newMove &&
                    t`GOLPE NOVO: ${snapshot.outcome.horde.level.newMove}`,
                  snapshot.outcome.horde.news,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}

          {snapshot.outcome.horde && !snapshot.outcome.horde.endless ? (
            <div className="gm-star-row">
              {snapshot.outcome.horde.goals.map((goal, i) => (
                <div
                  key={goal.label}
                  className={`gm-star-goal ${goal.owned ? 'is-owned' : ''} ${goal.isNew ? 'is-new' : ''}`}
                  style={{ animationDelay: `${0.35 + i * 0.35}s` }}
                >
                  <span className="gm-star-glyph" aria-hidden="true">
                    ★
                  </span>
                  <span className="gm-star-label">{goal.label}</span>
                  <span className="gm-star-progress tabular-nums">
                    {goal.isNew ? t('NOVA!') : goal.done || goal.owned ? t('Conquistada') : goal.progress}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="gm-outcome-rule" aria-hidden="true">
              <span />
              <div className="gm-outcome-gem" />
              <span />
            </div>
          )}

          {snapshot.outcome.horde && (
            <LevelRow {...snapshot.outcome.horde} level={{ ...snapshot.outcome.horde.level, skillPoints: evolvePoints }} />
          )}

          <div className="gm-outcome-metrics">
            {snapshot.outcome.horde ? (
              <div className="gm-outcome-metric">
                <span className="gm-outcome-metric-lbl">{t('TEMPO')}</span>
                <span className="gm-outcome-metric-val tabular-nums">
                  {formatClock(snapshot.outcome.horde.timeSec)}
                </span>
                <span
                  className={`gm-outcome-best ${snapshot.outcome.horde.newBestTime ? 'is-record' : ''}`}
                  hidden={Boolean(snapshot.outcome.horde.endless)}
                >
                  {snapshot.outcome.horde.newBestTime
                    ? t('NOVO RECORDE')
                    : snapshot.outcome.horde.record.bestTimeSec !== null
                      ? t`melhor ${formatClock(snapshot.outcome.horde.record.bestTimeSec)}`
                      : t('sem recorde')}
                </span>
              </div>
            ) : (
              <div className="gm-outcome-metric">
                <span className="gm-outcome-metric-lbl">RANK</span>
                <span className="gm-outcome-metric-val">{snapshot.outcome.rank}</span>
              </div>
            )}
            <div className="gm-outcome-metric">
              <span className="gm-outcome-metric-lbl">SCORE</span>
              <span className="gm-outcome-metric-val tabular-nums">{snapshot.outcome.score}</span>
              {snapshot.outcome.horde && (
                <span
                  className={`gm-outcome-best ${snapshot.outcome.horde.newBestScore ? 'is-record' : ''}`}
                >
                  {snapshot.outcome.horde.newBestScore
                    ? t('NOVO RECORDE')
                    : snapshot.outcome.horde.record.bestScore > 0
                      ? t`melhor ${snapshot.outcome.horde.record.bestScore}`
                      : t('sem recorde')}
                </span>
              )}
            </div>
            {snapshot.mode === 'horde' || snapshot.mode === 'boss_rush' ? (
              <div className="gm-outcome-metric">
                <span className="gm-outcome-metric-lbl">{t('ABATES')}</span>
                <span className="gm-outcome-metric-val tabular-nums">{snapshot.horde.kills}</span>
              </div>
            ) : snapshot.fight ? (
              <div className="gm-outcome-metric">
                <span className="gm-outcome-metric-lbl">ROUNDS</span>
                <span className="gm-outcome-metric-val tabular-nums">
                  {snapshot.fight.p1Wins}–{snapshot.fight.p2Wins}
                </span>
              </div>
            ) : null}
            {snapshot.outcome.horde && (
              <div className="gm-outcome-metric">
                <span className="gm-outcome-metric-lbl">{t('COMBO MÁX.')}</span>
                <span className="gm-outcome-metric-val tabular-nums">
                  {snapshot.outcome.horde.maxCombo}
                </span>
              </div>
            )}
          </div>

          <div className="gm-outcome-actions">
            {outcomeActions.map((action, i) => (
              <button
                key={action.label}
                type="button"
                className={`${i === 0 ? 'gm-outcome-primary-cta' : 'gm-outcome-ghost-cta'} ${
                  outcomeFocusIdx === i ? 'is-focused' : ''
                }`}
                onClick={action.run}
              >
                {action.label}
              </button>
            ))}
          </div>
          {perfPanel && engineRef.current && <PerfSummaryRow summary={engineRef.current.perfSummary()} />}
        </div>
      )}
      {evolving && <SkillEvolution charId={p1Id} onClose={() => setEvolving(false)} />}
    </>
  );
};
