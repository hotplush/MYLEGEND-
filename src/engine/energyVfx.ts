import type { StagePool } from '../types/game';
import type { TrailKind } from '../data/attackStyles';
import { GROUND_Y } from '../renderer/pixelArenaRenderer';

/**
 * ============================================================================
 * ENERGY VFX — Ondas de poder, cristais flutuantes e plataformas (SEM BLOCOS!)
 * ============================================================================
 * - Todos os golpes procedurais agora são desenhados com caminhos curvos,
 *   gradientes e brilho aditivo ('lighter'), nunca com retângulos chapados.
 * - As cores chegam já tingidas pela PALETA do lutador (ver paletteTint.ts).
 * - Cristais e plataformas aceitam sprites opcionais (se o arquivo existir):
 *     ./sprites/stage/crystal_heal.png
 *     ./sprites/stage/crystal_cooldown.png
 *     ./sprites/stage/platform_<arenaTheme>.png  (ex: platform_gothic_castle.png)
 *     ./sprites/stage/platform.png               (genérica para todas)
 *   Se não existir, usa a versão procedural bonita abaixo.
 */

const imgCache = new Map<string, HTMLImageElement | null>();

/** Carrega uma imagem opcional; retorna null enquanto não carregou ou se não existir. */
export function getOptionalImage(src: string): HTMLImageElement | null {
  if (imgCache.has(src)) {
    const im = imgCache.get(src);
    return im && im.complete && im.naturalWidth > 0 && im.naturalHeight > 0 ? im : null;
  }
  const im = new Image();
  imgCache.set(src, im);
  im.onerror = () => imgCache.set(src, null);
  im.src = src;
  return null;
}

