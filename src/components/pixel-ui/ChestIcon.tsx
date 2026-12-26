import React from 'react';

/** Baú desenhado (arte provisória). Com `gem`, aparece aberto com a relíquia. */
export const ChestIcon: React.FC<{ gem?: string }> = ({ gem }) => (
  <svg className="gm-chest" viewBox={gem ? '0 -6 64 64' : '0 0 64 64'} aria-hidden="true">
    {gem && (
      <>
        <circle cx="32" cy="14" r="19" fill={gem} opacity="0.18" />
        <circle cx="32" cy="14" r="13" fill={gem} opacity="0.25" />
      </>
    )}
    <g stroke="#e6bd66" strokeWidth="1.6" strokeLinejoin="round">
      <path
        d={gem ? 'M11 33 L5 21 Q32 15 59 21 L53 33 Z' : 'M8 33 V24 Q8 13 20 13 H44 Q56 13 56 24 V33 Z'}
        fill={gem ? '#1c1029' : '#3a1f3f'}
      />
      <path d="M8 33 H56 V54 H8 Z" fill="#2c1733" />
      <path d="M17 33 V54 M47 33 V54" fill="none" />
      {!gem && <path d="M18 13.4 V33 M46 13.4 V33" fill="none" />}
      <path d="M27 33 H37 V42 L32 46 L27 42 Z" fill="#e6bd66" />
    </g>
    <circle cx="32" cy="38" r="1.9" fill="#2c1733" />
    {gem && (
      <path d="M32 1 L40 12 L32 25 L24 12 Z" fill={gem} stroke="#fff6da" strokeWidth="1.4" strokeLinejoin="round" />
    )}
  </svg>
);
