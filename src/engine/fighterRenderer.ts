/**
 * Desenho dos lutadores na arena: corpo, rastro, barras e nome. Só lê o lutador, nunca muda a luta.
 * Quem chama é `renderFrame` em `combatEngine.ts`, uma vez por quadro.
 */
import type { ArenaTheme, FighterActor, PixelAfterimage } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { drawIntegratedFighterFrame, GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { CHARGE_MAX_SEC, CHARGE_START_SEC } from './combatRules';
import { spriteNormalizer } from './spriteNormalizer';

/** O que o desenho precisa saber da luta neste quadro. */
export interface FighterView {
  camInt: number;
  theme: ArenaTheme;
  lowFx: boolean;
  paused: boolean;
  /** Relógio da luta: faz piscar */
  seconds: number;
  hitstopFrames: number;
}

/** Quadro que aparece na tela: o golpe pode usar os quadros em outra ordem. */
export function shownFrame(actor: FighterActor): number {
  return actor.swing?.hit.clip?.frames[actor.frameIndex] ?? actor.frameIndex;
}

const screenX = (x: number, camInt: number) => Math.round(x - camInt + LOGICAL_WIDTH * 0.5);

/** Folha HD: reduzir com suavização. Pixel art no tamanho certo: sem. */
function setSmoothing(ctx: CanvasRenderingContext2D, isHd: boolean): void {
  ctx.imageSmoothingEnabled = isHd;
  if (isHd) ctx.imageSmoothingQuality = 'high';
}

export function drawFighter(ctx: CanvasRenderingContext2D, actor: FighterActor, view: FighterView): void {
  const char = spriteNormalizer.getCharacter(actor.characterId);
  if (!char) return;
  const sheet = char.sheets[actor.state];
  const shown = shownFrame(actor);
  const frame = sheet.frames[shown % sheet.frames.length];
  if (!frame) return;

  const impact = Math.min(1, (actor.impactFrames ?? 0) / 10);
  const jitter = impact > 0 && view.hitstopFrames > 0 ? (view.hitstopFrames % 2 === 0 ? 2 : -2) : 0;
  const sx = screenX(actor.x, view.camInt) + jitter;
  const sy = Math.round(GROUND_Y + actor.y);

  const palFrame =
    spriteNormalizer.getPalettedFrame(actor.characterId, actor.state, shown, actor.palette, actor.tintFilter) ??
    frame.canvas;
  const isHd = palFrame.width > frame.drawWidth * 1.2;

  /** Desenha o quadro no lugar do lutador. */
  const stamp = (img: CanvasImageSource) =>
    ctx.drawImage(img, -frame.anchorOffsetX, -frame.anchorOffsetY, frame.drawWidth, frame.drawHeight);
  /** A mesma pose pintada de uma cor só. */
  const tinted = (color: string) =>
    spriteNormalizer.getTintedAfterimage(actor.characterId, actor.state, shown, color);
  /** Pinta a pose por cima do corpo com esta força. */
  const wash = (color: string, alpha: number) => {
    const img = tinted(color);
    if (!img) return;
    ctx.globalAlpha = alpha;
    stamp(img);
  };
  const blink = (perSec: number) => Math.floor(view.seconds * perSec) % 2 === 0;

  // 1. Arrasto direcional em alta velocidade, dash e golpe pesado
  if (!view.lowFx && (Math.abs(actor.vx) >= 210 || actor.state === 'dash' || actor.state === 'heavy')) {
    const blurDir = actor.vx !== 0 ? (actor.vx > 0 ? -1 : 1) : -actor.facing;
    const blurTint = tinted(CHARACTERS_DB[actor.characterId].afterimageColor);
    if (blurTint) {
      for (const [dist, alpha] of [[5, 0.28], [10, 0.14]]) {
        ctx.save();
        setSmoothing(ctx, isHd);
        ctx.globalAlpha = alpha;
        ctx.translate(sx + blurDir * dist, sy);
        ctx.scale(actor.facing, 1);
        stamp(blurTint);
        ctx.restore();
      }
    }
  }

  ctx.save();
  setSmoothing(ctx, isHd);
  ctx.translate(sx, sy);
  ctx.scale(actor.facing * actor.drawScale, actor.drawScale);
  if (impact > 0 && actor.state !== 'death') {
    // Só visual: a hitbox não muda.
    ctx.rotate(-0.12 * impact);
    ctx.scale(1 + 0.14 * impact, 1 - 0.1 * impact);
  }

  // Giro rápido do Air Tech, com clarão branco
  if (actor.airTechSpinFrames > 0) {
    const spinProgress = 1 - actor.airTechSpinFrames / 12;
    const pivotY = -Math.round(frame.height * 0.48);
    ctx.translate(0, pivotY);
    ctx.rotate(-spinProgress * Math.PI * 2);
    ctx.translate(0, -pivotY);
  }

  if (actor.invulnFrames > 0 && actor.invulnFrames % 4 < 2 && actor.hitFlashFrames === 0) {
    ctx.globalAlpha = 0.55;
  }

  // 2. O corpo. Ao apanhar: um quadro branco, depois um ciano
  if (actor.airTechSpinFrames >= 9 || actor.hitFlashFrames >= 2) {
    stamp(frame.whiteFlashCanvas);
  } else if (actor.hitFlashFrames > 0) {
    stamp(frame.cyanFlashCanvas);
  } else {
    drawIntegratedFighterFrame(
      ctx,
      palFrame,
      -frame.anchorOffsetX,
      -frame.anchorOffsetY,
      frame.drawWidth,
      frame.drawHeight,
      view.theme,
      Math.max(0, 1 - Math.abs(actor.y) / 14),
      view.lowFx
    );
  }

  const alive = actor.state !== 'death';
  const calm = actor.hitFlashFrames === 0;

  // 3. Brilho pulsante do AVISO DE GOLPE
  if (actor.telegraphHeld > 0 && calm && !view.paused) {
    const tg = CHARACTERS_DB[actor.characterId].sheets[actor.state].telegraph;
    const glow = tg && actor.frameIndex === tg.frameIndex ? tinted(tg.flashColor) : null;
    if (glow) {
      ctx.save();
      ctx.globalAlpha = 0.1 + 0.22 * Math.abs(Math.sin(actor.telegraphHeld * 16));
      ctx.globalCompositeOperation = 'lighter';
      stamp(glow);
      ctx.restore();
    }
  }

  // 4. Escudo de luz do lado defendido: mostra que o golpe comum não passa pela frente
  if (actor.isBlocking && actor.team === 'p2' && CHARACTERS_DB[actor.characterId].aiGuard) {
    const reach = frame.drawHeight * 0.44;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(reach * 0.12, -frame.drawHeight * 0.5, reach, -1.05, 1.05);
    ctx.strokeStyle = 'rgba(140, 231, 255, 0.3)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#D8F6FF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Estados que pintam o corpo: guarda quebrada, golpe carregando, veneno e janela de parry
  if (actor.guardCrushFrames > 0 && alive && calm && blink(18)) wash('#FF3864', 0.55);

  if (actor.chargeTime >= CHARGE_START_SEC && alive && calm) {
    const ratio = Math.min(1, (actor.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC));
    const isMax = ratio >= 1;
    if (blink(isMax ? 26 : 16)) {
      wash(isMax ? '#66F6FF' : ratio > 0.55 ? '#FFE066' : '#FF922B', isMax ? 0.62 : 0.44);
    }
  }

  if (alive && calm && actor.statuses.some((s) => s.type === 'poison') && blink(14)) wash('#3BFF6F', 0.58);

  if (actor.isBlocking && alive && actor.parryWindowFrames > 0) wash('#7CF9FF', 0.45);

  ctx.restore();
}

/** Rastro: a pose de instantes atrás, pintada e transparente. */
export function drawAfterimage(
  ctx: CanvasRenderingContext2D,
  af: PixelAfterimage,
  camInt: number
): void {
  const char = spriteNormalizer.getCharacter(af.characterId);
  if (!char) return;
  const sheet = char.sheets[af.state];
  const frame = sheet.frames[af.frameIndex % sheet.frames.length];
  const tinted = spriteNormalizer.getTintedAfterimage(
    af.characterId,
    af.state,
    af.frameIndex,
    af.color
  );
  if (!frame || !tinted) return;

  const sx = screenX(af.x, camInt);
  const sy = Math.round(GROUND_Y + af.y);
  const isHd = tinted.width > frame.drawWidth * 1.2;

  ctx.save();
  setSmoothing(ctx, isHd);
  ctx.globalAlpha = Math.max(0, Math.min(0.6, af.alpha));
  ctx.translate(sx, sy);
  ctx.scale(af.facing, 1);
  ctx.drawImage(tinted, -frame.anchorOffsetX, -frame.anchorOffsetY, frame.drawWidth, frame.drawHeight);
  ctx.restore();
}

/** Horda: barra fina sobre a cabeça, com o dano recente em claro. */
export function drawEnemyHealthBar(ctx: CanvasRenderingContext2D, enemy: FighterActor, camInt: number): void {
  if (enemy.state === 'death') return;
  const width = enemy.isBoss ? 54 : 30;
  const height = CHARACTERS_DB[enemy.characterId].targetHeight * enemy.drawScale;
  const left = Math.round(enemy.x - camInt + LOGICAL_WIDTH * 0.5 - width * 0.5);
  const top = Math.round(GROUND_Y + enemy.y - height - 9);
  const fill = (hp: number) => Math.round(width * Math.max(0, Math.min(1, hp / enemy.maxHp)));
  ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
  ctx.fillRect(left - 1, top - 1, width + 2, 5);
  ctx.fillStyle = '#FFE3B0';
  ctx.fillRect(left, top, fill(enemy.trailHp), 3);
  ctx.fillStyle = '#FF4E6E';
  ctx.fillRect(left, top, fill(enemy.hp), 3);
}

/** Nome de quem joga em cima do lutador; parceiros também mostram a vida ali, e a energia só de quem é pessoa. */
export function drawPlayerTag(
  ctx: CanvasRenderingContext2D,
  actor: FighterActor,
  label: string,
  color: string,
  camInt: number,
  bars?: 'life' | 'life+energy'
): void {
  if (actor.state === 'death') return;
  const x = screenX(actor.x, camInt);
  const top = Math.round(GROUND_Y + actor.y - CHARACTERS_DB[actor.characterId].targetHeight - 14);
  ctx.save();
  ctx.font = '700 10px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8, 4, 16, 0.9)';
  ctx.fillText(label, x + 1, top + 1);
  ctx.fillStyle = color;
  ctx.fillText(label, x, top);
  if (bars) {
    const width = 40;
    const fill = (hp: number) => Math.round(width * Math.max(0, Math.min(1, hp / actor.maxHp)));
    ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
    ctx.fillRect(x - width / 2 - 1, top + 3, width + 2, 6);
    ctx.fillStyle = '#FFE3B0';
    ctx.fillRect(x - width / 2, top + 4, fill(actor.trailHp), 4);
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, top + 4, fill(actor.hp), 4);
    // Dourada quando dá o golpe forte, com a marca do escape no meio
    if (bars === 'life+energy') {
      const ratio = Math.max(0, Math.min(1, actor.energy / actor.maxEnergy));
      ctx.fillStyle = 'rgba(8, 4, 16, 0.82)';
      ctx.fillRect(x - width / 2 - 1, top + 9, width + 2, 4);
      ctx.fillStyle = ratio >= 1 ? '#FFE047' : '#4BD9FF';
      ctx.fillRect(x - width / 2, top + 10, Math.round(width * ratio), 2);
      ctx.fillStyle = '#05030C';
      ctx.fillRect(x, top + 10, 1, 2);
    }
  }
  ctx.restore();
}
