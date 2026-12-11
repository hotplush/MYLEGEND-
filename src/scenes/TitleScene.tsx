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

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
}

/**
 * Tela de Título 32-Bit (640x360 nativo) com arena alienígena-medieval viva ao fundo
 * e os dois lutadores em `idle` (7 FPS) normalizados pelo `SpriteNormalizer`.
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
      const camX = Math.round(Math.sin(elapsed * 0.35) * 32);

      renderer.renderBackground(ctx, camX, dt, 'twilight', [
        { x: -135, y: 0, width: 32, accentColor: '#FF6E0F' },
        { x: 135, y: 0, width: 32, accentColor: '#FF2A9D' },
      ]);

      // Desenha os dois lutadores no chão em 7 FPS idle
      const knight = spriteNormalizer.getCharacter('lava_knight');
      const crab = spriteNormalizer.getCharacter('neon_crab');
      const fIdx = Math.floor(elapsed * 7);

      if (knight) {
        const fr = knight.sheets.idle.frames[fIdx % knight.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(-135 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (crab) {
        const fr = crab.sheets.idle.frames[fIdx % crab.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(135 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.scale(-1, 1);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }

      renderer.renderForegroundSpores(ctx, dt);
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
        <div className="px-box title-panel">
          <h1 className="title-logo">MYLEGEND</h1>
          <p className="title-sub font-pixel">32-BIT PIXEL ACTION · 640×360 · 60 FPS</p>

          <div className="title-actions">
            <button
              type="button"
              className="px-btn px-btn-primary"
              onClick={() => {
                soundEngine.playUiConfirm();
                onChooseMode('horde');
              }}
            >
              ▶ MODO HORDA (FASES)
            </button>
            <button
              type="button"
              className="px-btn px-btn-fight"
              onClick={() => {
                soundEngine.playUiConfirm();
                onChooseMode('fight');
              }}
            >
              ⚔ MODO FIGHT (1x1)
            </button>
          </div>

          <p className="title-hint font-pixel">
            TECLADO: A/D + W + SHIFT(DASH) + J(ATK) + K/L/U(ESPECIAIS) · TOUCH COMPLETO
          </p>
        </div>
      </div>
    </>
  );
};
