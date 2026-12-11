import type {
  AnimationState,
  CharacterId,
  CharacterSpec,
  NormalizedCharacterSprites,
  NormalizedFrame,
  NormalizedSheet,
  SpriteSheetSpec,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';

const ALL_STATES: AnimationState[] = [
  'idle',
  'walk',
  'run',
  'jump',
  'attack',
  'dash',
  'special1',
  'special2',
  'special3',
  'hit',
  'death',
];

interface RawSliceMetrics {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  footY: number;
  centerX: number;
  centralBodyHeight: number;
}

function median(values: number[]): number {
  if (values.length === 0) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) * 0.5
    : sorted[mid];
}

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

/**
 * Chroma-Key Inteligente:
 * Lê o pixel (0, 0) da imagem copiada para um canvas offscreen.
 * Se for opaco e próximo de verde (#00FF00) ou magenta (#FF00FF), remove o fundo
 * por distância cromática Euclidiana com despill de halos JPEG/PNG.
 */
function applySmartChromaKey(img: HTMLImageElement): HTMLCanvasElement {
  const [canvas, ctx] = makePixelCanvas(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];
  const bgA = data[3];

  // Se o pixel (0,0) já é transparente (PNG recortado), preserva integralmente
  if (bgA < 32) {
    return canvas;
  }

  // Detecta se o fundo em (0,0) é chroma verde (#00FF00) ou magenta (#FF00FF)
  const distGreen = Math.hypot(bgR - 0, bgG - 255, bgB - 0);
  const distMagenta = Math.hypot(bgR - 255, bgG - 0, bgB - 255);
  const isChromaBg = distGreen < 110 || distMagenta < 110;
  if (!isChromaBg) {
    return canvas;
  }

  const hardTolerance = 84;
  const softTolerance = 118;
  const isGreenKey = distGreen <= distMagenta;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);

    if (dist <= hardTolerance) {
      data[i + 3] = 0;
    } else if (dist <= softTolerance) {
      // Limpa halos de compressão JPEG/PNG e remove contaminação de cor (despill)
      const factor = (dist - hardTolerance) / (softTolerance - hardTolerance);
      data[i + 3] = factor < 0.45 ? 0 : 255; // Alfa binário pixel-perfect (zero semi-borrão)
      if (isGreenKey && g > Math.max(r, b)) {
        data[i + 1] = Math.max(r, b);
      } else if (!isGreenKey && r > g && b > g) {
        data[i] = Math.round((r + g) * 0.5);
        data[i + 2] = Math.round((b + g) * 0.5);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Mede o pixel mais baixo opaco (`footY`), o centro horizontal do tronco (`centerX`)
 * e a altura opaca da região central do corpo (ignorando armas/auras nas bordas).
 */
function analyzeSlice(canvas: HTMLCanvasElement): RawSliceMetrics {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 40) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      canvas,
      width: w,
      height: h,
      footY: h,
      centerX: Math.round(w * 0.5),
      centralBodyHeight: Math.max(1, h),
    };
  }

  const opaqueSpanW = Math.max(1, maxX - minX + 1);
  const opaqueSpanH = Math.max(1, maxY - minY + 1);

  // Calcula o centro horizontal ponderado na faixa do tronco (evita deslocar por espadas estendidas)
  const torsoTop = Math.floor(minY + opaqueSpanH * 0.28);
  const torsoBottom = Math.ceil(minY + opaqueSpanH * 0.88);
  let sumX = 0;
  let countX = 0;

  for (let y = torsoTop; y <= Math.min(h - 1, torsoBottom); y++) {
    for (let x = minX; x <= maxX; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        sumX += x;
        countX++;
      }
    }
  }

  const centerX = countX > 0 ? Math.round(sumX / countX) : Math.round((minX + maxX) * 0.5);

  // Analisa a região central do corpo (40% centrais em torno de centerX) para medir altura real do corpo
  const halfBand = Math.max(2, Math.round(opaqueSpanW * 0.22));
  const bandLeft = Math.max(minX, centerX - halfBand);
  const bandRight = Math.min(maxX, centerX + halfBand);

  let centralMinY = h;
  let centralMaxY = -1;
  for (let y = minY; y <= maxY; y++) {
    for (let x = bandLeft; x <= bandRight; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        if (y < centralMinY) centralMinY = y;
        if (y > centralMaxY) centralMaxY = y;
      }
    }
  }

  const centralBodyHeight =
    centralMaxY >= centralMinY ? centralMaxY - centralMinY + 1 : opaqueSpanH;

  return {
    canvas,
    width: w,
    height: h,
    footY: maxY + 1,
    centerX,
    centralBodyHeight,
  };
}

