import React, { useEffect, useRef, useState } from 'react';
import { buildReport } from '../../platform/diagnostics';
import { copyText } from '../../platform/copyText';
import { t } from '../../i18n';

interface ReportCopyProps {
  buttonClass: string;
  /** Mostra também o texto, para ler ou copiar com o dedo */
  showText?: boolean;
}

/** Botão COPIAR RELATÓRIO. É o único jeito de o registro sair do aparelho. */
export const ReportCopy: React.FC<ReportCopyProps> = ({ buttonClass, showText = false }) => {
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);

  // Dentro da lista de configurações o texto nasce abaixo da parte visível
  useEffect(() => {
    // Com chaves: nos Chrome novos scrollIntoView devolve uma Promise, e o React a chamaria como limpeza
    field.current?.scrollIntoView({ block: 'nearest' });
  }, [text, notice]);

  const copy = async () => {
    const report = buildReport();
    setText(report);
    const ok = await copyText(report);
    setNotice(
      ok
        ? t('Copiado! Agora é só colar e enviar.')
        : showText
          ? t('Segure o dedo no texto, escolha Selecionar tudo e Copiar.')
          : t('Não deu para copiar aqui. Segure o texto do relatório em Configurações.')
    );
  };

  return (
    <>
      <button type="button" className={buttonClass} onClick={() => void copy()}>
        {t('COPIAR RELATÓRIO')}
      </button>
      {notice && (
        <span className="gm-setting-desc" role="status">
          {notice}
        </span>
      )}
      {showText && text && (
        <textarea
          ref={field}
          className="gm-save-backup-code gm-report-text"
          aria-label={t('Texto do relatório')}
          readOnly
          value={text}
          spellCheck={false}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => e.stopPropagation()}
        />
      )}
    </>
  );
};
