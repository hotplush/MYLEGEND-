import React from 'react';

/** Cadeado desenhado (evita emoji, que muda de aparência em cada aparelho). */
export const LockIcon: React.FC = () => (
  <svg className="gm-lock" viewBox="0 0 12 14" aria-hidden="true">
    <path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <rect x="1.2" y="6" width="9.6" height="7" rx="1" fill="currentColor" />
  </svg>
);
