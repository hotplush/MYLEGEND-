import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ArenaTheme, GameMode, InputDeviceType, SaveDataV2 } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  drawIntegratedFighterFrame,
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
  RENDER_SCALE,
} from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { soundEngine } from '../audio/soundEngine';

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
  { id: 'open_campaign', label: 'CAMPANHA', tag: 'horda · arcade' },
  { id: 'open_fight', label: 'FIGHT', tag: '1x1 · boss rush · dojo' },
  { id: 'gallery', label: 'GALERIA & TROFÉUS', tag: 'acervo' },
];

const CAMPAIGN_ENTRIES: TitleMenuEntry[] = [
  { id: 'horde', label: 'MODO HORDA', tag: '7 biomas · sobrevivência' },
  { id: 'arcade', label: 'MODO ARCADE', tag: '5 lutas · história' },
];

const FIGHT_ENTRIES: TitleMenuEntry[] = [
  { id: 'fight', label: 'FIGHT 1x1', tag: 'versus · cpu ou p2' },
  { id: 'boss_rush', label: 'BOSS RUSH', tag: '4 chefes · lote 03' },
  { id: 'training', label: 'TREINO SANDBOX', tag: 'dojo' },
];

/**
 * Tela de Título Enxuta — GRIMM MARÃ: The Cursed Bestiary
 * - Menu principal limpo com 3 entradas (Campanha, Fight, Galeria & Troféus)
 * - Submenus integrados no mesmo palco editorial (Campanha: Horda/Arcade; Fight: 1x1/Boss Rush/Treino)
 * - Cenário aleatório real das arenas de batalha ao fundo com lutadores à direita
 * - Engrenagem de Configurações no canto superior direito
 */
export const TitleScene: React.FC<TitleSceneProps> = ({
  onChooseMode,
  onOpenGallery,
  onOpenSettings,
  settingsOpen = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
        'Desbloqueie o Lote 03 (vença a Horda, zere o Arcade ou conquiste 3 vitórias 1x1).'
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new PixelArenaRenderer();
    void spriteNormalizer.preloadAll();

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.scale(RENDER_SCALE, RENDER_SCALE);
      ctx.imageSmoothingEnabled = false;
      const camX = Math.round(Math.sin(elapsed * 0.28) * 34);

      // Posiciona os 4 lutadores V2 no lado direito (livre do menu à esquerda)
      renderer.renderBackground(ctx, camX, dt, titleArenaTheme, [
        { x: 64, y: 0, width: 44, accentColor: '#2EE8E8' },
        { x: 142, y: 0, width: 38, accentColor: '#FF6A1A' },
        { x: 210, y: 0, width: 40, accentColor: '#48FF78' },
        { x: 278, y: 0, width: 40, accentColor: '#E6B84C' },
      ]);

      const reaper = spriteNormalizer.getCharacter('soul_reaper');
      const curupira = spriteNormalizer.getCharacter('curupira');
      const musg = spriteNormalizer.getCharacter('musg');
      const cuca = spriteNormalizer.getCharacter('cuca');
      const fIdx = Math.floor(elapsed * 7);

      const drawFighter = (
        char: ReturnType<typeof spriteNormalizer.getCharacter>,
        worldX: number,
        facing: 1 | -1
      ) => {
        if (!char) return;
        const fr = char.sheets.idle.frames[fIdx % char.sheets.idle.frames.length];
        if (!fr) return;
        ctx.save();
        const isHd = fr.canvas.width > fr.drawWidth * 1.2;
        ctx.imageSmoothingEnabled = isHd;
        if (isHd) {
          ctx.imageSmoothingQuality = 'high';
        }
        ctx.translate(Math.round(worldX - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
        if (facing === -1) ctx.scale(-1, 1);
        drawIntegratedFighterFrame(
          ctx,
          fr.canvas,
          -fr.anchorOffsetX,
          -fr.anchorOffsetY,
          fr.drawWidth,
          fr.drawHeight,
          titleArenaTheme,
          1,
          false
        );
        ctx.restore();
      };

      drawFighter(reaper, 64, -1);
      drawFighter(curupira, 142, -1);
      drawFighter(musg, 210, -1);
      drawFighter(cuca, 278, -1);

      renderer.renderForegroundParallax(ctx, camX, dt);
      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [titleArenaTheme]);

  const hints = inputManager.getHints(activeDevice);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH * RENDER_SCALE}
        height={LOGICAL_HEIGHT * RENDER_SCALE}
        className="pixel-canvas is-cover is-hd"
      />
      <div className="gm-title-scrim" aria-hidden="true" />

      <div className="gm-title-screen" onPointerDown={() => soundEngine.startMenuBgm()}>
        <button
          type="button"
          className="gm-gear-btn"
          aria-label="Configurações"
          title="Configurações"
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
                <span>{submenu === 'campaign' ? 'CAMPANHA' : 'FIGHT'}</span>
                <span className="gm-title-sub-kicker-rule" aria-hidden="true" />
              </div>
              <p className="gm-title-sub-desc">
                {submenu === 'campaign'
                  ? 'Escolha sua jornada pelos biomas amaldiçoados de Grimm Marã.'
                  : 'Duelos diretos, desafios de chefes ou treino livre no dojo.'}
              </p>
            </div>
          )}

          <nav
            className={`gm-title-nav is-compact ${submenu !== 'root' ? 'is-sub' : ''}`}
            role="menu"
            aria-label={
              submenu === 'campaign'
                ? 'Modos de Campanha'
                : submenu === 'fight'
                  ? 'Modos de Luta'
                  : 'Menu Principal'
            }
          >
            {activeEntries.map((entry, idx) => {
              const locked = entry.id === 'boss_rush' && !saveData.lote03Unlocked;
              const focused = focusIdx === idx;
              const tagText =
                entry.id === 'gallery'
                  ? `${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length}`
                  : locked
                    ? `${entry.tag} · bloqueado`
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
              ‹ &nbsp;VOLTAR
            </button>
          )}

          {lockNotice && (
            <div className="gm-title-lock-msg" role="status">
              {lockNotice}
            </div>
          )}
        </div>

        <footer className="gm-title-footer">{hints.controlsStrip}</footer>
      </div>
    </>
  );
};
