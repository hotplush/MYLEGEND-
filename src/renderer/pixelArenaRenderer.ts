import type { ArenaTheme } from '../types/game';

export const LOGICAL_WIDTH = 640;
export const LOGICAL_HEIGHT = 360;
export const RENDER_SCALE = 2;
export const GROUND_Y = 304;

export interface ArenaStageGrade {
  /** Y relativo [0..1] onde termina o fundo e começa a borda traseira do piso caminhável */
  horizonRatio: number;
  /** Y relativo [0..1] do centro da faixa caminhável onde os pés dos lutadores pisam */
  floorRatio: number;
  /** 'balcony' mantém proporção única (terraços elevados); 'split' separa horizonte e estende o deck do piso */
  layoutMode: 'balcony' | 'split';
  /** Filtro de profundidade de campo + color-grade gótico aplicado apenas ao plano de fundo */
  backdropFilter: string;
  /** Ajuste tonal sutil no piso caminhável (mantido nítido, sem blur) */
  floorFilter: string;
  /** Véu atmosférico sobre o fundo para eliminar competição visual com os sprites V2 */
  backdropVeil: string;
  /** Cor RGB da névoa na linha do horizonte entre cenário e plano de combate */
  mistRgb: string;
  mistAlpha: number;
  /** Glaze ambiental nos lutadores para integrá-los à iluminação da arena */
  fighterGlazeColor: string;
  fighterGlazeAlpha: number;
  /** Luz superior sutil vinda do céu/lua do bioma */
  fighterRimColor: string;
  fighterRimAlpha: number;
  /** Cor RGB da sombra de contato harmonizada ao piso do bioma */
  shadowTintRgb: string;
}

export const ARENA_STAGE_GRADES: Record<ArenaTheme, ArenaStageGrade> = {
  gothic_castle: {
    horizonRatio: 0.73,
    floorRatio: 0.795,
    layoutMode: 'balcony',
    backdropFilter: 'blur(1.4px) brightness(0.82) contrast(0.91) saturate(0.86)',
    floorFilter: 'brightness(0.93) contrast(0.98) saturate(0.94)',
    backdropVeil: 'rgba(14, 9, 28, 0.24)',
    mistRgb: '48, 28, 86',
    mistAlpha: 0.42,
    fighterGlazeColor: '#9E7CE8',
    fighterGlazeAlpha: 0.1,
    fighterRimColor: '#D8C4FF',
    fighterRimAlpha: 0.08,
    shadowTintRgb: '7, 4, 16',
  },
  gothic_jungle: {
    horizonRatio: 0.74,
    floorRatio: 0.8,
    layoutMode: 'balcony',
    backdropFilter: 'blur(1.7px) brightness(0.66) contrast(0.88) saturate(0.70)',
    floorFilter: 'brightness(0.82) contrast(0.95) saturate(0.84)',
    backdropVeil: 'rgba(10, 22, 26, 0.36)',
    mistRgb: '24, 56, 54',
    mistAlpha: 0.48,
    fighterGlazeColor: '#5CB4A5',
    fighterGlazeAlpha: 0.11,
    fighterRimColor: '#A8EFE4',
    fighterRimAlpha: 0.07,
    shadowTintRgb: '6, 12, 12',
  },
  gothic_oasis: {
    horizonRatio: 0.71,
    floorRatio: 0.76,
    layoutMode: 'balcony',
    backdropFilter: 'blur(1.6px) brightness(0.68) contrast(0.88) saturate(0.75)',
    floorFilter: 'brightness(0.84) contrast(0.96) saturate(0.88)',
    backdropVeil: 'rgba(24, 12, 30, 0.32)',
    mistRgb: '82, 44, 48',
    mistAlpha: 0.44,
    fighterGlazeColor: '#EBA55F',
    fighterGlazeAlpha: 0.11,
    fighterRimColor: '#FFE0B2',
    fighterRimAlpha: 0.08,
    shadowTintRgb: '16, 8, 10',
  },
  enchanted_igapo: {
    horizonRatio: 0.825,
    floorRatio: 0.885,
    layoutMode: 'split',
    backdropFilter: 'blur(1.4px) brightness(0.78) contrast(0.91) saturate(0.84)',
    floorFilter: 'brightness(0.92) contrast(0.98) saturate(0.92)',
    backdropVeil: 'rgba(6, 18, 20, 0.24)',
    mistRgb: '26, 82, 76',
    mistAlpha: 0.48,
    fighterGlazeColor: '#4ED2B4',
    fighterGlazeAlpha: 0.11,
    fighterRimColor: '#B8FFE8',
    fighterRimAlpha: 0.08,
    shadowTintRgb: '4, 10, 10',
  },
  crystal_cavern: {
    horizonRatio: 0.81,
    floorRatio: 0.895,
    layoutMode: 'split',
    backdropFilter: 'blur(1.5px) brightness(0.74) contrast(0.89) saturate(0.80)',
    floorFilter: 'brightness(0.90) contrast(0.97) saturate(0.92)',
    backdropVeil: 'rgba(8, 12, 30, 0.28)',
    mistRgb: '32, 86, 128',
    mistAlpha: 0.46,
    fighterGlazeColor: '#58BEF5',
    fighterGlazeAlpha: 0.12,
    fighterRimColor: '#C2F4FF',
    fighterRimAlpha: 0.09,
    shadowTintRgb: '4, 8, 18',
  },
  crimson_citadel: {
    horizonRatio: 0.815,
    floorRatio: 0.895,
    layoutMode: 'split',
    backdropFilter: 'blur(1.4px) brightness(0.79) contrast(0.91) saturate(0.86)',
    floorFilter: 'brightness(0.92) contrast(0.98) saturate(0.94)',
    backdropVeil: 'rgba(22, 8, 18, 0.24)',
    mistRgb: '104, 42, 28',
    mistAlpha: 0.44,
    fighterGlazeColor: '#F27A46',
    fighterGlazeAlpha: 0.11,
    fighterRimColor: '#FFD2A6',
    fighterRimAlpha: 0.08,
    shadowTintRgb: '14, 5, 8',
  },
  sunset_abyss: {
    horizonRatio: 0.815,
    floorRatio: 0.895,
    layoutMode: 'split',
    backdropFilter: 'blur(1.4px) brightness(0.80) contrast(0.91) saturate(0.86)',
    floorFilter: 'brightness(0.93) contrast(0.98) saturate(0.94)',
    backdropVeil: 'rgba(20, 8, 22, 0.22)',
    mistRgb: '92, 42, 34',
    mistAlpha: 0.42,
    fighterGlazeColor: '#E89858',
    fighterGlazeAlpha: 0.1,
    fighterRimColor: '#FFE0B5',
    fighterRimAlpha: 0.08,
    shadowTintRgb: '14, 6, 10',
  },
};

