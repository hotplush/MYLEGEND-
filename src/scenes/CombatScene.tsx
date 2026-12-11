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
      mode === 'fight'
        ? {
            characterId: p2Id,
            name: CHARACTERS_DB[p2Id].name,
            hp: 1000,
            trailHp: 1000,
            maxHp: 1000,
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
  onExitToSelect,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelCombatEngine | null>(null);
  const [rematchId, setRematchId] = useState(0);
  const [snapshot, setSnapshot] = useState<CombatSnapshot>(() =>
    makeInitialSnapshot(mode, opponentType, difficulty, p1Id, p2Id)
  );

  useEffect(() => {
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
      held.add(e.code);
      syncAxes();

      if (e.code === 'KeyW' || (!localP2 && e.code === 'ArrowUp')) {
        engine.triggerAction('p1', 'jump');
      }
      if (e.code === 'ShiftLeft' || e.code === 'Space') {
        e.preventDefault();
        engine.triggerAction('p1', 'dash');
      }
      if (e.code === 'KeyJ') engine.triggerAction('p1', 'attack');
      if (e.code === 'KeyK') engine.triggerAction('p1', 'special1');
      if (e.code === 'KeyL') engine.triggerAction('p1', 'special2');
      if (e.code === 'KeyU') engine.triggerAction('p1', 'special3');

      if (localP2) {
        if (e.code === 'ArrowUp') engine.triggerAction('p2', 'jump');
        if (e.code === 'KeyM' || e.code === 'Numpad0' || e.code === 'ShiftRight') {
          engine.triggerAction('p2', 'dash');
        }
        if (e.code === 'KeyI' || e.code === 'Numpad1') engine.triggerAction('p2', 'attack');
        if (e.code === 'KeyO' || e.code === 'Numpad2') engine.triggerAction('p2', 'special1');
        if (e.code === 'KeyP' || e.code === 'Numpad3') engine.triggerAction('p2', 'special2');
        if (e.code === 'Enter' || e.code === 'Numpad4') engine.triggerAction('p2', 'special3');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.code);
      syncAxes();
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
        onMoveP1={(dir) => engineRef.current?.setMoveX('p1', dir)}
        onActionP1={(act) => engineRef.current?.triggerAction('p1', act)}
        onChooseUpgrade={(id) => engineRef.current?.applyHordeUpgrade(id)}
        onExit={onExitToSelect}
      />

      {snapshot.outcome && (
        <div className="outcome-backdrop">
          <div className="arcane-panel">
            <h2
              className="font-arcade"
              style={{
                fontSize: 'clamp(15px, 2.8vw, 22px)',
                color: snapshot.outcome.victory ? '#ffd166' : '#ff3b66',
                textShadow: '3px 3px 0px #000',
              }}
            >
              {snapshot.outcome.headline}
            </h2>
            <p className="font-pixel" style={{ fontSize: '14px', color: '#efe6ff', marginTop: '6px' }}>
              {snapshot.outcome.detail}
            </p>
            <div
              className="font-arcade"
              style={{ fontSize: '10px', color: '#70fff0', marginTop: '8px' }}
            >
              RANK: {snapshot.outcome.rank} · SCORE: {snapshot.outcome.score}
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="arcane-bar-btn is-primary"
                style={{ width: 'auto', padding: '7px 14px' }}
                onClick={() => {
                  soundEngine.playUiConfirm();
                  setRematchId((n) => n + 1);
                }}
              >
                REVANCHE
              </button>
              <button
                type="button"
                className="arcane-bar-btn"
                style={{ width: 'auto', padding: '7px 14px' }}
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitToSelect();
                }}
              >
                LUTADORES
              </button>
              <button
                type="button"
                className="arcane-bar-btn"
                style={{ width: 'auto', padding: '7px 14px' }}
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitToTitle();
                }}
              >
                TÍTULO
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
