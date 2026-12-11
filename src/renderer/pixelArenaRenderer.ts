export const LOGICAL_WIDTH = 640;
export const LOGICAL_HEIGHT = 360;
export const GROUND_Y = 296;

export type ArenaTheme = 'twilight' | 'bioluminescent' | 'obsidian_forge';

interface ThemePalette {
  skyBands: string[];
  planetLight: string;
  planetMid: string;
  planetDark: string;
  ringColor: string;
  mountainFar: string;
  mountainNear: string;
  cathedral: string;
  windowGlow: string;
  pillarMain: string;
  pillarShade: string;
  fungiGlow: string;
  crystalGlow: string;
  floorTop: string;
  floorMid: string;
  floorDark: string;
  mossColor: string;
  rimLine: string;
  sporeColors: string[];
}

const PALETTES: Record<ArenaTheme, ThemePalette> = {
  twilight: {
    skyBands: ['#09071A', '#130F2E', '#211842', '#382257', '#5C3261', '#8B5465', '#C28E76'],
    planetLight: '#E8CBA8',
    planetMid: '#916D9E',
    planetDark: '#261C44',
    ringColor: '#E5C49E',
    mountainFar: '#2A1D42',
    mountainNear: '#171128',
    cathedral: '#1E1633',
    windowGlow: '#F0C08A',
    pillarMain: '#28223D',
    pillarShade: '#130F21',
    fungiGlow: '#00EBD2',
    crystalGlow: '#C45BFF',
    floorTop: '#2B243E',
    floorMid: '#1C172B',
    floorDark: '#0F0C1A',
    mossColor: '#1FE5C4',
    rimLine: '#E2B488',
    sporeColors: ['#54FFE8', '#C86DFF', '#FF9338', '#FFE4B5'],
  },
  bioluminescent: {
    skyBands: ['#050C1A', '#0A192E', '#112945', '#1B3D5E', '#295770', '#417684', '#6DA3A0'],
    planetLight: '#A8F2EB',
    planetMid: '#4389A2',
    planetDark: '#122940',
    ringColor: '#88F5FF',
    mountainFar: '#16314A',
    mountainNear: '#0D1E30',
    cathedral: '#12263B',
    windowGlow: '#54FFE8',
    pillarMain: '#1E3348',
    pillarShade: '#0E1A29',
    fungiGlow: '#FF2A9D',
    crystalGlow: '#00FFE5',
    floorTop: '#1E3142',
    floorMid: '#13212E',
    floorDark: '#0A121B',
    mossColor: '#FF2A9D',
    rimLine: '#70FFF0',
    sporeColors: ['#00FFE5', '#FF2A9D', '#A46BFF', '#B8FFF5'],
  },
  obsidian_forge: {
    skyBands: ['#12050A', '#220912', '#381018', '#571A1D', '#802B1F', '#B24B22', '#E07D2B'],
    planetLight: '#FFE09E',
    planetMid: '#C95A2C',
    planetDark: '#381216',
    ringColor: '#FFAF54',
    mountainFar: '#3B161C',
    mountainNear: '#210C12',
    cathedral: '#2A1017',
    windowGlow: '#FF9E2C',
    pillarMain: '#361D24',
    pillarShade: '#190C11',
    fungiGlow: '#FF6E0F',
    crystalGlow: '#FFD166',
    floorTop: '#331E26',
    floorMid: '#211319',
    floorDark: '#12090D',
    mossColor: '#FF5E00',
    rimLine: '#FFB84D',
    sporeColors: ['#FF6E0F', '#FFD166', '#FF2A3C', '#FFF0A6'],
  },
};

interface AmbientPixelSpore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
}

export interface PixelShadowSpec {
  x: number;
  y: number;
  width: number;
  accentColor: string;
}

/**
 * Renderizador 32-Bit Pixel Art (640x360 nativo) preservando o cenário alienígena-medieval
 * em 5 camadas com `imageSmoothingEnabled = false` e coordenadas inteiras (`Math.round`).
 */
export class PixelArenaRenderer {
  private currentTheme: ArenaTheme | null = null;
  private skyLayer: HTMLCanvasElement | null = null;
  private horizonLayer: HTMLCanvasElement | null = null;
  private midLayer: HTMLCanvasElement | null = null;
  private spores: AmbientPixelSpore[] = [];
  private stars: Array<{ x: number; y: number; phase: number; bright: boolean }> = [];
  private animTime = 0;

