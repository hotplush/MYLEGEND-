import React from 'react';
import { soundEngine } from '../../audio/soundEngine';

interface DorficButtonProps {
  label: string;
  sublabel?: string;
  onClick: () => void;
  shape?: 'orb' | 'capsule';
  active?: boolean;
  pulse?: boolean;
  tone?: 'orange' | 'pink' | 'cyan';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  id?: string;
}

/**
 * Dorfic 3D (2000s) Tactile Hardware Button.
 * Combines glossy ceramic white (#F5F7FA) outer shell, brushed chrome bevels,
 * and glowing translucent tangerine-orange acrylic core with amber specular dome.
 */
export const DorficButton: React.FC<DorficButtonProps> = ({
  label,
  sublabel,
  onClick,
  shape = 'capsule',
  active = false,
  pulse = false,
  tone = 'orange',
  size = 'md',
  disabled = false,
  id,
}) => {
  const handlePress = () => {
    if (disabled) return;
    soundEngine.playUiConfirm();
    onClick();
  };

  if (shape === 'orb') {
    const dim = size === 'lg' ? 148 : size === 'sm' ? 84 : 114;
    return (
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={handlePress}
        className={`dorfic-orb-btn ${pulse ? 'dorfic-pulse' : ''} ${active ? 'is-active' : ''}`}
        style={{ width: dim, height: dim }}
      >
        <svg viewBox="0 0 160 160" className="dorfic-btn-svg" aria-hidden="true">
          {/* Outer Brushed Chrome Housing */}
          <circle
            cx="80"
            cy="80"
            r="76"
            fill="url(#y2k-chrome-ring)"
            stroke="#F5F8FC"
            strokeWidth="1.8"
            filter="url(#y2k-chassis-shadow)"
          />
          {/* Ceramic White Dorfic Collar */}
          <circle cx="80" cy="80" r="65" fill="url(#dorfic-ceramic)" stroke="#525A65" strokeWidth="1.5" />
          {/* Dark Recessed Bevel Well */}
          <circle cx="80" cy="80" r="56" fill="#1A1D24" />
          {/* Translucent Tangerine-Orange Acrylic Core */}
          <circle
            cx="80"
            cy="80"
            r="51"
            fill={tone === 'pink' ? 'url(#dorfic-acrylic-neon)' : 'url(#dorfic-acrylic-orange)'}
            filter="url(#dorfic-glow)"
          />
          {/* 3D Specular Curved Acrylic Gel Reflection */}
          <ellipse cx="68" cy="54" rx="28" ry="15" fill="url(#y2k-glass-glare)" />
          <path
            d="M 42 104 A 44 44 0 0 0 118 104"
            fill="none"
            stroke="#FFD699"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* 4 Radial Chrome Notches */}
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={deg}
              x="76"
              y="6"
              width="8"
              height="10"
              rx="2"
              fill="#2B303A"
              transform={`rotate(${deg} 80 80)`}
            />
          ))}
        </svg>
        <span className="dorfic-orb-label">
          <strong>{label}</strong>
          {sublabel && <small>{sublabel}</small>}
        </span>
      </button>
    );
  }

  const width = size === 'lg' ? 268 : size === 'sm' ? 168 : 224;
  const height = size === 'lg' ? 66 : size === 'sm' ? 46 : 56;

  return (
    <button
      id={id}
      type="button"
      disabled={disabled}
      onClick={handlePress}
      className={`dorfic-capsule-btn ${active ? 'is-active' : ''} ${pulse ? 'dorfic-pulse' : ''}`}
      style={{ width, height }}
    >
      <svg viewBox="0 0 260 68" preserveAspectRatio="none" className="dorfic-btn-svg" aria-hidden="true">
        {/* Asymmetric Chrome Outer Frame */}
        <path
          d="M 28 4 L 238 4 C 250 4 256 14 256 30 L 256 42 C 256 56 244 64 226 64 L 22 64 C 10 64 4 54 4 38 L 4 28 C 4 12 14 4 28 4 Z"
          fill="url(#y2k-chrome-v)"
          stroke="#F4F8FC"
          strokeWidth="1.4"
          filter="url(#y2k-chassis-shadow)"
        />
        {/* Ceramic White Dorfic Shell */}
        <path
          d="M 30 9 L 232 9 C 244 9 249 17 249 30 L 249 40 C 249 52 240 58 224 58 L 24 58 C 14 58 10 50 10 37 L 10 28 C 10 15 18 9 30 9 Z"
          fill="url(#dorfic-ceramic)"
        />
        {/* Translucent Tangerine Acrylic Core Insert */}
        <path
          d="M 38 14 L 226 14 C 236 14 242 20 242 30 L 242 38 C 242 48 235 53 222 53 L 34 53 C 24 53 18 47 18 36 L 18 29 C 18 19 26 14 38 14 Z"
          fill={
            tone === 'pink'
              ? 'url(#dorfic-acrylic-neon)'
              : tone === 'cyan'
                ? 'url(#cyber-cyan-fill)'
                : 'url(#dorfic-acrylic-orange)'
          }
          stroke={active ? '#FFF2D6' : '#525A65'}
          strokeWidth={active ? '1.8' : '1.1'}
        />
        {/* Top Acrylic Specular Highlight Bar */}
        <path
          d="M 42 18 L 218 18 C 228 18 232 21 232 25 L 30 25 C 30 21 34 18 42 18 Z"
          fill="#FFFFFF"
          opacity="0.48"
        />
        {/* Metallic Status Indicator Pip */}
        <circle cx="29" cy="34" r="4.5" fill={active ? '#00FFE5' : '#FFE0A6'} stroke="#1A1D24" strokeWidth="1.2" />
      </svg>
      <span className="dorfic-capsule-label">
        <strong>{label}</strong>
        {sublabel && <small>{sublabel}</small>}
      </span>
    </button>
  );
};
