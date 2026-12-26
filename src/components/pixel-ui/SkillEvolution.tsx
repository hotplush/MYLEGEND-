import React, { useCallback, useEffect, useState } from 'react';
import type { CharacterId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { FIGHTER_MEDIA, getFighterActionIcons } from '../../data/fighterMedia';
import { SKILL_RULES, SKILL_TRACKS, getSkillTracks, nextStepCost, spentPoints } from '../../data/skillEvolution';
import { inputManager } from '../../engine/inputManager';
import { saveManager } from '../../engine/saveManager';
import { soundEngine } from '../../audio/soundEngine';
import { t } from '../../i18n';

/** Tela de evolução: 4 trilhas lado a lado, cada uma com o caminho inteiro à vista. */
export const SkillEvolution: React.FC<{ charId: CharacterId; onClose: () => void }> = ({ charId, onClose }) => {
  const [, refresh] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [justBought, setJustBought] = useState(-1);
  const spec = CHARACTERS_DB[charId];
  const icons = getFighterActionIcons(charId);
  const tracks = getSkillTracks(charId);
  const ranks = saveManager.getSkillRanks(charId);
  const points = saveManager.getSkillPoints(charId);
  const spent = spentPoints(ranks);
  const heads = [
    { label: 'ATK', name: t('ATAQUE E CARGA'), icon: icons.atk },
    { label: 'SP1', name: spec.specials[0].name, icon: icons.special1 },
    { label: 'SP2', name: spec.specials[1].name, icon: icons.special2 },
    { label: 'ULT', name: spec.specials[2].name, icon: icons.special3 },
  ];

  const close = useCallback(() => {
    soundEngine.playUiClick();
    onClose();
  }, [onClose]);
  const buy = useCallback(
    (track: number) => {
      setCursor(track);
      if (saveManager.evolveSkill(charId, track)) {
        soundEngine.playLootPickup('star');
        setJustBought(track);
        refresh((n) => n + 1);
      } else soundEngine.playUiClick();
    },
    [charId]
  );
  const reset = useCallback(() => {
    soundEngine.playUiConfirm();
    saveManager.resetSkills(charId);
    setJustBought(-1);
    refresh((n) => n + 1);
  }, [charId]);

  useEffect(() => {
    const step = (d: number) => {
      soundEngine.playUiClick();
      setCursor((c) => (c + d + SKILL_TRACKS) % SKILL_TRACKS);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1);
      else if (e.code === 'Enter' || e.code === 'Space') buy(cursor);
      else if (e.code === 'Escape' || e.code === 'KeyV') close();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'left') step(-1);
      else if (act === 'right') step(1);
      else if (act === 'confirm') buy(cursor);
      else if (act === 'back' || act === 'tabPrev') close();
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unsubPad();
    };
  }, [buy, close, cursor]);

  return (
    <div className="gm-evo" role="dialog" aria-label={t('Evolução dos golpes')}>
      <img className="gm-evo-bg" src={FIGHTER_MEDIA[charId]?.bannerSrc ?? ''} alt="" aria-hidden="true" />
      <header className="gm-evo-head">
        <button type="button" className="gm-sel-back-btn" onClick={close}>
          ‹ &nbsp;{t('VOLTAR')}
        </button>
        <h2 className="gm-map-title">{spec.name}</h2>
        <p className="gm-evo-points tabular-nums">
          <b>◆ {points}</b> {points === 1 ? t('ponto livre') : t('pontos livres')}
        </p>
      </header>

      <div className="gm-evo-tracks">
        {tracks.map((steps, i) => {
          const cost = nextStepCost(charId, i, ranks[i]);
          const lock = saveManager.getSkillLock(charId, i);
          const can = saveManager.canEvolveSkill(charId, i);
          return (
            <section key={i} className={`gm-evo-track ${cursor === i ? 'is-focus' : ''} ${lock ? 'is-locked' : ''}`}>
              <span className="gm-evo-orb">
                <img src={heads[i].icon} alt="" draggable={false} />
              </span>
              <span className="gm-evo-label">{heads[i].label}</span>
              <strong className="gm-evo-name">{heads[i].name}</strong>
              <ol className="gm-evo-steps">
                {steps.map((s, k) => (
                  <li
                    key={s.text}
                    className={`${k < ranks[i] ? 'is-on' : k === ranks[i] ? 'is-next' : ''} ${
                      justBought === i && k === ranks[i] - 1 ? 'is-new' : ''
                    }`}
                  >
                    <i aria-hidden="true">◆</i>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ol>
              <button type="button" className="gm-evo-buy tabular-nums" aria-disabled={!can} onClick={() => buy(i)}>
                {cost === null ? t('COMPLETO') : lock ? t`LIBERA NO NÍVEL ${lock}` : t`EVOLUIR · ◆ ${cost}`}
              </button>
            </section>
          );
        })}
      </div>

      <footer className="gm-evo-foot">
        <span>{t`Ganhe 1 ponto a cada nível deste lutador e 1 a cada ${SKILL_RULES.starsPerPoint} estrelas do mapa. Vale só na Horda.`}</span>
        <button type="button" className="gm-sel-subtle-btn is-gold" aria-disabled={spent === 0} onClick={reset}>
          {t('DEVOLVER PONTOS')}
        </button>
      </footer>
    </div>
  );
};
