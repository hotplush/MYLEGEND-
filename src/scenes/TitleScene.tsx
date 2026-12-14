import React, { useEffect, useRef, useState } from 'react';
import type { GameMode, InputDeviceType, SaveDataV2 } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
} from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { inputManager } from '../engine/inputManager';
import { saveManager } from '../engine/saveManager';
import { soundEngine } from '../audio/soundEngine';
import {
  GothicDivider,
  GothicGem,
  GothicPixelIcon,
  TitleLogoEmblem,
  type GothicIconKind,
} from '../components/pixel-ui/GothicChrome';

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
  onOpenGallery: () => void;
}

type TitleMenuAction = GameMode | 'gallery';

interface TitleMenuEntry {
  id: TitleMenuAction;
  label: string;
  tag: string;
  icon: GothicIconKind;
  variant: 'primary' | 'gold' | 'amethyst' | 'obsidian';
}

const MENU_ENTRIES: TitleMenuEntry[] = [
  {
    id: 'horde',
    label: 'MODO HORDA · 7 BIOMAS',
    tag: 'CAMPANHA',
    icon: 'crown',
    variant: 'primary',
  },
  {
    id: 'arcade',
    label: 'MODO ARCADE · 5 LUTAS',
    tag: 'HISTÓRIA',
    icon: 'play',
    variant: 'amethyst',
  },
  {
    id: 'fight',
    label: 'FIGHT 1x1 · CPU OU P2',
    tag: 'VERSUS',
    icon: 'sword',
    variant: 'gold',
  },
  {
    id: 'boss_rush',
    label: 'BOSS RUSH · 4 CHEFES',
    tag: 'LOTE 03',
    icon: 'claw',
    variant: 'obsidian',
  },
  {
    id: 'training',
    label: 'TREINO SANDBOX',
    tag: 'DOJO',
    icon: 'shield',
    variant: 'obsidian',
  },
  {
    id: 'gallery',
    label: 'GALERIA & TROFÉUS',
    tag: 'ACERVO',
    icon: 'crystal',
    variant: 'obsidian',
  },
];

/**
 * Menu Inicial Esculpido GRIMM MARÃ — The Cursed Bestiary:
 * - Arena viva em tela cheia com vinheta atmosférica e 4 lutadores respirando em 7 FPS
 * - Emblema SVG esculpido (`TitleLogoEmblem`) em ferro escuro, ouro envelhecido e ametista
 * - Botões assimétricos em lâmina/estandarte cobrindo Horda, Arcade, 1x1, Boss Rush, Treino e Galeria
 */
