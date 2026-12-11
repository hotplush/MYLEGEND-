import React, { useEffect, useRef } from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { spriteNormalizer } from '../../engine/spriteNormalizer';

interface PixelPortraitProps {
  characterId: CharacterId;
  palette?: PaletteId;
  facing?: 1 | -1;
  width?: number;
  height?: number;
  scale?: number;
  showFloor?: boolean;
}

/**
 * Preview pixel-perfect rodando a animação `idle` (7 FPS) normalizada pelo `SpriteNormalizer`
 * com suporte a Color Select em tempo real e escala inteira sem borrar (`imageSmoothingEnabled = false`).
 */
export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  characterId,
  palette = 'original',
  facing = 1,
  width = 112,
  height = 104,
  scale = 1,
  showFloor = true,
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

      if (showFloor) {
        ctx.fillStyle = '#140f26';
        ctx.fillRect(0, canvas.height - 12, canvas.width, 12);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(0, canvas.height - 12, canvas.width, 2);
      }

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
        const palCanvas = spriteNormalizer.getPalettedFrame(characterId, 'idle', frameIdx, palette);
        if (frame && palCanvas) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const baseY = showFloor ? canvas.height - 10 : canvas.height - 4;
          ctx.translate(Math.round(canvas.width * 0.5), baseY);
          ctx.scale(facing * scale, scale);
          ctx.drawImage(palCanvas, -frame.anchorOffsetX, -frame.anchorOffsetY);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, palette, facing, scale, showFloor]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        width: '100%',
        height: '100%',
        imageRendering: 'pixelated',
        display: 'block',
      }}
    />
  );
};
