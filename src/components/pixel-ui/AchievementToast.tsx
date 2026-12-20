import React, { useEffect, useState } from 'react';
import type { AchievementId } from '../../types/game';
import { ACHIEVEMENT_MAP } from '../../data/achievements';
import { saveManager } from '../../engine/saveManager';

const RARITY_LABELS: Record<string, string> = {
  bronze: 'BRONZE',
  silver: 'PRATA',
  gold: 'OURO',
  crimson: 'CARMESIM',
};

export const AchievementToast: React.FC = () => {
  const [queue, setQueue] = useState<AchievementId[]>([]);

  useEffect(() => {
    const unsub = saveManager.subscribeAchievements((id) => {
      setQueue((prev) => (prev.includes(id) ? prev : [...prev, id]));
    });
    return unsub;
  }, []);

  const currentId = queue[0];

  useEffect(() => {
    if (!currentId) return;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [currentId]);

  if (!currentId) return null;
  const spec = ACHIEVEMENT_MAP[currentId];
  if (!spec) return null;

  return (
    <div
      key={spec.id}
      className={`gm-ed-toast is-${spec.rarity}`}
      role="status"
      aria-live="polite"
    >
      <div className="gm-ed-toast-emblem" aria-hidden="true">
        <span className="gm-ed-toast-diamond" />
        <span className="gm-ed-toast-glyph">{spec.glyph}</span>
      </div>
      <div className="gm-ed-toast-copy">
        <div className="gm-ed-toast-meta">
          <span className="gm-ed-toast-kicker">TROFÉU DESBLOQUEADO</span>
          <span className={`gm-ed-toast-rarity is-${spec.rarity}`}>
            {RARITY_LABELS[spec.rarity] ?? spec.rarity.toUpperCase()}
          </span>
        </div>
        <div className="gm-ed-toast-title">{spec.title}</div>
        <div className="gm-ed-toast-desc">{spec.description}</div>
      </div>
    </div>
  );
};
