import React, { useCallback, useEffect, useState } from 'react';
import { CHARACTERS_DB } from '../data/charactersDb';
import { FIGHTER_MEDIA } from '../data/fighterMedia';
import { HORDE_BIOMES } from '../data/hordeConfig';
import { LockIcon } from '../components/pixel-ui/LockIcon';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { soundEngine } from '../audio/soundEngine';

interface HordeMapSceneProps {
  onBack: () => void;
  onPlay: () => void;
}

/** Posição de cada bioma no mapa, em % da área (caminho em ziguezague). */
const NODE_POS = HORDE_BIOMES.map((_, i) => ({
  x: 7 + (86 / (HORDE_BIOMES.length - 1)) * i,
  y: i % 2 === 0 ? 62 : 20,
}));

const two = (n: number) => String(n).padStart(2, '0');

/** Abre no próximo desafio: o bioma escolhido ou, se já vencido, o primeiro aberto ainda não vencido. */
function initialBiome(): number {
  const { selected, cleared } = saveManager.getSave().campaign;
  if (!cleared[selected]) return selected;
  const next = HORDE_BIOMES.findIndex((_, i) => saveManager.isBiomeOpen(i) && !cleared[i]);
  return next < 0 ? selected : next;
}

export const HordeMapScene: React.FC<HordeMapSceneProps> = ({ onBack, onPlay }) => {
  const [cursor, setCursor] = useState(initialBiome);
  const { campaign } = saveManager.getSave();
  const biome = HORDE_BIOMES[cursor];
  const record = campaign.records[cursor];
  const isOpen = saveManager.isBiomeOpen(cursor);
  const totalStars = campaign.records.reduce((sum, r) => sum + r.stars.filter(Boolean).length, 0);

  const rewards = HORDE_BIOMES.flatMap((b) => (b.unlocks ? [b.unlocks] : []));
  const freeCount = 1 + rewards.filter((id) => saveManager.isFighterUnlocked(id)).length;
  const reward = biome.unlocks;

  const lockText =
    biome.waves.length === 0 ? 'Em breve' : `Conclua ${HORDE_BIOMES[cursor - 1]?.name ?? ''}`;
  const goals = [
    reward ? 'Vencer o desafio' : `Vencer as ${biome.waves.length} ondas`,
    `${Math.round(biome.stars.minHpRatio * 100)}% de vida no fim`,
    `Fazer um combo de ${biome.stars.minCombo}`,
  ];

  const pick = useCallback((i: number) => {
    soundEngine.playModeSwitch();
    setCursor(i);
  }, []);
  const play = useCallback(() => {
    if (!saveManager.isBiomeOpen(cursor)) {
      soundEngine.playUiClick();
      return;
    }
    soundEngine.playUiConfirm();
    saveManager.selectBiome(cursor);
    onPlay();
  }, [cursor, onPlay]);
  const back = useCallback(() => {
    soundEngine.playUiClick();
    onBack();
  }, [onBack]);

  useEffect(() => {
    soundEngine.startMenuBgm();
  }, []);

  useEffect(() => {
    const step = (d: number) => pick((cursor + d + HORDE_BIOMES.length) % HORDE_BIOMES.length);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1);
      else if (e.code === 'Enter' || e.code === 'Space') play();
      else if (e.code === 'Escape' || e.code === 'Backspace') back();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'left' || act === 'up') step(-1);
      else if (act === 'right' || act === 'down') step(1);
      else if (act === 'confirm') play();
      else if (act === 'back') back();
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [cursor, pick, play, back]);

  return (
    <div className="gm-map">
      <img
        key={biome.theme}
        className="gm-map-bg"
        src={`./backgrounds/${biome.theme}.jpg`}
        alt=""
        aria-hidden="true"
      />
      <div className="gm-map-scrim" aria-hidden="true" />

      <header className="gm-map-head">
        <button type="button" className="gm-sel-back-btn" onClick={back}>
          ‹ &nbsp;VOLTAR
        </button>
        <div className="gm-map-heading">
          <h1 className="gm-map-title">OS 7 BIOMAS</h1>
          <p className="tabular-nums">
            Derrote os lutadores para liberá-los · {freeCount} de {rewards.length + 1}
          </p>
        </div>
        <div className="gm-map-total tabular-nums" aria-label={`${totalStars} estrelas`}>
          ★ {totalStars}/{HORDE_BIOMES.length * 3}
        </div>
      </header>

      <div className="gm-map-path">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {NODE_POS.slice(1).map((pos, i) => (
            <line
              key={i}
              x1={NODE_POS[i].x}
              y1={NODE_POS[i].y}
              x2={pos.x}
              y2={pos.y}
              className={campaign.cleared[i] ? 'is-done' : ''}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {HORDE_BIOMES.map((b, i) => {
          const open = saveManager.isBiomeOpen(i);
          const stars = campaign.records[i].stars;
          return (
            <button
              key={b.id}
              type="button"
              className={`gm-map-node ${open ? 'is-open' : 'is-locked'} ${
                i === cursor ? 'is-selected' : ''
              } ${open && !campaign.cleared[i] ? 'is-next' : ''} ${b.id === 7 ? 'is-boss' : ''}`}
              style={{ left: `${NODE_POS[i].x}%`, top: `${NODE_POS[i].y}%` }}
              aria-label={`Bioma ${b.id}, ${b.name}${open ? '' : ', bloqueado'}${
                b.unlocks ? `, libera ${CHARACTERS_DB[b.unlocks].name}` : ''
              }`}
              aria-pressed={i === cursor}
              onClick={() => pick(i)}
            >
              <span className="gm-map-gem">
                <b>{two(b.id)}</b>
              </span>
              {b.unlocks && (
                <span
                  className={`gm-map-reward ${campaign.cleared[i] ? 'is-free' : ''} ${
                    NODE_POS[i].x > 80 ? 'is-left' : ''
                  }`}
                  aria-hidden="true"
                >
                  <img src={FIGHTER_MEDIA[b.unlocks]?.tileSrc} alt="" draggable={false} />
                  {!campaign.cleared[i] && <LockIcon />}
                </span>
              )}
              <span className="gm-map-stars" aria-hidden="true">
                {stars.map((on, k) => (
                  <i key={k} className={on ? 'is-on' : ''}>
                    ★
                  </i>
                ))}
              </span>
              <span className="gm-map-name">{b.name}</span>
            </button>
          );
        })}
      </div>

      <footer className="gm-map-foot">
        <div className="gm-map-info">
          <strong>
            {two(biome.id)} · {biome.name}
          </strong>
          {reward ? (
            <span className={`gm-map-prize ${campaign.cleared[cursor] ? 'is-free' : ''}`}>
              {campaign.cleared[cursor] ? 'Lutador liberado: ' : 'Derrote e libere: '}
              <b>{CHARACTERS_DB[reward].name}</b>
            </span>
          ) : (
            <em>{biome.subtitle}</em>
          )}
          <span className="tabular-nums">
            {record.bestTimeSec !== null
              ? `Melhor ${two(Math.floor(record.bestTimeSec / 60))}:${two(Math.floor(record.bestTimeSec % 60))} · ${record.bestScore} pontos`
              : biome.tip}
          </span>
        </div>
        <ul className="gm-map-goals">
          {goals.map((g, i) => (
            <li key={g} className={record.stars[i] ? 'is-on' : ''}>
              <i aria-hidden="true">★</i> {g}
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`gm-sel-confirm-btn gm-map-play ${isOpen ? '' : 'is-locked'}`}
          aria-disabled={!isOpen}
          onClick={play}
        >
          {isOpen ? 'JOGAR' : lockText}
        </button>
      </footer>
    </div>
  );
};