/**
 * Converte um canvas de frame para sua silhueta branca sólida (flash de 2 frames no impacto).
 */
function buildSolidTintCanvas(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [out, ctx] = makePixelCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Quantiza uma fatia bruta para pixels inteiros 32-bit no espaço lógico 640x360,
 * aplicando `scaleMultiplier`, alfa binário nítido e ancoragem exata `Bottom-Center`.
 */
function finalizePixelFrame(
  slice: RawSliceMetrics,
  scaleMultiplier: number,
  extraPixelTransform?: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    anchorX: number,
    anchorY: number
  ) => void
): NormalizedFrame {
  const drawWidth = Math.max(8, Math.round(slice.width * scaleMultiplier));
  const drawHeight = Math.max(8, Math.round(slice.height * scaleMultiplier));
  const padX = extraPixelTransform ? 14 : 2;
  const padTop = extraPixelTransform ? 10 : 2;
  const finalW = drawWidth + padX * 2;
  const finalH = drawHeight + padTop;

  const anchorX = Math.round(slice.centerX * scaleMultiplier) + padX;
  const anchorY = Math.round(slice.footY * scaleMultiplier) + padTop;

  const [canvas, ctx] = makePixelCanvas(finalW, finalH);
  ctx.imageSmoothingEnabled = false;

  if (extraPixelTransform) {
    extraPixelTransform(ctx, drawWidth, drawHeight, anchorX, anchorY);
  } else {
    ctx.drawImage(slice.canvas, padX, padTop, drawWidth, drawHeight);
  }

  // Alfa binário estrito (hard-edge pixel art sem semitransparência borrada)
  const imgData = ctx.getImageData(0, 0, finalW, finalH);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i + 3] = d[i + 3] >= 96 ? 255 : 0;
  }
  ctx.putImageData(imgData, 0, 0);

  const whiteFlashCanvas = buildSolidTintCanvas(canvas, '#FFFFFF');

  return {
    canvas,
    whiteFlashCanvas,
    width: finalW,
    height: finalH,
    footY: anchorY,
    centerX: anchorX,
    scaleMultiplier,
    drawWidth: finalW,
    drawHeight: finalH,
    anchorOffsetX: anchorX,
    anchorOffsetY: anchorY,
  };
}

/**
 * Para assets 1x1 preservados (como lava-knight.png e neon-crab.png enquanto o usuário não
 * troca por fichas multi-quadro), sintetiza quadros discretos em 32-bit pixel art mantendo
 * ancoragem fixa nos pés (`Bottom-Center`) e escala idêntica para cada estado.
 */
