import React, { useEffect, useMemo, useState } from 'react';
import type { ArenaTheme, GameMode, InputDeviceType, SaveDataV2 } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { soundEngine } from '../audio/soundEngine';
import { t } from '../i18n';

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  settingsOpen?: boolean;
}

type TitleSubmenu = 'root' | 'campaign' | 'fight';
type TitleEntryAction = GameMode | 'gallery' | 'open_campaign' | 'open_fight';

interface TitleMenuEntry {
  id: TitleEntryAction;
  label: string;
  tag: string;
}

const TITLE_ARENA_POOL: ArenaTheme[] = [
  'gothic_castle',
  'gothic_jungle',
  'gothic_oasis',
  'crimson_citadel',
  'crystal_cavern',
  'sunset_abyss',
  'enchanted_igapo',
];

const ROOT_ENTRIES: TitleMenuEntry[] = [
  { id: 'open_campaign', label: t('CAMPANHA'), tag: t('horda · arcade') },
  { id: 'open_fight', label: 'FIGHT', tag: t('1x1 · boss rush · dojo') },
  { id: 'gallery', label: t('GALERIA & TROFÉUS'), tag: 'acervo' },
];

const CAMPAIGN_ENTRIES: TitleMenuEntry[] = [
  { id: 'horde', label: t('MODO HORDA'), tag: t('7 biomas · libere lutadores') },
  { id: 'arcade', label: t('MODO ARCADE'), tag: t('5 lutas · história') },
];

const FIGHT_ENTRIES: TitleMenuEntry[] = [
  { id: 'fight', label: t('FIGHT 1x1'), tag: t('versus · cpu ou p2') },
  { id: 'boss_rush', label: 'BOSS RUSH', tag: t('4 chefes · lote 03') },
  { id: 'training', label: t('TREINO SANDBOX'), tag: 'dojo' },
];

/**
 * Tela de Título Enxuta — GRIMM MARÃ: The Cursed Bestiary
 * - Menu principal limpo com 3 entradas (Campanha, Fight, Galeria & Troféus)
 * - Submenus integrados no mesmo palco editorial (Campanha: Horda/Arcade; Fight: 1x1/Boss Rush/Treino)
 * - Só a arte de fundo, parada: nada de sprites ou canvas aqui, para abrir rápido no celular
 * - Engrenagem de Configurações no canto superior direito
 */
