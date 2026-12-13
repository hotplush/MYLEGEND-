import React, { useEffect, useRef, useState } from 'react';
import type { GameMode, InputDeviceType } from '../types/game';
import {
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
} from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { inputManager } from '../engine/inputManager';
import { soundEngine } from '../audio/soundEngine';
import {
  GothicBannerCrest,
  GothicDivider,
  GothicHexButton,
  GothicPanel,
  GothicPixelIcon,
} from '../components/pixel-ui/GothicChrome';

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
}

const MENU_MODES: GameMode[] = ['horde', 'fight', 'training'];

/**
 * Menu Inicial Esculpido Gothic-Futuristic 32-Bit:
 * - Fundo vivo Castelo do Crepúsculo com os 3 lutadores jogáveis respirando em idle 7 FPS
 * - Banner Superior com Aglomerado de Cristais Ametista (`GothicBannerCrest`)
 * - Navegação completa por Touch, Teclado e Gamepad (D-Pad / Analógico / A / Start)
 */
export const TitleScene: React.FC<TitleSceneProps> = ({ onChooseMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const [activeDevice, setActiveDevice] = useState<InputDeviceType>(() =>
    inputManager.getActiveDevice()
  );

  useEffect(() => inputManager.subscribeDevice(setActiveDevice), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + MENU_MODES.length) % MENU_MODES.length);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % MENU_MODES.length);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onChooseMode(MENU_MODES[focusIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'up') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i - 1 + MENU_MODES.length) % MENU_MODES.length);
      } else if (act === 'down') {
        soundEngine.playUiClick();
        setFocusIdx((i) => (i + 1) % MENU_MODES.length);
      } else if (act === 'confirm' || act === 'pause') {
        soundEngine.playUiConfirm();
        onChooseMode(MENU_MODES[focusIdx]);
      }
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [focusIdx, onChooseMode]);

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
      const camX = Math.round(Math.sin(elapsed * 0.34) * 58);

      renderer.renderBackground(ctx, camX, dt, 'gothic_castle', [
        { x: -200, y: 0, width: 34, accentColor: '#FF6E0F' },
        { x: 196, y: 0, width: 38, accentColor: '#2EE8E8' },
        { x: 256, y: 0, width: 32, accentColor: '#FF2A9D' },
      ]);

      const knight = spriteNormalizer.getCharacter('lava_knight');
      const reaper = spriteNormalizer.getCharacter('soul_reaper');
      const crab = spriteNormalizer.getCharacter('neon_crab');
      const fIdx = Math.floor(elapsed * 7);

      if (knight) {
        const fr = knight.sheets.idle.frames[fIdx % knight.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(-200 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (reaper) {
        const fr = reaper.sheets.idle.frames[fIdx % reaper.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(196 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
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
          ctx.translate(Math.round(256 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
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

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="pixel-canvas"
      />
      <div className="title-overlay">
        <div className="title-hero-stack">
          <GothicBannerCrest
            title="ESOTERIC BATTLE"
            subtitle="GOTHIC ARENA · 32-BIT · 60 FPS"
            size="hero"
          />

          <GothicPanel className="title-menu-panel" cornerSize={30}>
            <div className="title-menu-stack">
              <GothicHexButton
                variant="amethyst"
                size="lg"
                className={focusIdx === 0 ? 'is-nav-focused' : ''}
                onClick={() => {
                  setFocusIdx(0);
                  soundEngine.playUiConfirm();
                  onChooseMode('horde');
                }}
              >
                <GothicPixelIcon kind="crown" size={18} />
                <span>MODO HORDA · 3 BIOMAS</span>
              </GothicHexButton>

              <GothicHexButton
                variant="gold"
                size="lg"
                className={focusIdx === 1 ? 'is-nav-focused' : ''}
                onClick={() => {
                  setFocusIdx(1);
                  soundEngine.playUiConfirm();
                  onChooseMode('fight');
                }}
              >
                <GothicPixelIcon kind="sword" size={18} />
                <span>FIGHT 1x1 · CPU OU P2</span>
              </GothicHexButton>

              <GothicHexButton
                variant="obsidian"
                size="md"
                className={focusIdx === 2 ? 'is-nav-focused' : ''}
                onClick={() => {
                  setFocusIdx(2);
                  soundEngine.playUiConfirm();
                  onChooseMode('training');
                }}
              >
                <GothicPixelIcon kind="shield" size={16} />
                <span>TREINO SANDBOX</span>
              </GothicHexButton>

              <GothicDivider />

              <div className="goth-controls-strip font-pixel">{hints.controlsStrip}</div>
            </div>
          </GothicPanel>
        </div>
      </div>
    </>
  );
};
