import React from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { PixelPortrait } from './PixelPortrait';
import { GothicGem, GothicPixelIcon } from './GothicChrome';

interface PixelHealthBarProps {
  hp: number;
  trailHp: number;
  maxHp: number;
  label: string;
  characterId?: CharacterId;
  palette?: PaletteId;
  reversed?: boolean;
}

interface PixelEnergyBarProps {
  energy: number;
  maxEnergy: number;
  overdriveReady?: boolean;
  reversed?: boolean;
}

const SEGMENTS = 10;

/**
 * HUD Gothic-Futuristic 32-Bit inspirado diretamente em `PLAYER HUD & STATUS`
 * (MASTER_VISUAL_IDENTITY): moldura de retrato bronze-ouro com gema ametista,
 * barra de HP carmesim/magenta com trilha de dano e barra de energia ciano-elétrico.
 */
export const PixelHealthBar: React.FC<PixelHealthBarProps> = ({
  hp,
  trailHp,
  maxHp,
  label,
  characterId,
  palette = 'original',
  reversed = false,
}) => {
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const trailRatio = Math.max(ratio, Math.min(1, trailHp / Math.max(1, maxHp)));
  const litSegs = Math.ceil(ratio * SEGMENTS);
  const trailSegs = Math.ceil(trailRatio * SEGMENTS);
  const isFull = hp >= maxHp && maxHp > 0;
  const isCritical = hp > 0 && ratio <= 0.28;

  return (
    <div className={`goth-hud-unit ${reversed ? 'is-rev' : ''}`}>
      {characterId && (
        <div className={`goth-hud-avatar ${isCritical ? 'is-critical' : ''}`} aria-hidden="true">
          <div className="goth-avatar-gem">
            <GothicGem color={reversed ? 'cyan' : 'amethyst'} size={10} />
          </div>
          <PixelPortrait
            characterId={characterId}
            palette={palette}
            facing={reversed ? -1 : 1}
            width={34}
            height={34}
            scale={0.42}
            showFloor={false}
          />
        </div>
      )}

      <div className={`px-meter-wrap ${reversed ? 'is-rev' : ''}`}>
        <div className="px-meter-head">
          <span className="px-meter-name">{label}</span>
          <span className="px-meter-num tabular-nums">
            {hp}/{maxHp}
          </span>
        </div>
        <div className="px-meter-row">
          <div className="goth-meter-icon-slot is-hp">
            <GothicPixelIcon kind="heart" size={14} />
          </div>

          <div className={`px-seg-track health-track ${isCritical ? 'is-critical' : ''}`}>
            {Array.from({ length: SEGMENTS }).map((_, i) => {
              const idx = reversed ? SEGMENTS - 1 - i : i;
              const isLit = idx < litSegs;
              const isTrail = !isLit && idx < trailSegs;
              return (
                <div
                  key={i}
                  className={`px-seg-cell ${
                    isLit ? 'hp-lit' : isTrail ? 'hp-depleting' : 'hp-empty'
                  }`}
                />
              );
            })}
            {isFull && <span className="px-full-spark hp-spark" aria-hidden="true" />}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Barra ENERGY / MP 32-Bit Gothic-Futuristic (Ciano Elétrico + Cristal Raio + OVERDRIVE MAX!)
 */
export const PixelEnergyBar: React.FC<PixelEnergyBarProps> = ({
  energy,
  maxEnergy,
  overdriveReady = false,
  reversed = false,
}) => {
  const ratio = Math.max(0, Math.min(1, energy / Math.max(1, maxEnergy)));
  const litSegs = Math.floor(ratio * SEGMENTS);

  return (
    <div className={`px-meter-row energy-row ${reversed ? 'is-rev' : ''}`}>
      <div className="goth-meter-icon-slot is-en">
        <GothicPixelIcon kind="bolt" size={13} />
      </div>

      <div className={`px-seg-track energy-track ${overdriveReady ? 'is-overdrive' : ''}`}>
        {Array.from({ length: SEGMENTS }).map((_, i) => {
          const idx = reversed ? SEGMENTS - 1 - i : i;
          const isLit = idx < litSegs;
          return (
            <div
              key={i}
              className={`px-seg-cell ${isLit ? 'en-lit' : 'en-empty'}`}
            />
          );
        })}
        {overdriveReady && (
          <svg
            viewBox="0 0 40 12"
            className="px-overdrive-bolt"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path d="M2 8h4V5h4V3h6v3h4v2h6V5h6V3h5" fill="none" stroke="#54FFE8" strokeWidth="2" />
            <path d="M4 7h4V4h4V2h6v3h4v2h6V4h6V2h3" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
          </svg>
        )}
      </div>

      {overdriveReady && <span className="px-overdrive-tag font-arcade">MAX!</span>}
    </div>
  );
};
