import React, { useEffect, useRef, useState } from 'react';
import type {
  CharacterId,
  CombatSnapshot,
  FightOpponentType,
  GameMode,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { PixelCombatEngine } from '../engine/combatEngine';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { ArcadeHud } from '../components/pixel-ui/ArcadeHud';
import { soundEngine } from '../audio/soundEngine';

interface CombatSceneProps {
  mode: GameMode;
  opponentType: FightOpponentType;
  p1Id: CharacterId;
  p2Id: CharacterId;
  onExitToSelect: () => void;
  onExitToTitle: () => void;
}

function makeInitialSnapshot(
  mode: GameMode,
  opponentType: FightOpponentType,
  p1Id: CharacterId,
  p2Id: CharacterId
): CombatSnapshot {
  const s1 = CHARACTERS_DB[p1Id];
  return {
    mode,
    opponentType,
    p1: {
      characterId: p1Id,
      name: s1.name,
      hp: 1000,
      maxHp: 1000,
      dashCd: 0,
      dashMaxCd: s1.dashCooldown,
      specialCds: [0, 0, 0],
      specialMaxCds: [
        s1.specials[0].cooldown,
        s1.specials[1].cooldown,
        s1.specials[2].cooldown,
      ],
      comboCount: 0,
    },
    p2:
      mode === 'fight'
        ? {
            characterId: p2Id,
            name: CHARACTERS_DB[p2Id].name,
            hp: 1000,
            maxHp: 1000,
            comboCount: 0,
          }
        : undefined,
    horde: {
      stageIndex: 0,
      stageName: 'FASE 1',
      totalStages: 3,
      waveIndex: 0,
      totalWaves: 3,
      kills: 0,
      remainingEnemies: 3,
      bannerText: 'FASE 1 · ONDA 1/3',
      bannerTimer: 2,
    },
    matchSeconds: 0,
    outcome: null,
  };
}

export const CombatScene: React.FC<CombatSceneProps> = ({
  mode,
  opponentType,
  p1Id,
  p2Id,
  onExitToSelect,
  onExitToTitle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PixelCombatEngine | null>(null);
  const [rematchId, setRematchId] = useState(0);
  const [snapshot, setSnapshot] = useState<CombatSnapshot>(() =>
    makeInitialSnapshot(mode, opponentType, p1Id, p2Id)
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new PixelCombatEngine(canvas, {
      mode,
      opponentType,
      p1Id,
      p2Id,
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

      // Controles Jogador 1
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

      // Controles Jogador 2 Local (Modo Fight P1 vs P2)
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
  }, [mode, opponentType, p1Id, p2Id, rematchId]);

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
        onExit={onExitToSelect}
      />

      {snapshot.outcome && (
        <div className="outcome-backdrop">
          <div className="px-box outcome-box">
            <h2
              className="font-arcade"
              style={{
                fontSize: 'clamp(16px, 3vw, 24px)',
                color: snapshot.outcome.victory ? '#ffd166' : '#ff2a55',
                textShadow: '3px 3px 0px #000',
              }}
            >
              {snapshot.outcome.headline}
            </h2>
            <p className="font-pixel" style={{ fontSize: '15px', color: '#e6edf8', marginTop: '8px' }}>
              {snapshot.outcome.detail}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="px-btn px-btn-primary"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  setRematchId((n) => n + 1);
                }}
              >
                REVANCHE
              </button>
              <button
                type="button"
                className="px-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  onExitToSelect();
                }}
              >
                LUTADORES
              </button>
              <button
                type="button"
                className="px-btn"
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