let sharedActorScratchCanvas: HTMLCanvasElement | null = null;
let sharedActorScratchCtx: CanvasRenderingContext2D | null = null;

function ensureActorScratch(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const safeW = Math.max(16, w);
  const safeH = Math.max(16, h);
  if (!sharedActorScratchCanvas || !sharedActorScratchCtx) {
    sharedActorScratchCanvas = document.createElement('canvas');
    sharedActorScratchCanvas.width = safeW;
    sharedActorScratchCanvas.height = safeH;
    sharedActorScratchCtx = sharedActorScratchCanvas.getContext('2d')!;
  } else if (
    sharedActorScratchCanvas.width < safeW ||
    sharedActorScratchCanvas.height < safeH
  ) {
    sharedActorScratchCanvas.width = Math.max(sharedActorScratchCanvas.width, safeW);
    sharedActorScratchCanvas.height = Math.max(sharedActorScratchCanvas.height, safeH);
  }
  return [sharedActorScratchCanvas, sharedActorScratchCtx];
}

/**
 * Integra visualmente o sprite do lutador à iluminação e ao piso da arena atual
 * (zero alocação por quadro via buffer compartilhado):
 * - Glaze cromático sutil do bioma (unifica a paleta dos sprites V2 com o cenário)
 * - Rim superior suave (luz do céu/lua)
 * - Oclusão ambiental nos pés quando apoiado no chão (elimina efeito de "flutuar")
 */
