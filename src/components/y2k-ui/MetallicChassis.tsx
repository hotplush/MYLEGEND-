import React from 'react';
import { HardwareScrew } from './Y2kSvgDefs';

interface MetallicChassisProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'orange' | 'pink' | 'cyan';
  variant?: 'console' | 'telemetry' | 'compact';
  style?: React.CSSProperties;
}

/**
 * Asymmetric Y2K Metallic Console Chassis (2000s Audio Deck / Portable Hardware aesthetic).
 * Replaces flat rectangles with sculpted organic chrome frames, graphite sub-plates,
 * machined hinges, engraved grooves, ceramic white Dorfic edge inlays, and riveted screws.
 */
export const MetallicChassis: React.FC<MetallicChassisProps> = ({
  children,
  className = '',
  accent = 'orange',
  variant = 'telemetry',
  style,
}) => {
  const accentStroke =
    accent === 'pink'
      ? 'rgba(255, 42, 157, 0.72)'
      : accent === 'cyan'
        ? 'rgba(0, 235, 210, 0.72)'
        : 'rgba(255, 110, 15, 0.78)';

  const outerPath =
    variant === 'console'
      ? 'M 38 6 L 448 6 C 472 6 488 18 494 38 L 494 268 C 494 288 476 296 452 296 L 78 296 C 52 296 36 286 24 270 L 8 248 L 8 42 C 8 20 18 6 38 6 Z'
      : variant === 'compact'
        ? 'M 24 4 L 474 4 C 490 4 496 14 496 30 L 496 118 C 496 134 484 146 464 146 L 42 146 C 22 146 6 134 6 114 L 6 24 C 6 12 12 4 24 4 Z'
        : 'M 28 6 L 442 6 C 468 6 492 22 492 52 L 492 316 C 492 342 478 354 452 354 L 68 354 C 42 354 24 342 14 322 L 6 296 L 6 44 C 6 18 14 6 28 6 Z';

  const innerPath =
    variant === 'console'
      ? 'M 44 18 L 442 18 C 460 18 476 28 480 44 L 480 262 C 480 276 466 284 448 284 L 82 284 C 60 284 46 274 36 260 L 22 242 L 22 46 C 22 28 30 18 44 18 Z'
      : variant === 'compact'
        ? 'M 30 13 L 468 13 C 479 13 485 20 485 32 L 485 114 C 485 126 476 136 460 136 L 46 136 C 30 136 17 126 17 110 L 17 28 C 17 18 22 13 30 13 Z'
        : 'M 34 18 L 436 18 C 456 18 478 30 478 54 L 478 310 C 478 330 468 340 448 340 L 72 340 C 50 340 36 330 28 314 L 20 292 L 20 48 C 20 28 24 18 34 18 Z';

  const vbH = variant === 'console' ? 302 : variant === 'compact' ? 152 : 362;

  return (
    <div
      className={`y2k-chassis-shell ${className}`}
      style={{
        position: 'relative',
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 500 ${vbH}`}
        preserveAspectRatio="none"
        className="y2k-chassis-svg"
        aria-hidden="true"
      >
        {/* Sculpted Brushed Chrome Outer Shell */}
        <path
          d={outerPath}
          fill="url(#y2k-chrome-v)"
          stroke="#EFF4F8"
          strokeWidth="1.6"
          filter="url(#y2k-chassis-shadow)"
        />

        {/* Dorfic Ceramic White Asymmetric Ear Highlight on Top-Left */}
        <path
          d="M 28 8 L 166 8 C 152 17 136 20 112 20 L 26 20 C 16 20 12 28 12 42 L 12 86 C 8 76 8 62 8 44 C 8 20 15 8 28 8 Z"
          fill="url(#dorfic-ceramic)"
          opacity="0.92"
        />

        {/* Deep Recessed Metallic Graphite Body */}
        <path
          d={innerPath}
          fill="url(#y2k-graphite)"
          stroke="#0A0C12"
          strokeWidth="2.4"
        />

        {/* Engraved Mechanical Grooves & Accent Telemetry Strip */}
        <path
          d={`M 48 ${vbH - 13} L 205 ${vbH - 13}`}
          stroke={accentStroke}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 285 11 L 430 11"
          stroke="#434B56"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M 285 13 L 430 13"
          stroke="#DCE3EA"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Side Mechanical Hinges */}
        <rect x="2" y={vbH * 0.25} width="10" height="28" rx="4" fill="url(#y2k-chrome-v)" stroke="#2E343E" strokeWidth="1" />
        <rect x="2" y={vbH * 0.62} width="10" height="28" rx="4" fill="url(#y2k-chrome-v)" stroke="#2E343E" strokeWidth="1" />

        {/* Corner Riveted Hardware Screws */}
        <HardwareScrew cx={24} cy={22} r={4.8} />
        <HardwareScrew cx={476} cy={24} r={4.8} />
        <HardwareScrew cx={476} cy={vbH - 22} r={4.8} />
        <HardwareScrew cx={42} cy={vbH - 22} r={4.8} />
      </svg>

      <div className="y2k-chassis-content">{children}</div>
    </div>
  );
};
