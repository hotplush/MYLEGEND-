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

interface BiomePalette {
  skyBands: string[];
  celestialCore: string;
  celestialHalo: string;
  farSil: string;
  midSil: string;
  nearSil: string;
  accent1: string;
  accent2: string;
  floorTop: string;
  floorMid: string;
  floorDark: string;
  floorReflect: string;
  rimLine: string;
  fgRock: string;
  sporeColors: string[];
}

const BIOMES: Record<ArenaTheme, BiomePalette> = {
  /**
   * Inspirado nas cidades crepusculares e mercados noturnos (ref. 1444f8ce):
   * Lua dourada colossal, cúpulas e minaretes ao entardecer, lanternas quentes e fogueiras.
   */
  crimson_citadel: {
    skyBands: ['#18102E', '#2A1842', '#492254', '#7B3459', '#B85148', '#E38343', '#F9C46B'],
    celestialCore: '#FFF5CC',
    celestialHalo: '#FFD073',
    farSil: '#381B3E',
    midSil: '#24132E',
    nearSil: '#160E21',
    accent1: '#FF9A3C',
    accent2: '#4DE8D4',
    floorTop: '#33243A',
    floorMid: '#21172A',
    floorDark: '#120C18',
    floorReflect: '#D97B3A',
    rimLine: '#F5B567',
    fgRock: '#0A0712',
    sporeColors: ['#FFD166', '#FF8533', '#FF5CA8', '#FFF2B2'],
  },
  /**
   * Inspirado nas cavernas abissais cristalinas (ref. 693382e7 painéis 2, 3, 5):
   * Estalactites recortadas, aglomerados de cristais azul-ciano brilhantes e piso espelhado.
   */
  crystal_cavern: {
    skyBands: ['#040C18', '#08182C', '#0E2845', '#174063', '#246285', '#4295B5', '#7CE2F2'],
    celestialCore: '#D4FFFF',
    celestialHalo: '#54D8F5',
    farSil: '#12314D',
    midSil: '#0C2136',
    nearSil: '#081524',
    accent1: '#4CF3FF',
    accent2: '#FF3EA5',
    floorTop: '#1A3447',
    floorMid: '#102130',
    floorDark: '#07111B',
    floorReflect: '#42C8E8',
    rimLine: '#80F5FF',
    fgRock: '#040912',
    sporeColors: ['#54FFE8', '#8CEEFF', '#FF4EB8', '#FFFFFF'],
  },
  /**
   * Inspirado nas cavernas vulcânicas ao pôr do sol (ref. 693382e7 painéis 1 & 4):
   * Céu laranja-fogo e violeta profundo, sol baixo incandescente, arcos de obsidiana e estalactites.
   */
  sunset_abyss: {
    skyBands: ['#170B29', '#2E133D', '#541B4B', '#8E284B', '#C94632', '#F07D2B', '#FFCA57'],
    celestialCore: '#FFF8D6',
    celestialHalo: '#FF9C38',
    farSil: '#351836',
    midSil: '#211026',
    nearSil: '#130A1A',
    accent1: '#FF6E0F',
    accent2: '#5CE6FF',
    floorTop: '#2E1E33',
    floorMid: '#1C1222',
    floorDark: '#0E0812',
    floorReflect: '#EB6B2A',
    rimLine: '#FFA347',
    fgRock: '#07040C',
    sporeColors: ['#FF7B24', '#FFD65C', '#FF3864', '#A46BFF'],
  },
  /**
   * CASTELO DO CREPÚSCULO — Catedral Gótica-Futurista sob a Lua Cheia (32-bit Pixel Art)
   */
  gothic_castle: {
    skyBands: ['#110B24', '#1E133B', '#311D59', '#4A2B75', '#683E8F', '#8D5CAD', '#B488CC'],
    celestialCore: '#F8F2FF',
    celestialHalo: '#C77DFF',
    farSil: '#23163D',
    midSil: '#170E2B',
    nearSil: '#0F091C',
    accent1: '#C77DFF',
    accent2: '#54FFE8',
    floorTop: '#282038',
    floorMid: '#1B1529',
    floorDark: '#0E0A17',
    floorReflect: '#B86BFF',
    rimLine: '#E8C47A',
    fgRock: '#0A0714',
    sporeColors: ['#D896FF', '#54FFE8', '#E8C47A', '#FFFFFF'],
  },
  /**
   * SANTUÁRIO DA SELVA GÓTICA — Ruínas de Catedral, Cachoeiras & Cristais Ciano
   */
  gothic_jungle: {
    skyBands: ['#102A2E', '#1A4448', '#2A6664', '#4B8E7F', '#7CB89B', '#B2DEC0', '#DDF7E3'],
    celestialCore: '#FFFBE0',
    celestialHalo: '#7AF2DC',
    farSil: '#1E403B',
    midSil: '#142E2A',
    nearSil: '#0B1D1A',
    accent1: '#54FFE8',
    accent2: '#9EF08A',
    floorTop: '#363E38',
    floorMid: '#242B26',
    floorDark: '#131815',
    floorReflect: '#4AE8D8',
    rimLine: '#92F7E8',
    fgRock: '#091512',
    sporeColors: ['#54FFE8', '#C4FF9E', '#FFE680', '#FFFFFF'],
  },
  /**
   * OÁSIS DA CIDADELA DOURADA — Castelo no Deserto ao Pôr do Sol & Quedas Turquesa
   */
  gothic_oasis: {
    skyBands: ['#2A163D', '#522452', '#873A58', '#BD584D', '#E38348', '#F7B563', '#FFE099'],
    celestialCore: '#FFF7D6',
    celestialHalo: '#FFBF66',
    farSil: '#4B2840',
    midSil: '#331B2E',
    nearSil: '#1F111E',
    accent1: '#E8C47A',
    accent2: '#4DE8FF',
    floorTop: '#4A362B',
    floorMid: '#30221C',
    floorDark: '#1B120F',
    floorReflect: '#F5B864',
    rimLine: '#FFE099',
    fgRock: '#120A0A',
    sporeColors: ['#FFE082', '#FF944D', '#54FFE8', '#D896FF'],
  },
  /**
   * IGAPÓ ASSOMBRADO — Floresta Amazônica Alagada sob Lua Esmeralda (Folclore Brasileiro)
   */
  enchanted_igapo: {
    skyBands: ['#041114', '#081F22', '#0D3133', '#134644', '#1B5E57', '#277D6E', '#3EA38A'],
    celestialCore: '#E6FFF2',
    celestialHalo: '#64F5B8',
    farSil: '#0C2B29',
    midSil: '#08201E',
    nearSil: '#051413',
    accent1: '#4DFFF0',
    accent2: '#FF8A2B',
    floorTop: '#262F28',
    floorMid: '#18221D',
    floorDark: '#0A120F',
    floorReflect: '#45DFC8',
    rimLine: '#8BFFDF',
    fgRock: '#030B0A',
    sporeColors: ['#4DFFF0', '#FF9B3D', '#9EF08A', '#E6FFF2'],
  },
};