export function drawIntegratedFighterFrame(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  theme: ArenaTheme,
  groundContact: number,
  lowFx = false
): void {
  if (lowFx) {
    ctx.drawImage(source, drawX, drawY, drawW, drawH);
    return;
  }

  const grade = ARENA_STAGE_GRADES[theme];
  const sw = source.width;
  const sh = source.height;
  const [scratch, sctx] = ensureActorScratch(sw, sh);

  sctx.save();
  sctx.globalCompositeOperation = 'source-over';
  sctx.globalAlpha = 1;
  sctx.clearRect(0, 0, sw, sh);
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(source, 0, 0);

  sctx.globalCompositeOperation = 'source-atop';

  // 1. Glaze ambiental do bioma (integra iluminação de cenário e lutador)
  sctx.globalAlpha = grade.fighterGlazeAlpha;
  sctx.fillStyle = grade.fighterGlazeColor;
  sctx.fillRect(0, 0, sw, sh);

  // 2. Luz superior sutil vinda da abóbada celeste da arena
  const rimH = Math.max(8, Math.round(sh * 0.34));
  const rimGrad = sctx.createLinearGradient(0, 0, 0, rimH);
  rimGrad.addColorStop(0, grade.fighterRimColor);
  rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  sctx.globalAlpha = grade.fighterRimAlpha;
  sctx.fillStyle = rimGrad;
  sctx.fillRect(0, 0, sw, rimH);

  // 3. Oclusão ambiental de contato nos pés quando no chão (ancora botas/garras na sombra do piso)
  if (groundContact > 0.05) {
    const aoH = Math.max(10, Math.round(sh * 0.16));
    const aoTop = sh - aoH;
    const aoGrad = sctx.createLinearGradient(0, aoTop, 0, sh);
    aoGrad.addColorStop(0, `rgba(${grade.shadowTintRgb}, 0)`);
    aoGrad.addColorStop(1, `rgba(${grade.shadowTintRgb}, ${(0.36 * groundContact).toFixed(3)})`);
    sctx.globalAlpha = 1;
    sctx.fillStyle = aoGrad;
    sctx.fillRect(0, aoTop, sw, aoH);
  }

  sctx.restore();

  ctx.drawImage(scratch, 0, 0, sw, sh, drawX, drawY, drawW, drawH);
}

/** Cores das partículas que flutuam em cada cenário. */
const SPORE_COLORS: Record<ArenaTheme, string[]> = {
  crimson_citadel: ['#FFD166', '#FF8533', '#FF5CA8', '#FFF2B2'],
  crystal_cavern: ['#54FFE8', '#8CEEFF', '#FF4EB8', '#FFFFFF'],
  sunset_abyss: ['#FF7B24', '#FFD65C', '#FF3864', '#A46BFF'],
  gothic_castle: ['#D896FF', '#54FFE8', '#E8C47A', '#FFFFFF'],
  gothic_jungle: ['#54FFE8', '#C4FF9E', '#FFE680', '#FFFFFF'],
  gothic_oasis: ['#FFE082', '#FF944D', '#54FFE8', '#D896FF'],
  enchanted_igapo: ['#4DFFF0', '#FF9B3D', '#9EF08A', '#E6FFF2'],
};

const PAINTED_ARENA_SRCS: Record<ArenaTheme, string> = {
  gothic_castle: './backgrounds/gothic_castle.jpg',
  gothic_jungle: './backgrounds/gothic_jungle.jpg',
  gothic_oasis: './backgrounds/gothic_oasis.jpg',
  crimson_citadel: './backgrounds/crimson_citadel.jpg',
  crystal_cavern: './backgrounds/crystal_cavern.jpg',
  sunset_abyss: './backgrounds/sunset_abyss.jpg',
  enchanted_igapo: './backgrounds/enchanted_igapo.jpg',
};

const FG_OVERLAY_SRCS: Record<ArenaTheme, string> = {
  sunset_abyss: './backgrounds/fg/fg_sunset_abyss.png',
  crimson_citadel: './backgrounds/fg/fg_crimson_citadel.png',
  crystal_cavern: './backgrounds/fg/fg_crystal_cavern.png',
  enchanted_igapo: './backgrounds/fg/fg_enchanted_igapo.png',
  gothic_jungle: './backgrounds/fg/fg_gothic_jungle.png',
  gothic_oasis: './backgrounds/fg/fg_gothic_oasis.png',
  gothic_castle: './backgrounds/fg/Gothic_iron_fence_pixel_art_b0e1b023.png',
};

const FG_PARALLAX_FACTOR = 1.333;

const MAX_AMBIENT_SPORES = 42;

interface AmbientPixelSpore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
  kind: 'ember' | 'firefly' | 'dust' | 'arcane';
}

export interface PixelShadowSpec {
  x: number;
  y: number;
  width: number;
  accentColor: string;
}

