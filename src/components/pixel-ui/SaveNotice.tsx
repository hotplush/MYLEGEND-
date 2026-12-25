import React, { useEffect, useState } from 'react';
import { saveManager, type SaveProblem } from '../../engine/saveManager';
import { t } from '../../i18n';

const TEXT: Record<SaveProblem, string> = {
  full: t('Não consegui gravar seu progresso. Libere espaço no aparelho e guarde uma cópia em Configurações.'),
  newer: t('Este progresso é de uma versão mais nova. Atualize o jogo: até lá, nada novo será gravado.'),
  recovered: t('O progresso salvo estava com defeito. Voltei para a última cópia boa.'),
  damaged: t('Não consegui ler o progresso salvo. Se você guardou um código, use RESTAURAR em Configurações.'),
};

/** Aviso de problema com o progresso. Só aparece nos menus; um toque fecha. */
export const SaveNotice: React.FC = () => {
  const [problem, setProblem] = useState(saveManager.getProblem());
  const [closed, setClosed] = useState<SaveProblem | null>(null);
  useEffect(() => saveManager.subscribe(() => setProblem(saveManager.getProblem())), []);
  if (!problem || problem === closed) return null;
  return (
    <button type="button" className="gm-save-notice" role="alert" onClick={() => setClosed(problem)}>
      {TEXT[problem]} <b>{t('ENTENDI')}</b>
    </button>
  );
};
