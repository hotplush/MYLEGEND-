import React, { useEffect, useState } from 'react';
import type { PerfLive, PerfSummary } from '../../engine/perfMeter';
import { ReportCopy } from './ReportCopy';
import { t } from '../../i18n';

/** Duas leituras por segundo: dá para ler e não pesa na luta. */
const REFRESH_MS = 500;

/** Números da fluidez por cima da luta. Não recebe toque. */
export const PerfPanel: React.FC<{ read: () => (PerfLive & { imageMb: number }) | null }> = ({ read }) => {
  const [s, setS] = useState<ReturnType<typeof read>>(null);
  useEffect(() => {
    const id = window.setInterval(() => setS(read()), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [read]);
  if (!s) return null;
  return (
    <div className="gm-perf tabular-nums" aria-hidden="true">
      <span>
        <b>{t`${Math.round(s.fps)} q/s`}</b> {t`pior ${Math.round(s.worstMs)} ms`}
      </span>
      <span>
        {t`lógica ${s.logicMs.toFixed(1)}`} · {t`desenho ${s.drawMs.toFixed(1)}`}
      </span>
      <span>
        {t`inimigos ${s.enemies}`} · {t`efeitos ${s.effects}`} · {t`imagens ${Math.round(s.imageMb)} MB`}
      </span>
    </div>
  );
};

/** Uma linha no resultado, com o relatório a um toque. */
export const PerfSummaryRow: React.FC<{ summary: PerfSummary }> = ({ summary: s }) => (
  <div className="gm-perf-summary tabular-nums">
    <span>
      {t`média ${Math.round(s.avgFps)} q/s`} · {t`pior ${Math.round(s.worstMs)} ms`} · {t`travadas ${s.slowFrames}`}
    </span>
    <ReportCopy buttonClass="gm-outcome-ghost-cta" />
  </div>
);