  constructor() {
    let seed = 42197;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 68; i++) {
      this.stars.push({
        x: Math.round(rand() * LOGICAL_WIDTH),
        y: Math.round(rand() * 170),
        phase: rand() * Math.PI * 2,
        bright: rand() > 0.7,
      });
    }
  }

  private createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
    const pal = PALETTES[theme];

    this.skyLayer = this.bakeSkyAndPlanet(pal);
    this.horizonLayer = this.bakeHorizonCathedrals(pal);
    this.midLayer = this.bakeMidgroundPillarsFungi(pal);

    this.spores = Array.from({ length: 34 }, (_, i) => ({
      x: Math.floor(Math.random() * LOGICAL_WIDTH),
      y: Math.floor(Math.random() * (GROUND_Y - 10)),
      vx: (Math.random() - 0.5) * 14,
      vy: -(6 + Math.random() * 12),
      size: i % 4 === 0 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
      color: pal.sporeColors[i % pal.sporeColors.length],
    }));
  }

  /**
   * Camada 1: Céu em faixas 32-bit com dithering pixelado + Planeta Gasoso Anelado + Luas
   */
  private bakeSkyAndPlanet(pal: ThemePalette): HTMLCanvasElement {
    const [canvas, ctx] = this.createCanvas(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const bandH = Math.ceil((GROUND_Y + 6) / pal.skyBands.length);

    pal.skyBands.forEach((color, idx) => {
      const y0 = idx * bandH;
      ctx.fillStyle = color;
      ctx.fillRect(0, y0, LOGICAL_WIDTH, bandH + 1);

      // Dithering ordenado 2x2 pixel-art nas transições entre faixas
      if (idx > 0) {
        ctx.fillStyle = pal.skyBands[idx - 1];
        for (let x = 0; x < LOGICAL_WIDTH; x += 2) {
          ctx.fillRect(x, y0, 1, 1);
          ctx.fillRect(x + 1, y0 + 1, 1, 1);
        }
      }
    });

    // Planeta Gasoso Gigante em Pixel Art
    const px = 446;
    const py = 96;
    const pr = 56;

    // Anéis traseiros em pixels discretos
    const drawPixelRings = (frontHalf: boolean) => {
      for (let a = frontHalf ? 0 : Math.PI; a < (frontHalf ? Math.PI : Math.PI * 2); a += 0.02) {
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        [78, 86, 94, 102].forEach((rad, ri) => {
          const rx = cos * rad;
          const ry = sin * rad * 0.28;
          // Rotação de -15°
          const rotX = rx * 0.966 - ry * -0.258;
          const rotY = rx * -0.258 + ry * 0.966;
          ctx.fillStyle = ri === 1 ? '#FFFFFF' : pal.ringColor;
          ctx.globalAlpha = ri === 3 ? 0.45 : 0.78;
          ctx.fillRect(Math.round(px + rotX), Math.round(py + rotY), 2, 2);
        });
      }
      ctx.globalAlpha = 1;
    };

    drawPixelRings(false);

    // Esfera do planeta rasterizada pixel a pixel (sombreamento 32-bit em 3 tons + faixas)
    for (let dy = -pr; dy <= pr; dy++) {
      for (let dx = -pr; dx <= pr; dx++) {
        if (dx * dx + dy * dy > pr * pr) continue;
        const light = (dx * -0.62 + dy * -0.58) / pr;
        const band = Math.sin((dy + dx * 0.25) * 0.24) * 0.16;
        const val = light + band;
        const dither = ((dx + dy) & 1) === 0 ? 0.06 : -0.06;

        if (val + dither > 0.25) ctx.fillStyle = pal.planetLight;
        else if (val + dither > -0.22) ctx.fillStyle = pal.planetMid;
        else ctx.fillStyle = pal.planetDark;

        ctx.fillRect(px + dx, py + dy, 1, 1);
      }
    }

    drawPixelRings(true);

    // Duas luas secundárias em pixel art
    const drawPixelMoon = (mx: number, my: number, mr: number) => {
      for (let dy = -mr; dy <= mr; dy++) {
        for (let dx = -mr; dx <= mr; dx++) {
          if (dx * dx + dy * dy > mr * mr) continue;
          const l = (dx * -0.65 + dy * -0.55) / mr;
          ctx.fillStyle = l > 0.15 ? pal.planetLight : pal.planetDark;
          ctx.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    };
    drawPixelMoon(340, 74, 13);
    drawPixelMoon(544, 128, 7);

    return canvas;
  }

  /**
   * Camada 2: Cordilheiras escarpadas + Catedrais Góticas em ruínas e torres quebradas
   */
  private bakeHorizonCathedrals(pal: ThemePalette): HTMLCanvasElement {
    const w = 880;
    const [canvas, ctx] = this.createCanvas(w, LOGICAL_HEIGHT);

    // Montanhas distantes serrilhadas em blocos pixel-art
    const farPeaks = [
      [0, 215], [60, 175], [120, 198], [190, 148], [260, 188],
      [340, 158], [420, 194], [510, 144], [600, 182], [690, 156],
      [780, 190], [880, 210],
    ];
    ctx.fillStyle = pal.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    farPeaks.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(w, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Catedrais Góticas em Ruínas (silhuetas detalhadas com torres quebradas e rosácea)
    const drawCathedral = (cx: number, h: number) => {
      const base = GROUND_Y - 12;
      const cw = Math.round(h * 0.65);
      ctx.fillStyle = pal.cathedral;
      // Nave principal
      ctx.fillRect(cx - Math.round(cw * 0.36), base - Math.round(h * 0.6), Math.round(cw * 0.72), Math.round(h * 0.6));
      // Torre esquerda quebrada
      ctx.fillRect(cx - Math.round(cw * 0.44), base - Math.round(h * 0.85), Math.round(cw * 0.2), Math.round(h * 0.85));
      ctx.fillRect(cx - Math.round(cw * 0.4), base - h, Math.round(cw * 0.1), Math.round(h * 0.18));
      // Torre direita destruída
      ctx.fillRect(cx + Math.round(cw * 0.24), base - Math.round(h * 0.78), Math.round(cw * 0.2), Math.round(h * 0.78));
      ctx.fillRect(cx + Math.round(cw * 0.28), base - Math.round(h * 0.9), Math.round(cw * 0.08), Math.round(h * 0.14));
      // Arcobotantes laterais
      ctx.fillRect(cx - Math.round(cw * 0.56), base - Math.round(h * 0.36), Math.round(cw * 0.14), 6);
      ctx.fillRect(cx + Math.round(cw * 0.42), base - Math.round(h * 0.36), Math.round(cw * 0.14), 6);

      // Rosácea gótica iluminada pelo crepúsculo
      ctx.fillStyle = pal.windowGlow;
      ctx.fillRect(cx - 5, base - Math.round(h * 0.44), 10, 10);
      ctx.fillStyle = pal.cathedral;
      ctx.fillRect(cx - 1, base - Math.round(h * 0.44), 2, 10);
      ctx.fillRect(cx - 5, base - Math.round(h * 0.44) + 4, 10, 2);

      // Janelas lancetas
      ctx.fillStyle = pal.windowGlow;
      [-12, 0, 12].forEach((ox) => {
        ctx.fillRect(cx + ox - 2, base - Math.round(h * 0.22), 4, 12);
      });
    };

    drawCathedral(190, 118);
    drawCathedral(515, 136);
    drawCathedral(765, 96);

    // Crags próximos ancorando o horizonte
    ctx.fillStyle = pal.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    [
      [0, 244], [110, 224], [240, 252], [375, 228],
      [500, 254], [640, 222], [770, 248], [880, 232],
    ].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(w, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    return canvas;
  }

  /**
   * Camada 3: Pilares antigos, Fungos alienígenas bioluminescentes com lamelas e Cristais
   */
  private bakeMidgroundPillarsFungi(pal: ThemePalette): HTMLCanvasElement {
    const w = 1040;
    const [canvas, ctx] = this.createCanvas(w, LOGICAL_HEIGHT);

    // Pilares antigos desgastados + cristais na base
    [82, 295, 520, 745, 955].forEach((px, idx) => {
      const pw = idx % 2 === 0 ? 28 : 22;
      const ph = 132 + (idx % 3) * 24;
      ctx.fillStyle = pal.pillarMain;
      ctx.fillRect(px - Math.round(pw * 0.5), GROUND_Y - ph, pw, ph);
      ctx.fillStyle = pal.pillarShade;
      ctx.fillRect(px, GROUND_Y - ph, Math.round(pw * 0.5), ph);
      // Topo quebrado irregular em blocos
      ctx.clearRect(px - Math.round(pw * 0.5), GROUND_Y - ph, 7, 8);
      ctx.clearRect(px + 3, GROUND_Y - ph, 8, 12);
      // Sulcos verticais
      ctx.fillStyle = '#090712';
      ctx.fillRect(px - 6, GROUND_Y - ph + 14, 2, ph - 18);
      ctx.fillRect(px + 4, GROUND_Y - ph + 16, 2, ph - 20);
      // Runas bioluminescentes
      ctx.fillStyle = pal.fungiGlow;
      ctx.fillRect(px - 3, GROUND_Y - 42, 2, 6);
      ctx.fillRect(px - 1, GROUND_Y - 38, 4, 2);

      // Cristais pixel-art na base do pilar
      ctx.fillStyle = pal.crystalGlow;
      ctx.fillRect(px - Math.round(pw * 0.5) - 10, GROUND_Y - 18, 6, 18);
      ctx.fillRect(px - Math.round(pw * 0.5) - 8, GROUND_Y - 24, 3, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - Math.round(pw * 0.5) - 9, GROUND_Y - 21, 1, 14);
    });

    // Fungos alienígenas bioluminescentes com lamelas pixeladas
    [168, 398, 632, 855].forEach((fx, idx) => {
      const stemH = 54 + (idx % 2) * 18;
      const capW = 46 + (idx % 2) * 12;
      const ty = GROUND_Y - stemH;
      // Caule
      ctx.fillStyle = pal.pillarMain;
      ctx.fillRect(fx - 4, ty, 8, stemH);
      ctx.fillStyle = pal.pillarShade;
      ctx.fillRect(fx, ty, 4, stemH);
      // Lamelas luminosas sob o chapéu
      ctx.fillStyle = pal.fungiGlow;
      ctx.fillRect(fx - Math.round(capW * 0.45), ty - 2, Math.round(capW * 0.9), 7);
      ctx.fillStyle = '#0D0A1A';
      for (let gx = fx - Math.round(capW * 0.42); gx <= fx + Math.round(capW * 0.42); gx += 4) {
        ctx.fillRect(gx, ty, 1, 5);
      }
      // Cúpula do fungo em degraus 32-bit
      ctx.fillStyle = pal.pillarMain;
      ctx.fillRect(fx - Math.round(capW * 0.5), ty - 9, capW, 8);
      ctx.fillRect(fx - Math.round(capW * 0.36), ty - 14, Math.round(capW * 0.72), 6);
      ctx.fillRect(fx - Math.round(capW * 0.2), ty - 17, Math.round(capW * 0.4), 4);
      // Pontos bioluminescentes no topo
      ctx.fillStyle = pal.fungiGlow;
      ctx.fillRect(fx - 10, ty - 11, 3, 2);
      ctx.fillRect(fx + 4, ty - 13, 3, 2);
      ctx.fillRect(fx + 12, ty - 8, 2, 2);
    });

    return canvas;
  }

  public renderBackground(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    dt: number,
    theme: ArenaTheme,
    shadows: PixelShadowSpec[]
  ): void {
    this.ensureThemeBaked(theme);
    this.animTime += dt;
    ctx.imageSmoothingEnabled = false;
    const pal = PALETTES[theme];

    // Camada 1: Céu + Planeta Anelado
    if (this.skyLayer) {
      ctx.drawImage(this.skyLayer, 0, 0);
    }

    // Estrelas cintilantes 1px
    for (const s of this.stars) {
      const blink = Math.sin(this.animTime * 2.4 + s.phase) > -0.25;
      if (!blink) continue;
      ctx.fillStyle = s.bright ? '#FFFFFF' : '#B8C8F0';
      ctx.fillRect(s.x, s.y, 1, 1);
    }

    // Camada 2: Horizonte (parallax 0.18, arredondado em pixels inteiros)
    if (this.horizonLayer) {
      const maxShift = this.horizonLayer.width - LOGICAL_WIDTH;
      const hx = Math.round(
        Math.max(-maxShift, Math.min(0, -maxShift * 0.5 - cameraX * 0.18))
      );
      ctx.drawImage(this.horizonLayer, hx, 0);
    }

    // Camada 3: Pilares, fungos e cristais (parallax 0.42, arredondado)
    if (this.midLayer) {
      const maxShift = this.midLayer.width - LOGICAL_WIDTH;
      const mx = Math.round(
        Math.max(-maxShift, Math.min(0, -maxShift * 0.5 - cameraX * 0.42))
      );
      ctx.drawImage(this.midLayer, mx, 0);
    }

    // Camada 4: Piso de lajes de pedra medieval 32-bit com musgo luminescente e rim light
    const floorH = LOGICAL_HEIGHT - GROUND_Y;
    ctx.fillStyle = pal.floorTop;
    ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 14);
    ctx.fillStyle = pal.floorMid;
    ctx.fillRect(0, GROUND_Y + 14, LOGICAL_WIDTH, 22);
    ctx.fillStyle = pal.floorDark;
    ctx.fillRect(0, GROUND_Y + 36, LOGICAL_WIDTH, floorH - 36);

    // Linha de luz de recorte (rim light do planeta)
    ctx.fillStyle = pal.rimLine;
    ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 2);

    // Linhas horizontais de profundidade das lajes
    ctx.fillStyle = '#070611';
    ctx.fillRect(0, GROUND_Y + 14, LOGICAL_WIDTH, 2);
    ctx.fillRect(0, GROUND_Y + 36, LOGICAL_WIDTH, 2);

    // Lajes verticais com parallax 1:1 do chão e musgo luminescente nas fendas
    const tileStep = 64;
    const scroll = Math.round(((-cameraX) % tileStep + tileStep) % tileStep);
    for (let x = -tileStep + scroll; x < LOGICAL_WIDTH + tileStep; x += tileStep) {
      const sx = Math.round(x);
      ctx.fillStyle = '#070611';
      ctx.fillRect(sx, GROUND_Y + 2, 2, 12);
      ctx.fillRect(sx + 18, GROUND_Y + 16, 2, 20);
      ctx.fillRect(sx - 10, GROUND_Y + 38, 2, floorH - 38);

      // Musgo luminescente pixelado nas rachaduras
      ctx.fillStyle = pal.mossColor;
      ctx.fillRect(sx + 2, GROUND_Y + 3, 2, 6);
      ctx.fillRect(sx + 20, GROUND_Y + 18, 2, 8);
    }

    // Sombras pixeladas dinâmicas sob os pés de cada lutador
    for (const sh of shadows) {
      const sx = Math.round(sh.x - cameraX + LOGICAL_WIDTH * 0.5);
      const airScale = Math.max(0.45, 1 - Math.abs(sh.y) / 140);
      const sw = Math.max(12, Math.round(sh.width * airScale));
      const shH = Math.max(4, Math.round(6 * airScale));

      ctx.fillStyle = '#05040C';
      ctx.fillRect(sx - Math.round(sw * 0.5), GROUND_Y + 2, sw, shH);
      ctx.fillRect(sx - Math.round(sw * 0.36), GROUND_Y + 1, Math.round(sw * 0.72), shH + 2);
      // Reflexo colorido sutil no chão
      ctx.fillStyle = sh.accentColor;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(sx - Math.round(sw * 0.4), GROUND_Y + 3, Math.round(sw * 0.8), 2);
      ctx.globalAlpha = 1;
    }
  }

  /**
   * Camada 5: Partículas volumétricas pixel-perfect (esporos e brasas 1px-2px)
   */
  public renderForegroundSpores(ctx: CanvasRenderingContext2D, dt: number): void {
    ctx.imageSmoothingEnabled = false;
    for (const p of this.spores) {
      p.phase += dt * 2.4;
      p.x += (p.vx + Math.sin(p.phase) * 8) * dt;
      p.y += p.vy * dt;
      if (p.y < -4) {
        p.y = GROUND_Y + 18;
        p.x = Math.floor(Math.random() * LOGICAL_WIDTH);
      }
      if (p.x < -4) p.x = LOGICAL_WIDTH + 2;
      if (p.x > LOGICAL_WIDTH + 4) p.x = -2;

      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
}
