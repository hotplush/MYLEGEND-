import React, { useEffect, useRef, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  CombatSnapshot,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  PaletteId,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { PixelCombatEngine } from '../engine/combatEngine';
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
  onCycleTrainingFighter?: () => void;
  onExitToSelect: () => void;
  onExitToTitle: () => void;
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
      mode === 'fight' || mode === 'training'
        ? {
            characterId: p2Id,
            name: mode === 'training' ? 'BONECO DE TESTES' : CHARACTERS_DB[p2Id].name,
            hp: mode === 'training' ? 9999 : 1000,
            trailHp: mode === 'training' ? 9999 : 1000,
            maxHp: mode === 'training' ? 9999 : 1000,
            energy: 20,
            maxEnergy: 100,
            comboCount: 0,
          }
        : undefined,
    horde: {
      stageIndex: 0,
      stageName: 'FASE 1: CIDADELA CREPUSCULAR',
      totalStages: 3,
      waveIndex: 0,
      totalWaves: 3,
      kills: 0,
      remainingEnemies: 3,
      bannerText: 'FASE 1 · ONDA 1/3',
      bannerTimer: 2,
      pendingUpgrade: false,
      upgradeChoices: [],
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
  onCycleTrainingFighter,
  onExitToSelect,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelCombatEngine | null>(null);
  const [rematchId, setRematchId] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bgmOn, setBgmOn] = useState(() => soundEngine.isBgmEnabled());
  const [sfxMuted, setSfxMuted] = useState(() => soundEngine.isMuted());
  const [hapticsOn, setHapticsOn] = useState(() => soundEngine.isHapticsEnabled());
  const [shakeOn, setShakeOn] = useState(true);
  const [lowFxOn, setLowFxOn] = useState(false);

  const [snapshot, setSnapshot] = useState<CombatSnapshot>(() =>
    makeInitialSnapshot(mode, opponentType, difficulty, p1Id, p2Id)
  );

  const togglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
      return next;
    });
  };

  useEffect(() => {
    setPaused(false);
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
      onSnapshot: setSnapshot,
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
        e.preventDefault();
        soundEngine.playUiClick();
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          return next;
        });
        return;
      }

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
      if (e.code === 'KeyK') engine.triggerAction('p1', 'special1');
      if (e.code === 'KeyL') engine.triggerAction('p1', 'special2');
      if (e.code === 'KeyU') engine.triggerAction('p1', 'special3');

      if (localP2) {
        if (e.code === 'ArrowUp') engine.triggerAction('p2', 'jump');
        if (e.code === 'ArrowDown') engine.setBlockHold('p2', true);
        if (e.code === 'KeyM' || e.code === 'Numpad0' || e.code === 'ShiftRight') {
          engine.triggerAction('p2', 'dash');
        }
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
  }, [mode, opponentType, difficulty, fightTheme, p1Id, p2Id, p1Palette, p2Palette, rematchId]);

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
        isPaused={paused}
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

      {/* PAUSE MENU ESCULPIDO (Resume padrão + Áudio + Háptico + Acessibilidade + Bateria) */}
      {paused && !snapshot.outcome && (
        <div className="outcome-backdrop">
          <div className="goth-modal-wrap">
            <GothicBannerCrest title="JOGO PAUSADO" size="header" />
            <GothicPanel className="goth-modal pause-modal" cornerSize={26}>
              <GothicHexButton
                variant="gold"
                size="lg"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  togglePause();
                }}
              >
                ▶ RETOMAR LUTA
              </GothicHexButton>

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

              <GothicDivider />

              <div className="goth-modal-actions">
                <GothicHexButton
                  variant="obsidian"
                  size="sm"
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
                  onClick={() => {
                    soundEngine.playUiConfirm();
                    setRematchId((n) => n + 1);
                  }}
                >
                  REVANCHE
                </GothicHexButton>
                <GothicHexButton
                  variant="amethyst"
                  size="md"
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
