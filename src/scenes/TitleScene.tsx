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
import { GothicGem, GothicPixelIcon } from '../components/pixel-ui/GothicChrome';

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
}

/**
 * Menu Inicial Gothic-Futuristic 32-Bit:
 * - Fundo vivo Castelo do Crepúsculo (`gothic_castle`) com paralaxe suave
 * - Os 3 lutadores jogáveis (Cavaleiro de Lava, Ceifador Espectral, Caranguejo Neon) em idle 7 FPS
 * - Moldura Bronze/Ouro + Ametista com 1 CTA Primário Dourado (`better-colors` / `better-layout`)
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
        { x: -185, y: 0, width: 34, accentColor: '#FF6E0F' },
        { x: 185, y: 0, width: 38, accentColor: '#2EE8E8' },
        { x: 248, y: 0, width: 32, accentColor: '#FF2A9D' },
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
          ctx.translate(Math.round(-185 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (reaper) {
        const fr = reaper.sheets.idle.frames[fIdx % reaper.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(185 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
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

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="pixel-canvas"
      />
      <div className="title-overlay">
        <div className="goth-window title-goth-frame">
          <div className="goth-corner-gem is-tl" aria-hidden="true"><GothicGem size={11} /></div>
          <div className="goth-corner-gem is-tr" aria-hidden="true"><GothicGem size={11} /></div>
          <div className="goth-corner-gem is-bl" aria-hidden="true"><GothicGem size={11} /></div>
          <div className="goth-corner-gem is-br" aria-hidden="true"><GothicGem size={11} /></div>

          <div className="goth-title-crest">
            <GothicGem color="gold" size={12} />
            <span className="font-arcade goth-crest-kicker">GOTHIC ARENA · 32-BIT</span>
            <GothicGem color="gold" size={12} />
          </div>

          <div className="arcane-menu-content">
            <h1 className="title-logo">MYLEGEND</h1>
            <p className="title-sub font-pixel">
              CEIFADOR ESPECTRAL · 6 ARENAS · PARALAXE 60 FPS
            </p>

            <div className="arcane-btn-stack">
              <button
                type="button"
                className="goth-btn is-confirm-gold"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('horde');
                }}
              >
                <GothicPixelIcon kind="crown" size={14} />
                <span>MODO HORDA · 3 BIOMAS GÓTICOS</span>
              </button>

              <button
                type="button"
                className="goth-btn is-amethyst"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('fight');
                }}
              >
                <GothicPixelIcon kind="sword" size={14} />
                <span>FIGHT 1x1 · CPU OU P2 LOCAL</span>
              </button>

              <button
                type="button"
                className="goth-btn is-obsidian"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('training');
                }}
              >
                <GothicPixelIcon kind="shield" size={14} />
                <span>TREINO SANDBOX · TESTAR GOLPES</span>
              </button>
            </div>

            <div className="goth-controls-strip font-pixel">
              A/D MOVER · W PULO · S DEF/PARRY · SHIFT DASH · J ATK/CARGA · K/L/U ESPECIAIS
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
