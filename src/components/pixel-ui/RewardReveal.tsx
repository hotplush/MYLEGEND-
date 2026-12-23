import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterId, HordeResult } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { FIGHTER_MEDIA, getFighterActionIcons } from '../../data/fighterMedia';
import { HORDE_BIOMES, HORDE_CHESTS } from '../../data/hordeConfig';
import { ChestIcon } from './ChestIcon';
import { inputManager } from '../../engine/inputManager';
import { soundEngine } from '../../audio/soundEngine';
import { t } from '../../i18n';

export interface Reward {
  kind: 'fighter' | 'move' | 'biome' | 'chest';
  kicker: string;
  title: string;
  text: string;
  art: string;
  bg: string;
  /** Só no baú aberto: cor da relíquia */
  gem?: string;
}

/** Relíquia que saiu do baú. */
export function getRelicReward(index: number): Reward {
  const chest = HORDE_CHESTS[index];
  return {
    kind: 'chest',
    kicker: t`Relíquia ${index + 1} de ${HORDE_CHESTS.length} · só na Horda`,
    title: chest.relic,
    text: chest.text,
    art: '',
    bg: './backgrounds/gothic_castle.jpg',
    gem: chest.gem,
  };
}

/** Tudo o que a vitória liberou, na ordem em que aparece. */
export function getHordeRewards(result: HordeResult | undefined, p1Id: CharacterId): Reward[] {
  if (!result) return [];
  const rewards: Reward[] = [];
  if (result.newFighter) {
    const spec = CHARACTERS_DB[result.newFighter];
    const media = FIGHTER_MEDIA[result.newFighter];
    const art = media?.bannerSrc ?? media?.tileSrc ?? spec.portraitSrc ?? '';
    rewards.push({
      kind: 'fighter',
      kicker: t('Novo lutador'),
      title: spec.name,
      text: t('Já pode ser escolhido em todos os modos.'),
      art,
      bg: art,
    });
  }
  const p1 = CHARACTERS_DB[p1Id];
  const icons = getFighterActionIcons(p1Id);
  for (const slot of result.level.newMoveSlots) {
    rewards.push({
      kind: 'move',
      kicker: t`Golpe novo · ${p1.name}`,
      title: p1.specials[slot].name,
      text: p1.specials[slot].description,
      art: [icons.special1, icons.special2, icons.special3][slot],
      bg: FIGHTER_MEDIA[p1Id]?.bannerSrc ?? '',
    });
  }
  if (result.openedBiome !== null) {
    const biome = HORDE_BIOMES[result.openedBiome];
    const art = `./backgrounds/${biome.theme}.jpg`;
    rewards.push({
      kind: 'biome',
      kicker: t`Novo bioma · ${String(biome.id).padStart(2, '0')}`,
      title: biome.name,
      text: biome.tip,
      art,
      bg: art,
    });
  }
  if (result.chestReady) {
    rewards.push({
      kind: 'chest',
      kicker: t('Estrelas suficientes'),
      title: t('Baú pronto'),
      text: t('Volte ao mapa e toque no baú para abrir.'),
      art: '',
      bg: './backgrounds/gothic_castle.jpg',
    });
  }
  return rewards;
}

/** Um prêmio por tela, grande, antes do resultado. Ignora toques no começo para não pular sem querer. */
export const RewardReveal: React.FC<{ rewards: Reward[]; onDone: () => void }> = ({
  rewards,
  onDone,
}) => {
  const [index, setIndex] = useState(0);
  const shownAt = useRef(0);
  const reward = rewards[index];

  useEffect(() => {
    shownAt.current = performance.now();
    soundEngine.playLootPickup('star');
  }, [index]);

  const next = useCallback(() => {
    if (performance.now() - shownAt.current < 800) return;
    soundEngine.playUiConfirm();
    if (index + 1 < rewards.length) setIndex(index + 1);
    else onDone();
  }, [index, rewards.length, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!['Enter', 'Space', 'Escape'].includes(e.code) || e.repeat) return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'confirm' || act === 'pause') next();
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unsubPad();
    };
  }, [next]);

  return (
    <button type="button" className={`gm-reveal is-${reward.kind}`} onClick={next}>
      <img key={`bg${index}`} className="gm-reveal-bg" src={reward.bg} alt="" aria-hidden="true" />
      <span className="gm-reveal-body" key={index}>
        {reward.kind === 'chest' ? (
          <span className="gm-reveal-art">
            <ChestIcon gem={reward.gem} />
          </span>
        ) : (
          <img className="gm-reveal-art" src={reward.art} alt="" draggable={false} />
        )}
        <span className="gm-reveal-copy">
          <span className="gm-reveal-kicker">{reward.kicker}</span>
          <strong>{reward.title}</strong>
          <span className="gm-reveal-text">{reward.text}</span>
          <span className="gm-reveal-next tabular-nums">
            {t('Toque para continuar')}{rewards.length > 1 ? t` · ${index + 1} de ${rewards.length}` : ''}
          </span>
        </span>
      </span>
    </button>
  );
};
