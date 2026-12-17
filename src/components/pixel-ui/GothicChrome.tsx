import React, { useState } from 'react';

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
  | 'dice'
  | 'play'
  | 'settings';

/**
 * Ícones 32-bit esculpidos inspirados em `ICONS, CURRENCIES & MODULAR ELEMENTS`
 * do Master Visual Identity Gótico-Futurista.
 */
export const GothicPixelIcon: React.FC<{
  kind: GothicIconKind;
  className?: string;
  size?: number;
}> = ({ kind, className = '', size = 18 }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    className: `goth-px-icon ${className}`.trim(),
    'aria-hidden': true as const,
  };

  switch (kind) {
    case 'heart':
      return (
        <svg {...common}>
          <path
            d="M12 21.5L3.5 13C1.4 10.7 1.6 6.8 4.2 4.8C6.5 3 9.7 3.8 12 6.4C14.3 3.8 17.5 3 19.8 4.8C22.4 6.8 22.6 10.7 20.5 13L12 21.5Z"
            fill="#190814"
          />
          <path
            d="M12 19.6L4.8 12.4C3.2 10.6 3.4 7.7 5.3 6.2C7.1 4.8 9.7 5.5 12 8C14.3 5.5 16.9 4.8 18.7 6.2C20.6 7.7 20.8 10.6 19.2 12.4L12 19.6Z"
            fill="#E62266"
          />
          <path
            d="M12 17.8L6.2 12C5 10.7 5.2 8.4 6.6 7.3C7.9 6.3 9.8 6.9 11.4 8.7L12 9.4L12 17.8Z"
            fill="#FF5A98"
          />
          <polygon points="6.5,7.8 9.2,7.2 8.2,10.2 6,9.6" fill="#FFD1E4" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <polygon points="14.5,1 5,13 11,13 8.5,23 19.5,10 13.5,10" fill="#0B1626" />
          <polygon points="13.8,3 7,12 12,12 10.2,20.5 17.5,11 12.5,11" fill="#1EC8FF" />
          <polygon points="13.4,4.5 9.2,11 12.6,11 11.4,17.2 15.6,11.6 12.2,11.6" fill="#B8FAFF" />
          <polygon points="13,5.5 10.8,9.8 12.5,9.8" fill="#FFFFFF" />
        </svg>
      );
    case 'sword':
      return (
        <svg {...common}>
          <path
            d="M19.5 2.5L21.5 4.5L11.5 14.5L13.5 16.5L11.5 18.5L9.5 16.5L6.5 19.5L4.5 17.5L7.5 14.5L5.5 12.5L7.5 10.5L9.5 12.5L19.5 2.5Z"
            fill="#140E1D"
            stroke="#140E1D"
            strokeWidth="2.5"
            strokeLinejoin="miter"
          />
          <polygon points="19.5,3 21,4.5 10.8,14.7 9.3,13.2" fill="#DCE5F2" />
          <polygon points="19.5,3 20.3,3.8 10.1,14 9.3,13.2" fill="#FFFFFF" />
          <polygon points="7.5,11 13,16.5 11.5,18 6,12.5" fill="#D9A34E" />
          <polygon points="7.5,14.5 9.5,16.5 6.5,19.5 4.5,17.5" fill="#9D4EDD" />
          <rect x="4" y="17.5" width="2.5" height="2.5" fill="#F3CE84" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 2L20 5V12C20 17 16.4 20.5 12 22C7.6 20.5 4 17 4 12V5L12 2Z" fill="#120E1D" />
          <path d="M12 3.8L18.2 6.2V11.8C18.2 15.8 15.4 18.7 12 20C8.6 18.7 5.8 15.8 5.8 11.8V6.2L12 3.8Z" fill="#C9974B" />
          <path d="M12 5.4L16.6 7.2V11.6C16.6 14.8 14.4 17.1 12 18.2C9.6 17.1 7.4 14.8 7.4 11.6V7.2L12 5.4Z" fill="#3B4F78" />
          <path d="M12 5.4V18.2C9.6 17.1 7.4 14.8 7.4 11.6V7.2L12 5.4Z" fill="#6D94D6" />
          <polygon points="12,8 14,11.5 12,15 10,11.5" fill="#D896FF" />
        </svg>
      );
    case 'boot':
      return (
        <svg {...common}>
          <path d="M6 3H14V12L19 15V20H4V14L6 12V3Z" fill="#140E1D" />
          <path d="M7.5 4.5H12.5V12.8L17.5 15.8V18.5H5.5V14.6L7.5 12.6V4.5Z" fill="#2FC48B" />
          <polygon points="7.5,4.5 10.2,4.5 10.2,13.4 7.5,14.8" fill="#89FFD0" />
          <rect x="5.5" y="17" width="12" height="2" fill="#C9974B" />
        </svg>
      );
    case 'crystal':
      return (
        <svg {...common}>
          <polygon points="12,1 20,8 20,16 12,23 4,16 4,8" fill="#150924" />
          <polygon points="12,2.8 18.2,8.5 18.2,15.5 12,21.2 5.8,15.5 5.8,8.5" fill="#7E22CE" />
          <polygon points="12,2.8 18.2,8.5 12,12 5.8,8.5" fill="#E8B0FF" />
          <polygon points="12,2.8 12,21.2 5.8,15.5 5.8,8.5" fill="#B54CFF" />
          <polygon points="12,5 15,8.5 12,11 9,8.5" fill="#FFFFFF" />
        </svg>
      );
    case 'wave':
      return (
        <svg {...common}>
          <path d="M6 2C14 2 20 6 20 12C20 18 14 22 6 22C11 19 13 16 13 12C13 8 11 5 6 2Z" fill="#0B1E2B" stroke="#0B1E2B" strokeWidth="2" />
          <path d="M7.5 3.5C14.2 3.8 18.5 7 18.5 12C18.5 17 14.2 20.2 7.5 20.5C12 18 14 15.2 14 12C14 8.8 12 6 7.5 3.5Z" fill="#22E4F2" />
          <path d="M11 5.2C15.2 6.2 17.2 8.7 17.2 12C17.2 15.3 15.2 17.8 11 18.8C13.8 16.8 15 14.6 15 12C15 9.4 13.8 7.2 11 5.2Z" fill="#E6FFFF" />
        </svg>
      );
    case 'claw':
      return (
        <svg {...common}>
          <path d="M4 5L8 12L10 3L13 12L17 4L19 15L15 21H7L4 5Z" fill="#120821" stroke="#120821" strokeWidth="2" />
          <path d="M5.5 7L8.5 13.5L10.6 5L12.8 13.5L16.4 6.2L17.5 15L14.2 19.5H8L5.5 7Z" fill="#9D4EDD" />
          <polygon points="10.6,6.5 12.2,14 9,14" fill="#54FFE8" />
          <polygon points="8,16 15,16 13.5,19 9.5,19" fill="#E8FFFF" />
        </svg>
      );
    case 'beam':
      return (
        <svg {...common}>
          <rect x="1" y="6" width="22" height="12" fill="#140924" />
          <rect x="2" y="7.5" width="20" height="9" fill="#B54CFF" />
          <rect x="2" y="9.5" width="20" height="5" fill="#4DF6FF" />
          <rect x="3" y="11" width="18" height="2" fill="#FFFFFF" />
          <polygon points="5,4 8,12 5,20 2,12" fill="#F3CE84" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <path d="M7 10V7C7 4.2 9.2 2 12 2C14.8 2 17 4.2 17 7V10H19.5V21H4.5V10H7Z" fill="#0F0B1A" />
          <path d="M8.8 10V7.2C8.8 5.4 10.2 4 12 4C13.8 4 15.2 5.4 15.2 7.2V10H13.4V7.2C13.4 6.4 12.8 5.8 12 5.8C11.2 5.8 10.6 6.4 10.6 7.2V10H8.8Z" fill="#8A84A3" />
          <rect x="6" y="11.5" width="12" height="8" fill="#585370" />
          <rect x="7" y="12.5" width="10" height="6" fill="#787294" />
          <rect x="11" y="14" width="2" height="3.2" fill="#151121" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <polygon points="2,18 2,7 7,11 12,4 17,11 22,7 22,18" fill="#1C1108" stroke="#1C1108" strokeWidth="2" />
          <polygon points="3.5,16.5 3.5,8.5 7.5,12 12,5.8 16.5,12 20.5,8.5 20.5,16.5" fill="#C9974B" />
          <polygon points="4.5,15.5 4.5,10 7.5,13 12,7.5 16.5,13 19.5,10 19.5,15.5" fill="#F3CE84" />
          <polygon points="12,10.5 14,13 12,15.5 10,13" fill="#B54CFF" />
          <rect x="3.5" y="16" width="17" height="2" fill="#8B5E26" />
        </svg>
      );
    case 'dice':
      return (
        <svg {...common}>
          <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#150E22" />
          <polygon points="12,3.6 19.4,7.8 19.4,16.2 12,20.4 4.6,16.2 4.6,7.8" fill="#C9974B" />
          <polygon points="12,5.2 17.8,8.5 17.8,15.5 12,18.8 6.2,15.5 6.2,8.5" fill="#2A2242" />
          <circle cx="9.2" cy="10" r="1.4" fill="#F3CE84" />
          <circle cx="14.8" cy="14" r="1.4" fill="#F3CE84" />
          <polygon points="12,10.2 13.8,12 12,13.8 10.2,12" fill="#D896FF" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <polygon points="6,3 20,12 6,21" fill="#1C1108" />
          <polygon points="7.5,5.5 17.8,12 7.5,18.5" fill="#FFF2C4" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <polygon points="10,2 14,2 15,5 18,4 20,6 19,9 22,10 22,14 19,15 20,18 18,20 15,19 14,22 10,22 9,19 6,20 4,18 5,15 2,14 2,10 5,9 4,6 6,4 9,5" fill="#140F22" />
          <polygon points="10.8,4 13.2,4 14,6.5 16.8,5.8 18.2,7.2 17.5,10 20,10.8 20,13.2 17.5,14 18.2,16.8 16.8,18.2 14,17.5 13.2,20 10.8,20 10,17.5 7.2,18.2 5.8,16.8 6.5,14 4,13.2 4,10.8 6.5,10 5.8,7.2 7.2,5.8 10,6.5" fill="#C9974B" />
          <circle cx="12" cy="12" r="3.5" fill="#1B162C" />
          <circle cx="12" cy="12" r="2" fill="#C77DFF" />
        </svg>
      );
  }
};

