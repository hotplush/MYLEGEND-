import React, { useState } from 'react';
import { DEV_MODE_AVAILABLE, saveManager } from '../../engine/saveManager';
import { soundEngine } from '../../audio/soundEngine';
import { t } from '../../i18n';

/** Não é segredo: só evita que alguém entre sem querer. */
const DEV_KEY = '2027';
export const DEV_MODE_TAPS = 5;

/** Aparece depois de tocar 5 vezes no título CONFIGURAÇÕES, ou sempre que o modo estiver ligado. */
export const DevModeRow: React.FC<{ asking: boolean }> = ({ asking }) => {
  const [on, setOn] = useState(() => saveManager.isDevMode());
  const [key, setKey] = useState('');
  const [wrong, setWrong] = useState(false);
  if (!DEV_MODE_AVAILABLE || (!on && !asking)) return null;

  const type = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, DEV_KEY.length);
    setWrong(false);
    setKey(digits);
    if (digits.length < DEV_KEY.length) return;
    setKey('');
    if (digits !== DEV_KEY) {
      soundEngine.playUiClick();
      setWrong(true);
      return;
    }
    soundEngine.playUiConfirm();
    saveManager.enterDevMode();
    setOn(true);
  };

  return (
    <div className="gm-setting-row gm-dev-row">
      <div className="gm-setting-copy">
        <span className="gm-setting-label">{t('MODO DESENVOLVEDOR')}</span>
        <span className="gm-setting-desc" role="status">
          {on
            ? t('Tudo aberto para testar. Seu progresso de verdade está guardado e volta ao sair')
            : wrong
              ? t('Senha errada. Tente de novo')
              : t('Digite a senha de 4 números')}
        </span>
      </div>
      {on ? (
        <button
          type="button"
          className="gm-choice-btn"
          onClick={() => {
            soundEngine.playUiClick();
            saveManager.leaveDevMode();
            setOn(false);
          }}
        >
          {t('SAIR DO MODO')}
        </button>
      ) : (
        <input
          className="gm-dev-key tabular-nums"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          aria-label={t('Senha do modo desenvolvedor')}
          value={key}
          onChange={(e) => type(e.currentTarget.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
      )}
    </div>
  );
};