/**
 * Renderizador 32-Bit Pixel Art (640x360) com PARALAXE PROFUNDO DE 7 CAMADAS:
 * - Suporta os 7 cenários 32-Bit ilustrados + 7 camadas FG em paralaxe 1.333 na frente da luta
 */
export class PixelArenaRenderer {
  private static backdropImages = new Map<ArenaTheme, HTMLImageElement | null>();
  private static fgImages = new Map<ArenaTheme, HTMLImageElement | null>();
  private static bakedPaintedStages = new Map<ArenaTheme, HTMLCanvasElement>();

  /** Memória dos cenários carregados (4 bytes por ponto), para o painel de desempenho. */
  public static memoryBytes(): number {
    let bytes = 0;
    for (const canvas of PixelArenaRenderer.bakedPaintedStages.values()) bytes += canvas.width * canvas.height * 4;
    for (const img of [...PixelArenaRenderer.backdropImages.values(), ...PixelArenaRenderer.fgImages.values()])
      if (img) bytes += img.naturalWidth * img.naturalHeight * 4;
    return bytes;
  }

  private static readonly STAGE_LOGICAL_W = 720;

  private currentTheme: ArenaTheme | null = null;

  private spores: AmbientPixelSpore[] = [];

  private static ensureBackdropLoaded(theme: ArenaTheme): HTMLImageElement | null {
    const src = PAINTED_ARENA_SRCS[theme];
    if (PixelArenaRenderer.backdropImages.has(theme)) {
      const existing = PixelArenaRenderer.backdropImages.get(theme);
      return existing && existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    const img = new Image();
    img.onerror = () => {
      PixelArenaRenderer.backdropImages.set(theme, null);
    };
    img.src = src;
    PixelArenaRenderer.backdropImages.set(theme, img);
    return null;
  }

  /**
   * Pré-processa (uma única vez por bioma, em 2× HD 1440×720) o cenário ilustrado:
   * - Separa o plano de fundo (profundidade de campo suave + color-grade gótico V2)
   *   do piso caminhável (100% nítido e alinhado exatamente a GROUND_Y)
   * - Aplica névoa atmosférica no horizonte e vinheta sutil de borda
   * - Custo zero por frame em combate (apenas 1 drawImage do cache offscreen)
   */
  private static getOrBakePaintedStage(
    theme: ArenaTheme,
    img: HTMLImageElement
  ): HTMLCanvasElement {
    const cached = PixelArenaRenderer.bakedPaintedStages.get(theme);
    if (cached) return cached;

    const grade = ARENA_STAGE_GRADES[theme];
    const stageW = PixelArenaRenderer.STAGE_LOGICAL_W * RENDER_SCALE; // 1440
    const stageH = LOGICAL_HEIGHT * RENDER_SCALE; // 720
    const canvas = document.createElement('canvas');
    canvas.width = stageW;
    canvas.height = stageH;
    const sctx = canvas.getContext('2d')!;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';

    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    let horizonY = Math.round((GROUND_Y - 36) * RENDER_SCALE);

    if (grade.layoutMode === 'balcony') {
      const drawH = Math.round(405 * RENDER_SCALE); // 810
      const by = Math.round(GROUND_Y * RENDER_SCALE - drawH * grade.floorRatio);
      horizonY = Math.round(by + drawH * grade.horizonRatio);

      // 1. Plano de fundo inteiro suavizado + corrigido para estética gótica V2
      sctx.save();
      sctx.filter = grade.backdropFilter;
      sctx.drawImage(img, 0, by, stageW, drawH);
      sctx.restore();

      // Véu atmosférico sobre o fundo com fade suave no horizonte (zero costura horizontal)
      const veilEnd = Math.min(stageH, horizonY + 18);
      const veilGrad = sctx.createLinearGradient(0, Math.max(0, horizonY - 46), 0, veilEnd);
      veilGrad.addColorStop(0, grade.backdropVeil);
      veilGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sctx.fillStyle = grade.backdropVeil;
      sctx.fillRect(0, 0, stageW, Math.max(0, horizonY - 46));
      sctx.fillStyle = veilGrad;
      sctx.fillRect(0, Math.max(0, horizonY - 46), stageW, veilEnd - Math.max(0, horizonY - 46));

      // 2. Piso caminhável nítido (sem blur) mesclado com transição suave de 44px no horizonte
      const floorCanvas = document.createElement('canvas');
      floorCanvas.width = stageW;
      floorCanvas.height = stageH;
      const fctx = floorCanvas.getContext('2d')!;
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = 'high';
      fctx.filter = grade.floorFilter;
      fctx.drawImage(img, 0, by, stageW, drawH);
      fctx.filter = 'none';

      const featherTop = Math.max(0, horizonY - 22);
      const featherBot = Math.min(stageH, horizonY + 22);
      const maskGrad = fctx.createLinearGradient(0, featherTop, 0, featherBot);
      maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      maskGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
      fctx.globalCompositeOperation = 'destination-in';
      fctx.fillStyle = maskGrad;
      fctx.fillRect(0, featherTop, stageW, featherBot - featherTop);
      fctx.fillStyle = '#000000';
      fctx.fillRect(0, featherBot, stageW, stageH - featherBot);
      fctx.globalCompositeOperation = 'source-over';

      sctx.drawImage(floorCanvas, 0, 0);
    } else {
      // 'split': preserva 100% da lua/céu no fundo e ancora o centro do piso exatamente em GROUND_Y
      const horSrcY = Math.round(sh * grade.horizonRatio);
      const horDstY = Math.round((GROUND_Y - 37) * RENDER_SCALE);
      horizonY = horDstY;
      const topCrop = Math.min(10, Math.floor(sh * 0.022));

      // 1. Fundo acima da borda do piso (suavizado + color-grade gótico)
      sctx.save();
      sctx.beginPath();
      sctx.rect(0, 0, stageW, horDstY + 4);
      sctx.clip();
      sctx.filter = grade.backdropFilter;
      sctx.drawImage(img, 0, topCrop, sw, horSrcY - topCrop, 0, 0, stageW, horDstY + 4);
      sctx.restore();

      sctx.fillStyle = grade.backdropVeil;
      sctx.fillRect(0, 0, stageW, horDstY + 2);

      // 2. Deck caminhável nítido abaixo da borda do horizonte (sem blur)
      sctx.save();
      sctx.filter = grade.floorFilter;
      sctx.drawImage(img, 0, horSrcY, sw, sh - horSrcY, 0, horDstY, stageW, stageH - horDstY);
      sctx.restore();
    }

    // 3. Névoa atmosférica de separação na linha do horizonte (atrás dos pés dos lutadores)
    const mistTop = Math.max(0, horizonY - 110);
    const mistBot = Math.min(stageH, horizonY + 38);
    const mistGrad = sctx.createLinearGradient(0, mistTop, 0, mistBot);
    const midStop = (horizonY - mistTop) / Math.max(1, mistBot - mistTop);
    mistGrad.addColorStop(0, `rgba(${grade.mistRgb}, 0)`);
    mistGrad.addColorStop(Math.max(0.05, Math.min(0.92, midStop)), `rgba(${grade.mistRgb}, ${grade.mistAlpha})`);
    mistGrad.addColorStop(1, `rgba(${grade.mistRgb}, 0)`);
    sctx.fillStyle = mistGrad;
    sctx.fillRect(0, mistTop, stageW, mistBot - mistTop);

    // 4. Scrim superior sutil (HUD) e vinheta inferior suave de primeiro plano
    const topScrim = sctx.createLinearGradient(0, 0, 0, 108);
    topScrim.addColorStop(0, 'rgba(6, 4, 14, 0.44)');
    topScrim.addColorStop(1, 'rgba(6, 4, 14, 0)');
    sctx.fillStyle = topScrim;
    sctx.fillRect(0, 0, stageW, 108);

    const botScrim = sctx.createLinearGradient(0, stageH - 64, 0, stageH);
    botScrim.addColorStop(0, 'rgba(5, 3, 12, 0)');
    botScrim.addColorStop(1, 'rgba(5, 3, 12, 0.48)');
    sctx.fillStyle = botScrim;
    sctx.fillRect(0, stageH - 64, stageW, 64);

    // Guarda só os dois últimos cenários: cada um ocupa uns 4 MB
    const kept = PixelArenaRenderer.bakedPaintedStages;
    if (kept.size >= 2) kept.delete([...kept.keys()][0]);
    kept.set(theme, canvas);
    return canvas;
  }

  private static ensureFgLoaded(theme: ArenaTheme): HTMLImageElement | null {
    const src = FG_OVERLAY_SRCS[theme];
    if (!src) return null;
    if (PixelArenaRenderer.fgImages.has(theme)) {
      const existing = PixelArenaRenderer.fgImages.get(theme);
      return existing && existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    const img = new Image();
    img.onerror = () => {
      PixelArenaRenderer.fgImages.set(theme, null);
    };
    img.src = src;
    PixelArenaRenderer.fgImages.set(theme, img);
    return null;
  }

  /** Carrega só o cenário pedido (chamado na tela de VS, antes da luta). */
  public static preload(theme: ArenaTheme): void {
    PixelArenaRenderer.ensureBackdropLoaded(theme);
    PixelArenaRenderer.ensureFgLoaded(theme);
  }

  private ensureTheme(theme: ArenaTheme): void {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;

    const sporeKind: AmbientPixelSpore['kind'] =
      theme === 'gothic_castle' || theme === 'crystal_cavern'
        ? 'arcane'
        : theme === 'gothic_jungle' || theme === 'enchanted_igapo'
          ? 'firefly'
          : theme === 'gothic_oasis'
            ? 'dust'
            : 'ember';

    this.spores = Array.from({ length: MAX_AMBIENT_SPORES }, (_, i) => ({
      x: Math.floor(Math.random() * LOGICAL_WIDTH),
      y: Math.floor(Math.random() * (GROUND_Y + 14)),
      vx:
        sporeKind === 'dust'
          ? 24 + Math.random() * 22
          : sporeKind === 'firefly'
            ? (Math.random() - 0.5) * 14
            : sporeKind === 'arcane'
              ? (Math.random() - 0.5) * 12
              : (Math.random() - 0.5) * 18,
      vy:
        sporeKind === 'dust'
          ? -(2 + Math.random() * 6)
          : sporeKind === 'firefly'
            ? -(4 + Math.random() * 8)
            : sporeKind === 'arcane'
              ? -(8 + Math.random() * 14)
              : -(14 + Math.random() * 22),
      size: sporeKind === 'ember' && i % 3 === 0 ? 2 : i % 4 === 0 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
      color: SPORE_COLORS[theme][i % SPORE_COLORS[theme].length],
      kind: sporeKind,
    }));
  }

  public renderBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    theme: ArenaTheme,
    shadows: PixelShadowSpec[]
  ): void {
    this.ensureTheme(theme);
    const paintedImg = PixelArenaRenderer.ensureBackdropLoaded(theme);

    if (paintedImg) {
      // Usa o palco pré-processado 2× HD (1440×720) com piso travado em GROUND_Y (zero drift vertical!)
      const bakedStage = PixelArenaRenderer.getOrBakePaintedStage(theme, paintedImg);
      const drawW = PixelArenaRenderer.STAGE_LOGICAL_W;
      const slackX = drawW - LOGICAL_WIDTH; // 80px de margem lateral para paralaxe suave
      const panX = Math.max(-slackX * 0.5, Math.min(slackX * 0.5, -cameraX * 0.25));
      const bx = Math.round((LOGICAL_WIDTH - drawW) * 0.5 + panX);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bakedStage, bx, 0, drawW, LOGICAL_HEIGHT);
      ctx.restore();

    } else {
      // Cenário ainda chegando: fundo escuro liso
      ctx.fillStyle = '#07040f';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    this.renderDynamicShadows(ctx, cameraX, shadows, theme);
  }

  /**
   * Sombras elípticas suaves em 2 camadas (Ambient Occlusion + Contato dos Pés):
   * - Envolve a base dos pés (incluindo pé de trás em perspectiva 3/4) eliminando sensação de flutuação
   * - Encolhe e suaviza proporcionalmente à altura (Y) durante saltos
   */
  private renderDynamicShadows(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    shadows: PixelShadowSpec[],
    theme: ArenaTheme
  ): void {
    const tint = ARENA_STAGE_GRADES[theme].shadowTintRgb;

    for (const sh of shadows) {
      const sx = Math.round(sh.x - cameraX + LOGICAL_WIDTH * 0.5);
      const heightOff = Math.abs(sh.y);
      const airRatio = Math.max(0, 1 - heightOff / 165);
      const groundLock = Math.max(0, 1 - heightOff / 14);

      // Camada 1: Sombra elíptica ambiental suave (perspectiva de piso)
      const rx = Math.max(11, sh.width * 0.66 * (0.42 + 0.58 * airRatio));
      const ry = Math.max(2.6, 6.2 * (0.44 + 0.56 * airRatio));
      const sy = GROUND_Y - 0.5;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, ry / rx);
      const outerGrad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      outerGrad.addColorStop(0, `rgba(${tint}, ${(0.64 * airRatio).toFixed(3)})`);
      outerGrad.addColorStop(0.58, `rgba(${tint}, ${(0.34 * airRatio).toFixed(3)})`);
      outerGrad.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();

      // Camada 2: Núcleo firme de oclusão de contato sob as solas quando no chão
      if (groundLock > 0.04) {
        const crx = rx * 0.66;
        const coreGrad = ctx.createRadialGradient(0, -1, 0, 0, -1, crx);
        coreGrad.addColorStop(0, `rgba(${tint}, ${(0.72 * groundLock).toFixed(3)})`);
        coreGrad.addColorStop(0.7, `rgba(${tint}, ${(0.32 * groundLock).toFixed(3)})`);
        coreGrad.addColorStop(1, `rgba(${tint}, 0)`);
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, -1, crx, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Camadas 6 & 7: Foreground Parallax (fator exato 1.333 X) na frente de lutadores e VFX + partículas
   */
  public renderForegroundParallax(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    dt: number,
    cameraY = 0,
    lowFx = false
  ): void {
    const fgImg = !lowFx && this.currentTheme ? PixelArenaRenderer.ensureFgLoaded(this.currentTheme) : null;
    if (fgImg) {
      const tileW = LOGICAL_WIDTH;
      const tileH = LOGICAL_HEIGHT;
      const fgDrawX = Math.round(-cameraX * FG_PARALLAX_FACTOR);
      // Folga para a câmera afastada, que mostra além das laterais
      const spare = 64;
      const fy = Math.round(Math.max(-6, Math.min(6, -cameraY * 0.08)));
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = 0.9;
      const first = Math.floor((-spare - fgDrawX) / tileW);
      for (let k = first; fgDrawX + k * tileW < LOGICAL_WIDTH + spare; k++) {
        const x = fgDrawX + k * tileW;
        if (k % 2 === 0) {
          ctx.drawImage(fgImg, x, fy, tileW, tileH);
        } else {
          // Repetição espelhada: as bordas casam e não aparece emenda
          ctx.save();
          ctx.translate(x + tileW, fy);
          ctx.scale(-1, 1);
          ctx.drawImage(fgImg, 0, 0, tileW, tileH);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    const step = lowFx ? 2 : 1;
    ctx.save();
    for (let i = 0; i < this.spores.length; i += step) {
      const p = this.spores[i];
      p.phase +=
        dt *
        (p.kind === 'ember' ? 4.2 : p.kind === 'firefly' ? 2.6 : p.kind === 'arcane' ? 3.1 : 1.8);

      if (p.kind === 'ember') {
        p.x += (p.vx + Math.sin(p.phase) * 14) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'firefly') {
        p.x += (p.vx + Math.sin(p.phase) * 18) * dt;
        p.y += (p.vy + Math.cos(p.phase * 1.3) * 8) * dt;
      } else if (p.kind === 'arcane') {
        // Faíscas arcanas e esporos cristalinos com deriva orbital suave
        p.x += (p.vx + Math.sin(p.phase * 1.15) * 12) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.9) * 5) * dt;
      } else {
        // Poeira dourada diagonal no Oásis Crepuscular
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(p.phase) * 4) * dt;
      }

      if (p.y < -6) {
        p.y = GROUND_Y + 14;
        p.x = Math.floor(Math.random() * LOGICAL_WIDTH);
      }
      if (p.y > GROUND_Y + 18) {
        p.y = Math.floor(Math.random() * GROUND_Y * 0.8);
      }
      if (p.x < -6) p.x = LOGICAL_WIDTH + 3;
      if (p.x > LOGICAL_WIDTH + 6) p.x = -3;

      const px = Math.round(p.x);
      const py = Math.round(p.y);
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase * 1.4));
      ctx.globalAlpha = p.kind === 'dust' ? 0.55 * pulse : pulse;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size, p.size);
      if (p.kind === 'firefly' && !lowFx && pulse > 0.78) {
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px - 1, py - 1, p.size + 2, p.size + 2);
      } else if (p.kind === 'arcane' && !lowFx && pulse > 0.72) {
        ctx.globalAlpha = 0.34;
        ctx.fillRect(px - 1, py, p.size + 2, 1);
        ctx.fillRect(px, py - 1, 1, p.size + 2);
      }
    }
    ctx.restore();
  }
}
