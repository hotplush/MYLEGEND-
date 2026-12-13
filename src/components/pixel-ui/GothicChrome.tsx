import React from 'react';

export type GothicIconKind =
  | 'heart'
  | 'bolt'
  | 'sword'
  | 'shield'
  | 'boot'
  | 'crystal'
  | 'wave'
  | 'claw'
  | 'beam'
  | 'lock'
  | 'crown'
  | 'dice';

/**
 * Ícones 32-bit Pixel Art inspirados na barra `ICONS, CURRENCIES & MODULAR ELEMENTS`
 * do Master Visual Identity Gótico-Futurista (`shapeRendering="crispEdges"`).
 */
export const GothicPixelIcon: React.FC<{
  kind: GothicIconKind;
  className?: string;
  size?: number;
}> = ({ kind, className = '', size = 14 }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    shapeRendering: 'crispEdges' as const,
    className: `goth-px-icon ${className}`.trim(),
    'aria-hidden': true as const,
  };

  switch (kind) {
    case 'heart':
      return (
        <svg {...common}>
          <path d="M3 2h4v1h2V2h4v1h1v5h-1v2h-2v2H9v2H7v-2H5v-2H3V8H2V3h1V2z" fill="#180714" />
          <path d="M3 3h4v1h2V3h4v5h-1v2h-2v2H9v1H7v-1H6v-2H4V8H3V3z" fill="#D4145A" />
          <path d="M4 4h3v1h2V4h3v4h-1v2H9v2H7v-2H5V8H4V4z" fill="#FF3888" />
          <rect x="4" y="4" width="2" height="2" fill="#FFC2DF" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <path d="M9 1h4v2h-1v2h-1v2h3v2h-2v2h-2v2H8v2H5v-3h1v-2H3V7h2V5h2V3h2V1z" fill="#081524" />
          <path d="M9 2h3v2h-1v2h-1v2h3v1h-2v2H9v2H7v1H6v-3h1V9H4V8h2V6h2V4h1V2z" fill="#00B8FF" />
          <path d="M9 3h2v2h-1v3h2v1H9v2H7V8H5V7h2V5h2V3z" fill="#8AF7FF" />
          <rect x="9" y="3" width="1" height="3" fill="#FFFFFF" />
        </svg>
      );
    case 'sword':
      return (
        <svg {...common}>
          <path d="M11 1h4v4h-1v1h-1v1h-1v1h-1v1h-1v2H8v1H7v1H5v2H3v-2H1v-2h2V9h1V8h1V6h2V5h1V4h1V3h1V2h1V1z" fill="#140E1A" />
          <path d="M12 2h2v2h-1v1h-1v1h-1v1h-1v1H9v1H8V8h1V7h1V6h1V5h1V4h1V3h-1V2z" fill="#E8C47A" />
          <rect x="11" y="3" width="2" height="2" fill="#FFF4D1" />
          <rect x="5" y="9" width="3" height="2" fill="#B88B4A" />
          <rect x="3" y="11" width="2" height="2" fill="#9D4EDD" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M3 1h10v1h1v6h-1v3h-2v2H9v2H7v-2H5v-2H3V8H2V2h1V1z" fill="#100D1C" />
          <path d="M4 2h8v6h-1v2H9v2H7v-2H5V8H4V2z" fill="#5D7CA6" />
          <path d="M5 3h6v5h-1v2H8v1H6V8H5V3z" fill="#8CC5FF" />
          <rect x="7" y="4" width="2" height="4" fill="#E8F6FF" />
        </svg>
      );
    case 'boot':
      return (
        <svg {...common}>
          <path d="M4 2h6v6h2v2h2v4H2v-4h2V2z" fill="#120E1D" />
          <path d="M5 3h4v6h3v1h1v3H3v-2h2V3z" fill="#2FC48B" />
          <rect x="5" y="4" width="2" height="4" fill="#89FFD0" />
          <rect x="3" y="12" width="10" height="1" fill="#1A5C44" />
        </svg>
      );
    case 'crystal':
      return (
        <svg {...common}>
          <path d="M7 1h2v1h1v2h2v2h1v4h-1v2h-2v2H9v1H7v-1H6v-2H4v-2H3V6h1V4h2V2h1V1z" fill="#140924" />
          <path d="M7 2h2v2h2v2h1v4h-1v2H9v2H7v-2H5v-2H4V6h1V4h2V2z" fill="#8F38D6" />
          <path d="M7 3h2v2h1v5H9v2H7v-2H6V5h1V3z" fill="#D896FF" />
          <rect x="7" y="4" width="1" height="4" fill="#FFFFFF" />
        </svg>
      );
    case 'wave':
      return (
        <svg {...common}>
          <path d="M5 1h5v2h2v2h2v6h-2v2h-2v2H5v-2h3v-2h2V5H8V3H5V1z" fill="#0B1E29" />
          <path d="M6 2h4v2h2v8h-2v2H6v-1h3v-2h2V5H9V3H6V2z" fill="#2EE8E8" />
          <path d="M9 3h2v2h1v6h-1v2H9v-2h1V5H9V3z" fill="#E0FFFF" />
        </svg>
      );
    case 'claw':
      return (
        <svg {...common}>
          <path d="M3 2h3v4h1V1h3v5h1V3h3v7h-1v3h-2v2H5v-2H3V2z" fill="#140A24" />
          <path d="M4 3h1v5h2V2h2v6h2V4h2v6h-1v3H6v-2H4V3z" fill="#9D4EDD" />
          <rect x="7" y="4" width="2" height="6" fill="#54FFE8" />
          <rect x="5" y="10" width="6" height="2" fill="#E0FFFF" />
        </svg>
      );
    case 'beam':
      return (
        <svg {...common}>
          <path d="M1 4h14v8H1V4z" fill="#160B26" />
          <rect x="1" y="5" width="14" height="6" fill="#C77DFF" />
          <rect x="2" y="6" width="12" height="4" fill="#54FFE8" />
          <rect x="3" y="7" width="10" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <path d="M5 2h6v1h1v4h1v7H3V7h1V3h1V2z" fill="#0B0814" />
          <path d="M6 3h4v4H6V3z" fill="#8C7B99" />
          <rect x="7" y="4" width="2" height="3" fill="#151121" />
          <rect x="4" y="7" width="8" height="6" fill="#574E6B" />
          <rect x="5" y="8" width="6" height="4" fill="#7D7294" />
          <rect x="7" y="9" width="2" height="2" fill="#151121" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M1 4h2v2h2V4h2V2h2v2h2v2h2V4h2v9H1V4z" fill="#1C1208" />
          <path d="M2 5h1v3h2V6h2V3h2v3h2v2h2V5h1v7H2V5z" fill="#B88B4A" />
          <rect x="2" y="10" width="12" height="2" fill="#E8C47A" />
          <rect x="7" y="5" width="2" height="3" fill="#C77DFF" />
        </svg>
      );
    case 'dice':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="12" height="12" fill="#140D22" />
          <rect x="3" y="3" width="10" height="10" fill="#B88B4A" />
          <rect x="4" y="4" width="8" height="8" fill="#231B36" />
          <rect x="5" y="5" width="2" height="2" fill="#E8C47A" />
          <rect x="9" y="9" width="2" height="2" fill="#E8C47A" />
          <rect x="7" y="7" width="2" height="2" fill="#C77DFF" />
        </svg>
      );
  }
};

