import React, { useEffect, useRef } from 'react';
import type { CharacterId } from '../../types/game';
import { spriteNormalizer } from '../../engine/spriteNormalizer';

interface PixelPortraitProps {
  characterId: CharacterId;
  facing?: 1 | -1;
  width?: number;
  height?: number;
}

/**
 * Preview pixel-perfect rodando a animação `idle` (7 FPS) normalizada pelo `SpriteNormalizer`
 * em escala inteira 2x sem borrar (`imageSmoothingEnabled = false`).
 */
export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  characterId,
  facing = 1,
  width = 112,
  height = 104,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let frameTimer = 0;
    let frameIdx = 0;

    void spriteNormalizer.normalizeCharacter(characterId);

    const draw = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Piso pixelado do palco de preview
      ctx.fillStyle = '#1b1630';
      ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(0, canvas.height - 14, canvas.width, 2);

      const char = spriteNormalizer.getCharacter(characterId);
      if (char) {
        const sheet = char.sheets.idle;
        frameTimer += dt;
        const step = 1 / Math.max(1, sheet.fps);
        while (frameTimer >= step) {
          frameTimer -= step;
          frameIdx = (frameIdx + 1) % sheet.frames.length;
        }
        const frame = sheet.frames[frameIdx];
        if (frame) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(canvas.width * 0.5), canvas.height - 12);
          ctx.scale(facing, 1);
          ctx.drawImage(frame.canvas, -frame.anchorOffsetX, -frame.anchorOffsetY);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, facing]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        width: `${Math.round(width * 1.25)}px`,
        height: `${Math.round(height * 1.25)}px`,
        imageRendering: 'pixelated',
      }}
    />
  );
};
