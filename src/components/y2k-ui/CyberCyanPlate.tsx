import React, { useId } from 'react';

interface CyberCyanPlateProps {
  children: React.ReactNode;
  codeTag?: string;
  className?: string;
  accent?: 'cyan' | 'amber' | 'pink';
}

/**
 * Die-cut translucent Cyber-Cyan acrylic overlay plate (rgba(0, 235, 210, 0.28))
 * featuring technical SVG micro-grid, telemetry ruler notches, and class stamps.
 */
export const CyberCyanPlate: React.FC<CyberCyanPlateProps> = ({
  children,
  codeTag,
  className = '',
  accent = 'cyan',
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `cyber-plate-cut-${uid}`;

  const strokeColor =
    accent === 'amber'
      ? 'rgba(255, 166, 77, 0.85)'
      : accent === 'pink'
        ? 'rgba(255, 88, 186, 0.85)'
        : 'rgba(0, 235, 210, 0.85)';

  return (
    <div className={`cyber-cyan-plate ${className}`}>
      <svg
        viewBox="0 0 320 44"
        preserveAspectRatio="none"
        className="cyber-plate-svg"
        aria-hidden="true"
      >
        <clipPath id={clipId}>
          <path d="M 14 2 L 306 2 L 318 14 L 318 32 L 298 42 L 2 42 L 2 14 Z" />
        </clipPath>
        <path
          d="M 14 2 L 306 2 L 318 14 L 318 32 L 298 42 L 2 42 L 2 14 Z"
          fill="url(#cyber-cyan-fill)"
        />
        <rect
          x="0"
          y="0"
          width="320"
          height="44"
          fill="url(#cyber-micro-grid)"
          clipPath={`url(#${clipId})`}
        />
        {/* Specular upper edge glint */}
        <path
          d="M 16 4 L 304 4"
          stroke="#C4FFF8"
          strokeWidth="1.2"
          opacity="0.7"
        />
        <path
          d="M 14 2 L 306 2 L 318 14 L 318 32 L 298 42 L 2 42 L 2 14 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.5"
        />
        {/* Telemetry notch ticks */}
        <path
          d="M 18 38 L 46 38 M 52 38 L 58 38 M 256 38 L 290 38"
          stroke="#9EFFF4"
          strokeWidth="1.4"
          opacity="0.75"
        />
      </svg>
      <div className="cyber-plate-content">
        <span className="cyber-plate-text">{children}</span>
        {codeTag && <span className="cyber-plate-code">{codeTag}</span>}
      </div>
    </div>
  );
};
