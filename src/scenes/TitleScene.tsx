import React, { useEffect, useRef } from 'react';
import type { GameMode } from '../types/game';
import {
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
} from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from '../engine/spriteNormalizer';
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

/**
 * Menu Inicial Esculpido Gothic-Futuristic 32-Bit:
 * - Fundo vivo Castelo do Crepúsculo com os 3 lutadores jogáveis respirando em idle 7 FPS
 * - Banner Superior com Aglomerado de Cristais Ametista (`GothicBannerCrest`)
 * - Janela esculpida com 4 fechos bronze-ouro + ametista e 3 Botões Hexagonais Chanfrados
 */
export const TitleScene: React.FC<TitleSceneProps> = ({ onChooseMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
                onClick={() => {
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
                onClick={() => {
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
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('training');
                }}
              >
                <GothicPixelIcon kind="shield" size={16} />
                <span>TREINO SANDBOX</span>
              </GothicHexButton>

              <GothicDivider />

              <div className="goth-controls-strip font-pixel">
                A/D MOVER · W PULO · S DEF/PARRY · SHIFT DASH · J ATK/CARGA · K/L/U PODERES
              </div>
            </div>
          </GothicPanel>
        </div>
      </div>
    </>
  );
};