/** '#RRGGBB' | '#RGB' -> 'rgba(r,g,b,a)' */
export function withAlpha(hex: string, a: number): string {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${a})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Escurece (amt < 0) ou clareia (amt > 0) uma cor hex. */
export function shade(hex: string, amt: number): string {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  const f = (v: number) =>
    Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function softGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
): void {
  if (r <= 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(0.5, withAlpha(color, alpha * 0.45));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/* -------------------------------------------------------------------------- */
/* FEIXE / ONDA DE PODER CONTÍNUA                                             */
/* -------------------------------------------------------------------------- */
export function drawEnergyBeam(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  len: number,
  thickness: number,
  timer: number,
  progress: number,
  primary: string,
  secondary: string
): void {
  if (len < 4) return;
  const prog = Math.min(1, Math.max(0, progress));
  const attack = Math.min(1, prog * 6);
  const release = prog > 0.72 ? Math.max(0, 1 - (prog - 0.72) / 0.28) : 1;
  const env = attack * release;
  const h = Math.max(3, thickness * env * (0.9 + 0.1 * Math.sin(timer * 42)));

  const halfAt = (x: number) => {
    const start = 0.5 + 0.5 * Math.min(1, x / 26);
    const end = x > len - 46 ? Math.max(0.12, (len - x) / 46) : 1;
    return h * 0.5 * start * end;
  };

  const band = (scale: number, phase: number, fill: string | CanvasGradient) => {
    const step = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= len; x += step) {
      const w = Math.sin(x * 0.085 - timer * 36 + phase) * h * 0.13;
      ctx.lineTo(x, -halfAt(x) * scale + w);
    }
    ctx.lineTo(len + h * 0.35 * scale, 0);
    for (let x = len; x >= 0; x -= step) {
      const w = Math.sin(x * 0.085 - timer * 36 + phase + 1.9) * h * 0.13;
      ctx.lineTo(x, halfAt(x) * scale + w);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(facing, 1);
  ctx.globalCompositeOperation = 'lighter';

  // Aura externa
  band(1.55, 0, withAlpha(primary, 0.28 * env));
  // Corpo da onda (gradiente vertical primária -> secundária -> primária)
  const body = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  body.addColorStop(0, withAlpha(primary, 0.85));
  body.addColorStop(0.5, withAlpha(secondary, 0.95));
  body.addColorStop(1, withAlpha(primary, 0.85));
  band(1, 0.8, body);
  // Núcleo branco
  band(0.34, 2.1, withAlpha('#FFFFFF', 0.92 * env));

  // Anéis de energia viajando ao longo do feixe
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) {
    const rx = (timer * 520 + k * (len / 4)) % len;
    const rh = halfAt(rx) * 1.35;
    if (rh < 2) continue;
    ctx.strokeStyle = withAlpha('#FFFFFF', 0.55 * env);
    ctx.beginPath();
    ctx.ellipse(rx, 0, Math.max(2, rh * 0.28), rh, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Clarão na boca e na ponta
  softGlow(ctx, 0, 0, h * 1.2, secondary, 0.7 * env);
  softGlow(ctx, len, 0, h * 0.9, primary, 0.55 * env);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* MEIA-LUA (crescent_wave)                                                   */
/* -------------------------------------------------------------------------- */
export function drawCrescentWave(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: 1 | -1,
  height: number,
  t: number,
  primary: string,
  secondary: string
): void {
  const r = Math.max(14, height * 0.62);
  const crescent = (scale: number) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.55 * scale, r * scale, 0, -Math.PI / 2, Math.PI / 2, false);
    ctx.ellipse(-r * 0.2 * scale, 0, r * 0.3 * scale, r * 0.8 * scale, 0, Math.PI / 2, -Math.PI / 2, true);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  ctx.globalCompositeOperation = 'lighter';

  // Rastro (ecos que ficam para trás)
  for (let i = 3; i >= 1; i--) {
    ctx.save();
    ctx.translate(-i * 9, 0);
    crescent(1 - i * 0.08);
    ctx.fillStyle = withAlpha(primary, 0.16 * (4 - i));
    ctx.fill();
    ctx.restore();
  }

  softGlow(ctx, r * 0.15, 0, r * 1.25, primary, 0.45);

  const g = ctx.createLinearGradient(-r * 0.3, 0, r * 0.6, 0);
  g.addColorStop(0, withAlpha(primary, 0.2));
  g.addColorStop(0.45, withAlpha(primary, 0.95));
  g.addColorStop(0.8, withAlpha(secondary, 1));
  g.addColorStop(1, withAlpha('#FFFFFF', 1));
  crescent(1);
  ctx.fillStyle = g;
  ctx.fill();

  // Fio de luz na borda de ataque
  ctx.strokeStyle = withAlpha('#FFFFFF', 0.75 + 0.25 * Math.sin(t * 50));
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.53, r * 0.96, 0, -Math.PI / 2.4, Math.PI / 2.4, false);
  ctx.stroke();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* ORBE / PROJÉTIL DE ENERGIA (eruption_wave, neon_bolt, genéricos)           */
/* -------------------------------------------------------------------------- */
export function drawEnergyOrb(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: 1 | -1,
  width: number,
  height: number,
  t: number,
  primary: string,
  secondary: string
): void {
  const r = Math.max(8, Math.min(width, height) * 0.5);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  ctx.globalCompositeOperation = 'lighter';

  // Cauda em gota que ondula
  const tail = r * 3.2;
  ctx.beginPath();
  ctx.moveTo(r * 0.2, -r * 0.85);
  ctx.quadraticCurveTo(-tail * 0.5, -r * 0.6 + Math.sin(t * 30) * 3, -tail, Math.sin(t * 24) * 4);
  ctx.quadraticCurveTo(-tail * 0.5, r * 0.6 + Math.cos(t * 30) * 3, r * 0.2, r * 0.85);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-tail, 0, r, 0);
  tg.addColorStop(0, withAlpha(primary, 0));
  tg.addColorStop(0.6, withAlpha(primary, 0.55));
  tg.addColorStop(1, withAlpha(secondary, 0.9));
  ctx.fillStyle = tg;
  ctx.fill();

  softGlow(ctx, 0, 0, r * 2.2, primary, 0.5);
  const core = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, r);
  core.addColorStop(0, '#FFFFFF');
  core.addColorStop(0.45, secondary);
  core.addColorStop(1, withAlpha(primary, 0.15));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.92 + 0.08 * Math.sin(t * 40)), 0, Math.PI * 2);
  ctx.fill();

  // Faíscas orbitando
  ctx.fillStyle = withAlpha('#FFFFFF', 0.9);
  for (let k = 0; k < 3; k++) {
    const a = t * 14 + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* ONDA DE CHOQUE NO CHÃO (obsidian_nova / abyssal_slam)                      */
/* -------------------------------------------------------------------------- */
export function drawGroundShockwave(
  ctx: CanvasRenderingContext2D,
  sx: number,
  length: number,
  thickness: number,
  progress: number,
  primary: string,
  secondary: string
): void {
  const prog = Math.min(1, Math.max(0, progress));
  // `length` já vem com o crescimento do golpe (burstReach), igual à área de dano
  const curR = Math.max(2, length);
  const fade = Math.max(0, 1 - prog);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Domo de energia
  const domeH = Math.max(2, (thickness + 26) * (1 - prog * 0.5));
  const dg = ctx.createRadialGradient(sx, GROUND_Y, 0, sx, GROUND_Y, curR);
  dg.addColorStop(0, withAlpha('#FFFFFF', 0.55 * fade));
  dg.addColorStop(0.35, withAlpha(secondary, 0.45 * fade));
  dg.addColorStop(0.8, withAlpha(primary, 0.3 * fade));
  dg.addColorStop(1, withAlpha(primary, 0));
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y, curR, domeH, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  // Anel se expandindo no piso
  ctx.lineWidth = Math.max(1.5, 5 * fade);
  ctx.strokeStyle = withAlpha(secondary, 0.9 * fade);
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y, curR, Math.max(3, curR * 0.12), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = withAlpha('#FFFFFF', 0.85 * fade);
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y, curR * 0.82, Math.max(2, curR * 0.09), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Labaredas de energia subindo (curvas, não pilares)
  const wisps = 6;
  for (let i = 0; i < wisps; i++) {
    const tt = i / (wisps - 1) - 0.5;
    const wx = sx + tt * curR * 1.7;
    const wh = domeH * (1 - Math.abs(tt) * 1.1) * (0.8 + 0.2 * Math.sin(prog * 30 + i));
    if (wh < 4) continue;
    const ww = 5 + (i % 2) * 2;
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y - wh);
    g.addColorStop(0, withAlpha(primary, 0.85 * fade));
    g.addColorStop(0.7, withAlpha(secondary, 0.6 * fade));
    g.addColorStop(1, withAlpha('#FFFFFF', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(wx - ww, GROUND_Y);
    ctx.quadraticCurveTo(wx - ww * 0.4, GROUND_Y - wh * 0.6, wx + Math.sin(i + prog * 20) * 3, GROUND_Y - wh);
    ctx.quadraticCurveTo(wx + ww * 0.4, GROUND_Y - wh * 0.6, wx + ww, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* ERUPÇÃO DE ARENA                                                           */
/* -------------------------------------------------------------------------- */
export function drawEruptionTelegraph(
  ctx: CanvasRenderingContext2D,
  sx: number,
  radius: number,
  timer: number
): void {
  const blink = 0.45 + 0.55 * Math.abs(Math.sin(timer * 22));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(sx, GROUND_Y, 0, sx, GROUND_Y, radius * 1.3);
  g.addColorStop(0, withAlpha('#FFD166', 0.75 * blink));
  g.addColorStop(0.6, withAlpha('#FF3864', 0.45 * blink));
  g.addColorStop(1, withAlpha('#FF3864', 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y, radius * 1.3, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  softGlow(ctx, sx, GROUND_Y - 10, 8, '#FFFFFF', 0.6 * blink);
  ctx.restore();
}

export function drawFlameColumn(
  ctx: CanvasRenderingContext2D,
  sx: number,
  radius: number,
  t: number
): void {
  const H = 112;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const layers: Array<[number, number, string, string]> = [
    [1.5, 1, '#9B1B00', '#FF4500'],
    [1.05, 0.88, '#FF4500', '#FFD166'],
    [0.55, 0.75, '#FFD166', '#FFFFFF'],
  ];
  layers.forEach(([wMul, hMul, c0, c1], idx) => {
    const w = radius * wMul;
    const h = H * hMul;
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y - h);
    g.addColorStop(0, withAlpha(c1, 0.9));
    g.addColorStop(0.55, withAlpha(c0, 0.75));
    g.addColorStop(1, withAlpha(c0, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx - w, GROUND_Y);
    for (let y = 0; y <= h; y += 8) {
      const k = 1 - y / h;
      ctx.lineTo(sx - w * k + Math.sin(t * 38 + y * 0.12 + idx) * 3, GROUND_Y - y);
    }
    for (let y = h; y >= 0; y -= 8) {
      const k = 1 - y / h;
      ctx.lineTo(sx + w * k + Math.sin(t * 34 + y * 0.12 + idx + 2) * 3, GROUND_Y - y);
    }
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* POÇA / NÉVOA DE PERIGO NO CHÃO (fallback sem sprite)                       */
/* -------------------------------------------------------------------------- */
export function drawHazardMist(
  ctx: CanvasRenderingContext2D,
  sx: number,
  radius: number,
  t: number,
  fade: number,
  primary: string,
  secondary: string
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pg = ctx.createRadialGradient(sx, GROUND_Y, 0, sx, GROUND_Y, radius);
  pg.addColorStop(0, withAlpha(secondary, 0.55 * fade));
  pg.addColorStop(0.7, withAlpha(primary, 0.35 * fade));
  pg.addColorStop(1, withAlpha(primary, 0));
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y, radius, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const ph = t * 1.6 + i * 1.3;
    const bx = sx + Math.sin(ph * 1.7 + i) * radius * 0.7;
    const rise = (ph * 14) % 34;
    softGlow(ctx, bx, GROUND_Y - 4 - rise, 7 - rise * 0.12, i % 2 ? primary : secondary, 0.4 * fade);
  }
  ctx.restore();
}

/** Água negra do Igapó. A borda clara é o limite exato de quem fica lento; no aviso só ela aparece. */
export function drawWaterPool(ctx: CanvasRenderingContext2D, sx: number, pool: StagePool, t: number): void {
  const rising = pool.warn > 0;
  const grow = rising ? 1 - pool.warn / pool.warnMax : 1;
  const fade = rising ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9)) : Math.min(1, pool.life / 0.5);
  const y = GROUND_Y + 2;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(sx, y, pool.radius, 9, 0, 0, Math.PI * 2);
  // Escura no meio e clara na beira, como água funda; no aviso ela só começa a aparecer
  const deep = ctx.createRadialGradient(sx, y, 0, sx, y, pool.radius);
  deep.addColorStop(0, '#03161D');
  deep.addColorStop(0.75, '#0A3D48');
  deep.addColorStop(1, '#1C7F86');
  ctx.globalAlpha = (rising ? 0.3 * grow : 0.88) * fade;
  ctx.fillStyle = deep;
  ctx.fill();
  ctx.globalAlpha = 0.9 * fade;
  ctx.strokeStyle = '#7CE8DF';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Ondas abrindo do meio para a borda
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.32 + i / 3) % 1;
    const w = pool.radius * k * grow;
    ctx.globalAlpha = 0.5 * (1 - k) * fade;
    ctx.beginPath();
    ctx.ellipse(sx, y, w, 9 * k, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* CRISTAL FLUTUANTE DA ARENA                                                 */
/* -------------------------------------------------------------------------- */
/**
 * Sprites de cristal verificados em public/sprites/stage/.
 * Vazio enquanto crystal_heal.png e crystal_cooldown.png não estiverem no disco (evita 404).
 */
const AVAILABLE_STAGE_CRYSTALS: ReadonlySet<'heal' | 'cooldown_reset'> = new Set();

export const CRYSTAL_FLOAT_Y = -34;

export function drawFloatingCrystal(
  ctx: CanvasRenderingContext2D,
  sx: number,
  t: number,
  id: number,
  color: string,
  hitFlash: number,
  reward: 'heal' | 'cooldown_reset'
): void {
  const bob = Math.sin(t * 2.3 + id * 1.7) * 4;
  const cy = GROUND_Y + CRYSTAL_FLOAT_Y + bob;

  // Sombra no chão (encolhe quando o cristal sobe)
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y + 1, 9 - bob * 0.4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const sprite = AVAILABLE_STAGE_CRYSTALS.has(reward)
    ? getOptionalImage(
        reward === 'heal' ? './sprites/stage/crystal_heal.png' : './sprites/stage/crystal_cooldown.png'
      )
    : null;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  softGlow(ctx, sx, cy, 24 + Math.sin(t * 4 + id) * 3, color, 0.45);
  ctx.restore();

  if (sprite) {
    const dh = 40;
    const dw = Math.round((sprite.naturalWidth / sprite.naturalHeight) * dh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, Math.round(sx - dw / 2), Math.round(cy - dh / 2), dw, dh);
    if (hitFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.8;
      ctx.drawImage(sprite, Math.round(sx - dw / 2), Math.round(cy - dh / 2), dw, dh);
    }
    ctx.restore();
  } else {
    // Gema octaédrica facetada
    const top = { x: sx, y: cy - 17 };
    const bot = { x: sx, y: cy + 15 };
    const lft = { x: sx - 9, y: cy - 3 };
    const rgt = { x: sx + 9, y: cy - 3 };
    const mid = { x: sx + Math.sin(t * 1.8 + id) * 3, y: cy - 1 };
    const base = hitFlash > 0 ? '#FFFFFF' : color;
    const face = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, fill: string) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    ctx.save();
    face(top, lft, mid, shade(base, 0.25));
    face(top, mid, rgt, shade(base, 0.55));
    face(lft, bot, mid, shade(base, -0.45));
    face(mid, bot, rgt, shade(base, -0.15));
    ctx.strokeStyle = withAlpha('#FFFFFF', 0.55);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(rgt.x, rgt.y);
    ctx.lineTo(bot.x, bot.y);
    ctx.lineTo(lft.x, lft.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Brilho cintilante + estilhaços orbitando
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const tw = Math.max(0, Math.sin(t * 5 + id * 2));
  ctx.strokeStyle = withAlpha('#FFFFFF', 0.9 * tw);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx - 4 - 4 * tw, cy - 9);
  ctx.lineTo(sx - 4 + 4 * tw, cy - 9);
  ctx.moveTo(sx - 4, cy - 9 - 4 * tw);
  ctx.lineTo(sx - 4, cy - 9 + 4 * tw);
  ctx.stroke();
  for (let k = 0; k < 2; k++) {
    const a = t * 2.4 + id + k * Math.PI;
    const ox = Math.cos(a) * 15;
    const oy = Math.sin(a) * 5;
    ctx.fillStyle = withAlpha(color, Math.sin(a) > 0 ? 0.95 : 0.45);
    ctx.beginPath();
    ctx.moveTo(sx + ox, cy + oy - 3);
    ctx.lineTo(sx + ox + 2, cy + oy);
    ctx.lineTo(sx + ox, cy + oy + 3);
    ctx.lineTo(sx + ox - 2, cy + oy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* PLATAFORMA FLUTUANTE                                                       */
/* -------------------------------------------------------------------------- */
export function drawFloatingPlatform(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  width: number,
  accent: string,
  t: number,
  theme?: string
): void {
  const sprite =
    (theme ? getOptionalImage(`./sprites/stage/platform_${theme}.png`) : null) ??
    getOptionalImage('./sprites/stage/platform.png');

  if (sprite) {
    // Topo do sprite = superfície pisável (sy). Mantém proporção pela largura.
    const dh = Math.round((sprite.naturalHeight / sprite.naturalWidth) * width);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, sx, sy - 3, width, dh);
    ctx.restore();
    return;
  }

  const depth = 16;
  ctx.save();
  // Laje de pedra com base irregular afunilando
  const g = ctx.createLinearGradient(0, sy, 0, sy + depth);
  g.addColorStop(0, '#3A2C55');
  g.addColorStop(1, '#0B0716');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + width, sy);
  ctx.lineTo(sx + width - 4, sy + 5);
  const steps = 6;
  for (let i = steps; i >= 0; i--) {
    const px = sx + 4 + ((width - 8) * i) / steps;
    const k = 1 - Math.abs(i / steps - 0.5) * 2;
    const py = sy + 5 + depth * k * (0.7 + 0.3 * ((i * 37) % 3) / 2);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(sx + 4, sy + 5);
  ctx.closePath();
  ctx.fill();

  // Borda superior iluminada + runas pulsando
  ctx.fillStyle = shade(accent, -0.25);
  ctx.fillRect(sx, sy, width, 2);
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  const lg = ctx.createLinearGradient(sx, 0, sx + width, 0);
  lg.addColorStop(0, withAlpha(accent, 0));
  lg.addColorStop(0.5, withAlpha(accent, 0.6 + 0.3 * pulse));
  lg.addColorStop(1, withAlpha(accent, 0));
  ctx.fillStyle = lg;
  ctx.fillRect(sx, sy, width, 1);
  for (let rx = 14; rx < width - 10; rx += 22) {
    softGlow(ctx, sx + rx, sy + 6, 3.5, accent, 0.35 + 0.35 * Math.sin(t * 4 + rx));
  }
  // Fragmentos flutuando embaixo
  for (let k = 0; k < 2; k++) {
    const fx = sx + width * (0.3 + k * 0.4);
    const fy = sy + depth + 6 + Math.sin(t * 2 + k * 2) * 2.5;
    ctx.fillStyle = withAlpha(accent, 0.5);
    ctx.beginPath();
    ctx.moveTo(fx, fy - 3);
    ctx.lineTo(fx + 2.5, fy);
    ctx.lineTo(fx, fy + 3);
    ctx.lineTo(fx - 2.5, fy);
    ctx.closePath();
    ctx.fill();
  }
  // Brilho suave da magia de levitação
  softGlow(ctx, sx + width / 2, sy + depth, width * 0.35, accent, 0.18);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* RASTRO DO ATAQUE COMUM E DO GOLPE CARREGADO                                */
/* -------------------------------------------------------------------------- */
/** Meia-lua com pontas finas, por cima de uma elipse. Ângulos em radianos, 0 = para a frente. */
function crescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thick: number,
  from: number,
  to: number
): void {
  const n = 18;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  for (let i = n; i >= 0; i--) {
    const a = from + ((to - from) * i) / n;
    const w = thick * Math.sin((Math.PI * i) / n);
    ctx.lineTo(cx + Math.cos(a) * (rx - w), cy + Math.sin(a) * (ry - w * 0.7));
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Rastro do golpe, da medida exata do acerto: `front` e `back` são pixels à frente e atrás do lutador.
 * O comprimento é inteiro desde o primeiro quadro; o tempo só afina e apaga.
 */
export function drawAttackTrail(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: 1 | -1,
  kind: TrailKind,
  front: number,
  back: number,
  /** 0 = acabou de sair, 1 = sumiu */
  age: number,
  primary: string,
  secondary: string,
  /** Qual golpe: 1º, 2º e 3º da sequência, ou o carregado (3) */
  blow: 0 | 1 | 2 | 3
): void {
  const fade = Math.min(1, (1 - age) * 1.8);
  const slim = 1 - age * 0.55;
  const alpha = [0.5, 0.5, 0.66, 0.8][blow] * fade;
  // Garra: o 1º golpe desce, o 2º sobe e o 3º cruza os dois
  const cuts = blow === 1 ? [-1] : blow === 2 ? [1, -1] : [1];
  const mid = (front - back) / 2;
  const half = (front + back) / 2;
  // Cada forma sai duas vezes: a cor do lutador por fora e o miolo claro, mais fino
  const layers: Array<[string, number]> = [
    [withAlpha(primary, alpha), 1],
    [withAlpha(secondary, alpha * 0.9), 0.42],
  ];
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  ctx.globalCompositeOperation = 'lighter';
  for (const [color, size] of layers) {
    const w = size * slim;
    ctx.fillStyle = color;
    if (kind === 'scythe') {
      if (blow !== 1) crescent(ctx, front * 0.2, -38, front * 0.8, 24, 15 * w, -1.9, 1.15);
      if (blow !== 0) crescent(ctx, front * 0.2, -40, front * 0.8, 30, 15 * w, 2, -1.1);
    } else if (kind === 'current') {
      // A água sobe a cada golpe: pés, joelho e cintura
      const y = [-13, -24, -32][blow] ?? -13;
      crescent(ctx, mid, y, half, 11 + blow * 3, (10 + blow * 2) * w, -0.35, Math.PI + 0.35);
      crescent(ctx, mid, y - 2, half * 0.96, 9 + blow * 2, 5 * w, Math.PI + 0.2, Math.PI * 2 - 0.2);
    } else if (kind === 'claw' || kind === 'scratch') {
      for (const cut of cuts) for (const k of [-1, 0, 1]) {
        ctx.save();
        ctx.translate(front * 0.4, -36);
        ctx.scale(1, cut);
        ctx.translate(0, k * (kind === 'claw' ? 7 : 10));
        if (kind === 'scratch') ctx.rotate(-0.16);
        crescent(ctx, 0, 0, front * (0.6 - Math.abs(k) * 0.05), kind === 'claw' ? 16 : 18, (blow === 2 ? 7 : 6) * w, -1.4, 0.3);
        ctx.restore();
      }
    } else if (kind === 'thrust') {
      ctx.beginPath();
      ctx.moveTo(8, -38);
      ctx.lineTo(front * 0.72, -38 - 13 * w);
      ctx.lineTo(front, -38);
      ctx.lineTo(front * 0.72, -38 + 13 * w);
      ctx.closePath();
      ctx.fill();
      crescent(ctx, front * 0.3, -38, front * 0.7, 24, 11 * w, -1, 1);
    } else if (kind === 'water') {
      ctx.beginPath();
      ctx.moveTo(10, -34 - 5 * w);
      ctx.quadraticCurveTo(front * 0.5, -36 - 8 * w, front * 0.82, -36 - 22 * w);
      ctx.lineTo(front * 0.82, -30 + 20 * w);
      ctx.quadraticCurveTo(front * 0.5, -32 + 8 * w, 10, -34 + 5 * w);
      ctx.closePath();
      ctx.fill();
      crescent(ctx, front * 0.62, -34, front * 0.38, 28, 12 * w, -1.45, 1.45);
    } else if (kind === 'stomp') {
      crescent(ctx, mid, -4, half, 10, 9 * w, -0.3, Math.PI + 0.3);
      // Línguas de fogo ao longo do anel, mais altas perto do pé
      for (let i = 0; i < 9; i++) {
        const u = (i / 8) * 2 - 1;
        const h = (30 - Math.abs(u) * 16) * w * (i % 2 ? 0.72 : 1);
        const x = mid + u * half * 0.93;
        ctx.beginPath();
        ctx.moveTo(x - 6 * size, -2);
        ctx.quadraticCurveTo(x - 3, -h * 0.6, x + (i % 2 ? 2 : -2), -h);
        ctx.quadraticCurveTo(x + 5, -h * 0.5, x + 6 * size, -2);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(20, -40);
      ctx.lineTo(front * 0.8, -40 - 8 * w);
      ctx.lineTo(front * 0.8, -40 + 8 * w);
      ctx.closePath();
      ctx.fill();
      // A explosão do feitiço na ponta: quatro raios em volta de um miolo
      const r = 21 * (0.8 + age * 0.3) * (0.45 + size * 0.55);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * i) / 8;
        const d = i % 2 ? r * 0.45 : r;
        ctx.lineTo(front - 21 + Math.cos(a) * d, -40 + Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
