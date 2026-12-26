import React, { useCallback, useEffect, useState } from 'react';
import { CHARACTERS_DB } from '../data/charactersDb';
import { FIGHTER_MEDIA } from '../data/fighterMedia';
import { HORDE_BIOMES, HORDE_CHESTS, HORDE_DIFFICULTIES, HORDE_ENDLESS } from '../data/hordeConfig';
import { STAGE_RULES } from '../data/stageRules';
import { ChestIcon } from '../components/pixel-ui/ChestIcon';
import { RewardReveal, getRelicReward } from '../components/pixel-ui/RewardReveal';
import { LockIcon } from '../components/pixel-ui/LockIcon';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { t } from '../i18n';

interface HordeMapSceneProps {
  /** Volta para o mapa com a Horda Infinita escolhida */
  startEndless?: boolean;
  onBack: () => void;
  onPlay: (endless: boolean) => void;
}

/** A última parada do mapa é a Horda Infinita. */
const ENDLESS = HORDE_BIOMES.length;
const STOPS = ENDLESS + 1;

/** Posição de cada parada no mapa, em % da área (caminho em ziguezague). */
const NODE_POS = Array.from({ length: STOPS }, (_, i) => ({
  x: 6 + (88 / (STOPS - 1)) * i,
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

export const HordeMapScene: React.FC<HordeMapSceneProps> = ({ startEndless, onBack, onPlay }) => {
  const [cursor, setCursor] = useState(() =>
    startEndless && saveManager.isEndlessOpen() ? ENDLESS : initialBiome()
  );
  const endless = cursor === ENDLESS;
  const { campaign } = saveManager.getSave();
  const biome = HORDE_BIOMES[endless ? 0 : cursor];
  const rule = STAGE_RULES[biome.theme];
  const record = campaign.records[endless ? 0 : cursor];
  const isOpen = endless ? saveManager.isEndlessOpen() : saveManager.isBiomeOpen(cursor);
  const totalStars = saveManager.getTotalStars();
  /** Relíquia na tela (baú recém-aberto) */
  const [relic, setRelic] = useState<number | null>(null);
  const chest = HORDE_CHESTS[campaign.chests];
  const chestReady = saveManager.isChestReady();
  const chestText = !chest
    ? t('3 relíquias')
    : chestReady
      ? t('Abrir baú')
      : t`Baú: ${chest.stars - totalStars === 1 ? 'falta' : 'faltam'} ${chest.stars - totalStars}★`;
  const openChest = useCallback(() => {
    const got = saveManager.openChest();
    if (got < 0) {
      soundEngine.playUiClick();
      return;
    }
    soundEngine.playUiConfirm();
    setRelic(got);
  }, []);

  const theme = endless ? HORDE_ENDLESS.themes[HORDE_ENDLESS.themes.length - 1] : biome.theme;
  const topIdx = HORDE_DIFFICULTIES.findIndex((d) => d.id === record.topDifficulty);
  const harder = HORDE_DIFFICULTIES[topIdx + 1];

  const rewards = HORDE_BIOMES.flatMap((b) => (b.unlocks ? [b.unlocks] : []));
  const freeCount = 1 + rewards.filter((id) => saveManager.isFighterUnlocked(id)).length;
  const reward = biome.unlocks;

  const lockText = endless
    ? t`Conclua ${HORDE_BIOMES[HORDE_ENDLESS.unlockBiome - 1].name}`
    : biome.waves.length === 0 ? t('Em breve') : t`Conclua ${HORDE_BIOMES[cursor - 1]?.name ?? ''}`;
  const goals = [
    reward ? t('Vencer o desafio') : t`Vencer as ${biome.waves.length} ondas`,
    t`${Math.round(biome.stars.minHpRatio * 100)}% de vida no fim`,
    t`Fazer um combo de ${biome.stars.minCombo}`,
  ];

  const pick = useCallback((i: number) => {
    soundEngine.playModeSwitch();
    setCursor(i);
  }, []);
  const play = useCallback(() => {
    if (!isOpen) {
      soundEngine.playUiClick();
      return;
    }
    soundEngine.playUiConfirm();
    if (!endless) saveManager.selectBiome(cursor);
    onPlay(endless);
  }, [cursor, endless, isOpen, onPlay]);
  const back = useCallback(() => {
    soundEngine.playUiClick();
    onBack();
  }, [onBack]);

  useEffect(() => {
    soundEngine.startMenuBgm();
  }, []);

  useEffect(() => {
    if (relic !== null) return; // a tela da relíquia tem os próprios controles
    const step = (d: number) => pick((cursor + d + STOPS) % STOPS);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1);
      else if (e.code === 'Enter' || e.code === 'Space') play();
      else if (e.code === 'KeyB') openChest();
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
      else if (act === 'tabNext' || act === 'tabPrev') openChest();
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [cursor, relic, pick, play, back, openChest]);

  return (
    <div className="gm-map">
      <img
        key={theme}
        className="gm-map-bg"
        src={`./backgrounds/${theme}.jpg`}
        alt=""
        aria-hidden="true"
      />
      <div className="gm-map-scrim" aria-hidden="true" />

      <header className="gm-map-head">
        <button type="button" className="gm-sel-back-btn" onClick={back}>
          ‹ &nbsp;{t('VOLTAR')}
        </button>
        <div className="gm-map-heading">
          <h1 className="gm-map-title">{t('OS 7 BIOMAS')}</h1>
          <p className="tabular-nums">
            {t('Derrote os lutadores para liberá-los ·')} {freeCount} {t('de')} {rewards.length + 1}
          </p>
        </div>
        <button
          type="button"
          className={`gm-map-chest tabular-nums ${chestReady ? 'is-ready' : ''}`}
          aria-label={t`${totalStars} estrelas. ${chestText}`}
          onClick={openChest}
        >
          <span>
            <b>
              ★ {totalStars}/{HORDE_BIOMES.length * 3}
            </b>
            {chestText}
          </span>
          <ChestIcon gem={chest ? undefined : HORDE_CHESTS[2].gem} />
        </button>
      </header>

      <div className="gm-map-path">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {NODE_POS.slice(1, ENDLESS).map((pos, i) => (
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
              } ${open && !campaign.cleared[i] ? 'is-next' : ''} is-top-${campaign.records[i].topDifficulty ?? 'none'} ${b.id === 7 ? 'is-boss' : ''}`}
              style={{ left: `${NODE_POS[i].x}%`, top: `${NODE_POS[i].y}%` }}
              aria-label={t`Bioma ${b.id}, ${b.name}${open ? '' : t(', bloqueado')}${
                b.unlocks ? t`, libera ${CHARACTERS_DB[b.unlocks].name}` : ''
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
        <button
          type="button"
          className={`gm-map-node is-endless ${saveManager.isEndlessOpen() ? 'is-open' : 'is-locked'} ${
            endless ? 'is-selected' : ''
          }`}
          style={{ left: `${NODE_POS[ENDLESS].x}%`, top: `${NODE_POS[ENDLESS].y}%` }}
          aria-label={`${t('HORDA INFINITA')}${saveManager.isEndlessOpen() ? '' : t(', bloqueado')}`}
          aria-pressed={endless}
          onClick={() => pick(ENDLESS)}
        >
          <span className="gm-map-gem">
            <b>∞</b>
          </span>
          <span className="gm-map-stars tabular-nums" aria-hidden="true">
            {campaign.endless.bestWave > 0 && t`onda ${campaign.endless.bestWave}`}
          </span>
          <span className="gm-map-name">{t('HORDA INFINITA')}</span>
        </button>
      </div>

      <footer className="gm-map-foot">
        {endless ? (
          <div className="gm-map-info">
            <strong>{t('HORDA INFINITA')}</strong>
            <em>{t('Até onde você aguenta?')}</em>
            <span className="tabular-nums">
              {campaign.endless.bestWave > 0
                ? t`Recorde: onda ${campaign.endless.bestWave} · ${campaign.endless.bestScore} pontos`
                : t('Ainda sem recorde')}
            </span>
          </div>
        ) : (
        <div className="gm-map-info">
          <strong>
            {two(biome.id)} · {biome.name}
          </strong>
          {topIdx >= 0 && saveManager.isDevMode() ? (
            <span className="gm-map-prize">
              {t('Vencido no')} <b>{HORDE_DIFFICULTIES[topIdx].name}</b>
              {harder && ` · ${harder.name}: +${Math.round((harder.xpMult - 1) * 100)}% XP`}
            </span>
          ) : reward && topIdx < 0 ? (
            <span className="gm-map-prize">
              {t('Derrote e libere:')}{' '}
              <b>{CHARACTERS_DB[reward].name}</b>
            </span>
          ) : (
            <em>{biome.subtitle}</em>
          )}
          <span className="tabular-nums">
            {record.bestTimeSec !== null
              ? t`Melhor ${two(Math.floor(record.bestTimeSec / 60))}:${two(Math.floor(record.bestTimeSec % 60))} · ${record.bestScore} pontos`
              : biome.tip}
          </span>
          <span className="gm-map-rule">
            <b>{rule.name}</b> {rule.text}
          </span>
        </div>
        )}
        <ul className="gm-map-goals">
          {endless
            ? [
                t('Uma bênção nova a cada onda'),
                t('Um desafiante a cada 5 ondas'),
                t('Recorde e XP salvos a cada onda'),
              ].map((rule) => <li key={rule}>{rule}</li>)
            : goals.map((g, i) => (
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
          {isOpen ? t('JOGAR') : lockText}
        </button>
      </footer>

      {relic !== null && (
        <RewardReveal rewards={[getRelicReward(relic)]} onDone={() => setRelic(null)} />
      )}
    </div>
  );
};