/**
 * Gema Ametista / Ouro / Ciano facetada com brilho especular (ornamentos de molduras e cristas).
 */
export const GothicGem: React.FC<{ color?: 'amethyst' | 'gold' | 'cyan'; size?: number }> = ({
  color = 'amethyst',
  size = 16,
}) => {
  const pal =
    color === 'gold'
      ? { dark: '#6E4716', mid: '#D9A34E', light: '#FFE799', core: '#FFFFFF' }
      : color === 'cyan'
        ? { dark: '#0B4D63', mid: '#1EC8FF', light: '#9EFAFF', core: '#FFFFFF' }
        : { dark: '#4B157A', mid: '#A845F7', light: '#EBB8FF', core: '#FFFFFF' };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      className="goth-gem-svg"
      aria-hidden="true"
    >
      <polygon points="10,0 18,10 10,20 2,10" fill="#0B0714" />
      <polygon points="10,1.8 16.4,10 10,18.2 3.6,10" fill={pal.dark} />
      <polygon points="10,2.2 16,10 10,10 4,10" fill={pal.mid} />
      <polygon points="10,2.2 10,10 4,10" fill={pal.light} />
      <polygon points="10,4.5 13,10 10,14 7,10" fill={pal.core} opacity="0.65" />
    </svg>
  );
};

