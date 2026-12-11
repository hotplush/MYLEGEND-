import React, { useState } from 'react';
import type { CombatSnapshot } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { soundEngine } from '../../audio/soundEngine';

interface ArcadeHudProps {
  snapshot: CombatSnapshot;
  onMoveP1: (dir: number) => void;
  onActionP1: (action: 'jump' | 'attack' | 'dash' | 'special1' | 'special2' | 'special3') => void;
  onExit: () => void;
}

/**
 * HUD Arcade 32-Bit Retrô:
 * - Topo: Barras de vida simétricas no Modo Fight (P1 vs CPU/P2) ou Fase/Onda/Abates no Modo Horda.
 * - Canto inferior esquerdo: D-Pad touch pixelado para tablet/mobile.
 * - Canto inferior direito: Botões pixelados com cooldown visual do DASH e dos 3 ESPECIAIS + ATK.
 */
export const ArcadeHud: React.FC<ArcadeHudProps> = ({
  snapshot,
  onMoveP1,
  onActionP1,
  onExit,
}) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const p1Spec = CHARACTERS_DB[snapshot.p1.characterId];
  const p1Ratio = Math.max(0, Math.min(100, (snapshot.p1.hp / Math.max(1, snapshot.p1.maxHp)) * 100));
  const p2Ratio = snapshot.p2
    ? Math.max(0, Math.min(100, (snapshot.p2.hp / Math.max(1, snapshot.p2.maxHp)) * 100))
    : 0;

  const mins = String(Math.floor(snapshot.matchSeconds / 60)).padStart(2, '0');
  const secs = String(Math.floor(snapshot.matchSeconds % 60)).padStart(2, '0');

  const dashPct = Math.min(100, (snapshot.p1.dashCd / Math.max(0.01, snapshot.p1.dashMaxCd)) * 100);

  return (
    <div className="hud-layer">
      {/* TOP BAR */}
      <div className="hud-top">
        {/* P1 Arcade HP Bar */}
        <div className="hud-hp-panel">
          <div className="hud-hp-header">
            <span style={{ color: p1Spec.primaryColor }}>P1 · {snapshot.p1.name}</span>
            <span>
              {snapshot.p1.hp}/{snapshot.p1.maxHp}
            </span>
          </div>
          <div className="hud-hp-bar">
            <div
              className={`hud-hp-fill ${p1Ratio < 28 ? 'low' : ''}`}
              style={{ width: `${p1Ratio}%` }}
            />
          </div>
          {snapshot.p1.comboCount > 1 && (
            <div
              className="font-arcade"
              style={{ fontSize: '8px', color: '#ffd166', marginTop: '3px' }}
            >
              {snapshot.p1.comboCount} HIT COMBO!
            </div>
          )}
        </div>

        {/* Center Arcade Counter (Stage/Wave OR Fight Timer) */}
        <div className="hud-center-box">
          {snapshot.mode === 'horde' ? (
            <>
              <div className="hud-center-title">
                F{snapshot.horde.stageIndex + 1} · ONDA {snapshot.horde.waveIndex + 1}/
                {snapshot.horde.totalWaves}
              </div>
              <div className="hud-center-num">KO:{String(snapshot.horde.kills).padStart(3, '0')}</div>
            </>
          ) : (
            <>
              <div className="hud-center-title">
                FIGHT 1x1 ({snapshot.opponentType === 'p2' ? 'LOCAL' : 'CPU'})
              </div>
              <div className="hud-center-num">
                {mins}:{secs}
              </div>
            </>
          )}
          <div className="hud-mini-actions">
            <button
              type="button"
              className="hud-tiny-btn"
              onClick={() => setMuted(soundEngine.toggleMute())}
            >
              {muted ? 'SFX:OFF' : 'SFX:ON'}
            </button>
            <button
              type="button"
              className="hud-tiny-btn"
              onClick={() => {
                soundEngine.playUiClick();
                onExit();
              }}
            >
              MENU
            </button>
          </div>
        </div>

        {/* P2 Symmetrical HP Bar (Fight) OR Remaining Enemies Counter (Horde) */}
        {snapshot.mode === 'fight' && snapshot.p2 ? (
          <div className="hud-hp-panel">
            <div className="hud-hp-header">
              <span>
                {snapshot.p2.hp}/{snapshot.p2.maxHp}
              </span>
              <span style={{ color: '#ff2a9d' }}>
                {snapshot.p2.name} · {snapshot.opponentType === 'p2' ? 'P2' : 'CPU'}
              </span>
            </div>
            <div className="hud-hp-bar">
              <div className="hud-hp-fill p2" style={{ width: `${p2Ratio}%` }} />
            </div>
            {snapshot.p2.comboCount > 1 && (
              <div
                className="font-arcade"
                style={{ fontSize: '8px', color: '#ff99d6', marginTop: '3px', textAlign: 'right' }}
              >
                {snapshot.p2.comboCount} HIT COMBO!
              </div>
            )}
          </div>
        ) : (
          <div className="hud-hp-panel" style={{ width: '28%', textAlign: 'right' }}>
            <div className="hud-hp-header" style={{ justifyContent: 'flex-end' }}>
              <span style={{ color: '#70fff0' }}>{snapshot.horde.stageName}</span>
            </div>
            <div className="font-arcade" style={{ fontSize: '8px', color: '#ffd166' }}>
              INIMIGOS: {snapshot.horde.remainingEnemies}
            </div>
          </div>
        )}
      </div>

      {/* Wave / Stage Announcement Banner */}
      {snapshot.mode === 'horde' && snapshot.horde.bannerTimer > 0 && (
        <div className="hud-banner">{snapshot.horde.bannerText}</div>
      )}

      {/* BOTTOM ARCADE CONTROLS (Multi-touch + Cooldown Visual Indicators) */}
      <div className="hud-bottom">
        {/* Left Pixel D-Pad */}
        <div className="touch-dpad">
          <button
            type="button"
            className="px-pad-btn"
            aria-label="Mover Esquerda"
            onPointerDown={(e) => {
              e.preventDefault();
              onMoveP1(-1);
            }}
            onPointerUp={() => onMoveP1(0)}
            onPointerLeave={() => onMoveP1(0)}
            onPointerCancel={() => onMoveP1(0)}
          >
            ◀
          </button>
          <button
            type="button"
            className="px-pad-btn"
            aria-label="Mover Direita"
            onPointerDown={(e) => {
              e.preventDefault();
              onMoveP1(1);
            }}
            onPointerUp={() => onMoveP1(0)}
            onPointerLeave={() => onMoveP1(0)}
            onPointerCancel={() => onMoveP1(0)}
          >
            ▶
          </button>
          <button
            type="button"
            className="px-pad-btn"
            aria-label="Pular"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('jump');
            }}
          >
            ▲
          </button>
        </div>

        {/* Right Arcade Skill Buttons (DASH + SP1 + SP2 + SP3 + ATK) */}
        <div className="hud-skill-deck">
          {/* DASH Button with Cooldown Overlay */}
          <button
            type="button"
            className="px-skill-btn is-dash"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('dash');
            }}
            title="Dash / Cancelamento (Shift)"
          >
            {dashPct > 0 && (
              <div className="px-skill-cd-mask" style={{ height: `${dashPct}%` }} />
            )}
            <span className="px-skill-label">DASH</span>
            <span className="px-skill-key">
              {snapshot.p1.dashCd > 0.08 ? snapshot.p1.dashCd.toFixed(1) : 'SHFT'}
            </span>
          </button>

          {/* 3 Special Move Pixel Buttons with Independent Cooldowns */}
          {p1Spec.specials.map((sp, i) => {
            const cd = snapshot.p1.specialCds[i];
            const maxCd = snapshot.p1.specialMaxCds[i];
            const pct = Math.min(100, (cd / Math.max(0.01, maxCd)) * 100);
            const actionName = i === 0 ? 'special1' : i === 1 ? 'special2' : 'special3';
            return (
              <button
                key={sp.id}
                type="button"
                className="px-skill-btn"
                style={{ borderColor: cd <= 0.05 ? sp.primaryColor : '#5e6880' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1(actionName);
                }}
                title={`${sp.name} (${sp.keyHint})`}
              >
                {pct > 0 && <div className="px-skill-cd-mask" style={{ height: `${pct}%` }} />}
                <span className="px-skill-label" style={{ color: sp.secondaryColor }}>
                  {sp.shortLabel}
                </span>
                <span className="px-skill-key">{cd > 0.08 ? cd.toFixed(1) : sp.keyHint}</span>
              </button>
            );
          })}

          {/* Primary Basic Attack Combo Button */}
          <button
            type="button"
            className="px-skill-btn is-atk"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('attack');
            }}
            title="Ataque Combo (J)"
          >
            <span className="px-skill-label">ATK</span>
            <span className="px-skill-key">J</span>
          </button>
        </div>
      </div>
    </div>
  );
};