export const TitleScene: React.FC<TitleSceneProps> = ({ onChooseMode, onOpenGallery }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );
  const [saveData, setSaveData] = useState<SaveDataV2>(() => saveManager.getSave());

  useEffect(() => {
    const unsubDev = inputManager.subscribeDevice(setActiveDevice);
    const unsubSave = saveManager.subscribe(setSaveData);
    return () => {
      unsubDev();
      unsubSave();
    };
  }, []);

  const activateEntry = (entry: TitleMenuEntry) => {
    if (entry.id === 'boss_rush' && !saveData.lote03Unlocked) {
      soundEngine.playUiClick();
      setLockNotice('DESBLOQUEIE O LOTE 03 (VENÇA A HORDA, ZERE O ARCADE OU 3 VITÓRIAS 1x1)');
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
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.startMenuBgm();
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 2 + MENU_ENTRIES.length) % MENU_ENTRIES.length);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 2) % MENU_ENTRIES.length);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + MENU_ENTRIES.length) % MENU_ENTRIES.length);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % MENU_ENTRIES.length);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        activateEntry(MENU_ENTRIES[focusIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      soundEngine.startMenuBgm();
      if (act === 'up') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 2 + MENU_ENTRIES.length) % MENU_ENTRIES.length);
      } else if (act === 'down') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 2) % MENU_ENTRIES.length);
      } else if (act === 'left') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + MENU_ENTRIES.length) % MENU_ENTRIES.length);
      } else if (act === 'right') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % MENU_ENTRIES.length);
      } else if (act === 'confirm' || act === 'pause') {
        activateEntry(MENU_ENTRIES[focusIdx]);
      }
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  });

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

      ctx.imageSmoothingEnabled = false;
      const camX = Math.round(Math.sin(elapsed * 0.34) * 52);

      renderer.renderBackground(ctx, camX, dt, 'gothic_castle', [
        { x: -242, y: 0, width: 34, accentColor: '#FF6A1A' },
        { x: -180, y: 0, width: 36, accentColor: '#48FF78' },
        { x: 186, y: 0, width: 38, accentColor: '#2EE8E8' },
        { x: 248, y: 0, width: 32, accentColor: '#FF2A9D' },
      ]);

      const curupira = spriteNormalizer.getCharacter('curupira');
      const musg = spriteNormalizer.getCharacter('musg');
      const reaper = spriteNormalizer.getCharacter('soul_reaper');
      const crab = spriteNormalizer.getCharacter('neon_crab');
      const fIdx = Math.floor(elapsed * 7);

      if (curupira) {
        const fr = curupira.sheets.idle.frames[fIdx % curupira.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(-242 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (musg) {
        const fr = musg.sheets.idle.frames[fIdx % musg.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(-180 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (reaper) {
        const fr = reaper.sheets.idle.frames[fIdx % reaper.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(186 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.scale(-1, 1);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (crab) {
        const fr = crab.sheets.idle.frames[fIdx % crab.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(248 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.scale(-1, 1);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }

      renderer.renderForegroundParallax(ctx, camX, dt);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const hints = inputManager.getHints(activeDevice);
  const bestOverallCombo = Object.values(saveData.characterStats).reduce(
    (max, st) => Math.max(max, st.bestCombo),
    0
  );

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="pixel-canvas"
      />
      <div className="gm-title-vignette" aria-hidden="true" />

      <div className="title-overlay gm-title-overlay" onPointerDown={() => soundEngine.startMenuBgm()}>
        <div className="gm-title-stage-stack">
          <div className="gm-title-logo-float">
            <TitleLogoEmblem />
          </div>

          <div className="gm-title-menu-frame">
            <div className="gm-blade-menu" role="menu" aria-label="Menu Principal">
              {MENU_ENTRIES.map((entry, idx) => {
                const locked = entry.id === 'boss_rush' && !saveData.lote03Unlocked;
                const focused = focusIdx === idx;
                const badgeText =
                  entry.id === 'gallery'
                    ? `${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length}`
                    : locked
                      ? '🔒'
                      : entry.tag;

                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="menuitem"
                    className={`gm-blade-btn is-${entry.variant} ${focused ? 'is-focused' : ''} ${
                      locked ? 'is-locked' : ''
                    }`}
                    onMouseEnter={() => setFocusIdx(idx)}
                    onClick={() => {
                      setFocusIdx(idx);
                      activateEntry(entry);
                    }}
                  >
                    <span className="gm-blade-lead" aria-hidden="true">
                      <GothicPixelIcon kind={locked ? 'lock' : entry.icon} size={15} />
                    </span>
                    <span className="gm-blade-label font-arcade">{entry.label}</span>
                    <span className="gm-blade-tag font-arcade tabular-nums">{badgeText}</span>
                  </button>
                );
              })}
            </div>

            {lockNotice && (
              <div className="gm-title-lock-notice font-pixel" role="status">
                {lockNotice}
              </div>
            )}

            <div className="title-records-strip gm-records-strip" aria-label="Recordes e Progresso">
              <div className="title-record-cell">
                <span className="title-rec-lbl font-pixel">HORDA (7 BIOMAS)</span>
                <span className="title-rec-val font-arcade tabular-nums">
                  {saveData.hordeHighScore.toLocaleString('pt-BR')} · F{saveData.hordeMaxStage}-O
                  {saveData.hordeMaxWave}
                </span>
              </div>
              <div className="title-record-cell">
                <span className="title-rec-lbl font-pixel">1x1 · ARCADE · MAX</span>
                <span className="title-rec-val font-arcade tabular-nums">
                  {saveData.totalFightWins}V · {saveData.arcadeClearedCharacters.length}/4 · {bestOverallCombo}H
                </span>
              </div>
              <div className="title-record-cell">
                <span className="title-rec-lbl font-pixel">LOTE 03 &amp; TROFÉUS</span>
                <span
                  className={`title-rec-val font-arcade tabular-nums ${
                    saveData.lote03Unlocked ? 'is-unlocked' : ''
                  }`}
                >
                  <GothicGem color={saveData.lote03Unlocked ? 'gold' : 'amethyst'} size={10} />{' '}
                  {saveData.lote03Unlocked
                    ? `ABERTO (${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length})`
                    : `${Math.min(3, saveData.totalFightWins)}/3 1x1`}
                </span>
              </div>
            </div>

            <GothicDivider />
            <div className="goth-controls-strip font-pixel">{hints.controlsStrip}</div>
          </div>
        </div>
      </div>
    </>
  );
};
