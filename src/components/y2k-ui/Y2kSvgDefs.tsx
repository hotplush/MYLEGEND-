import React from 'react';

/**
 * Global SVG <defs> registry shared across all Y2K Chrome / Dorfic 3D / Cyber-Acrylic components.
 * Includes brushed silver chrome gradients, metallic graphite, ceramic glossy white,
 * translucent tangerine-orange Dorfic acrylic, cyber-cyan telemetry micro-grid,
 * and feSpecularLighting / feDropShadow / feGaussianBlur hardware filters.
 */
export const Y2kSvgDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
  >
    <defs>
      {/* Brushed Silver Chrome (#D0D7DE -> #525A65) */}
      <linearGradient id="y2k-chrome-v" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#EFF4F8" />
        <stop offset="18%" stopColor="#D0D7DE" />
        <stop offset="46%" stopColor="#88929E" />
        <stop offset="56%" stopColor="#B8C2CC" />
        <stop offset="82%" stopColor="#636C77" />
        <stop offset="100%" stopColor="#464D57" />
      </linearGradient>

      <linearGradient id="y2k-chrome-diag" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F2F6FA" />
        <stop offset="22%" stopColor="#C8D0D8" />
        <stop offset="48%" stopColor="#7A8490" />
        <stop offset="68%" stopColor="#AEB8C2" />
        <stop offset="100%" stopColor="#4D545F" />
      </linearGradient>

      <linearGradient id="y2k-chrome-ring" x1="12%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stopColor="#F8FBFF" />
        <stop offset="20%" stopColor="#CCD4DC" />
        <stop offset="45%" stopColor="#6A7380" />
        <stop offset="66%" stopColor="#DCE3EA" />
        <stop offset="88%" stopColor="#525A65" />
        <stop offset="100%" stopColor="#8E98A4" />
      </linearGradient>

      {/* Metallic Graphite Chassis (#1A1D24) */}
      <linearGradient id="y2k-graphite" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#2C313D" />
        <stop offset="28%" stopColor="#1E222B" />
        <stop offset="76%" stopColor="#14171E" />
        <stop offset="100%" stopColor="#0E1016" />
      </linearGradient>

      {/* Dorfic 3D Glossy Ceramic White (#F5F7FA) */}
      <linearGradient id="dorfic-ceramic" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="32%" stopColor="#F5F7FA" />
        <stop offset="74%" stopColor="#D6DEE8" />
        <stop offset="100%" stopColor="#A9B4C2" />
      </linearGradient>

      {/* Dorfic 3D Translucent Tangerine-Orange Acrylic with Inner Amber Glow */}
      <radialGradient id="dorfic-acrylic-orange" cx="38%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#FFD28A" stopOpacity="0.96" />
        <stop offset="28%" stopColor="#FF8B24" stopOpacity="0.88" />
        <stop offset="68%" stopColor="rgba(255, 110, 15, 0.82)" />
        <stop offset="100%" stopColor="#A83200" stopOpacity="0.92" />
      </radialGradient>

      {/* Versus Red-Orange Glowing Acrylic Sphere */}
      <radialGradient id="dorfic-versus-orb" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#FFE19A" />
        <stop offset="26%" stopColor="#FF6B1A" />
        <stop offset="64%" stopColor="#E61E1E" />
        <stop offset="100%" stopColor="#5A0512" />
      </radialGradient>

      {/* Neon Pink Acrylic Accent for Caranguejo */}
      <radialGradient id="dorfic-acrylic-neon" cx="38%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#FFB8E6" stopOpacity="0.95" />
        <stop offset="35%" stopColor="#FF2A9D" stopOpacity="0.85" />
        <stop offset="80%" stopColor="#8F146C" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#3B0933" stopOpacity="0.95" />
      </radialGradient>

      {/* Curved Glass Lens Specular Reflection */}
      <linearGradient id="y2k-glass-glare" x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
        <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0.16" />
        <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.0" />
        <stop offset="100%" stopColor="#00EBD2" stopOpacity="0.12" />
      </linearGradient>

      {/* Cyber-Cyan Translucent Acrylic Plate + Micro-Grid Pattern */}
      <linearGradient id="cyber-cyan-fill" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="rgba(0, 235, 210, 0.34)" />
        <stop offset="55%" stopColor="rgba(0, 200, 195, 0.22)" />
        <stop offset="100%" stopColor="rgba(0, 150, 175, 0.30)" />
      </linearGradient>

      <pattern
        id="cyber-micro-grid"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M 8 0 L 0 0 0 8"
          fill="none"
          stroke="rgba(165, 255, 245, 0.22)"
          strokeWidth="0.6"
        />
      </pattern>

      {/* Specular 3D Metallic Bevel Lighting Filter */}
      <filter id="y2k-metallic-bevel" x="-12%" y="-12%" width="124%" height="124%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="blur" />
        <feSpecularLighting
          in="blur"
          surfaceScale="4.5"
          specularConstant="0.85"
          specularExponent="26"
          lightingColor="#FFFFFF"
          result="spec"
        >
          <fePointLight x="-120" y="-160" z="190" />
        </feSpecularLighting>
        <feComposite in="spec" in2="SourceAlpha" operator="in" result="specMask" />
        <feComposite
          in="SourceGraphic"
          in2="specMask"
          operator="arithmetic"
          k1="0"
          k2="1"
          k3="0.65"
          k4="0"
          result="lit"
        />
        <feDropShadow
          dx="0"
          dy="6"
          stdDeviation="6"
          floodColor="#020308"
          floodOpacity="0.72"
        />
      </filter>

      {/* Hardware Drop Shadow */}
      <filter id="y2k-chassis-shadow" x="-10%" y="-10%" width="120%" height="125%">
        <feDropShadow
          dx="0"
          dy="8"
          stdDeviation="7"
          floodColor="#03040A"
          floodOpacity="0.78"
        />
      </filter>

      {/* Soft Amber / Acrylic Energy Glow */}
      <filter id="dorfic-glow" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  </svg>
);

export const HardwareScrew: React.FC<{ cx: number; cy: number; r?: number }> = ({
  cx,
  cy,
  r = 5.5,
}) => (
  <g>
    <circle cx={cx} cy={cy} r={r + 1.4} fill="#0D1016" opacity="0.85" />
    <circle cx={cx} cy={cy} r={r} fill="url(#y2k-chrome-diag)" stroke="#3D444E" strokeWidth="0.9" />
    <line
      x1={cx - r * 0.55}
      y1={cy - r * 0.35}
      x2={cx + r * 0.55}
      y2={cy + r * 0.35}
      stroke="#1A1D24"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx={cx - r * 0.28} cy={cy - r * 0.28} r={r * 0.22} fill="#FFFFFF" opacity="0.7" />
  </g>
);