const PAINTED_ARENA_SRCS: Partial<Record<ArenaTheme, string>> = {
  gothic_castle: './backgrounds/gothic_castle.jpg',
  gothic_jungle: './backgrounds/gothic_jungle.jpg',
  gothic_oasis: './backgrounds/gothic_oasis.jpg',
  crimson_citadel: './backgrounds/crimson_citadel.jpg',
  crystal_cavern: './backgrounds/crystal_cavern.jpg',
  sunset_abyss: './backgrounds/sunset_abyss.jpg',
  enchanted_igapo: './backgrounds/enchanted_igapo.jpg',
};

/**
 * Temas com arquivo .jpg verificado em public/backgrounds/.
 * Evita requisições 404 para os 4 mapas que ainda usam fallback procedural 7-camadas;
 * basta incluir o tema aqui assim que o respectivo .jpg for adicionado ao disco.
 */
const AVAILABLE_PAINTED_ARENAS: ReadonlySet<ArenaTheme> = new Set([
  'gothic_castle',
  'gothic_jungle',
  'gothic_oasis',
  'crimson_citadel',
  'crystal_cavern',
  'sunset_abyss',
  'enchanted_igapo',
]);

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
 * - Mantém fallback procedural completo caso algum arquivo de cenário ainda não tenha carregado
 */
