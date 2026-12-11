import React from 'react';

interface LcdEqualizerBarProps {
  label: string;
  value: number; // 0 to 100
  accentColor?: string;
}

const SEGMENTS = 14;

/**
 * 2000s Y2K Hardware Segmented Graphic Equalizer LCD Bar.
 * Recessed dark LCD trough with glowing amber/cyan/neon illuminated segments.
 */
export const LcdEqualizerBar: React.FC<LcdEqualizerBarProps> = ({
  label,
  value,
  accentColor = '#FF6E0F',
}) => {
  const litCount = Math.round((Math.max(0, Math.min(100, value)) / 100) * SEGMENTS);

  return (
    <div className="lcd-eq-row">
      <div className="lcd-eq-header">
        <span className="lcd-eq-label">{label}</span>
        <span className="lcd-eq-value" style={{ color: accentColor }}>
          {String(value).padStart(2, '0')}
        </span>
      </div>
      <svg viewBox="0 0 280 22" preserveAspectRatio="none" className="lcd-eq-svg" aria-hidden="true">
        {/* Recessed Metallic LCD Trough */}
        <path
          d="M 6 2 L 274 2 L 278 6 L 278 18 L 272 20 L 2 20 L 2 6 Z"
          fill="#0B0F17"
          stroke="#596370"
          strokeWidth="1.2"
        />
        <line x1="6" y1="3.5" x2="274" y2="3.5" stroke="#000000" strokeWidth="1.5" opacity="0.8" />
        {/* Equalizer Phosphor Segments */}
        {Array.from({ length: SEGMENTS }).map((_, i) => {
          const isLit = i < litCount;
          const isPeak = i === litCount - 1 && litCount > 0;
          const x = 8 + i * 19;
          const segFill = !isLit
            ? 'rgba(130, 155, 175, 0.14)'
            : isPeak
              ? '#00FFE5'
              : i > SEGMENTS - 4
                ? '#FFB84D'
                : accentColor;
          return (
            <g key={i}>
              <path
                d={`M ${x + 2} 6 L ${x + 15} 6 L ${x + 13} 16 L ${x} 16 Z`}
                fill={segFill}
                opacity={isLit ? 0.96 : 1}
              />
              {isLit && (
                <line
                  x1={x + 3}
                  y1={8}
                  x2={x + 13}
                  y2={8}
                  stroke="#FFFFFF"
                  strokeWidth="1.1"
                  opacity="0.55"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