/**
 * Gema Ametista Pixelada de 4 pontas (ornamento de topo e cantos do Master Visual Identity).
 */
export const GothicGem: React.FC<{ color?: 'amethyst' | 'gold' | 'cyan'; size?: number }> = ({
  color = 'amethyst',
  size = 12,
}) => {
  const fills =
    color === 'gold'
      ? { outer: '#694D26', mid: '#D4A24E', hi: '#FFF2B8' }
      : color === 'cyan'
        ? { outer: '#0D4E5E', mid: '#2EE8E8', hi: '#E0FFFF' }
        : { outer: '#4C1D7A', mid: '#A855F7', hi: '#F3D4FF' };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="goth-gem-svg"
      aria-hidden="true"
    >
      <path d="M5 0h2v2h2v2h2v4H9v2H7v2H5v-2H3V8H1V4h2V2h2V0z" fill="#0B0714" />
      <path d="M5 1h2v2h2v2h1v2H9v2H7v2H5V9H3V7H2V5h1V3h2V1z" fill={fills.outer} />
      <path d="M5 2h2v2h1v4H7v2H5V8H4V4h1V2z" fill={fills.mid} />
      <rect x="5" y="3" width="2" height="3" fill={fills.hi} />
    </svg>
  );
};

/**
 * Pedestal Cyber-Gótico Ametista/Ouro da Tela de Seleção (inspirado em 1000724133.png).
 */
export const GothicPedestal: React.FC<{ accentColor?: string; active?: boolean }> = ({
  accentColor = '#B84CFF',
  active = true,
}) => (
  <svg
    viewBox="0 0 180 44"
    className={`goth-pedestal-svg ${active ? 'is-active' : ''}`}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {/* Base de pedra e bronze */}
    <polygon points="14,34 166,34 176,42 4,42" fill="#0B0816" />
    <polygon points="18,22 162,22 172,35 8,35" fill="#231D36" stroke="#694D26" strokeWidth="2" />
    <polygon points="24,14 156,14 164,23 16,23" fill="#171226" stroke="#B88B4A" strokeWidth="2" />
    {/* Anéis luminosos de runa no topo do pedestal */}
    <rect x="34" y="16" width="112" height="4" fill={accentColor} opacity="0.4" />
    <rect x="48" y="17" width="84" height="2" fill="#F0D6FF" opacity="0.85" />
    {/* Barras verticais de energia nos flancos do pedestal */}
    {[34, 62, 90, 118, 146].map((x) => (
      <rect key={x} x={x - 3} y="26" width="6" height="6" fill={accentColor} opacity="0.8" />
    ))}
    <rect x="82" y="25" width="16" height="8" fill="#E8C47A" opacity="0.28" />
  </svg>
);
