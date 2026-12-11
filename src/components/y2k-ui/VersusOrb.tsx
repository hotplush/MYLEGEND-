import React from 'react';

interface VersusOrbProps {
  size?: number;
}

/**
 * Central Glowing Red-Orange Translucent Acrylic Orb with sculpted Chrome "VS" Emblem
 * for the 1v1 Versus Duel Character Showcase.
 */
export const VersusOrb: React.FC<VersusOrbProps> = ({ size = 112 }) => (
  <div className="y2k-versus-orb" style={{ width: size, height: size }}>
    <svg viewBox="0 0 140 140" className="y2k-versus-orb-svg" aria-hidden="true">
      {/* Outer Brushed Chrome Claws */}
      <circle
        cx="70"
        cy="70"
        r="65"
        fill="url(#y2k-chrome-ring)"
        stroke="#F4F8FC"
        strokeWidth="1.6"
        filter="url(#y2k-chassis-shadow)"
      />
      {/* Ceramic White Accent Ring */}
      <circle cx="70" cy="70" r="56" fill="url(#dorfic-ceramic)" />
      {/* Glowing Translucent Red-Orange Acrylic Core */}
      <circle
        cx="70"
        cy="70"
        r="50"
        fill="url(#dorfic-versus-orb)"
        filter="url(#dorfic-glow)"
      />
      {/* Specular Dome Highlight */}
      <ellipse cx="58" cy="46" rx="26" ry="13" fill="url(#y2k-glass-glare)" opacity="0.88" />
      {/* Sculpted Chrome VS Emblem */}
      <text
        x="70"
        y="83"
        textAnchor="middle"
        fontFamily="Orbitron, sans-serif"
        fontWeight="900"
        fontSize="38"
        letterSpacing="2"
        fill="url(#y2k-chrome-v)"
        stroke="#1A1D24"
        strokeWidth="2.4"
        paintOrder="stroke"
      >
        VS
      </text>
    </svg>
  </div>
);
