import React from 'react';

interface PixelHealthBarProps {
  hp: number;
  trailHp: number;
  maxHp: number;
  label: string;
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
 * Barra HEALTH Pixel-Art 32-Bit inspirada diretamente na referência (030eb2c4):
 * - Ícone Coração Rubi pixelado (`shapeRendering="crispEdges"`)
 * - 10 segmentos luminosos carmesim/rosa com brilho interno
 * - Estado DEPLETING (trilha vermelha escura atrasada) e FULL (faíscas sutis)
 */
export const PixelHealthBar: React.FC<PixelHealthBarProps> = ({
  hp,
  trailHp,
  maxHp,
  label,
  reversed = false,
}) => {
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const trailRatio = Math.max(ratio, Math.min(1, trailHp / Math.max(1, maxHp)));
  const litSegs = Math.ceil(ratio * SEGMENTS);
  const trailSegs = Math.ceil(trailRatio * SEGMENTS);
  const isFull = hp >= maxHp && maxHp > 0;

  return (
    <div className={`px-meter-wrap ${reversed ? 'is-rev' : ''}`}>
      <div className="px-meter-head">
        <span className="px-meter-name">{label}</span>
        <span className="px-meter-num">
          {hp}/{maxHp}
        </span>
      </div>
      <div className="px-meter-row">
        {/* Ícone Coração Rubi Pixel-Art */}
        <svg
          viewBox="0 0 18 16"
          className="px-meter-icon"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <path
            d="M3 1h4v1h1v1h2V2h1V1h4v1h1v1h1v5h-1v2h-1v1h-1v1h-1v1h-1v1h-1v1H7v-1H6v-1H5v-1H4v-1H3v-1H2V8H1V3h1V2h1V1z"
            fill="#160612"
          />
          <path
            d="M3 2h4v1h1v1h2V3h1V2h4v1h1v5h-1v2h-1v1h-1v1h-1v1h-1v1H8v-1H7v-1H6v-1H5v-1H4v-1H3V8H2V3h1V2z"
            fill="#D41948"
          />
          <path
            d="M4 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-1v1h-2v1H7v-1H5v-1H4V8H3V4h1V3z"
            fill="#FF3B66"
          />
          <rect x="4" y="4" width="2" height="2" fill="#FFB3C6" />
          <rect x="5" y="4" width="1" height="1" fill="#FFFFFF" />
        </svg>

        {/* Trilha Segmentada de 10 blocos */}
        <div className="px-seg-track health-track">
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
  );
};

/**
 * Barra ENERGY Pixel-Art 32-Bit inspirada na referência (030eb2c4):
 * - Ícone Orbe Solar Dourado/Laranja pixelado
 * - 10 segmentos âmbar/ouro com brilho interno
 * - Faísca elétrica branca/dourada quando FULL (OVERDRIVE PRONTO!)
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
      {/* Ícone Orbe Solar Dourado Pixel-Art */}
      <svg
        viewBox="0 0 16 16"
        className="px-meter-icon sm"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path
          d="M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2V1z"
          fill="#1B0A08"
        />
        <path
          d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2V2z"
          fill="#CC4B00"
        />
        <path
          d="M5 3h6v1h1v1h1v5h-1v2h-2v1H6v-1H4v-1H3V6h1V4h1V3z"
          fill="#FF9E14"
        />
        <rect x="6" y="4" width="5" height="5" fill="#FFE866" />
        <rect x="8" y="4" width="3" height="3" fill="#FFFFFF" />
      </svg>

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
            <path d="M2 8h4V5h4V3h6v3h4v2h6V5h6V3h5" fill="none" stroke="#FFBE00" strokeWidth="2" />
            <path d="M4 7h4V4h4V2h6v3h4v2h6V4h6V2h3" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
          </svg>
        )}
      </div>

      {overdriveReady && <span className="px-overdrive-tag font-arcade">MAX!</span>}
    </div>
  );
};
