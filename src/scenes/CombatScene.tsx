import React, { useEffect, useRef, useState } from 'react';
import type { CombatHudSnapshot, FighterId, GameMode } from '../types/game';
import { CombatEngine } from '../engine/combatEngine';
import { FIGHTERS } from '../balance/fighters';
import {
  CombatHudOverlay,
  CyberCyanPlate,
  DorficButton,
  MetallicChassis,
} from '../components/y2k-ui';

interface CombatSceneProps {
  mode: GameMode;
  playerFighter: FighterId;
  opponentFighter: FighterId;
  onExitToSelect: () => void;
  onExitToIntro: () => void;
}

function createInitialHud(
  mode: GameMode,
  playerFighter: FighterId,
  opponentFighter: FighterId
): CombatHudSnapshot {
  const pDef = FIGHTERS[playerFighter];
  return {
    mode,
    player: {
      fighterId: playerFighter,
      name: pDef.name,
      hp: 1000,
      maxHp: 1000,
      energy: 40,
      maxEnergy: 100,
      skillCooldowns: [0, 0, 0],
      skillMaxCooldowns: [
        pDef.skills[0].cooldown,
        pDef.skills[1].cooldown,
        pDef.skills[2].cooldown,
      ],
      comboCount: 0,
    },
    opponent:
      mode === 'versus'
        ? {
            fighterId: opponentFighter,
            name: FIGHTERS[opponentFighter].name,
            hp: 1000,
            maxHp: 1000,
            energy: 25,
            maxEnergy: 100,
          }
        : undefined,
    survival: {
      wave: 1,
      kills: 0,
      waveBannerTimer: 2.2,
      remainingInWave: 3,
    },
    matchTime: 0,
    result: null,
  };
}

/**
 * CENA 3: COMBATE ATIVO (60 FPS + Keyboard WASD/Arrows/J/K/L/U + Multi-Touch Virtual Controls)
 */
export const CombatScene: React.FC<CombatSceneProps> = ({
  mode,
  playerFighter,
  opponentFighter,
  onExitToSelect,
  onExitToIntro,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CombatEngine | null>(null);
  const [rematchSeed, setRematchSeed] = useState(0);
  const [hud, setHud] = useState<CombatHudSnapshot>(() =>
    createInitialHud(mode, playerFighter, opponentFighter)
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CombatEngine(canvas, {
      mode,
      playerFighter,
      opponentFighter,
      onHudUpdate: setHud,
    });
    engineRef.current = engine;
    engine.start();

    // Full Keyboard support: WASD / Arrows + J, K, L, U + Shift/Space Dash
    const heldKeys = new Set<string>();
    const syncHorizontal = () => {
      const left = heldKeys.has('KeyA') || heldKeys.has('ArrowLeft');
      const right = heldKeys.has('KeyD') || heldKeys.has('ArrowRight');
      engine.setMoveX((right ? 1 : 0) - (left ? 1 : 0));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      heldKeys.add(e.code);
      syncHorizontal();

      if (e.code === 'KeyW' || e.code === 'ArrowUp') engine.triggerAction('jump');
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
        e.preventDefault();
        engine.triggerAction('dash');
      }
      if (e.code === 'KeyJ') engine.triggerAction('basic');
      if (e.code === 'KeyK') engine.triggerAction('skill1');
      if (e.code === 'KeyL') engine.triggerAction('skill2');
      if (e.code === 'KeyU') engine.triggerAction('skill3');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
      syncHorizontal();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.stop();
      engineRef.current = null;
    };
  }, [mode, playerFighter, opponentFighter, rematchSeed]);

  return (
    <section className="scene-root combat-scene">
      <canvas ref={canvasRef} className="combat-main-canvas" />

      <CombatHudOverlay
        hud={hud}
        onMoveX={(x) => engineRef.current?.setMoveX(x)}
        onAction={(act) => engineRef.current?.triggerAction(act)}
        onExit={onExitToSelect}
      />

      {/* Keyboard Controls Telemetry Hint */}
      <div className="combat-keybind-strip" aria-hidden="true">
        <span>MOVER: A/D ou ◀▶</span>
        <span>PULO: W/↑</span>
        <span>ESQUIVA: SHIFT</span>
        <span>ATK: J</span>
        <span>ESPECIAIS: K · L · U</span>
      </div>

      {/* Match Result Y2K Hardware Overlay */}
      {hud.result && (
        <div className="combat-result-backdrop">
          <MetallicChassis
            variant="console"
            accent={hud.result.victory ? 'orange' : 'pink'}
            className="combat-result-chassis"
          >
            <CyberCyanPlate
              accent={hud.result.victory ? 'cyan' : 'pink'}
              codeTag={hud.result.mode === 'versus' ? 'DUELO 1v1' : `WAVE ${hud.result.waveReached}`}
            >
              {hud.result.victory ? 'COMBATE CONCLUÍDO // VITÓRIA' : 'SINAL INTERROMPIDO // DERROTA'}
            </CyberCyanPlate>

            <h2 className="result-headline">
              {hud.result.victory ? 'VITÓRIA!' : 'NOCAUTE'}
            </h2>
            <p className="result-summary">
              {hud.result.mode === 'versus'
                ? `VENCEDOR: ${hud.result.winnerName} · TEMPO: ${hud.result.durationSeconds}s`
                : `ONDA ALCANÇADA: ${hud.result.waveReached} · ABATES TOTAIS: ${hud.result.kills}`}
            </p>

            <div className="result-actions">
              <DorficButton
                shape="capsule"
                size="sm"
                tone="orange"
                label="REVANCHE"
                sublabel="JOGAR NOVAMENTE"
                active
                onClick={() => setRematchSeed((s) => s + 1)}
              />
              <DorficButton
                shape="capsule"
                size="sm"
                tone="cyan"
                label="LUTADORES"
                sublabel="TROCAR PERSONAGEM"
                onClick={onExitToSelect}
              />
              <DorficButton
                shape="capsule"
                size="sm"
                tone="pink"
                label="INÍCIO"
                sublabel="MENU PRINCIPAL"
                onClick={onExitToIntro}
              />
            </div>
          </MetallicChassis>
        </div>
      )}
    </section>
  );
};
