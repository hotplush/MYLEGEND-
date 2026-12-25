import React from 'react';
import { recordFailure } from '../../platform/diagnostics';
import { ReportCopy } from './ReportCopy';
import { t } from '../../i18n';

/** Aparece no lugar da tela preta. Não usa nada do jogo, que pode ser justamente o que quebrou. */
export const CrashScreen: React.FC = () => (
  <main className="gm-crash" role="alert">
    <h1>{t('ALGO QUEBROU NO JOGO')}</h1>
    <p>{t('Seu progresso salvo não foi mexido. A falha ficou anotada neste aparelho.')}</p>
    <div className="gm-crash-actions">
      <button type="button" className="gm-outcome-primary-cta" onClick={() => window.location.reload()}>
        {t('VOLTAR AO INÍCIO')}
      </button>
      <ReportCopy buttonClass="gm-outcome-ghost-cta" showText />
    </div>
  </main>
);

/** Qualquer erro ao desenhar uma tela para aqui. */
export class CrashGuard extends React.Component<React.PropsWithChildren, { crashed: boolean }> {
  public state = { crashed: false };

  public static getDerivedStateFromError(): { crashed: boolean } {
    return { crashed: true };
  }

  public componentDidCatch(error: unknown): void {
    recordFailure(error);
  }

  public render(): React.ReactNode {
    return this.state.crashed ? <CrashScreen /> : this.props.children;
  }
}