/**
 * Ornamento de canto esculpido (Ferro + Filigrana Ouro + Cristal Ametista grande)
 * Baseado em `MAIN WINDOWS & DIALOG PANELS` (canto superior/inferior do Master Visual Identity).
 */
export const GothicCornerClasp: React.FC<{
  position: 'tl' | 'tr' | 'bl' | 'br';
  size?: number;
}> = ({ position, size = 28 }) => {
  const sx = position === 'tr' || position === 'br' ? -1 : 1;
  const sy = position === 'bl' || position === 'br' ? -1 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      className={`goth-clasp is-${position}`}
      style={{ transform: `scale(${sx}, ${sy})` }}
      aria-hidden="true"
    >
      {/* Placa metálica de ferro sombreado (#12101c) */}
      <path d="M0 0H32L26 7H12L7 12V26L0 32V0Z" fill="#12101c" />
      <path d="M1.5 1.5H29L24.5 6H11.5L6 11.5V24.5L1.5 29V1.5Z" fill="#3a334e" />
      {/* Filigrana ouro envelhecido (#c89d54) */}
      <path d="M2 2H27L23.5 5H10.5L5 10.5V23.5L2 27V2Z" fill="#c89d54" />
      <path d="M3 3H25L22.5 4.4H9.8L4.4 9.8V22.5L3 25V3Z" fill="#f3ce84" />
      {/* Seta / espiral interna dourada */}
      <path d="M13 13L18 9L15 15L9 18L13 13Z" fill="#8B5E26" />
      <path d="M12.5 12.5L16.5 9.5L14 14L9.5 16.5L12.5 12.5Z" fill="#c89d54" />
      {/* Grande Gema Ametista Facetada (#8b5cf6) no canto */}
      <polygon points="3,3 14,3 15,8 8,15 3,14" fill="#170826" />
      <polygon points="4.2,4.2 12.8,4.2 13.4,7.6 7.6,13.4 4.2,12.8" fill="#8b5cf6" />
      <polygon points="4.2,4.2 12.8,4.2 8.4,8.4 4.2,12.8" fill="#d580ff" />
      <polygon points="5.2,5.2 10.5,5.2 7.5,7.5 5.2,10.5" fill="#F8DBFF" />
    </svg>
  );
};

