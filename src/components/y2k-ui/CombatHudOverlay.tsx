import React, { useRef, useState } from 'react';
import type { CombatHudSnapshot } from '../../types/game';
import { FIGHTERS } from '../../balance/fighters';
import { PortholeViewport } from './PortholeViewport';
import { SkillOrbButton } from './SkillOrbButton';
import { CyberCyanPlate } from './CyberCyanPlate';
import { soundEngine } from '../../audio/soundEngine';

interface CombatHudOverlayProps {
  hud: CombatHudSnapshot;
  onMoveX: (x: number) => void;
  onAction: (action: 'jump' | 'dash' | 'basic' | 'skill1' | 'skill2' | 'skill3') => void;
  onExit: () => void;
}

const HP_SEGMENTS = 16;

const SegmentedAcrylicBar: React.FC<{
  value: number;
  max: number;
  variant: 'hp' | 'energy';
  reversed?: boolean;
}> = ({ value, max, variant, reversed = false }) => {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const lit = Math.ceil(ratio * HP_SEGMENTS);

  return (
    <svg viewBox="0 0 264 22" preserveAspectRatio="none" className="hud-seg-bar-svg" aria-hidden="true">
      <path
        d={
          reversed
            ? 'M 10 2 L 262 2 L 262 20 L 2 20 Z'
            : 'M 2 2 L 254 2 L 262 20 L 2 20 Z'
        }
        fill="#0D1017"
        stroke="#7D8794"
        strokeWidth="1.4"
      />
      {Array.from({ length: HP_SEGMENTS }).map((_, i) => {
        const idx = reversed ? HP_SEGMENTS - 1 - i : i;
        const isLit = idx < lit;
        const x = 6 + i * 15.6;
        const fill =
          variant === 'energy'
            ? isLit
              ? '#00EBD2'
              : 'rgba(0, 235, 210, 0.12)'
            : !isLit
              ? 'rgba(255, 110, 15, 0.11)'
              : ratio < 0.28
                ? '#FF2A3C'
                : idx > HP_SEGMENTS - 4
                  ? '#FFB84D'
                  : '#FF6E0F';
        return (
          <path
            key={i}
            d={`M ${x + 2} 5 L ${x + 13} 5 L ${x + 11} 17 L ${x} 17 Z`}
            fill={fill}
          />
        );
      })}
    </svg>
  );
};

/**
 * Full Y2K Chrome / Dorfic 3D Combat HUD & Multi-Touch Virtual Gamepad.
 */
