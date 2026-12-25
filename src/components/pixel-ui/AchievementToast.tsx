import React, { useEffect, useState } from 'react';
import type { AchievementId } from '../../types/game';
import { ACHIEVEMENT_MAP } from '../../data/achievements';
import { saveManager } from '../../engine/saveManager';
import { t } from '../../i18n';

/** Faixa fina no rodapé da luta. Fora dela a fila espera, para não cobrir os menus. */
export const AchievementToast: React.FC<{ active: boolean }> = ({ active }) => {
  const [queue, setQueue] = useState<AchievementId[]>([]);

  useEffect(() => {
    const unsub = saveManager.subscribeAchievements((id) => {
      setQueue((prev) => (prev.includes(id) ? prev : [...prev, id]));
    });
    return unsub;
  }, []);

  const currentId = queue[0];

  useEffect(() => {
    if (!currentId || !active) return;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [currentId, active]);

  if (!currentId || !active) return null;
  const spec = ACHIEVEMENT_MAP[currentId];
  if (!spec) return null;

  return (
    <div
      key={spec.id}
      className={`gm-ed-toast is-${spec.rarity}`}
      role="status"
      aria-live="polite"
    >
      <span className="gm-ed-toast-glyph" aria-hidden="true">
        {`${spec.glyph}\uFE0E`}
      </span>
      <span className={`gm-ed-toast-rarity is-${spec.rarity}`}>
        {t('TROFÉU')}
      </span>
      <strong className="gm-ed-toast-title">{spec.title}</strong>
    </div>
  );
};
