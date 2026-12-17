import React, { useEffect, useState } from 'react';
import type { AchievementId } from '../../types/game';
import { ACHIEVEMENT_MAP } from '../../data/achievements';
import { saveManager } from '../../engine/saveManager';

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
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [currentId]);

  if (!currentId) return null;
  const spec = ACHIEVEMENT_MAP[currentId];
  if (!spec) return null;

  return (
    <div
      key={spec.id}
      className={`gm-achievement-toast is-${spec.rarity}`}
      role="status"
      aria-live="polite"
    >
      <div className="gm-toast-glyph" aria-hidden="true">
        {spec.glyph}
      </div>
      <div className="gm-toast-copy">
        <div className="gm-toast-kicker font-arcade">TROFÉU DESBLOQUEADO</div>
        <div className="gm-toast-title font-arcade">{spec.title}</div>
        <div className="gm-toast-desc font-pixel">{spec.description}</div>
      </div>
    </div>
  );
};