export const CombatHudOverlay: React.FC<CombatHudOverlayProps> = ({
  hud,
  onMoveX,
  onAction,
  onExit,
}) => {
  const pDef = FIGHTERS[hud.player.fighterId];
  const [muted, setMuted] = useState(soundEngine.isMuted());

  // Multi-touch virtual analog joystick state
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clampedDist;
    const ny = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: nx, y: ny });
    onMoveX(Math.abs(nx) < 6 ? 0 : nx / maxR);
    if (ny < -maxR * 0.72) {
      onAction('jump');
    }
  };

  const resetStick = () => {
    activeTouchId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveX(0);
  };

  const mins = Math.floor(hud.matchTime / 60);
  const secs = Math.floor(hud.matchTime % 60);
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="combat-hud-layer">
      {/* TOP BAR: P1 Porthole + Segmented Acrylic HP/SP | Center LCD | Optional Rival Porthole */}
      <div className="hud-top-row">
        {/* Player 1 Y2K Hardware Status Module */}
        <div className="hud-fighter-module hud-p1">
          <PortholeViewport fighterId={hud.player.fighterId} size={82} compact />
          <div className="hud-bars-chassis">
            <svg viewBox="0 0 288 76" preserveAspectRatio="none" className="hud-bars-bg" aria-hidden="true">
              <path
                d="M 4 4 L 266 4 L 284 22 L 270 72 L 4 72 Z"
                fill="url(#y2k-chrome-v)"
                stroke="#EFF4F8"
                strokeWidth="1.2"
              />
              <path d="M 9 9 L 262 9 L 276 23 L 264 67 L 9 67 Z" fill="url(#y2k-graphite)" />
            </svg>
            <div className="hud-bars-inner">
              <div className="hud-name-row">
                <span className="hud-fighter-name">{hud.player.name}</span>
                <span className="hud-hp-num">
                  {hud.player.hp} / {hud.player.maxHp}
                </span>
              </div>
              <SegmentedAcrylicBar value={hud.player.hp} max={hud.player.maxHp} variant="hp" />
              <div className="hud-energy-row">
                <span className="hud-sp-tag">SP</span>
                <SegmentedAcrylicBar
                  value={hud.player.energy}
                  max={hud.player.maxEnergy}
                  variant="energy"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center Hardware LCD Module (Survival Wave/Kills OR Versus Match Timer) */}
        <div className="hud-center-deck">
          <svg viewBox="0 0 230 68" preserveAspectRatio="none" className="hud-center-svg" aria-hidden="true">
            <path
              d="M 16 2 L 214 2 L 228 18 L 212 64 L 18 64 L 2 18 Z"
              fill="url(#y2k-chrome-v)"
              stroke="#EFF4F8"
              strokeWidth="1.2"
              filter="url(#y2k-chassis-shadow)"
            />
            <path d="M 22 9 L 208 9 L 218 20 L 206 57 L 24 57 L 12 20 Z" fill="#0B1119" />
          </svg>
          <div className="hud-center-readout">
            {hud.mode === 'survival' ? (
              <>
                <div className="hud-lcd-cell">
                  <small>ONDA</small>
                  <strong>W-{String(hud.survival.wave).padStart(2, '0')}</strong>
                </div>
                <span className="hud-lcd-divider" />
                <div className="hud-lcd-cell">
                  <small>ABATES</small>
                  <strong>{String(hud.survival.kills).padStart(3, '0')}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="hud-lcd-cell">
                  <small>DUELO 1v1</small>
                  <strong>{formattedTime}</strong>
                </div>
              </>
            )}
          </div>

          <div className="hud-utility-row">
            <button
              type="button"
              className="hud-micro-btn"
              onClick={() => setMuted(soundEngine.toggleMute())}
              title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            >
              {muted ? 'SFX OFF' : 'SFX ON'}
            </button>
            <button
              type="button"
              className="hud-micro-btn"
              onClick={() => {
                soundEngine.playUiClick();
                onExit();
              }}
            >
              MENU
            </button>
          </div>
        </div>

        {/* Opponent Module (Versus 1v1) OR Combo Readout (Survival) */}
        {hud.mode === 'versus' && hud.opponent ? (
          <div className="hud-fighter-module hud-p2">
            <div className="hud-bars-chassis">
              <svg viewBox="0 0 288 76" preserveAspectRatio="none" className="hud-bars-bg" aria-hidden="true">
                <path
                  d="M 22 4 L 284 4 L 284 72 L 18 72 L 4 22 Z"
                  fill="url(#y2k-chrome-v)"
                  stroke="#EFF4F8"
                  strokeWidth="1.2"
                />
                <path d="M 26 9 L 279 9 L 279 67 L 24 67 L 12 23 Z" fill="url(#y2k-graphite)" />
              </svg>
              <div className="hud-bars-inner">
                <div className="hud-name-row">
                  <span className="hud-hp-num">
                    {hud.opponent.hp} / {hud.opponent.maxHp}
                  </span>
                  <span className="hud-fighter-name">{hud.opponent.name} · CPU</span>
                </div>
                <SegmentedAcrylicBar
                  value={hud.opponent.hp}
                  max={hud.opponent.maxHp}
                  variant="hp"
                  reversed
                />
                <div className="hud-energy-row">
                  <SegmentedAcrylicBar
                    value={hud.opponent.energy}
                    max={hud.opponent.maxEnergy}
                    variant="energy"
                    reversed
                  />
                  <span className="hud-sp-tag">SP</span>
                </div>
              </div>
            </div>
            <PortholeViewport fighterId={hud.opponent.fighterId} facing={-1} size={82} compact />
          </div>
        ) : (
          <div className="hud-survival-right">
            {hud.player.comboCount > 1 && (
              <CyberCyanPlate accent="amber" codeTag="COMBO">
                {hud.player.comboCount} HITS!
              </CyberCyanPlate>
            )}
          </div>
        )}
      </div>

      {/* Survival Wave Banner */}
      {hud.mode === 'survival' && hud.survival.waveBannerTimer > 0 && (
        <div className="hud-wave-banner">
          <CyberCyanPlate accent="cyan" codeTag={`HOSTIS: ${hud.survival.remainingInWave}`}>
            ONDA {hud.survival.wave} INICIADA
          </CyberCyanPlate>
        </div>
      )}

      {/* BOTTOM MULTI-TOUCH Y2K VIRTUAL CONTROLS */}
      <div className="hud-controls-row">
        {/* Left: Y2K Chrome Virtual Analog Stick + Jump/Dash micro buttons */}
        <div className="hud-left-controls">
          <div
            ref={stickBaseRef}
            className="y2k-joystick-base"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              activeTouchId.current = e.pointerId;
              updateStick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activeTouchId.current === e.pointerId) {
                e.preventDefault();
                updateStick(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (activeTouchId.current === e.pointerId) resetStick();
            }}
            onPointerCancel={resetStick}
          >
            <svg viewBox="0 0 140 140" className="y2k-joystick-svg" aria-hidden="true">
              <circle cx="70" cy="70" r="66" fill="url(#y2k-chrome-ring)" stroke="#EFF4F8" strokeWidth="1.5" />
              <circle cx="70" cy="70" r="54" fill="url(#y2k-graphite)" stroke="#0A0C12" strokeWidth="2" />
              <circle cx="70" cy="70" r="36" fill="none" stroke="rgba(0, 235, 210, 0.25)" strokeWidth="1.2" strokeDasharray="6 6" />
              <path d="M 70 22 L 75 30 L 65 30 Z M 22 70 L 30 65 L 30 75 Z M 118 70 L 110 65 L 110 75 Z" fill="#9BA6B4" opacity="0.6" />
            </svg>
            <div
              className="y2k-joystick-knob"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            >
              <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
                <circle cx="32" cy="32" r="29" fill="url(#y2k-chrome-diag)" stroke="#FFFFFF" strokeWidth="1.5" />
                <circle cx="32" cy="32" r="18" fill="url(#dorfic-ceramic)" />
                <circle cx="32" cy="32" r="10" fill="url(#dorfic-acrylic-orange)" />
              </svg>
            </div>
          </div>

          <div className="hud-mobility-pills">
            <button
              type="button"
              className="y2k-mini-orb-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('dash');
              }}
            >
              ESQUIVA
              <small>SHIFT</small>
            </button>
            <button
              type="button"
              className="y2k-mini-orb-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onAction('jump');
              }}
            >
              PULO
              <small>W / ↑</small>
            </button>
          </div>
        </div>

        {/* Right: Large Dorfic Orange Basic Attack Orb surrounded in an arc by 3 Special Orbs */}
        <div className="hud-right-action-cluster">
          <div className="hud-skill-arc hud-arc-1">
            <SkillOrbButton
              skill={pDef.skills[0]}
              size={60}
              cooldown={hud.player.skillCooldowns[0]}
              maxCooldown={hud.player.skillMaxCooldowns[0]}
              canAfford={hud.player.energy >= pDef.skills[0].energyCost}
              onTrigger={() => onAction('skill1')}
            />
          </div>
          <div className="hud-skill-arc hud-arc-2">
            <SkillOrbButton
              skill={pDef.skills[1]}
              size={60}
              cooldown={hud.player.skillCooldowns[1]}
              maxCooldown={hud.player.skillMaxCooldowns[1]}
              canAfford={hud.player.energy >= pDef.skills[1].energyCost}
              onTrigger={() => onAction('skill2')}
            />
          </div>
          <div className="hud-skill-arc hud-arc-3">
            <SkillOrbButton
              skill={pDef.skills[2]}
              size={64}
              cooldown={hud.player.skillCooldowns[2]}
              maxCooldown={hud.player.skillMaxCooldowns[2]}
              canAfford={hud.player.energy >= pDef.skills[2].energyCost}
              onTrigger={() => onAction('skill3')}
            />
          </div>

          {/* Primary Dorfic Tangerine-Orange Acrylic Basic Attack Orb */}
          <button
            type="button"
            className="hud-basic-dorfic-orb"
            onPointerDown={(e) => {
              e.preventDefault();
              onAction('basic');
            }}
            aria-label="Ataque Básico (J)"
          >
            <svg viewBox="0 0 130 130" className="dorfic-btn-svg" aria-hidden="true">
              <circle cx="65" cy="65" r="61" fill="url(#y2k-chrome-ring)" stroke="#FFFFFF" strokeWidth="1.6" filter="url(#y2k-chassis-shadow)" />
              <circle cx="65" cy="65" r="52" fill="url(#dorfic-ceramic)" />
              <circle cx="65" cy="65" r="44" fill="url(#dorfic-acrylic-orange)" filter="url(#dorfic-glow)" />
              <ellipse cx="55" cy="44" rx="22" ry="12" fill="url(#y2k-glass-glare)" />
            </svg>
            <span className="hud-basic-label">
              <strong>ATK</strong>
              <small>J</small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
