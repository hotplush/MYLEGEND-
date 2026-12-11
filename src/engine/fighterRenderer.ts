import type { AfterimageFrame, FighterEntity } from '../types/game';
import { FIGHTERS } from '../balance/fighters';
import { spriteManager } from './spriteManager';

/**
 * Shared 60 FPS bottom-center anchored fighter renderer.
 * Preserves:
 * - Bottom-center foot anchor (feet stay planted at (x, groundY))
 * - Sinusoidal procedural breathing (Math.sin) during IDLE
 * - Running/Dashing afterimage shadow trail
 * - Kinetic tilt, squash/stretch, attack lunge, and hit-flash
 */
export function computeFighterTransform(entity: FighterEntity): {
  scaleX: number;
  scaleY: number;
  rotation: number;
  offsetX: number;
} {
  const def = FIGHTERS[entity.fighterId];
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let offsetX = 0;

  if (entity.action === 'idle') {
    // Procedural sinusoidal breathing anchored strictly at bottom-center feet
    const breath = Math.sin(entity.breathPhase * def.physics.breathSpeed);
    scaleY = 1 + breath * def.physics.breathAmplitude;
    scaleX = 1 - breath * def.physics.breathAmplitude * 0.45;
  } else if (entity.action === 'run') {
    const stride = Math.sin(entity.breathPhase * 11.5);
    scaleY = 1 + Math.abs(stride) * 0.035;
    scaleX = 1 - Math.abs(stride) * 0.02;
    rotation = 0.075 * entity.facing + stride * 0.03;
  } else if (entity.action === 'dash') {
    scaleX = 1.16;
    scaleY = 0.88;
    rotation = 0.16 * entity.facing;
  } else if (entity.action === 'jump') {
    scaleX = 0.94;
    scaleY = 1.07;
    rotation = Math.max(-0.12, Math.min(0.12, entity.vy * 0.00018)) * entity.facing;
  } else if (
    entity.action === 'basic' ||
    entity.action === 'skill1' ||
    entity.action === 'skill2' ||
    entity.action === 'skill3'
  ) {
    const p = 1 - entity.actionTimer / Math.max(0.01, entity.actionDuration);
    const swing = Math.sin(p * Math.PI);
    const lunge = entity.action === 'skill3' ? 22 : entity.action === 'basic' ? 14 : 20;
    offsetX = swing * lunge * entity.facing;
    scaleX = 1 + swing * 0.11;
    scaleY = 1 - swing * 0.05;
    rotation = swing * (entity.action === 'skill3' ? 0.18 : 0.14) * entity.facing;
  } else if (entity.action === 'hurt') {
    scaleX = 0.92;
    scaleY = 1.06;
    rotation = -0.15 * entity.facing;
  } else if (entity.action === 'ko') {
    rotation = -Math.PI * 0.45 * entity.facing;
    scaleY = 0.9;
  }

  return { scaleX, scaleY, rotation, offsetX };
}

export function drawAfterimage(
  ctx: CanvasRenderingContext2D,
  frame: AfterimageFrame,
  screenX: number,
  groundY: number
): void {
  const def = FIGHTERS[frame.fighterId];
  const tinted = spriteManager.getTintedSilhouette(frame.fighterId, frame.color);
  if (!tinted) return;

  const drawH = def.physics.spriteHeight;
  const drawW = (tinted.width / tinted.height) * drawH;

  ctx.save();
  ctx.translate(screenX, groundY + frame.y);
  ctx.rotate(frame.rotation);
  ctx.scale(frame.facing * frame.scaleX, frame.scaleY);
  ctx.globalAlpha = frame.alpha * 0.56;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(tinted, -drawW * 0.5 + def.physics.footOffsetX, -drawH, drawW, drawH);
  ctx.restore();
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  entity: FighterEntity,
  screenX: number,
  groundY: number,
  options?: {
    shadowMode?: boolean;
    customHeight?: number;
    rimGlow?: boolean;
  }
): void {
  const def = FIGHTERS[entity.fighterId];
  const img = spriteManager.getSprite(entity.fighterId);
  if (!img) return;

  const { scaleX, scaleY, rotation, offsetX } = computeFighterTransform(entity);
  const drawH = (options?.customHeight ?? def.physics.spriteHeight) * entity.scaleMultiplier;
  const drawW = (img.naturalWidth / img.naturalHeight) * drawH;

  ctx.save();
  // Anchor strictly at bottom-center (feet planted at groundY + entity.y)
  ctx.translate(screenX + offsetX, groundY + entity.y);
  ctx.rotate(rotation);
  ctx.scale(entity.facing * scaleX, scaleY);

  if (options?.shadowMode) {
    // Atmospheric backlit silhouette for Intro Scene (fighters breathing in the shadows)
    ctx.filter = 'brightness(0.32) contrast(1.25) saturate(1.15)';
    ctx.shadowColor = `rgba(${def.glowRgb}, 0.65)`;
    ctx.shadowBlur = 22;
    ctx.drawImage(img, -drawW * 0.5 + def.physics.footOffsetX, -drawH, drawW, drawH);
    ctx.restore();
    return;
  }

  if (options?.rimGlow !== false) {
    ctx.shadowColor = `rgba(${def.glowRgb}, ${entity.action === 'skill3' ? 0.92 : 0.42})`;
    ctx.shadowBlur = entity.action === 'skill3' ? 28 : 14;
  }

  // Invulnerability phase shimmer during dash/blitz
  if (entity.invulnTimer > 0) {
    ctx.globalAlpha = 0.72;
  }

  ctx.drawImage(img, -drawW * 0.5 + def.physics.footOffsetX, -drawH, drawW, drawH);

  // Hit-flash white overlay when taking impact
  if (entity.hitFlashTimer > 0) {
    const whiteSil = spriteManager.getTintedSilhouette(entity.fighterId, '#FFFFFF');
    if (whiteSil) {
      ctx.globalAlpha = Math.min(0.82, entity.hitFlashTimer * 6.5);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(whiteSil, -drawW * 0.5 + def.physics.footOffsetX, -drawH, drawW, drawH);
    }
  }

  ctx.restore();

  // Enemy overhead compact metallic HP bar in Survival mode
  if (entity.team === 'enemy' && entity.hp > 0 && entity.action !== 'ko' && !options?.shadowMode) {
    drawWorldMiniHpBar(ctx, screenX, groundY + entity.y - drawH - 14, entity);
  }
}

function drawWorldMiniHpBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  entity: FighterEntity
): void {
  const w = entity.isBoss ? 86 : 56;
  const h = entity.isBoss ? 7 : 5;
  const ratio = Math.max(0, Math.min(1, entity.hp / entity.maxHp));

  ctx.save();
  ctx.fillStyle = 'rgba(14, 16, 24, 0.85)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.5 + 4, y);
  ctx.lineTo(cx + w * 0.5, y);
  ctx.lineTo(cx + w * 0.5 - 4, y + h);
  ctx.lineTo(cx - w * 0.5, y + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = entity.isBoss ? '#FF2A9D' : '#FF6E0F';
  const fillW = (w - 2) * ratio;
  ctx.fillRect(cx - w * 0.5 + 1, y + 1, fillW, h - 2);

  ctx.strokeStyle = 'rgba(208, 215, 222, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