export const TitleScene: React.FC<TitleSceneProps> = ({
  onChooseMode,
  onOpenGallery,
  onOpenSettings,
  settingsOpen = false,
}) => {
  const [submenu, setSubmenu] = useState<TitleSubmenu>('root');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );
  const [saveData, setSaveData] = useState<SaveDataV2>(() => saveManager.getSave());

  const titleArenaTheme = useMemo<ArenaTheme>(
    () => TITLE_ARENA_POOL[Math.floor(Math.random() * TITLE_ARENA_POOL.length)],
    []
  );

  const activeEntries =
    submenu === 'campaign'
      ? CAMPAIGN_ENTRIES
      : submenu === 'fight'
        ? FIGHT_ENTRIES
        : ROOT_ENTRIES;

  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubSave = saveManager.subscribe(setSaveData);
    return () => {
      unsubDev();
      unsubSave();
    };
  }, []);

  const returnToRoot = () => {
    soundEngine.playUiClick();
    setLockNotice(null);
    setFocusIdx(submenu === 'fight' ? 1 : 0);
    setSubmenu('root');
  };

  const activateEntry = (entry: TitleMenuEntry) => {
    if (entry.id === 'open_campaign') {
      soundEngine.playUiConfirm();
      setLockNotice(null);
      setSubmenu('campaign');
      setFocusIdx(0);
      return;
    }
    if (entry.id === 'open_fight') {
      soundEngine.playUiConfirm();
      setLockNotice(null);
      setSubmenu('fight');
      setFocusIdx(0);
      return;
    }
    if (entry.id === 'boss_rush' && !saveData.lote03Unlocked) {
      soundEngine.playUiClick();
      setLockNotice(
        t('Desbloqueie o Lote 03 (vença a Horda, zere o Arcade ou conquiste 3 vitórias 1x1).')
      );
      return;
    }
    soundEngine.playUiConfirm();
    setLockNotice(null);
    if (entry.id === 'gallery') {
      onOpenGallery();
    } else {
      onChooseMode(entry.id);
    }
  };

  useEffect(() => {
    if (settingsOpen) return;

    const len = activeEntries.length;

    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.startMenuBgm();
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + len) % len);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % len);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        const item = activeEntries[focusIdx] ?? activeEntries[0];
        if (item) activateEntry(item);
      } else if ((e.code === 'Escape' || e.code === 'Backspace') && submenu !== 'root') {
        e.preventDefault();
        returnToRoot();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      soundEngine.startMenuBgm();
      if (act === 'up' || act === 'left') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + len) % len);
      } else if (act === 'down' || act === 'right') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % len);
      } else if (act === 'confirm') {
        const item = activeEntries[focusIdx] ?? activeEntries[0];
        if (item) activateEntry(item);
      } else if (act === 'back' && submenu !== 'root') {
        returnToRoot();
      } else if (act === 'pause') {
        soundEngine.playUiClick();
        onOpenSettings();
      }
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [
    settingsOpen,
    submenu,
    focusIdx,
    activeEntries,
    saveData.lote03Unlocked,
    onChooseMode,
    onOpenGallery,
    onOpenSettings,
  ]);

  const hints = inputManager.getHints(activeDevice);

  return (
    <>
      <img
        className="gm-title-bg"
        src={`./backgrounds/${titleArenaTheme}.jpg`}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <div className="gm-title-scrim" aria-hidden="true" />

      <div className="gm-title-screen" onPointerDown={() => soundEngine.startMenuBgm()}>
        <button
          type="button"
          className="gm-gear-btn"
          aria-label={t('Configurações')}
          title={t('Configurações')}
          onClick={() => {
            soundEngine.playUiClick();
            onOpenSettings();
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>

        <div className="gm-title-left">
          <header className="gm-title-header">
            <h1 className="gm-title-wordmark">GRIMM MARÃ</h1>
            <p className="gm-title-subtitle">THE CURSED BESTIARY</p>
            <div className="gm-title-rule" aria-hidden="true" />
          </header>

          {submenu !== 'root' && (
            <div className="gm-title-sub-header">
              <div className="gm-title-sub-kicker">
                <span>{submenu === 'campaign' ? t('CAMPANHA') : 'FIGHT'}</span>
                <span className="gm-title-sub-kicker-rule" aria-hidden="true" />
              </div>
              <p className="gm-title-sub-desc">
                {submenu === 'campaign'
                  ? t('Escolha sua jornada pelos biomas amaldiçoados de Grimm Marã.')
                  : t('Duelos diretos, desafios de chefes ou treino livre no dojo.')}
              </p>
            </div>
          )}

          <nav
            className={`gm-title-nav is-compact ${submenu !== 'root' ? 'is-sub' : ''}`}
            role="menu"
            aria-label={
              submenu === 'campaign'
                ? t('Modos de Campanha')
                : submenu === 'fight'
                  ? t('Modos de Luta')
                  : t('Menu Principal')
            }
          >
            {activeEntries.map((entry, idx) => {
              const locked = entry.id === 'boss_rush' && !saveData.lote03Unlocked;
              const focused = focusIdx === idx;
              const tagText =
                entry.id === 'gallery'
                  ? `${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length}`
                  : locked
                    ? t`${entry.tag} · bloqueado`
                    : entry.tag;

              return (
                <button
                  key={entry.id}
                  type="button"
                  role="menuitem"
                  className={`gm-title-item ${focused ? 'is-active' : ''} ${
                    locked ? 'is-locked' : ''
                  }`}
                  onMouseEnter={() => setFocusIdx(idx)}
                  onFocus={() => setFocusIdx(idx)}
                  onClick={() => {
                    setFocusIdx(idx);
                    activateEntry(entry);
                  }}
                >
                  <span className="gm-title-diamond" aria-hidden="true" />
                  <span className="gm-title-item-label">{entry.label}</span>
                  <span className="gm-title-item-tag">{tagText}</span>
                </button>
              );
            })}
          </nav>

          {submenu !== 'root' && (
            <button type="button" className="gm-title-back-btn" onClick={returnToRoot}>
              ‹ &nbsp;{t('VOLTAR')}
            </button>
          )}

          {lockNotice && (
            <div className="gm-title-lock-msg" role="status">
              {lockNotice}
            </div>
          )}
        </div>

        <footer className="gm-title-footer">
          {saveManager.isDevMode() ? t('MODO DESENVOLVEDOR LIGADO · saia em Configurações') : hints.controlsStrip}
        </footer>
      </div>
    </>
  );
};