/**
 * Painel / Janela Esculpida Gótica-Futurista (substitui caixas retangulares simples!)
 * Possui moldura metálica dupla em ferro/ouro envelhecido, 4 fechos de filigrana + ametista e gemas centrais.
 */
export const GothicPanel: React.FC<{
  children: React.ReactNode;
  className?: string;
  cornerSize?: number;
  showCenterGems?: boolean;
  ariaLabel?: string;
}> = ({ children, className = '', cornerSize = 26, showCenterGems = true, ariaLabel }) => (
  <div className={`goth-sculpted-panel ${className}`.trim()} aria-label={ariaLabel}>
    <GothicCornerClasp position="tl" size={cornerSize} />
    <GothicCornerClasp position="tr" size={cornerSize} />
    <GothicCornerClasp position="bl" size={cornerSize} />
    <GothicCornerClasp position="br" size={cornerSize} />
    {showCenterGems && (
      <>
        <div className="goth-mid-gem is-top" aria-hidden="true">
          <GothicGem color="amethyst" size={14} />
        </div>
        <div className="goth-mid-gem is-bottom" aria-hidden="true">
          <GothicGem color="amethyst" size={14} />
        </div>
      </>
    )}
    <div className="goth-panel-inner">{children}</div>
  </div>
);

/**
 * Banner Esculpido com Cristais Ametista Erompendo dos Flancos (Row 1, 3º item do Master Visual Identity!).
 */
export const GothicBannerCrest: React.FC<{
  title: string;
  subtitle?: string;
  size?: 'hero' | 'header';
}> = ({ title, subtitle, size = 'header' }) => (
  <div className={`goth-banner-crest is-${size}`}>
    {/* Aglomerado de Cristais Ametista Esquerdo */}
    <svg viewBox="0 0 58 64" className="goth-banner-wing is-left" aria-hidden="true">
      <polygon points="56,32 10,20 2,32 10,44" fill="#12101c" />
      <polygon points="52,24 22,6 16,18 46,30" fill="#12101c" />
      <polygon points="52,40 22,58 16,46 46,34" fill="#12101c" />
      <polygon points="54,32 14,22 6,32 14,42" fill="#8b5cf6" />
      <polygon points="54,32 14,22 6,32 32,32" fill="#e8b0ff" />
      <polygon points="50,24 25,9 20,18 44,28" fill="#a855f7" />
      <polygon points="50,40 25,55 20,46 44,36" fill="#6d28d9" />
      {/* Ponta dourada da moldura */}
      <polygon points="58,10 38,32 58,54 58,45 46,32 58,19" fill="#c89d54" />
      <polygon points="58,13 41,32 58,51 58,46 45,32 58,18" fill="#F3CE84" />
    </svg>

    {/* Corpo Central Esculpido com Coroa de Cristal no Topo e Ponta Inferior */}
    <div className="goth-banner-core">
      <div className="goth-banner-crown" aria-hidden="true">
        <svg viewBox="0 0 88 22" width="100%" height="100%">
          <polygon points="44,0 54,14 44,22 34,14" fill="#12101c" />
          <polygon points="24,18 36,6 44,12 52,6 64,18" fill="#8B5E26" />
          <polygon points="27,18 37,8 44,13 51,8 61,18" fill="#c89d54" />
          <polygon points="44,2 51,13 44,20 37,13" fill="#8b5cf6" />
          <polygon points="44,2 44,20 37,13" fill="#F0C4FF" />
        </svg>
      </div>

      <span className="goth-banner-title font-arcade">{title}</span>
      {subtitle && <span className="goth-banner-sub font-arcade tabular-nums">{subtitle}</span>}

      <div className="goth-banner-bottom-gem" aria-hidden="true">
        <GothicGem color="amethyst" size={14} />
      </div>
    </div>

    {/* Aglomerado de Cristais Ametista Direito (espelhado) */}
    <svg viewBox="0 0 58 64" className="goth-banner-wing is-right" aria-hidden="true">
      <polygon points="2,32 48,20 56,32 48,44" fill="#12101c" />
      <polygon points="6,24 36,6 42,18 12,30" fill="#12101c" />
      <polygon points="6,40 36,58 42,46 12,34" fill="#12101c" />
      <polygon points="4,32 44,22 52,32 44,42" fill="#8b5cf6" />
      <polygon points="4,32 44,22 52,32 26,32" fill="#e8b0ff" />
      <polygon points="8,24 33,9 38,18 14,28" fill="#a855f7" />
      <polygon points="8,40 33,55 38,46 14,36" fill="#6d28d9" />
      <polygon points="0,10 20,32 0,54 0,45 12,32 0,19" fill="#c89d54" />
      <polygon points="0,13 17,32 0,51 0,46 13,32 0,18" fill="#F3CE84" />
    </svg>
  </div>
);

