import React, { useState } from 'react';
import { saveManager, type BackupError } from '../../engine/saveManager';
import { soundEngine } from '../../audio/soundEngine';
import { t } from '../../i18n';

const ERROR_TEXT: Record<BackupError, string> = {
  invalid: t('Este texto não é um código do Grimm Marã.'),
  damaged: t('O código está incompleto. Copie de novo, do começo ao fim.'),
  newer: t('Este código veio de uma versão mais nova do jogo. Atualize o jogo primeiro.'),
};

/** Copia pelo caminho moderno e, se o aparelho não deixar, pelo antigo. */
async function copyText(text: string, field: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    field?.focus();
    field?.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

/** Guardar o progresso como um código de texto e trazer de volta em qualquer aparelho. */
export const SaveBackupRow: React.FC = () => {
  const [mode, setMode] = useState<'closed' | 'save' | 'restore'>('closed');
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState(false);
  const field = React.useRef<HTMLTextAreaElement>(null);

  const openPanel = (next: 'save' | 'restore') => {
    soundEngine.playUiClick();
    setConfirming(false);
    setNotice('');
    setText(next === 'save' ? saveManager.exportBackup() : '');
    setMode(mode === next ? 'closed' : next);
  };

  const copy = async () => {
    soundEngine.playUiClick();
    const ok = await copyText(text, field.current);
    setNotice(
      ok
        ? t('Copiado! Cole em um lugar seguro: Drive, e-mail ou WhatsApp.')
        : t('Segure o dedo no texto, escolha Selecionar tudo e Copiar.')
    );
  };

  const restore = () => {
    soundEngine.playUiClick();
    if (!confirming) {
      setConfirming(true);
      setNotice(t('Isto troca o progresso deste aparelho. Toque de novo para confirmar.'));
      return;
    }
    const result = saveManager.importBackup(text);
    if (!result.ok) {
      setConfirming(false);
      setNotice(ERROR_TEXT[result.error]);
      return;
    }
    window.location.reload();
  };

  return (
    <div className="gm-setting-row is-wrap gm-save-backup">
      <div className="gm-setting-copy">
        <span className="gm-setting-label">{t('CÓPIA DO PROGRESSO')}</span>
        <span className="gm-setting-desc">
          {t('Guarde um código para não perder nada ao trocar de aparelho ou reinstalar')}
        </span>
      </div>
      <div className="gm-stepper-group">
        <button
          type="button"
          className={`gm-choice-btn ${mode === 'save' ? 'is-selected' : ''}`}
          onClick={() => openPanel('save')}
        >
          {t('GUARDAR')}
        </button>
        <button
          type="button"
          className={`gm-choice-btn ${mode === 'restore' ? 'is-selected' : ''}`}
          onClick={() => openPanel('restore')}
        >
          {t('RESTAURAR')}
        </button>
      </div>
      {mode !== 'closed' && (
        <div className="gm-save-backup-panel">
          <textarea
            ref={field}
            className="gm-save-backup-code"
            aria-label={t('Código do progresso')}
            placeholder={t('Cole aqui o código que você guardou')}
            readOnly={mode === 'save'}
            value={text}
            spellCheck={false}
            onFocus={(e) => mode === 'save' && e.currentTarget.select()}
            onKeyDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              setText(e.target.value);
              setConfirming(false);
              setNotice('');
            }}
          />
          <button
            type="button"
            className="gm-choice-btn is-selected"
            disabled={mode === 'restore' && !text.trim()}
            onClick={mode === 'save' ? () => void copy() : restore}
          >
            {mode === 'save' ? t('COPIAR CÓDIGO') : confirming ? t('CONFIRMAR TROCA') : t('RESTAURAR PROGRESSO')}
          </button>
          <span className="gm-setting-desc" role="status">
            {notice}
          </span>
        </div>
      )}
    </div>
  );
};
