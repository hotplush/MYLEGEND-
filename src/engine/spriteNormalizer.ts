import type {
  AnimationState,
  CharacterId,
  CharacterSpec,
  NormalizedCharacterSprites,
  NormalizedFrame,
  NormalizedSheet,
  PaletteId,
  SpriteSheetSpec,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { getPaletteSpec } from '../data/expansionPacks';

const ALL_STATES: AnimationState[] = [
  'idle',
  'walk',
  'run',
  'jump',
  'attack',
  'heavy',
  'block',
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
 * Chroma-Key Inteligente (JPEG/PNG Halo-Free):
 * Lê o pixel (0, 0) da imagem e remove fundo verde (#00FF00) ou magenta (#FF00FF)
 * combinando distância cromática + excesso de canal verde (elimina halos de compressão JPEG
 * sem afetar o brilho neon rosa/roxo nem a armadura escura).
 */
function applySmartChromaKey(img: HTMLImageElement): HTMLCanvasElement {
  const [canvas, ctx] = makePixelCanvas(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const w = canvas.width;
  const h = canvas.height;
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  if (corners.some((idx) => data[idx + 3] < 32)) {
    return canvas;
  }

  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const distGreen = Math.hypot(bgR - 0, bgG - 255, bgB - 0);
  const distMagenta = Math.hypot(bgR - 255, bgG - 0, bgB - 255);
  const isChromaBg = distGreen < 130 || distMagenta < 130;
  if (!isChromaBg) {
    return canvas;
  }

  const isGreenKey = distGreen <= distMagenta;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (isGreenKey) {
      const greenExcess = g - Math.max(r, b);
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (dist <= 95 || (greenExcess > 46 && g > 95)) {
        data[i + 3] = 0;
      } else if (greenExcess > 16 && g > 60) {
        // Despill de borda JPEG para eliminar halo esverdeado
        if (greenExcess > 30) {
          data[i + 3] = 0;
        } else {
          data[i + 1] = Math.max(r, b);
          data[i + 3] = 255;
        }
      }
    } else {
      const minRb = Math.min(r, b);
      const magentaExcess = minRb - g;
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (dist <= 105 || (magentaExcess > 44 && minRb > 90)) {
        data[i + 3] = 0;
      } else if (magentaExcess > 18 && minRb > 55) {
        if (magentaExcess > 30) {
          data[i + 3] = 0;
        } else {
          data[i] = Math.min(r, g + 14);
          data[i + 2] = Math.min(b, g + 20);
          data[i + 3] = 255;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Detecta limites horizontais inteligentes por linha (`row`) para fatiar grades `cols x rows`
 * encaixando cada corte no vale transparente mais próximo entre os quadros (evita cortar pinças/auras!).
 */
function computeSmartColBounds(
  cleaned: HTMLCanvasElement,
  cols: number,
  rowIdx: number,
  rowH: number
): Array<[number, number]> {
  const w = cleaned.width;
  if (cols <= 1) return [[0, w]];

  const ctx = cleaned.getContext('2d', { willReadFrequently: true })!;
  const y0 = rowIdx * rowH;
  const data = ctx.getImageData(0, y0, w, rowH).data;

  // Densidade opaca por coluna X
  const colDensity = new Uint16Array(w);
  for (let y = 0; y < rowH; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] > 40) {
        colDensity[x]++;
      }
    }
  }

  const cuts: number[] = [0];
  const idealStep = w / cols;
  const searchRadius = Math.max(6, Math.round(idealStep * 0.16));

  for (let c = 1; c < cols; c++) {
    const idealX = Math.round(c * idealStep);
    let bestX = idealX;
    let bestScore = Number.MAX_SAFE_INTEGER;
    const minS = Math.max(1, idealX - searchRadius);
    const maxS = Math.min(w - 2, idealX + searchRadius);
    for (let x = minS; x <= maxS; x++) {
      // Prefere colunas completamente vazias mais próximas do corte ideal
      const score = colDensity[x] * 1000 + Math.abs(x - idealX);
      if (score < bestScore) {
        bestScore = score;
        bestX = x;
      }
    }
    cuts.push(bestX);
  }
  cuts.push(w);

  const bounds: Array<[number, number]> = [];
  for (let c = 0; c < cols; c++) {
    bounds.push([cuts[c], Math.max(cuts[c] + 1, cuts[c + 1])]);
  }
  return bounds;
}

/**
 * Mede `footY` (pixel mais baixo opaco), `centerX` (centro do tronco) e altura do corpo central.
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
      if (data[(y * w + x) * 4 + 3] > 40) {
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

  const spanW = Math.max(1, maxX - minX + 1);
  const spanH = Math.max(1, maxY - minY + 1);

  const torsoTop = Math.floor(minY + spanH * 0.3);
  const torsoBottom = Math.ceil(minY + spanH * 0.9);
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

  // Analisa faixa central de 40% em torno de centerX para ignorar armas/auras laterais
  const halfBand = Math.max(2, Math.round(spanW * 0.2));
  const bLeft = Math.max(minX, centerX - halfBand);
  const bRight = Math.min(maxX, centerX + halfBand);

  let cMinY = h;
  let cMaxY = -1;
  for (let y = minY; y <= maxY; y++) {
    for (let x = bLeft; x <= bRight; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        if (y < cMinY) cMinY = y;
        if (y > cMaxY) cMaxY = y;
      }
    }
  }

  return {
    canvas,
    width: w,
    height: h,
    footY: maxY + 1,
    centerX,
    centralBodyHeight: cMaxY >= cMinY ? cMaxY - cMinY + 1 : spanH,
  };
}

function buildSolidTintCanvas(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [out, ctx] = makePixelCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

function finalizePixelFrame(
  slice: RawSliceMetrics,
  scaleMultiplier: number,
  extraPixelTransform?: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    anchorX: number,
    anchorY: number
  ) => void,
  contrastBoost = 1,
  supersample = 1,
  hdFilter = false
): NormalizedFrame {
  const ss = Math.max(1, supersample);
  const drawWidth = Math.max(8, Math.round(slice.width * scaleMultiplier));
  const drawHeight = Math.max(8, Math.round(slice.height * scaleMultiplier));
  const padX = extraPixelTransform ? 14 : 2;
  const padTop = extraPixelTransform ? 10 : 2;
  const finalW = drawWidth + padX * 2;
  const finalH = drawHeight + padTop;

  const anchorX = Math.round(slice.centerX * scaleMultiplier) + padX;
  const anchorY = Math.round(slice.footY * scaleMultiplier) + padTop;

  const [canvas, ctx] = makePixelCanvas(finalW * ss, finalH * ss);
  ctx.save();
  if (ss > 1) {
    ctx.scale(ss, ss);
  }
  const useSmooth = hdFilter && scaleMultiplier * ss < 0.99;
  ctx.imageSmoothingEnabled = useSmooth;
  if (useSmooth) {
    ctx.imageSmoothingQuality = 'high';
  }

  if (extraPixelTransform) {
    extraPixelTransform(ctx, drawWidth, drawHeight, anchorX, anchorY);
  } else {
    ctx.drawImage(slice.canvas, padX, padTop, drawWidth, drawHeight);
  }
  ctx.restore();

  // Sprites V2 HD preservam anti-aliasing suave nas bordas (evita recorte serrilhado feio);
  // sprites retrô legados mantêm alfa binário 32-bit estrito.
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const applyContrast = Math.abs(contrastBoost - 1) > 0.005;
  if (hdFilter) {
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 18) {
        d[i + 3] = 0;
      } else {
        if (a > 235) d[i + 3] = 255;
        if (applyContrast) {
          d[i] = Math.max(0, Math.min(255, Math.round((d[i] - 128) * contrastBoost + 128)));
          d[i + 1] = Math.max(0, Math.min(255, Math.round((d[i + 1] - 128) * contrastBoost + 128)));
          d[i + 2] = Math.max(0, Math.min(255, Math.round((d[i + 2] - 128) * contrastBoost + 128)));
        }
      }
    }
  } else {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] >= 92) {
        d[i + 3] = 255;
        if (applyContrast) {
          d[i] = Math.max(0, Math.min(255, Math.round((d[i] - 128) * contrastBoost + 128)));
          d[i + 1] = Math.max(0, Math.min(255, Math.round((d[i + 1] - 128) * contrastBoost + 128)));
          d[i + 2] = Math.max(0, Math.min(255, Math.round((d[i + 2] - 128) * contrastBoost + 128)));
        }
      } else {
        d[i + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const whiteFlashCanvas = buildSolidTintCanvas(canvas, '#FFFFFF');
  const cyanFlashCanvas = buildSolidTintCanvas(canvas, '#7CF9FF');

  return {
    canvas,
    whiteFlashCanvas,
    cyanFlashCanvas,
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

function synthesizeSingleAssetFrames(
  baseSlice: RawSliceMetrics,
  scaleMultiplier: number,
  state: AnimationState,
  frameCount: number,
  accentColor: string,
  contrastBoost = 1,
  supersample = 1,
  hdFilter = false
): NormalizedFrame[] {
  const frames: NormalizedFrame[] = [];
  const drawW = Math.max(8, Math.round(baseSlice.width * scaleMultiplier));
  const drawH = Math.max(8, Math.round(baseSlice.height * scaleMultiplier));

  for (let i = 0; i < frameCount; i++) {
    const t = frameCount > 1 ? i / (frameCount - 1) : 0;
    const phase = (i / Math.max(1, frameCount)) * Math.PI * 2;

    frames.push(
      finalizePixelFrame(
        baseSlice,
        scaleMultiplier,
        (ctx, w, h, ax, ay) => {
          ctx.save();
          ctx.imageSmoothingEnabled = hdFilter;
          if (hdFilter) ctx.imageSmoothingQuality = 'high';
          ctx.translate(ax, ay);

          let sx = 1;
          let sy = 1;
          let rot = 0;
          let ox = 0;
          let oy = 0;

          if (state === 'idle') {
            const b = Math.sin(phase);
            sy = 1 + b * 0.032;
            sx = 1 - b * 0.018;
          } else if (state === 'walk') {
            const s = Math.sin(phase);
            oy = -Math.round(Math.abs(s) * 2.5);
            rot = s * 0.055;
          } else if (state === 'run') {
            const s = Math.sin(phase);
            oy = -Math.round(Math.abs(s) * 4);
            rot = 0.14 + s * 0.05;
            sx = 1.05;
            sy = 0.96;
          } else if (state === 'jump') {
            sy = 1.08 - t * 0.1;
            sx = 0.94 + t * 0.08;
          } else if (state === 'attack') {
            const sw = Math.sin(t * Math.PI);
            ox = Math.round(sw * 9);
            rot = -0.1 + sw * 0.28;
            sx = 1 + sw * 0.09;
          } else if (state === 'heavy') {
            const sw = Math.sin(t * Math.PI);
            ox = Math.round((t < 0.35 ? -5 : 13) * sw);
            rot = t < 0.35 ? -0.18 : 0.32 * sw;
            sx = 1 + sw * 0.14;
            sy = 1 - sw * 0.06;
          } else if (state === 'block') {
            ox = -2;
            rot = -0.07;
            sy = 0.94;
            sx = 1.04;
          } else if (state === 'dash') {
            ox = 4;
            rot = 0.22;
            sx = 1.14;
            sy = 0.88;
          } else if (state.startsWith('special')) {
            const p = Math.sin(t * Math.PI);
            ox = Math.round((t < 0.35 ? -4 : 8) * p);
            rot = t < 0.35 ? -0.14 : 0.2;
          } else if (state === 'hit') {
            ox = -Math.round((1 - t) * 5);
            rot = -0.18 * (1 - t);
          } else if (state === 'death') {
            rot = -t * 1.48;
            oy = Math.round(t * 5);
          }

          ctx.translate(ox, oy);
          ctx.rotate(rot);
          ctx.scale(sx, sy);
          const lfx = Math.round(baseSlice.centerX * scaleMultiplier);
          const lfy = Math.round(baseSlice.footY * scaleMultiplier);
          ctx.drawImage(baseSlice.canvas, -lfx, -lfy, drawW, drawH);

          if ((state === 'attack' || state === 'heavy') && i >= 2 && i <= 4) {
            ctx.fillStyle = state === 'heavy' ? '#FFD966' : accentColor;
            const ax2 = Math.round(w * 0.32);
            const ay2 = -Math.round(h * 0.62) + (i - 2) * 10;
            ctx.fillRect(ax2, ay2, state === 'heavy' ? 14 : 10, state === 'heavy' ? 5 : 3);
            ctx.fillRect(ax2 + 6, ay2 + 3, 6, 3);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ax2 + 2, ay2, 6, 2);
          }

          ctx.restore();
        },
        contrastBoost,
        supersample,
        hdFilter
      )
    );
  }
  return frames;
}

/** Devolve a vez ao navegador para toques e desenho não travarem durante o preparo. */
const breathe = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

class SpriteNormalizerPipeline {
  private characterPending = new Map<CharacterId, Promise<NormalizedCharacterSprites>>();
  /** Um lutador por vez: preparar todos juntos trava celulares */
  private characterQueue: Promise<unknown> = Promise.resolve();
  private imageCache = new Map<string, Promise<HTMLImageElement>>();
  private normalizedCache = new Map<CharacterId, NormalizedCharacterSprites>();
  private beamVfxCache = new Map<string, HTMLCanvasElement[]>();
  private vfxStripCache = new Map<string, HTMLCanvasElement[] | null>();
  private vfxStripPending = new Map<string, Promise<HTMLCanvasElement[] | null>>();
  private globalVfxPromise: Promise<void> | null = null;
  private tintFrameCache = new Map<string, HTMLCanvasElement>();
  private readonly maxTintCacheEntries = 220;

  private loadImage(src: string): Promise<HTMLImageElement> {
    const existing = this.imageCache.get(src);
    if (existing) return existing;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      // decode() abre a imagem fora da linha principal
      img.onload = () => void img.decode().catch(() => {}).then(() => resolve(img));
      img.onerror = (err) => reject(err);
      img.src = src;
    });

    this.imageCache.set(src, promise);
    return promise;
  }

  /**
   * Carrega e processa automaticamente qualquer sprite 1x1 (estático) ou 4x1 (`width >= height * 3`),
   * aplicando Chroma-Key Universal (PNG nativo / #00FF00 / #FF00FF) e cache offscreen.
   * Nunca lança exceção caso um arquivo opcional ainda não exista.
   */
  public async loadAutoStrip(src: string, maxDim = 96): Promise<HTMLCanvasElement[] | null> {
    if (this.vfxStripCache.has(src)) {
      return this.vfxStripCache.get(src) ?? null;
    }
    const inflight = this.vfxStripPending.get(src);
    if (inflight) return inflight;

    const task = (async (): Promise<HTMLCanvasElement[] | null> => {
      try {
        const img = await this.loadImage(src);
        if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
          this.vfxStripCache.set(src, null);
          return null;
        }
        const cleaned = applySmartChromaKey(img);
        const isStrip4x1 = cleaned.width >= cleaned.height * 3;
        const cols = isStrip4x1 ? 4 : 1;
        const rowBounds = computeSmartColBounds(cleaned, cols, 0, cleaned.height);
        const out: HTMLCanvasElement[] = [];

        for (let c = 0; c < cols; c++) {
          const [x0, x1] = rowBounds[c];
          const cw = Math.max(1, x1 - x0);
          const ch = cleaned.height;
          const sc = Math.min(maxDim / cw, maxDim / ch, 1);
          const tw = Math.max(8, Math.round(cw * sc));
          const th = Math.max(8, Math.round(ch * sc));
          const [quant, qCtx] = makePixelCanvas(tw, th);
          qCtx.imageSmoothingEnabled = false;
          qCtx.drawImage(cleaned, x0, 0, cw, ch, 0, 0, tw, th);
          out.push(quant);
        }

        this.vfxStripCache.set(src, out);
        return out;
      } catch {
        this.vfxStripCache.set(src, null);
        return null;
      } finally {
        this.vfxStripPending.delete(src);
      }
    })();

    this.vfxStripPending.set(src, task);
    return task;
  }

  public getVfxStrip(src: string): HTMLCanvasElement[] | null {
    const cached = this.vfxStripCache.get(src);
    if (cached === undefined && !this.vfxStripPending.has(src)) {
      void this.loadAutoStrip(src);
    }
    return cached ?? null;
  }

  public preloadGlobalVfx(): Promise<void> {
    if (this.globalVfxPromise) return this.globalVfxPromise;
    const specs: Array<[string, number]> = [
      ['./sprites/vfx/hitspark_light.png', 84],
      ['./sprites/vfx/hitspark_heavy.png', 96],
      ['./sprites/vfx/hitspark_parry.png', 96],
      ['./sprites/vfx/hitspark_guard_crush.png', 96],
      ['./sprites/vfx/dust_dash.jpg', 72],
      ['./sprites/vfx/dust_land.jpg', 72],
      ['./sprites/stage/decal_crack.jpg', 84],
      ['./sprites/stage/decal_scorch.png', 84],
      ['./sprites/stage/stage_eruption_vfx.jpg', 120],
      ['./sprites/stage/drop_heart.png', 48],
      ['./sprites/stage/drop_energy.png', 48],
      ['./sprites/stage/drop_star.png', 48],
      ['./sprites/stage/drop_rage.png', 48],
      ['./sprites/stage/drop_shield.png', 48],
    ];
    this.globalVfxPromise = Promise.allSettled(
      specs.map(([src, maxDim]) => this.loadAutoStrip(src, maxDim))
    ).then(() => {});
    return this.globalVfxPromise;
  }

  private sliceSheet(img: HTMLImageElement, spec: SpriteSheetSpec): RawSliceMetrics[] {
    const cleaned = applySmartChromaKey(img);
    const cols = Math.max(1, spec.cols);
    const rows = Math.max(1, spec.rows);
    const rowH = Math.max(1, Math.floor(cleaned.height / rows));

    if (cols === 1 && rows === 1) {
      return [analyzeSlice(cleaned)];
    }

    const rowBounds = Array.from({ length: rows }, (_, r) =>
      computeSmartColBounds(cleaned, cols, r, rowH)
    );

    const start = Math.max(0, spec.startFrame ?? 0);
    const maxCells = cols * rows;
    const end = Math.min(maxCells, start + spec.frames);
    const slices: RawSliceMetrics[] = [];

    for (let i = start; i < end; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const [x0, x1] = rowBounds[row][col];
      const cellW = Math.max(1, x1 - x0);
      const [cell, ctx] = makePixelCanvas(cellW, rowH);
      ctx.drawImage(cleaned, x0, row * rowH, cellW, rowH, 0, 0, cellW, rowH);
      slices.push(analyzeSlice(cell));
    }
    return slices;
  }

  /**
   * Processa mini-ficha VFX (raios 1x3, projéteis 4x1 ou hazards de chão 4x1) com Chroma-Key,
   * fatiamento inteligente por vale transparente e preservação de proporção!
   */
  public async normalizeBeamVfx(
    src: string,
    cols = 1,
    rows = 3,
    frames = 3
  ): Promise<HTMLCanvasElement[]> {
    const existing = this.beamVfxCache.get(src);
    if (existing) return existing;

    const img = await this.loadImage(src);
    const cleaned = applySmartChromaKey(img);
    const safeCols = Math.max(1, cols);
    const safeRows = Math.max(1, rows);
    const rowH = Math.max(1, Math.floor(cleaned.height / safeRows));
    const isHorizontalBeamStrip = safeRows > safeCols;
    const rowBounds = Array.from({ length: safeRows }, (_, r) =>
      computeSmartColBounds(cleaned, safeCols, r, rowH)
    );
    const out: HTMLCanvasElement[] = [];

    for (let i = 0; i < Math.min(frames, safeCols * safeRows); i++) {
      const col = i % safeCols;
      const row = Math.floor(i / safeCols);
      const [x0, x1] = rowBounds[row][col];
      const cellW = Math.max(1, x1 - x0);
      const [rawCell, rCtx] = makePixelCanvas(cellW, rowH);
      rCtx.drawImage(cleaned, x0, row * rowH, cellW, rowH, 0, 0, cellW, rowH);

      if (isHorizontalBeamStrip) {
        const metrics = analyzeSlice(rawCell);
        const targetW = 320;
        const targetH = 54;
        const [quant, qCtx] = makePixelCanvas(targetW, targetH);
        qCtx.imageSmoothingEnabled = true;
        qCtx.imageSmoothingQuality = 'high';
        qCtx.drawImage(metrics.canvas, 0, 0, metrics.width, metrics.height, 0, 0, targetW, targetH);
        out.push(quant);
      } else {
        // Projéteis, explosões, erupções e ultimates V2: preserva alta definição 2x HD sem esmagar detalhes
        const maxDim = 240;
        const sc = Math.min(maxDim / cellW, maxDim / rowH, 1);
        const tw = Math.max(16, Math.round(cellW * sc));
        const th = Math.max(16, Math.round(rowH * sc));
        const [quant, qCtx] = makePixelCanvas(tw, th);
        const smooth = sc < 0.99;
        qCtx.imageSmoothingEnabled = smooth;
        if (smooth) qCtx.imageSmoothingQuality = 'high';
        qCtx.drawImage(rawCell, 0, 0, cellW, rowH, 0, 0, tw, th);
        // Suaviza automaticamente bordas cortadas rente ao teto/laterais da célula (evita "recorte reto de PNG")
        this.featherClippedVfxEdges(quant);
        out.push(quant);
      }
    }

    this.beamVfxCache.set(src, out);
    return out;
  }

  /**
   * Detecta cortes retos de PNG nas bordas TOPO, ESQUERDA ou DIREITA de um quadro VFX
   * (preservando a BASE, onde erupções e raízes encostam no chão) e aplica fade suave
   * apenas nas bordas realmente cortadas. Quadros limpos não são alterados.
   */
  private featherClippedVfxEdges(canvas: HTMLCanvasElement): void {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 24 || h < 24) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const probeBand = Math.min(6, Math.floor(Math.min(w, h) * 0.08));

    let topHits = 0;
    let leftHits = 0;
    let rightHits = 0;

    for (let x = 0; x < w; x++) {
      let hasTop = false;
      for (let y = 0; y < probeBand; y++) {
        if (d[(y * w + x) * 4 + 3] > 60) {
          hasTop = true;
          break;
        }
      }
      if (hasTop) topHits++;
    }

    for (let y = 0; y < h; y++) {
      let hasLeft = false;
      let hasRight = false;
      for (let x = 0; x < probeBand; x++) {
        if (d[(y * w + x) * 4 + 3] > 60) hasLeft = true;
        if (d[(y * w + (w - 1 - x)) * 4 + 3] > 60) hasRight = true;
      }
      if (hasLeft) leftHits++;
      if (hasRight) rightHits++;
    }

    const fadeTop = topHits >= 14;
    const fadeLeft = leftHits >= 14;
    const fadeRight = rightHits >= 14;
    if (!fadeTop && !fadeLeft && !fadeRight) return;

    const fadePxY = Math.max(12, Math.min(24, Math.round(h * 0.14)));
    const fadePxX = Math.max(12, Math.min(24, Math.round(w * 0.14)));

    for (let y = 0; y < h; y++) {
      const topMul = fadeTop && y < fadePxY ? Math.pow(y / fadePxY, 1.55) : 1;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4 + 3;
        const a = d[idx];
        if (a === 0) continue;
        let mul = topMul;
        if (fadeLeft && x < fadePxX) {
          mul *= Math.pow(x / fadePxX, 1.55);
        }
        if (fadeRight && x >= w - fadePxX) {
          mul *= Math.pow((w - 1 - x) / fadePxX, 1.55);
        }
        if (mul < 0.999) {
          d[idx] = Math.round(a * mul);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  public getBeamVfx(src: string): HTMLCanvasElement[] | null {
    return this.beamVfxCache.get(src) ?? null;
  }

  public normalizeCharacter(id: CharacterId): Promise<NormalizedCharacterSprites> {
    const pending = this.characterPending.get(id);
    if (pending) return pending;
    const task = this.characterQueue.then(() => this.buildCharacter(id));
    this.characterPending.set(id, task);
    this.characterQueue = task.catch(() => {});
    return task;
  }

  private async buildCharacter(id: CharacterId): Promise<NormalizedCharacterSprites> {
    const spec: CharacterSpec = CHARACTERS_DB[id];
    const uniqueSrcs = new Set<string>(ALL_STATES.map((s) => spec.sheets[s].src));
    const loadedImgs = new Map<string, HTMLImageElement>();

    await Promise.all(
      Array.from(uniqueSrcs).map(async (src) => {
        const img = await this.loadImage(src);
        loadedImgs.set(src, img);
      })
    );

    // Pré-carrega mini-fichas VFX (raios, projéteis, hazards, dash_attack, erupções e multi_slash)
    const vfxJobs: Array<{ src: string; cols: number; rows: number; frames: number }> = [];
    const seenVfx = new Set<string>();
    const addVfx = (src: string | undefined, cols: number, rows: number, frames: number) => {
      if (!src || seenVfx.has(src)) return;
      seenVfx.add(src);
      vfxJobs.push({ src, cols, rows, frames });
    };
    for (const sp of spec.specials) {
      if (sp.beamVfxSrc) {
        const isBeam = sp.vfxKind === 'plasma_beam' || sp.vfxKind === 'magma_beam';
        addVfx(
          sp.beamVfxSrc,
          sp.vfxCols ?? (isBeam ? 1 : 4),
          sp.vfxRows ?? (isBeam ? 3 : 1),
          sp.vfxFrames ?? (isBeam ? 3 : 4)
        );
      }
      if (sp.modules) {
        for (const mod of sp.modules) {
          if ((mod.kind === 'projectile' || mod.kind === 'beam') && mod.beamVfxSrc) {
            const isBeam = mod.kind === 'beam';
            addVfx(
              mod.beamVfxSrc,
              mod.vfxCols ?? (isBeam ? 1 : 4),
              mod.vfxRows ?? (isBeam ? 3 : 1),
              mod.vfxFrames ?? (isBeam ? 3 : 4)
            );
          } else if (
            (mod.kind === 'ground_hazard' ||
              mod.kind === 'dash_attack' ||
              mod.kind === 'ground_eruptions' ||
              mod.kind === 'multi_slash') &&
            mod.vfxSrc
          ) {
            addVfx(
              mod.vfxSrc,
              mod.vfxCols ?? 6,
              mod.vfxRows ?? 1,
              mod.vfxFrames ?? (mod.vfxCols ?? 6) * (mod.vfxRows ?? 1)
            );
          }
        }
      }
    }
    for (const j of vfxJobs) {
      await this.normalizeBeamVfx(j.src, j.cols, j.rows, j.frames);
      await breathe();
    }

    const effectiveTargetHeight = Math.round(spec.targetHeight * (spec.visualScaleBoost ?? 1));
    const contrastBoost = spec.contrastBoost ?? 1;
    const isHd = Boolean(spec.hdSprite);
    const supersample = isHd ? 2 : 1;

    const idleSpec = spec.sheets.idle;
    const idleSlices = this.sliceSheet(loadedImgs.get(idleSpec.src)!, idleSpec);
    const idleMedianBodyH = Math.max(1, median(idleSlices.map((s) => s.centralBodyHeight)));
    const idleScale = effectiveTargetHeight / idleMedianBodyH;

    const normalizedSheets = {} as Record<AnimationState, NormalizedSheet>;

    for (const state of ALL_STATES) {
      const stSpec = spec.sheets[state];
      await breathe();
      const slices =
        state === 'idle' ? idleSlices : this.sliceSheet(loadedImgs.get(stSpec.src)!, stSpec);
      await breathe();

      let scaleMultiplier = idleScale * (stSpec.scaleOverride ?? 1);
      if (state !== 'idle' && state !== 'death') {
        if (spec.preserveUniformScale) {
          // Lutadores V2 pré-empacotados mantêm escala travada ao idle (sem inflar quando agacham/correm!)
          scaleMultiplier = idleScale * (stSpec.scaleOverride ?? 1);
        } else {
          const medianBodyH = Math.max(1, median(slices.map((s) => s.centralBodyHeight)));
          const rawScale = effectiveTargetHeight / medianBodyH;
          const clamped = Math.max(idleScale * 0.52, Math.min(idleScale * 1.45, rawScale));
          scaleMultiplier = clamped * (stSpec.scaleOverride ?? 1);
        }
      }

      let frames: NormalizedFrame[];
      if (stSpec.cols === 1 && stSpec.rows === 1 && stSpec.frames > 1) {
        frames = synthesizeSingleAssetFrames(
          slices[0],
          scaleMultiplier,
          state,
          stSpec.frames,
          spec.primaryColor,
          contrastBoost,
          supersample,
          isHd
        );
      } else {
        frames = slices.map((sl) =>
          finalizePixelFrame(sl, scaleMultiplier, undefined, contrastBoost, supersample, isHd)
        );
      }

      normalizedSheets[state] = {
        state,
        fps: stSpec.fps,
        loop: stSpec.loop,
        triggerFrame: stSpec.triggerFrame ?? Math.floor(frames.length * 0.45),
        frames,
      };
    }

    const idleFirst = normalizedSheets.idle.frames[0];
    const [portraitCanvas, pCtx] = makePixelCanvas(72, 72);
    if (idleFirst) {
      pCtx.imageSmoothingEnabled = isHd;
      if (isHd) pCtx.imageSmoothingQuality = 'high';
      const pScale = Math.min(68 / idleFirst.width, 68 / idleFirst.height);
      const pw = Math.round(idleFirst.width * pScale);
      const ph = Math.round(idleFirst.height * pScale);
      pCtx.drawImage(
        idleFirst.canvas,
        Math.round((72 - pw) * 0.5),
        Math.round(70 - ph),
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
    // As folhas originais já viraram quadros prontos: libera a memória
    for (const src of uniqueSrcs) this.imageCache.delete(src);
    return entry;
  }

  /** Prepara só o elenco da luta. `onProgress` recebe de 0 a 1. */
  public async prepare(ids: CharacterId[], onProgress?: (ratio: number) => void): Promise<void> {
    let done = 0;
    const step = () => onProgress?.(++done / (ids.length + 1));
    await Promise.allSettled([
      this.preloadGlobalVfx().then(step),
      ...ids.map((id) => this.normalizeCharacter(id).then(step)),
    ]);
  }

  public isReady(ids: CharacterId[]): boolean {
    return ids.every((id) => this.normalizedCache.has(id));
  }

  /** Se o lutador ainda não foi preparado, começa agora e devolve null até ficar pronto. */
  public getCharacter(id: CharacterId): NormalizedCharacterSprites | null {
    const char = this.normalizedCache.get(id);
    if (!char) void this.normalizeCharacter(id).catch(() => {});
    return char ?? null;
  }

  /** Memória das imagens já preparadas (4 bytes por ponto), para o painel de desempenho. */
  public memoryBytes(): number {
    const all = new Set<HTMLCanvasElement>([...this.tintFrameCache.values(), ...this.paletteFrameCache.values()]);
    for (const char of this.normalizedCache.values())
      for (const sheet of Object.values(char.sheets)) for (const frame of sheet.frames) all.add(frame.canvas);
    for (const strip of [...this.beamVfxCache.values(), ...this.vfxStripCache.values()])
      for (const canvas of strip ?? []) all.add(canvas);
    let bytes = 0;
    for (const canvas of all) bytes += canvas.width * canvas.height * 4;
    return bytes;
  }

  private paletteFrameCache = new Map<string, HTMLCanvasElement>();
  private readonly maxPaletteCacheEntries = 160;

  public getPalettedFrame(
    id: CharacterId,
    state: AnimationState,
    frameIndex: number,
    palette: PaletteId,
    tintFilter?: string
  ): HTMLCanvasElement | null {
    const char = this.normalizedCache.get(id);
    if (!char) return null;
    const sheet = char.sheets[state];
    const frame = sheet.frames[frameIndex % sheet.frames.length];
    if (!frame) return null;
    if (palette === 'original' && !tintFilter) return frame.canvas;

    const key = `${id}:${state}:${frameIndex}:${tintFilter ?? palette}`;
    const cached = this.paletteFrameCache.get(key);
    if (cached) {
      // Atualiza recência no cache LRU (Skill mobile-game-engineer)
      this.paletteFrameCache.delete(key);
      this.paletteFrameCache.set(key, cached);
      return cached;
    }

    const filterCss = tintFilter ?? getPaletteSpec(palette).filterCss;
    const [out, ctx] = makePixelCanvas(frame.canvas.width, frame.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.filter = filterCss;
    ctx.drawImage(frame.canvas, 0, 0);
    ctx.filter = 'none';

    if (this.paletteFrameCache.size >= this.maxPaletteCacheEntries) {
      const oldestKey = this.paletteFrameCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.paletteFrameCache.delete(oldestKey);
      }
    }
    this.paletteFrameCache.set(key, out);
    return out;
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
    if (cached) {
      this.tintFrameCache.delete(key);
      this.tintFrameCache.set(key, cached);
      return cached;
    }

    const tinted = buildSolidTintCanvas(frame.canvas, color);
    if (this.tintFrameCache.size >= this.maxTintCacheEntries) {
      const oldestKey = this.tintFrameCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.tintFrameCache.delete(oldestKey);
      }
    }
    this.tintFrameCache.set(key, tinted);
    return tinted;
  }
}

export const spriteNormalizer = new SpriteNormalizerPipeline();