/**
 * Brasão Oficial da Tela Título (`GRIMM MARÃ — THE CURSED BESTIARY`) em SVG esculpido.
 * Suporte opcional futuro para `/ui/logo_grimm_mara.png` via prop `customLogoSrc`.
 */
export const TitleLogoEmblem: React.FC<{ customLogoSrc?: string }> = ({ customLogoSrc }) => {
  const [customImgOk, setCustomImgOk] = useState(Boolean(customLogoSrc));

  if (customLogoSrc && customImgOk) {
    return (
      <div className="gm-logo-emblem-wrap is-custom">
        <img
          src={customLogoSrc}
          alt="GRIMM MARÃ — The Cursed Bestiary"
          className="gm-logo-custom-img"
          onError={() => setCustomImgOk(false)}
        />
      </div>
    );
  }

  return (
    <div className="gm-logo-emblem-wrap" role="img" aria-label="GRIMM MARÃ — The Cursed Bestiary">
      <svg viewBox="0 0 560 138" className="gm-logo-svg">
        <defs>
          <linearGradient id="gmGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF4D2" />
            <stop offset="45%" stopColor="#E6BA6E" />
            <stop offset="100%" stopColor="#9E6F2B" />
          </linearGradient>
          <linearGradient id="gmIronGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#26203a" />
            <stop offset="55%" stopColor="#12101c" />
            <stop offset="100%" stopColor="#090710" />
          </linearGradient>
          <linearGradient id="gmAmethystGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E9C7FF" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
        </defs>

        {/* Asas de Cristal Ametista + Lâminas Douradas */}
        <polygon points="56,58 10,44 2,58 12,72" fill="#12101c" stroke="#c89d54" strokeWidth="1.5" />
        <polygon points="52,58 16,49 8,58 16,67" fill="url(#gmAmethystGrad)" />
        <polygon points="504,58 550,44 558,58 548,72" fill="#12101c" stroke="#c89d54" strokeWidth="1.5" />
        <polygon points="508,58 544,49 552,58 544,67" fill="url(#gmAmethystGrad)" />

        {/* Placa Esculpida Chanfrada Central */}
        <polygon
          points="72,22 254,22 280,8 306,22 488,22 512,48 494,92 280,104 66,92 48,48"
          fill="url(#gmIronGrad)"
          stroke="#c89d54"
          strokeWidth="3"
        />
        <polygon
          points="78,28 256,28 280,15 304,28 482,28 502,49 486,86 280,96 74,86 58,49"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="1.4"
          opacity="0.7"
        />

        {/* Coroa Superior com Gema Central */}
        <polygon points="280,4 294,20 280,32 266,20" fill="#12101c" stroke="#c89d54" strokeWidth="2" />
        <polygon points="280,8 289,20 280,28 271,20" fill="url(#gmAmethystGrad)" />

        {/* Letreiro Esculpido GRIMM MARÃ com til nítido */}
        <text
          x="280"
          y="74"
          textAnchor="middle"
          fontFamily="'Georgia', 'Palatino Linotype', serif"
          fontWeight="900"
          fontSize="44"
          letterSpacing="5"
          stroke="#080510"
          strokeWidth="6"
          paintOrder="stroke fill"
          fill="url(#gmGoldGrad)"
        >
          GRIMM MARÃ
        </text>

        {/* Estandarte Inferior: THE CURSED BESTIARY */}
        <polygon
          points="146,96 414,96 428,110 414,126 146,126 132,110"
          fill="#12101c"
          stroke="#c89d54"
          strokeWidth="2.2"
        />
        <polygon points="154,111 161,105 168,111 161,117" fill="#8b5cf6" />
        <polygon points="392,111 399,105 406,111 399,117" fill="#8b5cf6" />
        <text
          x="280"
          y="116"
          textAnchor="middle"
          fontFamily="'Press Start 2P', monospace"
          fontSize="10.5"
          letterSpacing="2"
          fill="#F4E7FF"
        >
          THE CURSED BESTIARY
        </text>
      </svg>
    </div>
  );
};

