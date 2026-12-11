/**
 * High-Depth Alien-Medieval 3D Atmospheric Renderer (Bryce 3D / Early-2000s Pre-Rendered CGI Aesthetic)
 * STRICTLY ZERO CARTOON OUTLINES OR FLAT COLORS.
 *
 * 5 Parallax Depth Layers:
 * 1. Cosmic Twilight Sky: Deep indigo -> violet -> pale-gold horizon, giant ringed gas planet + secondary moons.
 * 2. Alien-Medieval Horizon: Jagged obsidian mountains + ruined gothic cathedrals, broken towers, stone arches in mist.
 * 3. Midground Botanical & Architectural: Ancient weathered pillars draped with bioluminescent alien fungi
 *    (detailed under-cap lamellae), twisted vines, and glowing purple/cyan/amber crystal clusters.
 * 4. Arena Ground: Perspective cracked medieval stone slabs with luminescent moss, planetary rim light, dynamic shadows.
 * 5. Volumetric 60 FPS Particles: Floating bioluminescent spores, cosmic dust motes, and gentle molten embers.
 */

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  kind: 'spore' | 'dust' | 'ember';
  color: string;
}

interface StarSpec {
  nx: number;
  ny: number;
  size: number;
  twinkleOffset: number;
  tint: string;
}

export interface ShadowCaster {
  x: number; // world X
  y: number; // 0 = ground, negative = airborne
  radius: number;
  glowRgb: string;
}

export class AlienMedievalRenderer {
  private width = 0;
  private height = 0;
  private groundY = 0;

  // Offscreen cached parallax layers for rock-solid 60 FPS on mobile/Android
  private skyCanvas: HTMLCanvasElement | null = null;
  private horizonCanvas: HTMLCanvasElement | null = null;
  private midgroundCanvas: HTMLCanvasElement | null = null;

  private stars: StarSpec[] = [];
  private particles: AmbientParticle[] = [];
  private time = 0;

  constructor() {
    this.initStars();
  }