export class PixelArenaRenderer {
  private static backdropImages = new Map<ArenaTheme, HTMLImageElement | null>();
  private static fgImages = new Map<ArenaTheme, HTMLImageElement | null>();
  private static bakedPaintedStages = new Map<ArenaTheme, HTMLCanvasElement>();

  private static readonly STAGE_LOGICAL_W = 720;

  private currentTheme: ArenaTheme | null = null;
  private skyLayer: HTMLCanvasElement | null = null;
  private farLayer: HTMLCanvasElement | null = null;
  private midLayer: HTMLCanvasElement | null = null;
  private nearLayer: HTMLCanvasElement | null = null;
  private foregroundLayer: HTMLCanvasElement | null = null;

  private spores: AmbientPixelSpore[] = [];
  private stars: Array<{ x: number; y: number; phase: number; bright: boolean }> = [];
  private animTime = 0;

  private static ensureBackdropLoaded(theme: ArenaTheme): HTMLImageElement | null {
    if (!AVAILABLE_PAINTED_ARENAS.has(theme)) return null;
    const src = PAINTED_ARENA_SRCS[theme];
    if (!src) return null;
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

    PixelArenaRenderer.bakedPaintedStages.set(theme, canvas);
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

  constructor() {
    (Object.keys(PAINTED_ARENA_SRCS) as ArenaTheme[]).forEach((t) => {
      PixelArenaRenderer.ensureBackdropLoaded(t);
      PixelArenaRenderer.ensureFgLoaded(t);
    });
    let seed = 88123;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.round(rand() * LOGICAL_WIDTH),
        y: Math.round(rand() * 145),
        phase: rand() * Math.PI * 2,
        bright: rand() > 0.68,
      });
    }
  }

  private makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return [c, ctx];
  }

  private ensureThemeBaked(theme: ArenaTheme): void {
    if (this.currentTheme === theme && this.skyLayer) return;
    this.currentTheme = theme;
    const pal = BIOMES[theme];

    this.skyLayer = this.bakeSky(theme, pal);
    this.farLayer = this.bakeFarLayer(theme, pal);
    this.midLayer = this.bakeMidLayer(theme, pal);
    this.nearLayer = this.bakeNearLayer(theme, pal);
    this.foregroundLayer = this.bakeForegroundParallax(theme, pal);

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
      color: pal.sporeColors[i % pal.sporeColors.length],
      kind: sporeKind,
    }));
  }

  private bakeSky(theme: ArenaTheme, pal: BiomePalette): HTMLCanvasElement {
    const [canvas, ctx] = this.makeCanvas(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const bandH = Math.ceil((GROUND_Y + 4) / pal.skyBands.length);

    pal.skyBands.forEach((col, i) => {
      const y0 = i * bandH;
      ctx.fillStyle = col;
      ctx.fillRect(0, y0, LOGICAL_WIDTH, bandH + 1);
      if (i > 0) {
        // 2x2 Ordered Bayer Dithering (Skill pixel-art-retro-concept-art)
        ctx.fillStyle = pal.skyBands[i - 1];
        for (let dy = 0; dy < 4; dy++) {
          for (let x = 0; x < LOGICAL_WIDTH; x++) {
            const bayer = ((x & 1) * 2 + (dy & 1)) * 0.25;
            const threshold = 1 - (dy + 0.5) / 4;
            if (bayer < threshold) {
              ctx.fillRect(x, y0 + dy, 1, 1);
            }
          }
        }
      }
    });

    // Lua Dourada Colossal / Sol Incandescente Baixo / Lua Esmeralda (enchanted_igapo) / Fenda Cristalina
    const cx =
      theme === 'crimson_citadel'
        ? 286
        : theme === 'sunset_abyss'
          ? 355
          : theme === 'enchanted_igapo'
            ? 240
            : 420;
    const cy =
      theme === 'crimson_citadel'
        ? 148
        : theme === 'sunset_abyss'
          ? 232
          : theme === 'enchanted_igapo'
            ? 124
            : 178;
    const r =
      theme === 'crimson_citadel'
        ? 68
        : theme === 'sunset_abyss'
          ? 38
          : theme === 'enchanted_igapo'
            ? 46
            : 54;

    // Halo pixelado com dithering xadrez
    for (let dy = -(r + 18); dy <= r + 18; dy++) {
      for (let dx = -(r + 18); dx <= r + 18; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 <= r * r) {
          ctx.fillStyle = d2 < r * r * 0.65 ? pal.celestialCore : pal.celestialHalo;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        } else if (d2 <= (r + 16) * (r + 16) && ((dx + dy) & 1) === 0) {
          ctx.fillStyle = pal.celestialHalo;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Nuvens em faixas pixeladas recortadas no céu
    const cloudCol = pal.skyBands[Math.min(pal.skyBands.length - 1, 3)];
    [
      [40, 74, 130, 8],
      [210, 58, 150, 7],
      [430, 82, 165, 9],
      [110, 118, 120, 6],
      [480, 126, 110, 7],
    ].forEach(([x, y, w, h]) => {
      ctx.fillStyle = cloudCol;
      ctx.fillRect(x, y, w, h);
      ctx.fillRect(x + 14, y - 3, w - 28, 3);
      ctx.fillStyle = pal.celestialHalo;
      ctx.fillRect(x + 8, y + h - 1, w - 16, 1);
    });

    return canvas;
  }

  private bakeFarLayer(theme: ArenaTheme, pal: BiomePalette): HTMLCanvasElement {
    const w = 780;
    const [canvas, ctx] = this.makeCanvas(w, LOGICAL_HEIGHT);
    ctx.fillStyle = pal.farSil;

    if (theme === 'crimson_citadel') {
      // Horizonte de cúpulas, torres e minaretes (ref. 1444f8ce)
      ctx.fillRect(0, GROUND_Y - 56, w, 56);
      const towers = [60, 130, 215, 295, 360, 445, 535, 620, 705];
      towers.forEach((tx, i) => {
        const th = 78 + (i % 3) * 34;
        const tw = i % 2 === 0 ? 16 : 28;
        ctx.fillRect(tx - Math.round(tw * 0.5), GROUND_Y - th, tw, th);
        // Cúpula ou pináculo
        if (i % 2 === 0) {
          ctx.fillRect(tx - 4, GROUND_Y - th - 16, 8, 16);
          ctx.fillRect(tx - 1, GROUND_Y - th - 26, 2, 10);
        } else {
          ctx.fillRect(tx - 10, GROUND_Y - th - 10, 20, 10);
          ctx.fillRect(tx - 6, GROUND_Y - th - 16, 12, 6);
          ctx.fillRect(tx - 1, GROUND_Y - th - 24, 2, 8);
        }
      });
    } else if (theme === 'enchanted_igapo') {
      // Copa distante de samaúmas amazônicas + neblina sobre o rio
      ctx.fillRect(0, GROUND_Y - 48, w, 48);
      [55, 165, 290, 415, 540, 665].forEach((tx, i) => {
        const th = 95 + (i % 3) * 28;
        ctx.fillRect(tx - 10, GROUND_Y - th, 20, th);
        ctx.fillRect(tx - 46, GROUND_Y - th - 24, 92, 28);
        ctx.fillRect(tx - 32, GROUND_Y - th - 36, 64, 14);
      });
      ctx.fillStyle = pal.celestialHalo;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(0, GROUND_Y - 20, w, 10);
      ctx.globalAlpha = 1;
    } else {
      // Cordilheiras abissais + silhueta de teto de caverna distante (ref. 693382e7)
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      [
        [0, 210], [85, 160], [170, 195], [260, 138], [350, 185],
        [445, 146], [530, 190], [630, 140], [720, 182], [780, 205],
      ].forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(w, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Estalactites distantes no topo da caverna
      ctx.beginPath();
      ctx.moveTo(0, 0);
      [
        [0, 34], [95, 62], [185, 28], [295, 76], [410, 36],
        [525, 68], [640, 30], [740, 58], [780, 34],
      ].forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();
    }

    return canvas;
  }

  private bakeMidLayer(theme: ArenaTheme, pal: BiomePalette): HTMLCanvasElement {
    const w = 960;
    const [canvas, ctx] = this.makeCanvas(w, LOGICAL_HEIGHT);

    if (theme === 'crimson_citadel') {
      // Construções medievais de telhados inclinados + janelas acesas
      [40, 175, 330, 510, 675, 825].forEach((bx, i) => {
        const bw = 92 + (i % 2) * 28;
        const bh = 95 + (i % 3) * 26;
        ctx.fillStyle = pal.midSil;
        ctx.fillRect(bx, GROUND_Y - bh, bw, bh);
        // Telhado triangular em degraus pixel-art
        for (let step = 0; step < 16; step += 2) {
          ctx.fillRect(bx - 4 + step, GROUND_Y - bh - step, bw + 8 - step * 2, 2);
        }
        // Janelas com luz quente dourada
        ctx.fillStyle = pal.accent1;
        for (let wy = GROUND_Y - bh + 18; wy < GROUND_Y - 28; wy += 20) {
          ctx.fillRect(bx + 14, wy, 7, 10);
          ctx.fillRect(bx + bw - 22, wy, 7, 10);
        }
      });
    } else if (theme === 'enchanted_igapo') {
      // Grandes troncos com raízes submersas + cipós + fogos-fátuos (boitatá)
      [110, 360, 620, 860].forEach((tx, i) => {
        const tw = 34 + (i % 2) * 12;
        ctx.fillStyle = pal.midSil;
        ctx.fillRect(tx - Math.round(tw * 0.5), 0, tw, GROUND_Y);
        ctx.fillRect(tx - tw, GROUND_Y - 26, tw * 2, 26);
        // Cipós pendurados
        ctx.fillRect(tx + 38, 0, 3, 130 + (i % 2) * 45);
        ctx.fillRect(tx - 44, 0, 2, 110 + (i % 2) * 35);
        // Luz de fogo-fátuo ciano e chama laranja
        ctx.fillStyle = i % 2 === 0 ? pal.accent1 : pal.accent2;
        ctx.fillRect(tx + 37, 132 + (i % 2) * 45, 5, 7);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(tx + 38, 134 + (i % 2) * 45, 3, 3);
      });
    } else if (theme === 'crystal_cavern') {
      // Aglomerados gigantes de cristais azuis/ciano brilhantes (ref. 693382e7 painel 2 & 5)
      [110, 340, 585, 815].forEach((cx, i) => {
        const mainH = 112 + (i % 2) * 34;
        const drawShard = (ox: number, sw: number, sh: number) => {
          ctx.fillStyle = pal.midSil;
          ctx.fillRect(cx + ox - Math.round(sw * 0.5) - 1, GROUND_Y - sh, sw + 2, sh);
          ctx.fillStyle = pal.accent1;
          ctx.fillRect(cx + ox - Math.round(sw * 0.5), GROUND_Y - sh, sw, sh);
          // Faceta sombreada à direita
          ctx.fillStyle = '#186E91';
          ctx.fillRect(cx + ox, GROUND_Y - sh + 4, Math.round(sw * 0.5), sh - 4);
          // Brilho especular branco na aresta esquerda
          ctx.fillStyle = '#E6FFFF';
          ctx.fillRect(cx + ox - Math.round(sw * 0.5) + 1, GROUND_Y - sh + 2, 2, sh - 6);
          // Ponta chanfrada
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(cx + ox - 2, GROUND_Y - sh - 6, 4, 6);
        };
        drawShard(-24, 14, Math.round(mainH * 0.58));
        drawShard(0, 22, mainH);
        drawShard(24, 16, Math.round(mainH * 0.72));
        drawShard(40, 10, Math.round(mainH * 0.42));
      });
    } else {
      // Grandes arcos vulcânicos de obsidiana + espinhos rochosos (ref. 693382e7 painel 1 & 4)
      ctx.fillStyle = pal.midSil;
      [140, 480, 810].forEach((ax) => {
        ctx.fillRect(ax - 24, 0, 48, GROUND_Y);
        ctx.fillRect(ax - 54, 0, 108, 44);
        ctx.fillRect(ax - 38, 44, 76, 22);
        ctx.fillRect(ax - 36, GROUND_Y - 32, 72, 32);
        // Rim light laranja voltado para o sol
        ctx.fillStyle = pal.accent1;
        ctx.fillRect(ax + 22, 44, 2, GROUND_Y - 76);
        ctx.fillStyle = pal.midSil;
      });
    }

    return canvas;
  }

  private bakeNearLayer(theme: ArenaTheme, pal: BiomePalette): HTMLCanvasElement {
    const w = 1140;
    const [canvas, ctx] = this.makeCanvas(w, LOGICAL_HEIGHT);

    if (theme === 'crimson_citadel') {
      // Tendas do mercado noturno, postes com lanternas quentes e bandeiras (ref. 1444f8ce)
      [115, 385, 680, 960].forEach((mx, i) => {
        // Postes de madeira
        ctx.fillStyle = pal.nearSil;
        ctx.fillRect(mx - 48, GROUND_Y - 62, 5, 62);
        ctx.fillRect(mx + 44, GROUND_Y - 62, 5, 62);
        // Toldo de tecido avermelhado/laranja
        ctx.fillStyle = i % 2 === 0 ? '#A83228' : '#7D2448';
        ctx.fillRect(mx - 54, GROUND_Y - 66, 108, 12);
        ctx.fillStyle = '#E06832';
        for (let sx = mx - 50; sx < mx + 50; sx += 16) {
          ctx.fillRect(sx, GROUND_Y - 66, 8, 12);
        }
        // Balcão escuro
        ctx.fillStyle = pal.nearSil;
        ctx.fillRect(mx - 40, GROUND_Y - 22, 80, 22);
        // Lanterna brilhante pendurada
        ctx.fillStyle = '#FFF0A6';
        ctx.fillRect(mx - 3, GROUND_Y - 50, 6, 8);
        ctx.fillStyle = pal.accent1;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(mx - 12, GROUND_Y - 56, 24, 20);
        ctx.globalAlpha = 1;
      });
    } else if (theme === 'enchanted_igapo') {
      // Totens ribeirinhos de madeira esculpida + tochas rituais e estacas do pier
      [135, 420, 710, 995].forEach((px, i) => {
        ctx.fillStyle = pal.nearSil;
        ctx.fillRect(px - 10, GROUND_Y - 84, 20, 84);
        ctx.fillRect(px - 14, GROUND_Y - 76, 28, 12);
        ctx.fillStyle = i % 2 === 0 ? pal.accent2 : pal.accent1;
        ctx.fillRect(px - 5, GROUND_Y - 72, 3, 3);
        ctx.fillRect(px + 2, GROUND_Y - 72, 3, 3);
        ctx.fillRect(px - 4, GROUND_Y - 54, 8, 2);
      });
    } else {
      // Pilares antigos desgastados + fungos/cristais bioluminescentes no plano médio próximo
      [120, 390, 675, 955].forEach((px, i) => {
        const ph = 118 + (i % 2) * 32;
        ctx.fillStyle = pal.nearSil;
        ctx.fillRect(px - 14, GROUND_Y - ph, 28, ph);
        ctx.fillStyle = pal.accent1;
        ctx.fillRect(px - 14, GROUND_Y - ph, 2, ph);
        // Cristais na base
        ctx.fillStyle = pal.accent2;
        ctx.fillRect(px + 12, GROUND_Y - 22, 7, 22);
        ctx.fillRect(px + 20, GROUND_Y - 14, 5, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px + 13, GROUND_Y - 20, 2, 16);
      });
    }

    return canvas;
  }

  /**
   * CAMADA 6: FOREGROUND PARALLAX (1.34x) — Estalactites de teto, rochas baixas e correntes
   * que passam MAIS RÁPIDO que a câmera para criar profundidade dinâmica durante a luta!
   */
  private bakeForegroundParallax(theme: ArenaTheme, pal: BiomePalette): HTMLCanvasElement {
    const w = 1360;
    const [canvas, ctx] = this.makeCanvas(w, LOGICAL_HEIGHT);
    ctx.fillStyle = pal.fgRock;

    if (
      theme === 'gothic_castle' ||
      theme === 'gothic_jungle' ||
      theme === 'gothic_oasis' ||
      theme === 'enchanted_igapo'
    ) {
      // Silhuetas baixas sutis de primeiro plano (1.34x) na borda inferior sem cobrir céu ou arquitetura!
      [140, 460, 820, 1180].forEach((fx, i) => {
        const bw = 38 + (i % 2) * 18;
        ctx.fillStyle = pal.fgRock;
        ctx.fillRect(fx - Math.round(bw * 0.5), LOGICAL_HEIGHT - 10, bw, 10);
        ctx.fillRect(fx - Math.round(bw * 0.3), LOGICAL_HEIGHT - 15, Math.round(bw * 0.6), 5);
        // Pequeno cristal ou folha de destaque no plano frontal
        ctx.fillStyle = i % 2 === 0 ? pal.accent1 : pal.accent2;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(fx - 2, LOGICAL_HEIGHT - 17, 4, 4);
        ctx.globalAlpha = 1;
      });
    } else if (theme === 'crimson_citadel') {
      // Vigas superiores de madeira/pedra e correntes penduradas nas bordas da tela
      [160, 560, 980, 1240].forEach((fx) => {
        ctx.fillRect(fx - 12, 0, 24, 34);
        ctx.fillRect(fx - 18, 0, 36, 12);
        // Corrente fina pixelada descendo
        for (let cy = 34; cy < 72; cy += 6) {
          ctx.fillRect(fx - 1, cy, 3, 4);
        }
        // Pequenas silhuetas de pedras na base inferior (fora da área de visão dos pés)
        ctx.fillRect(fx - 26, LOGICAL_HEIGHT - 12, 52, 12);
        ctx.fillRect(fx - 16, LOGICAL_HEIGHT - 18, 32, 6);
      });
    } else {
      // Estalactites recortadas no teto (estilo ref. 693382e7) + rochas baixas em primeiro plano
      ctx.fillRect(0, 0, w, 10);
      [90, 260, 440, 640, 820, 1030, 1220].forEach((sx, i) => {
        const len = 26 + (i % 3) * 18;
        const bw = 22 + (i % 2) * 14;
        for (let y = 0; y < len; y += 2) {
          const curW = Math.max(2, Math.round(bw * (1 - y / len)));
          ctx.fillRect(sx - Math.round(curW * 0.5), 10 + y, curW, 2);
        }
        // Rocha de primeiro plano na borda bem inferior
        ctx.fillRect(sx - 22, LOGICAL_HEIGHT - 11, 44, 11);
        ctx.fillRect(sx - 12, LOGICAL_HEIGHT - 16, 24, 5);
      });
    }

    return canvas;
  }

  public renderBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    dt: number,
    theme: ArenaTheme,
    shadows: PixelShadowSpec[],
    cameraY = 0
  ): void {
    this.ensureThemeBaked(theme);
    this.animTime += dt;
    ctx.imageSmoothingEnabled = false;
    const pal = BIOMES[theme];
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

      this.renderDynamicShadows(ctx, cameraX, shadows, theme);
      return;
    }

    // Camada 0: Céu + Astro (Ultra-Background)
    if (this.skyLayer) ctx.drawImage(this.skyLayer, 0, 0);

    // Estrelas cintilantes 1px
    for (const s of this.stars) {
      if (Math.sin(this.animTime * 2.4 + s.phase) < -0.25) continue;
      ctx.fillStyle = s.bright ? '#FFFFFF' : '#C8D8FF';
      ctx.fillRect(s.x, s.y, 1, 1);
    }

    // Camada 1: Silhuetas Distantes (0.08x X / 0.06x Y)
    if (this.farLayer) {
      const ms = this.farLayer.width - LOGICAL_WIDTH;
      const x = Math.round(Math.max(-ms, Math.min(0, -ms * 0.5 - cameraX * 0.08)));
      const y = Math.round(-cameraY * 0.06);
      ctx.drawImage(this.farLayer, x, y);
    }

    // Camada 2: Arquitetura / Cristais Médios (0.24x X / 0.14x Y)
    if (this.midLayer) {
      const ms = this.midLayer.width - LOGICAL_WIDTH;
      const x = Math.round(Math.max(-ms, Math.min(0, -ms * 0.5 - cameraX * 0.24)));
      const y = Math.round(-cameraY * 0.14);
      ctx.drawImage(this.midLayer, x, y);
    }

    // Camada 3: Plano Médio Próximo (0.50x X / 0.26x Y)
    if (this.nearLayer) {
      const ms = this.nearLayer.width - LOGICAL_WIDTH;
      const x = Math.round(Math.max(-ms, Math.min(0, -ms * 0.5 - cameraX * 0.5)));
      const y = Math.round(-cameraY * 0.26);
      ctx.drawImage(this.nearLayer, x, y);
    }

    // Camada 4: Piso da Arena Reflexivo com Rim Light (1.00x)
    const fh = LOGICAL_HEIGHT - GROUND_Y;
    ctx.fillStyle = pal.floorTop;
    ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 14);
    ctx.fillStyle = pal.floorMid;
    ctx.fillRect(0, GROUND_Y + 14, LOGICAL_WIDTH, 22);
    ctx.fillStyle = pal.floorDark;
    ctx.fillRect(0, GROUND_Y + 36, LOGICAL_WIDTH, fh - 36);

    // Linha de luz de recorte no horizonte do piso (Color-Cycling sutil)
    const cyclePulse = Math.sin(this.animTime * 4) > 0;
    ctx.fillStyle = cyclePulse ? pal.rimLine : pal.accent1;
    ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 2);

    // Reflexos horizontais dithered no piso molhado/pedra
    const shimmer = Math.round(Math.sin(this.animTime * 3) * 4);
    ctx.fillStyle = pal.floorReflect;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(190 + shimmer, GROUND_Y + 5, 210, 3);
    ctx.fillRect(230 - shimmer, GROUND_Y + 18, 150, 3);
    ctx.fillRect(265 + shimmer, GROUND_Y + 30, 90, 2);
    ctx.globalAlpha = 1;

    // Lajes de pedra com parallax 1:1
    const tileStep = 64;
    const scroll = Math.round(((-cameraX) % tileStep + tileStep) % tileStep);
    for (let x = -tileStep + scroll; x < LOGICAL_WIDTH + tileStep; x += tileStep) {
      const sx = Math.round(x);
      ctx.fillStyle = '#070611';
      ctx.fillRect(sx, GROUND_Y + 2, 2, 12);
      ctx.fillRect(sx + 20, GROUND_Y + 16, 2, 20);
      ctx.fillStyle = cyclePulse ? pal.accent1 : pal.accent2;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(sx + 2, GROUND_Y + 4, 2, 5);
      ctx.globalAlpha = 1;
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
    const fgImg = this.currentTheme ? PixelArenaRenderer.ensureFgLoaded(this.currentTheme) : null;
    if (fgImg) {
      const tileW = LOGICAL_WIDTH;
      const tileH = LOGICAL_HEIGHT;
      const fgDrawX = -cameraX * FG_PARALLAX_FACTOR;
      const wrappedX = ((Math.round(fgDrawX) % tileW) + tileW) % tileW;
      const fy = Math.round(Math.max(-6, Math.min(6, -cameraY * 0.08)));
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = 0.9;
      ctx.drawImage(fgImg, wrappedX - tileW, fy, tileW, tileH);
      ctx.drawImage(fgImg, wrappedX, fy, tileW, tileH);
      ctx.restore();
    } else if (this.foregroundLayer) {
      ctx.imageSmoothingEnabled = false;
      const ms = this.foregroundLayer.width - LOGICAL_WIDTH;
      const fx = Math.round(Math.max(-ms, Math.min(0, -ms * 0.5 - cameraX * FG_PARALLAX_FACTOR)));
      const fy = Math.round(-cameraY * 0.38);
      ctx.drawImage(this.foregroundLayer, fx, fy);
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