function synthesizePixelStateFrames(
  baseSlice: RawSliceMetrics,
  scaleMultiplier: number,
  state: AnimationState,
  frameCount: number,
  accentColor: string
): NormalizedFrame[] {
  const frames: NormalizedFrame[] = [];
  const drawW = Math.max(8, Math.round(baseSlice.width * scaleMultiplier));
  const drawH = Math.max(8, Math.round(baseSlice.height * scaleMultiplier));

  for (let i = 0; i < frameCount; i++) {
    const t = frameCount > 1 ? i / (frameCount - 1) : 0;
    const phase = (i / Math.max(1, frameCount)) * Math.PI * 2;

    const frame = finalizePixelFrame(baseSlice, scaleMultiplier, (ctx, w, h, ax, ay) => {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(ax, ay);

      let sx = 1;
      let sy = 1;
      let rot = 0;
      let ox = 0;
      let oy = 0;

      switch (state) {
        case 'idle': {
          const b = Math.sin(phase);
          sy = 1 + b * 0.032;
          sx = 1 - b * 0.018;
          break;
        }
        case 'walk': {
          const s = Math.sin(phase);
          oy = -Math.round(Math.abs(s) * 2.5);
          rot = s * 0.055;
          break;
        }
        case 'run': {
          const s = Math.sin(phase);
          oy = -Math.round(Math.abs(s) * 4);
          rot = 0.14 + s * 0.05;
          sx = 1.05;
          sy = 0.96;
          break;
        }
        case 'jump': {
          sy = 1.08 - t * 0.1;
          sx = 0.94 + t * 0.08;
          rot = -0.06 + t * 0.12;
          break;
        }
        case 'attack': {
          const swing = Math.sin(t * Math.PI);
          ox = Math.round(swing * 9);
          rot = -0.1 + swing * 0.28;
          sx = 1 + swing * 0.09;
          sy = 1 - swing * 0.04;
          break;
        }
        case 'dash': {
          ox = 4;
          rot = 0.22;
          sx = 1.14;
          sy = 0.88;
          break;
        }
        case 'special1':
        case 'special2':
        case 'special3': {
          const pulse = Math.sin(t * Math.PI);
          ox = Math.round((t < 0.35 ? -4 : 8) * pulse);
          rot = t < 0.35 ? -0.14 : 0.2;
          sy = 1 + (t < 0.35 ? -0.06 : 0.06);
          break;
        }
        case 'hit': {
          ox = -Math.round((1 - t) * 5);
          rot = -0.18 * (1 - t);
          break;
        }
        case 'death': {
          rot = -t * 1.48;
          oy = Math.round(t * 5);
          break;
        }
      }

      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      const localFootX = Math.round(baseSlice.centerX * scaleMultiplier);
      const localFootY = Math.round(baseSlice.footY * scaleMultiplier);
      ctx.drawImage(baseSlice.canvas, -localFootX, -localFootY, drawW, drawH);

      // Flash de corte pixelado nos quadros ativos de ataque básico
      if (state === 'attack' && i >= 2 && i <= 4) {
        ctx.fillStyle = accentColor;
        const arcX = Math.round(w * 0.32);
        const arcY = -Math.round(h * 0.62) + (i - 2) * 10;
        ctx.fillRect(arcX, arcY, 10, 3);
        ctx.fillRect(arcX + 6, arcY + 3, 6, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(arcX + 2, arcY, 6, 2);
      }

      ctx.restore();
    });

    frames.push(frame);
  }

  return frames;
}

class SpriteNormalizerPipeline {
  private imageCache = new Map<string, Promise<HTMLImageElement>>();
  private normalizedCache = new Map<CharacterId, NormalizedCharacterSprites>();
  private tintFrameCache = new Map<string, HTMLCanvasElement>();

  private loadImage(src: string): Promise<HTMLImageElement> {
    const existing = this.imageCache.get(src);
    if (existing) return existing;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });

    this.imageCache.set(src, promise);
    return promise;
  }

  /**
   * Fatiamento de grade multi-linha `cols x rows` após Chroma-Key Inteligente.
   */
  private sliceSheet(img: HTMLImageElement, spec: SpriteSheetSpec): RawSliceMetrics[] {
    const cleaned = applySmartChromaKey(img);
    const cols = Math.max(1, spec.cols);
    const rows = Math.max(1, spec.rows);
    const frameW = Math.max(1, Math.floor(cleaned.width / cols));
    const frameH = Math.max(1, Math.floor(cleaned.height / rows));
    const totalCells = cols === 1 && rows === 1 ? 1 : Math.min(spec.frames, cols * rows);

    const slices: RawSliceMetrics[] = [];
    for (let i = 0; i < totalCells; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const [cell, ctx] = makePixelCanvas(frameW, frameH);
      ctx.drawImage(cleaned, col * frameW, row * frameH, frameW, frameH, 0, 0, frameW, frameH);
      slices.push(analyzeSlice(cell));
    }
    return slices;
  }

  /**
   * Processa todas as fichas de um personagem do `CHARACTERS_DB`:
   * 1. Carrega e aplica Chroma-Key em cada ficha.
   * 2. Calcula `idleScale` pela mediana de altura do corpo da ficha `idle` para atingir `targetHeight`.
   * 3. Normaliza todas as demais fichas pelo tronco central (evitando distorção de armas/auras).
   * 4. `death` herda obrigatoriamente o `scaleMultiplier` do `idle`.
   * 5. Ancora cada quadro no chão (`footY` + `centerX`).
   */
  public async normalizeCharacter(id: CharacterId): Promise<NormalizedCharacterSprites> {
    const existing = this.normalizedCache.get(id);
    if (existing && existing.ready) return existing;

    const spec: CharacterSpec = CHARACTERS_DB[id];
    const uniqueSrcs = new Set<string>(ALL_STATES.map((s) => spec.sheets[s].src));
    const loadedImgs = new Map<string, HTMLImageElement>();

    await Promise.all(
      Array.from(uniqueSrcs).map(async (src) => {
        const img = await this.loadImage(src);
        loadedImgs.set(src, img);
      })
    );

    // Passo 1: Fatiar e medir ficha `idle` como referência oficial de escala
    const idleSpec = spec.sheets.idle;
    const idleImg = loadedImgs.get(idleSpec.src)!;
    const idleSlices = this.sliceSheet(idleImg, idleSpec);
    const idleMedianBodyH = Math.max(
      1,
      median(idleSlices.map((s) => s.centralBodyHeight))
    );
    const idleScale = spec.targetHeight / idleMedianBodyH;

    const normalizedSheets = {} as Record<AnimationState, NormalizedSheet>;

    for (const state of ALL_STATES) {
      const stSpec = spec.sheets[state];
      const img = loadedImgs.get(stSpec.src)!;
      const slices = this.sliceSheet(img, stSpec);

      // Passo 2: Auto-Scale (death sempre herda escala do idle)
      let scaleMultiplier = idleScale;
      if (state !== 'idle' && state !== 'death') {
        const medianBodyH = Math.max(1, median(slices.map((s) => s.centralBodyHeight)));
        const rawScale = spec.targetHeight / medianBodyH;
        // Limite conservador contra frames muito agachados/esticados
        scaleMultiplier = Math.max(idleScale * 0.78, Math.min(idleScale * 1.25, rawScale));
      }

      // Passo 3: Multi-quadro real vs sprite preservado 1x1
      let frames: NormalizedFrame[];
      if (stSpec.cols === 1 && stSpec.rows === 1 && stSpec.frames > 1) {
        frames = synthesizePixelStateFrames(
          slices[0],
          scaleMultiplier,
          state,
          stSpec.frames,
          spec.primaryColor
        );
      } else {
        frames = slices.map((sl) => finalizePixelFrame(sl, scaleMultiplier));
      }

      normalizedSheets[state] = {
        state,
        fps: stSpec.fps,
        loop: stSpec.loop,
        triggerFrame: stSpec.triggerFrame ?? Math.floor(frames.length * 0.45),
        frames,
      };
    }

    // Retrato pixel-perfect 36x36 para HUD e tela de seleção
    const idleFirst = normalizedSheets.idle.frames[0];
    const [portraitCanvas, pCtx] = makePixelCanvas(36, 36);
    if (idleFirst) {
      const pScale = Math.min(34 / idleFirst.width, 34 / idleFirst.height);
      const pw = Math.round(idleFirst.width * pScale);
      const ph = Math.round(idleFirst.height * pScale);
      pCtx.drawImage(
        idleFirst.canvas,
        Math.round((36 - pw) * 0.5),
        Math.round(35 - ph),
        pw,
        ph
      );
    }

    const entry: NormalizedCharacterSprites = {
      id,
      ready: true,
      sheets: normalizedSheets,
      portraitCanvas,
    };
    this.normalizedCache.set(id, entry);
    return entry;
  }

  public async preloadAll(): Promise<void> {
    const ids = Object.keys(CHARACTERS_DB) as CharacterId[];
    await Promise.all(ids.map((id) => this.normalizeCharacter(id)));
  }

  public getCharacter(id: CharacterId): NormalizedCharacterSprites | null {
    return this.normalizedCache.get(id) ?? null;
  }

  public getTintedAfterimage(
    id: CharacterId,
    state: AnimationState,
    frameIndex: number,
    color: string
  ): HTMLCanvasElement | null {
    const char = this.normalizedCache.get(id);
    if (!char) return null;
    const sheet = char.sheets[state];
    const frame = sheet.frames[frameIndex % sheet.frames.length];
    if (!frame) return null;

    const key = `${id}:${state}:${frameIndex}:${color}`;
    const cached = this.tintFrameCache.get(key);
    if (cached) return cached;

    const tinted = buildSolidTintCanvas(frame.canvas, color);
    this.tintFrameCache.set(key, tinted);
    return tinted;
  }
}

export const spriteNormalizer = new SpriteNormalizerPipeline();