/**
 * Botão Hexagonal Chanfrado Esculpido em 3 Peças (`ACTION BUTTONS & TABS` do Master Visual Identity!).
 * Pontas hexagonais perfeitas em ferro + bronze-ouro + núcleo cristalino que nunca distorcem!
 */
export const GothicHexButton: React.FC<{
  children: React.ReactNode;
  variant?: 'gold' | 'amethyst' | 'obsidian' | 'cyan';
  size?: 'lg' | 'md' | 'sm';
  className?: string;
  onClick?: () => void;
  title?: string;
  ariaLabel?: string;
}> = ({
  children,
  variant = 'obsidian',
  size = 'md',
  className = '',
  onClick,
  title,
  ariaLabel,
}) => (
  <button
    type="button"
    className={`goth-hex-btn is-${variant} is-${size} ${className}`.trim()}
    onClick={onClick}
    title={title}
    aria-label={ariaLabel}
  >
    <span className="goth-hex-cap is-left" aria-hidden="true" />
    <span className="goth-hex-body">{children}</span>
    <span className="goth-hex-cap is-right" aria-hidden="true" />
  </button>
);

/**
 * Divisor Horizontal de Filigrana Dourada + Gema Ametista (canto inferior direito da referência).
 */
export const GothicDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`goth-divider ${className}`.trim()} aria-hidden="true">
    <span className="goth-divider-line" />
    <GothicGem color="amethyst" size={12} />
    <span className="goth-divider-line" />
  </div>
);

/**
 * Pedestal Cyber-Gótico Ametista/Ouro da Tela de Seleção (inspirado em 1000724133.png).
 */
export const GothicPedestal: React.FC<{ accentColor?: string; active?: boolean }> = ({
  accentColor = '#B84CFF',
  active = true,
}) => (
  <svg
    viewBox="0 0 220 56"
    className={`goth-pedestal-svg ${active ? 'is-active' : ''}`}
    aria-hidden="true"
  >
    <polygon points="18,44 202,44 216,54 4,54" fill="#0B0716" />
    <polygon points="22,28 198,28 210,45 10,45" fill="#2A2440" stroke="#8B5E26" strokeWidth="2.5" />
    <polygon points="30,16 190,16 200,29 20,29" fill="#18132B" stroke="#D9A34E" strokeWidth="2.5" />
    <ellipse cx="110" cy="22" rx="74" ry="7" fill={accentColor} opacity="0.28" />
    <ellipse cx="110" cy="22" rx="54" ry="4" fill="#F0D0FF" opacity="0.72" />
    {[42, 76, 110, 144, 178].map((x) => (
      <polygon
        key={x}
        points={`${x},32 ${x + 5},37 ${x},42 ${x - 5},37`}
        fill={accentColor}
        opacity="0.9"
      />
    ))}
    <polygon points="110,30 118,37 110,44 102,37" fill="#F3CE84" />
    <polygon points="110,32 115,37 110,42 105,37" fill="#E8B0FF" />
  </svg>
);
