import React, { useEffect, useRef } from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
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

const PORTRAIT_DPR = 2;

/**
 * Preview ao vivo rodando a animação `idle` normalizada pelo `SpriteNormalizer`.
 * - Lutadores V2 HD (`hdSprite: true`): renderizados em 2× supersampled com filtro suave de alta qualidade.
 * - Lutadores pixel clássicos: preservam `imageSmoothingEnabled = false` com pixels nítidos.
 * - Auto-fit automático impede cortes horizontais/verticais em lutadores grandes ou alados (ex.: Ceifador V2).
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
  const isHdFighter = Boolean(CHARACTERS_DB[characterId]?.hdSprite);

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

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(PORTRAIT_DPR, PORTRAIT_DPR);
      ctx.imageSmoothingEnabled = false;

      if (showFloor) {
        ctx.fillStyle = '#140f26';
        ctx.fillRect(0, height - 12, width, 12);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(0, height - 12, width, 2);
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
          const isSupersampled = palCanvas.width > frame.drawWidth * 1.2;
          ctx.imageSmoothingEnabled = isSupersampled;
          if (isSupersampled) {
            ctx.imageSmoothingQuality = 'high';
          }
          const baseY = showFloor ? height - 10 : height - 4;
          const availW = Math.max(24, width - 8);
          const availH = Math.max(24, baseY - 6);
          const leftExtent = Math.max(1, frame.anchorOffsetX);
          const rightExtent = Math.max(1, frame.drawWidth - frame.anchorOffsetX);
          const halfSpan = Math.max(leftExtent, rightExtent);
          const fitScaleX = (availW * 0.5) / halfSpan;
          const fitScaleY = availH / Math.max(1, frame.anchorOffsetY);
          const safeScale = Math.min(scale, fitScaleX, fitScaleY);

          ctx.translate(Math.round(width * 0.5), baseY);
          ctx.scale(facing * safeScale, safeScale);
          ctx.drawImage(
            palCanvas,
            -frame.anchorOffsetX,
            -frame.anchorOffsetY,
            frame.drawWidth,
            frame.drawHeight
          );
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, palette, facing, width, height, scale, showFloor]);

  return (
    <canvas
      ref={canvasRef}
      width={width * PORTRAIT_DPR}
      height={height * PORTRAIT_DPR}
      style={{
        width: '100%',
        height: '100%',
        imageRendering: isHdFighter ? 'auto' : 'pixelated',
        display: 'block',
      }}
    />
  );
};