  private initStars(): void {
    const tints = ['#E8F1FF', '#D7C4FF', '#FFE6C7', '#9DF7FF'];
    this.stars = [];
    // Deterministic pseudo-random stars
    let seed = 13379;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 115; i++) {
      this.stars.push({
        nx: rand(),
        ny: rand() * 0.56,
        size: 0.65 + rand() * 1.65,
        twinkleOffset: rand() * Math.PI * 2,
        tint: tints[Math.floor(rand() * tints.length)],
      });
    }
  }

  private initAmbientParticles(w: number, h: number): void {
    this.particles = [];
    const sporeColors = ['#54FFE8', '#C86DFF', '#88F5FF', '#FFB86C'];
    const count = Math.min(72, Math.max(42, Math.floor(w / 22)));
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      const kind: AmbientParticle['kind'] =
        r < 0.48 ? 'spore' : r < 0.78 ? 'dust' : 'ember';
      this.particles.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.92,
        vx: (Math.random() - 0.5) * (kind === 'dust' ? 14 : 22),
        vy:
          kind === 'ember'
            ? -(18 + Math.random() * 26)
            : -(4 + Math.random() * 14),
        radius:
          kind === 'spore'
            ? 1.8 + Math.random() * 2.8
            : kind === 'ember'
              ? 1.4 + Math.random() * 2.0
              : 0.9 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        kind,
        color:
          kind === 'ember'
            ? Math.random() > 0.4
              ? '#FF7E29'
              : '#FF3D8E'
            : kind === 'dust'
              ? '#EED9C4'
              : sporeColors[i % sporeColors.length],
      });
    }
  }

  public getGroundY(height: number): number {
    return Math.round(height * 0.815);
  }

  public ensureCache(width: number, height: number): void {
    const rw = Math.max(1, Math.round(width));
    const rh = Math.max(1, Math.round(height));
    if (this.width === rw && this.height === rh && this.skyCanvas) return;

    this.width = rw;
    this.height = rh;
    this.groundY = this.getGroundY(rh);

    this.skyCanvas = this.bakeSkyAndPlanetLayer(rw, rh);
    this.horizonCanvas = this.bakeHorizonCathedralLayer(Math.round(rw * 1.38), rh);
    this.midgroundCanvas = this.bakeMidgroundFloraLayer(Math.round(rw * 1.65), rh);
    this.initAmbientParticles(rw, rh);
  }

  /**
   * LAYER 1: Cosmic Twilight Sky + Giant Ringed Gas Planet + Secondary Moons
   */
  private bakeSkyAndPlanetLayer(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Deep cosmic twilight sky gradient: indigo -> violet -> pale gilded horizon
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    skyGrad.addColorStop(0.0, '#060514');
    skyGrad.addColorStop(0.24, '#110D29');
    skyGrad.addColorStop(0.52, '#271A47');
    skyGrad.addColorStop(0.74, '#4E305C');
    skyGrad.addColorStop(0.89, '#8E6268');
    skyGrad.addColorStop(1.0, '#D4B08C');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Bryce-style volumetric cosmic nebula clouds
    const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.22, 10, w * 0.22, h * 0.22, w * 0.42);
    neb1.addColorStop(0, 'rgba(98, 62, 175, 0.28)');
    neb1.addColorStop(0.5, 'rgba(35, 92, 130, 0.14)');
    neb1.addColorStop(1, 'rgba(6, 5, 20, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.44, 15, w * 0.78, h * 0.44, w * 0.45);
    neb2.addColorStop(0, 'rgba(232, 166, 118, 0.24)');
    neb2.addColorStop(0.55, 'rgba(130, 62, 128, 0.15)');
    neb2.addColorStop(1, 'rgba(10, 8, 28, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);

    // Giant Ringed Gas Planet (positioned in upper right-center for cinematic rim lighting)
    const px = w * 0.68;
    const py = h * 0.27;
    const pr = Math.min(w, h) * 0.21;
    const tilt = -0.26;

    // Back atmospheric halo around gas giant
    const halo = ctx.createRadialGradient(px, py, pr * 0.82, px, py, pr * 2.1);
    halo.addColorStop(0, 'rgba(232, 188, 146, 0.34)');
    halo.addColorStop(0.38, 'rgba(128, 92, 188, 0.22)');
    halo.addColorStop(0.7, 'rgba(42, 68, 122, 0.08)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(px, py, pr * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Helper to draw half of the luminous planetary rings (back half or front half)
    const drawRings = (frontHalf: boolean) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tilt);
      ctx.scale(1, 0.28);

      const startAngle = frontHalf ? 0 : Math.PI;
      const endAngle = frontHalf ? Math.PI : Math.PI * 2;

      const ringBands = [
        { r: pr * 1.48, w: pr * 0.16, color: 'rgba(246, 212, 174, 0.36)' },
        { r: pr * 1.72, w: pr * 0.22, color: 'rgba(196, 165, 224, 0.28)' },
        { r: pr * 1.98, w: pr * 0.12, color: 'rgba(116, 222, 232, 0.26)' },
        { r: pr * 2.18, w: pr * 0.08, color: 'rgba(255, 218, 170, 0.18)' },
      ];

      for (const band of ringBands) {
        ctx.beginPath();
        ctx.arc(0, 0, band.r, startAngle, endAngle);
        ctx.strokeStyle = band.color;
        ctx.lineWidth = band.w;
        ctx.stroke();
      }

      // Luminous inner specular ring edge
      ctx.beginPath();
      ctx.arc(0, 0, pr * 1.62, startAngle, endAngle);
      ctx.strokeStyle = 'rgba(255, 240, 215, 0.42)';
      ctx.lineWidth = Math.max(1.5, pr * 0.02);
      ctx.stroke();
      ctx.restore();
    };

    // Draw back half of rings behind the planet
    drawRings(false);

    // Planet sphere with atmospheric cloud bands & 3D spherical terminator lighting
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.clip();

    // Base sphere lighting
    const bodyGrad = ctx.createRadialGradient(
      px - pr * 0.35,
      py - pr * 0.38,
      pr * 0.08,
      px + pr * 0.12,
      py + pr * 0.15,
      pr * 1.18
    );
    bodyGrad.addColorStop(0.0, '#E9CEB0');
    bodyGrad.addColorStop(0.28, '#9A78A4');
    bodyGrad.addColorStop(0.62, '#3D2E5E');
    bodyGrad.addColorStop(0.86, '#191432');
    bodyGrad.addColorStop(1.0, '#0B091A');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

    // Swirling gas giant atmospheric bands
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);
    for (let i = -8; i <= 8; i++) {
      const by = (i / 8.5) * pr;
      const bandH = pr * (0.065 + (Math.abs(i) % 3) * 0.03);
      const bGrad = ctx.createLinearGradient(-pr, by, pr, by);
      bGrad.addColorStop(0, 'rgba(255, 224, 185, 0.18)');
      bGrad.addColorStop(0.45, i % 2 === 0 ? 'rgba(182, 136, 206, 0.16)' : 'rgba(90, 178, 200, 0.12)');
      bGrad.addColorStop(1, 'rgba(12, 9, 28, 0.35)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(-pr * 1.2, by - bandH * 0.5, pr * 2.4, bandH);
    }
    ctx.restore();

    // Deep crescent shadow across lower-right hemisphere
    const shadowGrad = ctx.createRadialGradient(
      px - pr * 0.52,
      py - pr * 0.45,
      pr * 0.45,
      px + pr * 0.35,
      py + pr * 0.32,
      pr * 1.35
    );
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shadowGrad.addColorStop(0.55, 'rgba(11, 8, 28, 0.42)');
    shadowGrad.addColorStop(0.88, 'rgba(6, 5, 18, 0.86)');
    shadowGrad.addColorStop(1, 'rgba(4, 3, 12, 0.94)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

    // Bright Fresnel atmospheric rim along lit edge
    const rimGrad = ctx.createRadialGradient(
      px + pr * 0.1,
      py + pr * 0.1,
      pr * 0.72,
      px,
      py,
      pr * 1.02
    );
    rimGrad.addColorStop(0, 'rgba(255, 220, 180, 0)');
    rimGrad.addColorStop(0.82, 'rgba(255, 210, 165, 0.08)');
    rimGrad.addColorStop(1, 'rgba(255, 228, 195, 0.52)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    ctx.restore();

    // Front half of rings crossing in front of the gas planet
    drawRings(true);

    // Secondary Moon 1 (cratered obsidian-violet moon upper-left of planet)
    this.drawMoon(ctx, px - pr * 1.85, py - pr * 0.38, pr * 0.24, '#C9E7F2', '#262545');
    // Secondary Moon 2 (warm amber-lit distant satellite lower-right)
    this.drawMoon(ctx, px + pr * 1.65, py + pr * 0.58, pr * 0.13, '#F4CBA0', '#2E1E38');

    // Soft atmospheric twilight mist blending sky into horizon
    const mistGrad = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.82);
    mistGrad.addColorStop(0, 'rgba(204, 152, 134, 0)');
    mistGrad.addColorStop(0.55, 'rgba(176, 122, 132, 0.22)');
    mistGrad.addColorStop(1, 'rgba(34, 24, 52, 0.75)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.48, w, h * 0.34);

    return canvas;
  }

  private drawMoon(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    mr: number,
    litColor: string,
    darkColor: string
  ): void {
    ctx.save();
    const glow = ctx.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 2.2);
    glow.addColorStop(0, 'rgba(220, 225, 255, 0.22)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(
      mx - mr * 0.42,
      my - mr * 0.36,
      mr * 0.05,
      mx + mr * 0.15,
      my + mr * 0.15,
      mr * 1.2
    );
    grad.addColorStop(0, litColor);
    grad.addColorStop(0.55, darkColor);
    grad.addColorStop(1, '#0B091A');
    ctx.fillStyle = grad;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

    // Subtle shaded craters (no flat strokes)
    ctx.fillStyle = 'rgba(10, 8, 22, 0.25)';
    ctx.beginPath();
    ctx.arc(mx - mr * 0.18, my + mr * 0.12, mr * 0.22, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.24, my - mr * 0.15, mr * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * LAYER 2: Alien-Medieval Horizon — Jagged obsidian mountains, ruined gothic cathedrals, broken towers & arches
   */
  private bakeHorizonCathedralLayer(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const baseLine = this.groundY;

    // Far jagged mountain range wrapped in violet twilight haze
    ctx.beginPath();
    ctx.moveTo(0, baseLine);
    const farPeaks = [
      [0.0, 0.62],
      [0.08, 0.49],
      [0.16, 0.56],
      [0.24, 0.41],
      [0.33, 0.52],
      [0.44, 0.44],
      [0.54, 0.55],
      [0.64, 0.39],
      [0.74, 0.51],
      [0.85, 0.43],
      [0.94, 0.53],
      [1.0, 0.58],
    ];
    for (const [nx, ny] of farPeaks) {
      ctx.lineTo(w * nx, h * ny);
    }
    ctx.lineTo(w, baseLine);
    ctx.closePath();

    const farGrad = ctx.createLinearGradient(0, h * 0.38, 0, baseLine);
    farGrad.addColorStop(0, 'rgba(54, 38, 78, 0.88)');
    farGrad.addColorStop(0.55, 'rgba(34, 24, 54, 0.94)');
    farGrad.addColorStop(1, 'rgba(18, 14, 32, 0.98)');
    ctx.fillStyle = farGrad;
    ctx.fill();

    // Subtle gilded rim light along upper mountain ridges facing the ringed planet
    ctx.strokeStyle = 'rgba(230, 182, 144, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    farPeaks.forEach(([nx, ny], idx) => {
      if (idx === 0) ctx.moveTo(w * nx, h * ny);
      else ctx.lineTo(w * nx, h * ny);
    });
    ctx.stroke();

    // Ruined Gothic Cathedrals & Broken Obsidian Towers integrated on cliffs
    this.drawRuinedCathedral(ctx, w * 0.21, baseLine - h * 0.06, h * 0.34, 0.92);
    this.drawRuinedCathedral(ctx, w * 0.58, baseLine - h * 0.04, h * 0.39, 1.0);
    this.drawBrokenArchBridge(ctx, w * 0.34, baseLine - h * 0.05, w * 0.22, h * 0.14);
    this.drawRuinedTower(ctx, w * 0.82, baseLine - h * 0.05, h * 0.31);

    // Near jagged crags anchoring the silhouettes
    ctx.beginPath();
    ctx.moveTo(0, baseLine);
    const nearCrags = [
      [0.0, 0.67],
      [0.12, 0.61],
      [0.27, 0.69],
      [0.41, 0.63],
      [0.52, 0.71],
      [0.69, 0.62],
      [0.86, 0.68],
      [1.0, 0.63],
    ];
    for (const [nx, ny] of nearCrags) {
      ctx.lineTo(w * nx, h * ny);
    }
    ctx.lineTo(w, baseLine);
    ctx.closePath();

    const nearGrad = ctx.createLinearGradient(0, h * 0.6, 0, baseLine);
    nearGrad.addColorStop(0, '#1B152C');
    nearGrad.addColorStop(1, '#0E0B1A');
    ctx.fillStyle = nearGrad;
    ctx.fill();

    // Volumetric ground mist band separating Layer 2 from Layer 3
    const mist = ctx.createLinearGradient(0, baseLine - h * 0.18, 0, baseLine);
    mist.addColorStop(0, 'rgba(138, 104, 152, 0)');
    mist.addColorStop(0.6, 'rgba(116, 158, 178, 0.14)');
    mist.addColorStop(1, 'rgba(26, 22, 44, 0.55)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, baseLine - h * 0.18, w, h * 0.18);

    return canvas;
  }

  private drawRuinedCathedral(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    height: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    const width = height * 0.68;

    const stoneGrad = ctx.createLinearGradient(cx - width * 0.5, baseY - height, cx + width * 0.5, baseY);
    stoneGrad.addColorStop(0, '#2B2242');
    stoneGrad.addColorStop(0.55, '#19142A');
    stoneGrad.addColorStop(1, '#0E0B18');
    ctx.fillStyle = stoneGrad;

    // Main nave body
    ctx.fillRect(cx - width * 0.34, baseY - height * 0.62, width * 0.68, height * 0.62);

    // Left shattered spire
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.44, baseY);
    ctx.lineTo(cx - width * 0.42, baseY - height * 0.78);
    ctx.lineTo(cx - width * 0.32, baseY - height * 1.02);
    ctx.lineTo(cx - width * 0.26, baseY - height * 0.84);
    ctx.lineTo(cx - width * 0.22, baseY - height * 0.92);
    ctx.lineTo(cx - width * 0.18, baseY);
    ctx.closePath();
    ctx.fill();

    // Right ruined spire (jagged broken top)
    ctx.beginPath();
    ctx.moveTo(cx + width * 0.18, baseY);
    ctx.lineTo(cx + width * 0.2, baseY - height * 0.86);
    ctx.lineTo(cx + width * 0.29, baseY - height * 0.76);
    ctx.lineTo(cx + width * 0.35, baseY - height * 0.88);
    ctx.lineTo(cx + width * 0.44, baseY - height * 0.72);
    ctx.lineTo(cx + width * 0.46, baseY);
    ctx.closePath();
    ctx.fill();

    // Flying buttresses on both flanks
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * width * 0.34, baseY - height * 0.48);
      ctx.quadraticCurveTo(
        cx + dir * width * 0.56,
        baseY - height * 0.42,
        cx + dir * width * 0.62,
        baseY - height * 0.12
      );
      ctx.lineTo(cx + dir * width * 0.68, baseY);
      ctx.lineTo(cx + dir * width * 0.52, baseY);
      ctx.quadraticCurveTo(
        cx + dir * width * 0.48,
        baseY - height * 0.3,
        cx + dir * width * 0.34,
        baseY - height * 0.36
      );
      ctx.closePath();
      ctx.fill();
    }

    // Glowing gothic rose window cutout catching twilight sky
    const roseY = baseY - height * 0.42;
    const roseR = width * 0.13;
    const roseGrad = ctx.createRadialGradient(cx, roseY, 1, cx, roseY, roseR);
    roseGrad.addColorStop(0, 'rgba(242, 198, 152, 0.58)');
    roseGrad.addColorStop(0.65, 'rgba(130, 88, 165, 0.35)');
    roseGrad.addColorStop(1, 'rgba(20, 14, 34, 0.1)');
    ctx.fillStyle = roseGrad;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    ctx.fill();

    // Gothic lancet arches glowing faintly
    ctx.fillStyle = 'rgba(210, 165, 138, 0.28)';
    for (const ox of [-0.14, 0, 0.14]) {
      const ax = cx + width * ox;
      const ay = baseY - height * 0.22;
      ctx.beginPath();
      ctx.moveTo(ax - width * 0.032, baseY - height * 0.06);
      ctx.lineTo(ax - width * 0.032, ay);
      ctx.quadraticCurveTo(ax, ay - height * 0.08, ax + width * 0.032, ay);
      ctx.lineTo(ax + width * 0.032, baseY - height * 0.06);
      ctx.closePath();
      ctx.fill();
    }

    // Rim specular edge facing the ringed planet
    ctx.strokeStyle = 'rgba(232, 190, 152, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.32, baseY - height * 1.02);
    ctx.lineTo(cx - width * 0.26, baseY - height * 0.84);
    ctx.moveTo(cx + width * 0.35, baseY - height * 0.88);
    ctx.lineTo(cx + width * 0.44, baseY - height * 0.72);
    ctx.stroke();
    ctx.restore();
  }

  private drawBrokenArchBridge(
    ctx: CanvasRenderingContext2D,
    startX: number,
    baseY: number,
    spanW: number,
    archH: number
  ): void {
    ctx.save();
    ctx.fillStyle = '#171226';
    const pillars = 4;
    const step = spanW / pillars;
    for (let i = 0; i < pillars; i++) {
      const px = startX + i * step;
      const pH = archH * (i === 2 ? 0.65 : 1.0); // broken center arch
      ctx.fillRect(px, baseY - pH, step * 0.22, pH);
      if (i < pillars - 1 && i !== 1) {
        ctx.beginPath();
        ctx.moveTo(px + step * 0.2, baseY - archH);
        ctx.lineTo(px + step, baseY - archH);
        ctx.lineTo(px + step, baseY - archH * 0.66);
        ctx.quadraticCurveTo(
          px + step * 0.6,
          baseY - archH * 0.92,
          px + step * 0.2,
          baseY - archH * 0.66
        );
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawRuinedTower(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    height: number
  ): void {
    ctx.save();
    const w = height * 0.28;
    const grad = ctx.createLinearGradient(cx - w, baseY - height, cx + w, baseY);
    grad.addColorStop(0, '#2A213F');
    grad.addColorStop(1, '#100C1C');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(cx - w * 0.6, baseY);
    ctx.lineTo(cx - w * 0.45, baseY - height * 0.92);
    ctx.lineTo(cx - w * 0.2, baseY - height);
    ctx.lineTo(cx + w * 0.05, baseY - height * 0.85);
    ctx.lineTo(cx + w * 0.35, baseY - height * 0.94);
    ctx.lineTo(cx + w * 0.55, baseY);
    ctx.closePath();
    ctx.fill();

    // Glowing amber beacon slit
    ctx.fillStyle = 'rgba(255, 165, 86, 0.55)';
    ctx.fillRect(cx - 2.5, baseY - height * 0.72, 5, height * 0.14);
    ctx.restore();
  }

  /**
   * LAYER 3: Midground Botanical & Architectural — Obsidian pillars, detailed alien fungi with lamellae,
   * twisted vines, and bioluminescent purple/cyan/amber crystals.
   */
  private bakeMidgroundFloraLayer(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const baseLine = this.groundY;

    const pillarSpecs = [
      { x: w * 0.08, width: 58, height: h * 0.52, crystal: '#00EBD2' },
      { x: w * 0.29, width: 46, height: h * 0.39, crystal: '#B55CFF' },
      { x: w * 0.52, width: 64, height: h * 0.46, crystal: '#FF8A2B' },
      { x: w * 0.75, width: 52, height: h * 0.43, crystal: '#00EBD2' },
      { x: w * 0.93, width: 60, height: h * 0.54, crystal: '#D24BFF' },
    ];

    for (const p of pillarSpecs) {
      this.drawWeatheredPillar(ctx, p.x, baseLine, p.width, p.height);
      this.drawTwistedVines(ctx, p.x, baseLine, p.width, p.height);
      this.drawCrystalCluster(ctx, p.x - p.width * 0.65, baseLine, p.crystal, 1.0);
      this.drawCrystalCluster(ctx, p.x + p.width * 0.55, baseLine, p.crystal, 0.7);
    }

    // Giant Bioluminescent Alien Fungi with detailed under-cap lamellae (gills)
    this.drawAlienFungus(ctx, w * 0.17, baseLine, h * 0.19, '#00EBD2', '#1B4B62');
    this.drawAlienFungus(ctx, w * 0.21, baseLine, h * 0.12, '#A755FF', '#2C1B4E');
    this.drawAlienFungus(ctx, w * 0.42, baseLine, h * 0.16, '#FF9338', '#4A2422');
    this.drawAlienFungus(ctx, w * 0.64, baseLine, h * 0.21, '#C45BFF', '#2A1648');
    this.drawAlienFungus(ctx, w * 0.69, baseLine, h * 0.13, '#00EBD2', '#174252');
    this.drawAlienFungus(ctx, w * 0.85, baseLine, h * 0.17, '#FF7B29', '#3D1E24');

    return canvas;
  }

  private drawWeatheredPillar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    pw: number,
    ph: number
  ): void {
    ctx.save();
    const grad = ctx.createLinearGradient(cx - pw * 0.5, baseY - ph, cx + pw * 0.5, baseY);
    grad.addColorStop(0, '#2F2944');
    grad.addColorStop(0.35, '#1D182D');
    grad.addColorStop(0.8, '#120E1D');
    grad.addColorStop(1, '#3D314F'); // subtle back rim light

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - pw * 0.55, baseY);
    ctx.lineTo(cx - pw * 0.44, baseY - ph * 0.88);
    ctx.lineTo(cx - pw * 0.18, baseY - ph);
    ctx.lineTo(cx + pw * 0.12, baseY - ph * 0.91);
    ctx.lineTo(cx + pw * 0.45, baseY - ph * 0.96);
    ctx.lineTo(cx + pw * 0.55, baseY);
    ctx.closePath();
    ctx.fill();

    // Fluted vertical stone grooves (CGI depth shading)
    for (let i = -1; i <= 1; i++) {
      const gx = cx + i * pw * 0.22;
      ctx.fillStyle = 'rgba(6, 4, 14, 0.42)';
      ctx.fillRect(gx - 2, baseY - ph * 0.85, 3, ph * 0.82);
      ctx.fillStyle = 'rgba(170, 155, 210, 0.1)';
      ctx.fillRect(gx + 1, baseY - ph * 0.85, 1.5, ph * 0.82);
    }

    // Glowing rune/cracks along pillar base
    ctx.strokeStyle = 'rgba(0, 235, 210, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - pw * 0.15, baseY - ph * 0.18);
    ctx.lineTo(cx + pw * 0.08, baseY - ph * 0.26);
    ctx.lineTo(cx + pw * 0.2, baseY - ph * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  private drawTwistedVines(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    pw: number,
    ph: number
  ): void {
    ctx.save();
    ctx.strokeStyle = '#1C2634';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - pw * 0.55, baseY);
    ctx.bezierCurveTo(
      cx + pw * 0.65,
      baseY - ph * 0.24,
      cx - pw * 0.65,
      baseY - ph * 0.54,
      cx + pw * 0.45,
      baseY - ph * 0.8
    );
    ctx.stroke();

    // Bioluminescent sap veins along the vine
    ctx.strokeStyle = 'rgba(0, 235, 210, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  private drawAlienFungus(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    stemH: number,
    glowColor: string,
    capDark: string
  ): void {
    ctx.save();
    const capW = stemH * 0.92;
    const capH = stemH * 0.44;
    const topX = cx + stemH * 0.08;
    const topY = baseY - stemH;

    // Soft ambient bioluminescent aura around fungus cap
    const aura = ctx.createRadialGradient(topX, topY, capW * 0.08, topX, topY, capW * 1.15);
    aura.addColorStop(0, `${glowColor}44`);
    aura.addColorStop(0.55, `${glowColor}16`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(topX, topY, capW * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Curved organic fibrous stem
    const stemGrad = ctx.createLinearGradient(cx - 12, baseY, topX + 12, topY);
    stemGrad.addColorStop(0, '#181528');
    stemGrad.addColorStop(0.6, '#2D2745');
    stemGrad.addColorStop(1, glowColor);
    ctx.fillStyle = stemGrad;
    ctx.beginPath();
    ctx.moveTo(cx - stemH * 0.14, baseY);
    ctx.quadraticCurveTo(cx - stemH * 0.02, baseY - stemH * 0.5, topX - stemH * 0.08, topY);
    ctx.lineTo(topX + stemH * 0.08, topY);
    ctx.quadraticCurveTo(cx + stemH * 0.16, baseY - stemH * 0.45, cx + stemH * 0.16, baseY);
    ctx.closePath();
    ctx.fill();

    // Under-cap glowing lamellae (detailed radiating gills!)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(topX, topY + capH * 0.08, capW * 0.49, capH * 0.34, 0, 0, Math.PI * 2);
    const gillBg = ctx.createRadialGradient(topX, topY, 2, topX, topY + 4, capW * 0.5);
    gillBg.addColorStop(0, '#FFFFFF');
    gillBg.addColorStop(0.32, glowColor);
    gillBg.addColorStop(1, capDark);
    ctx.fillStyle = gillBg;
    ctx.fill();

    // Individual radial lamellae ridges
    ctx.clip();
    ctx.strokeStyle = 'rgba(12, 10, 26, 0.52)';
    ctx.lineWidth = 1.1;
    const gillCount = 24;
    for (let i = 0; i < gillCount; i++) {
      const ang = (i / gillCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(topX, topY + capH * 0.04);
      ctx.lineTo(
        topX + Math.cos(ang) * capW * 0.52,
        topY + capH * 0.08 + Math.sin(ang) * capH * 0.36
      );
      ctx.stroke();
    }
    ctx.restore();

    // Sculpted domed upper mushroom cap with iridescent CGI highlight
    const capGrad = ctx.createRadialGradient(
      topX - capW * 0.14,
      topY - capH * 0.45,
      capW * 0.04,
      topX,
      topY - capH * 0.1,
      capW * 0.62
    );
    capGrad.addColorStop(0, glowColor);
    capGrad.addColorStop(0.42, capDark);
    capGrad.addColorStop(1, '#100C1E');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(topX - capW * 0.52, topY + capH * 0.05);
    ctx.bezierCurveTo(
      topX - capW * 0.48,
      topY - capH * 1.12,
      topX + capW * 0.48,
      topY - capH * 1.12,
      topX + capW * 0.52,
      topY + capH * 0.05
    );
    ctx.quadraticCurveTo(topX, topY - capH * 0.2, topX - capW * 0.52, topY + capH * 0.05);
    ctx.closePath();
    ctx.fill();

    // Bioluminescent pores/flecks across the cap dome
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(
        topX + i * capW * 0.1,
        topY - capH * (0.36 + (1 - Math.abs(i) / 4) * 0.25),
        1.6,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCrystalCluster(
    ctx: CanvasRenderingContext2D,
    x: number,
    baseY: number,
    color: string,
    scale: number
  ): void {
    ctx.save();
    // Radiant crystal glow pool
    const glow = ctx.createRadialGradient(x, baseY - 20 * scale, 2, x, baseY - 20 * scale, 56 * scale);
    glow.addColorStop(0, `${color}55`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, baseY - 20 * scale, 56 * scale, 0, Math.PI * 2);
    ctx.fill();

    const shards = [
      { dx: -10, h: 36, w: 9, tilt: -0.25 },
      { dx: 0, h: 52, w: 12, tilt: 0.06 },
      { dx: 11, h: 32, w: 8, tilt: 0.3 },
    ];
    for (const s of shards) {
      ctx.save();
      ctx.translate(x + s.dx * scale, baseY);
      ctx.rotate(s.tilt);
      const sw = s.w * scale;
      const sh = s.h * scale;

      const grad = ctx.createLinearGradient(-sw, -sh, sw, 0);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, color);
      grad.addColorStop(1, '#1A1330');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(-sw * 0.5, 0);
      ctx.lineTo(-sw * 0.42, -sh * 0.72);
      ctx.lineTo(0, -sh);
      ctx.lineTo(sw * 0.42, -sh * 0.72);
      ctx.lineTo(sw * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      // Specular crystal facet ridge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(0, -sh);
      ctx.lineTo(0, 0);
      ctx.lineTo(-sw * 0.42, -sh * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Renders all 5 parallax atmospheric layers, floor stone perspective, dynamic fighter shadows,
   * and volumetric spores/embers at 60 FPS.
   */
  public renderBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraX: number,
    dt: number,
    shadows: ShadowCaster[]
  ): void {
    this.ensureCache(width, height);
    this.time += dt;

    // Layer 1: Cosmic Sky + Ringed Gas Planet
    if (this.skyCanvas) {
      ctx.drawImage(this.skyCanvas, 0, 0);
    }

    // Animated starfield twinkle over sky
    for (const s of this.stars) {
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 1.9 + s.twinkleOffset));
      ctx.fillStyle = s.tint;
      ctx.globalAlpha = alpha;
      ctx.fillRect(s.nx * width, s.ny * height, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Layer 2: Alien-Medieval Horizon (0.14 parallax)
    if (this.horizonCanvas) {
      const maxShift = Math.max(0, this.horizonCanvas.width - width);
      const clampedX = Math.max(-maxShift, Math.min(0, -maxShift * 0.5 - cameraX * 0.14));
      ctx.drawImage(this.horizonCanvas, clampedX, 0);
    }

    // Layer 3: Midground Botanical Pillars, Fungi & Crystals (0.36 parallax)
    if (this.midgroundCanvas) {
      const maxShift = Math.max(0, this.midgroundCanvas.width - width);
      const clampedX = Math.max(-maxShift, Math.min(0, -maxShift * 0.5 - cameraX * 0.36));
      ctx.drawImage(this.midgroundCanvas, clampedX, 0);

      // Animated subtle bioluminescent pulse along ground mist
      const pulse = 0.08 + 0.04 * Math.sin(this.time * 1.8);
      const bioGlow = ctx.createLinearGradient(0, this.groundY - 90, 0, this.groundY + 12);
      bioGlow.addColorStop(0, 'rgba(0, 235, 210, 0)');
      bioGlow.addColorStop(0.75, `rgba(0, 235, 210, ${pulse.toFixed(3)})`);
      bioGlow.addColorStop(1, 'rgba(180, 95, 255, 0.14)');
      ctx.fillStyle = bioGlow;
      ctx.fillRect(0, this.groundY - 90, width, 102);
    }

    // Layer 4: Perspective Cracked Medieval Stone Arena Floor with Luminescent Moss & Planetary Rim Light
    this.renderArenaFloor(ctx, width, height, cameraX, shadows);
  }

  private renderArenaFloor(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraX: number,
    shadows: ShadowCaster[]
  ): void {
    const gy = this.groundY;
    const floorH = height - gy;

    // Stone floor base gradient with twilight planetary reflection
    const floorGrad = ctx.createLinearGradient(0, gy, 0, height);
    floorGrad.addColorStop(0.0, '#2B243C');
    floorGrad.addColorStop(0.14, '#1B172B');
    floorGrad.addColorStop(0.55, '#110E1D');
    floorGrad.addColorStop(1.0, '#080711');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, gy, width, floorH);

    // Rim-light bevel edge along the horizon stone ledge (lit by the ringed planet above)
    const rimGrad = ctx.createLinearGradient(0, gy, width, gy);
    rimGrad.addColorStop(0.0, 'rgba(110, 175, 200, 0.25)');
    rimGrad.addColorStop(0.55, 'rgba(235, 195, 152, 0.62)');
    rimGrad.addColorStop(0.82, 'rgba(255, 215, 168, 0.75)');
    rimGrad.addColorStop(1.0, 'rgba(148, 118, 190, 0.35)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, gy - 2, width, 3);

    // Perspective stone flagstone slabs & luminescent moss cracks
    const slabSpacing = 126;
    const scrollOffset = ((-cameraX * 0.92) % slabSpacing + slabSpacing) % slabSpacing;
    const vanishX = width * 0.56;
    const vanishY = gy - 140;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, gy, width, floorH);
    ctx.clip();

    // Horizontal depth seams
    const rows = [0.08, 0.24, 0.48, 0.78];
    for (const r of rows) {
      const ry = gy + floorH * r;
      ctx.strokeStyle = 'rgba(6, 5, 14, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(width, ry);
      ctx.stroke();

      // Subtle glowing moss / rim highlight on slab edge
      ctx.strokeStyle =
        r < 0.35 ? 'rgba(220, 185, 148, 0.16)' : 'rgba(0, 235, 210, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, ry + 1.5);
      ctx.lineTo(width, ry + 1.5);
      ctx.stroke();
    }

    // Perspective vertical slab cracks & glowing moss veins
    for (let sx = -slabSpacing * 2 + scrollOffset; sx < width + slabSpacing * 2; sx += slabSpacing) {
      const dx = sx - vanishX;
      const bottomX = vanishX + dx * 2.15;
      ctx.strokeStyle = 'rgba(7, 6, 16, 0.76)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, gy);
      ctx.lineTo(bottomX, height + 10);
      ctx.stroke();

      // Bioluminescent moss filaments inside alternating slab cracks
      if (Math.abs(Math.round((sx + cameraX * 0.92) / slabSpacing)) % 2 === 0) {
        const mossPulse = 0.22 + 0.12 * Math.sin(this.time * 2.1 + sx * 0.01);
        ctx.strokeStyle = `rgba(38, 245, 208, ${mossPulse.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx + 1, gy + 4);
        ctx.lineTo(sx + (bottomX - sx) * 0.55, gy + floorH * 0.55);
        ctx.stroke();
      }
    }

    // Broad warm planetary reflection pool on the stone arena floor
    const pool = ctx.createRadialGradient(
      width * 0.66,
      gy + floorH * 0.22,
      20,
      width * 0.66,
      gy + floorH * 0.22,
      width * 0.52
    );
    pool.addColorStop(0, 'rgba(235, 185, 140, 0.14)');
    pool.addColorStop(0.5, 'rgba(128, 92, 182, 0.07)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, gy, width, floorH);
    ctx.restore();

    // Dynamic contact shadows & colored ground bounce under every fighter's feet
    for (const caster of shadows) {
      const screenX = caster.x - cameraX + width * 0.5;
      const airFactor = Math.max(0.32, 1 - Math.abs(caster.y) / 260);
      const rx = caster.radius * airFactor;
      const ry = Math.max(7, rx * 0.22);

      // Colored ambient bounce light on the stone beneath the fighter
      const bounce = ctx.createRadialGradient(screenX, gy + 4, 4, screenX, gy + 4, rx * 1.45);
      bounce.addColorStop(0, `rgba(${caster.glowRgb}, ${(0.28 * airFactor).toFixed(3)})`);
      bounce.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bounce;
      ctx.beginPath();
      ctx.ellipse(screenX, gy + 4, rx * 1.45, ry * 1.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Core dark contact shadow directly beneath feet
      const shad = ctx.createRadialGradient(screenX, gy + 2, 2, screenX, gy + 2, rx);
      shad.addColorStop(0, `rgba(4, 3, 10, ${(0.82 * airFactor).toFixed(3)})`);
      shad.addColorStop(0.7, `rgba(6, 5, 16, ${(0.45 * airFactor).toFixed(3)})`);
      shad.addColorStop(1, 'rgba(6, 5, 16, 0)');
      ctx.fillStyle = shad;
      ctx.beginPath();
      ctx.ellipse(screenX, gy + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * LAYER 5: Volumetric 60 FPS Foreground Particles (spores, cosmic dust, rising embers)
   */
  public renderForegroundParticles(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dt: number
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      p.phase += dt * (p.kind === 'spore' ? 1.8 : 2.6);
      p.x += (p.vx + Math.sin(p.phase) * 14) * dt;
      p.y += p.vy * dt;

      if (p.y < -12) {
        p.y = height * 0.9 + Math.random() * 25;
        p.x = Math.random() * width;
      }
      if (p.x < -12) p.x = width + 10;
      if (p.x > width + 12) p.x = -10;

      const flicker = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase * 1.7));
      const r = p.radius * (p.kind === 'spore' ? 2.4 : 1.8);
      const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, r);
      grad.addColorStop(0, p.color);
      grad.addColorStop(0.45, `${p.color}66`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.globalAlpha = p.kind === 'dust' ? flicker * 0.45 : flicker * 0.8;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
