import type {
  AdditiveLightSource,
  BeamVfx,
  FighterActor,
  FloatingPixelNumber,
  GroundDecal,
  GroundHazardZone,
  HitsparkKind,
  LootDropKind,
  PixelDustEffect,
  PixelHitspark,
  PixelLootDrop,
  PixelParticle,
  PixelProjectile,
  SpecialMoveSpec,
  StageCrystal,
  StageEruption,
  StagePool,
  StagePlatform,
  StatusEffectType,
} from '../types/game';
import { GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import type { TrailKind } from '../data/attackStyles';
import type { Random } from './dice';
import { spriteNormalizer } from './spriteNormalizer';
import {
  CRYSTAL_FLOAT_Y,
  drawAttackTrail,
  drawCrescentWave,
  drawEnergyBeam,
  drawEnergyOrb,
  drawEruptionTelegraph,
  drawWaterPool,
  drawFlameColumn,
  drawFloatingCrystal,
  drawFloatingPlatform,
  drawGroundShockwave,
  drawHazardMist,
} from './energyVfx';
import { paletteCanvasFilter, tintForPalette } from './paletteTint';

const RING_SEC = 0.32;
const MAX_PARTICLES = 120;
const MAX_DECALS = 14;

export interface VfxHitPayload {
  ownerUid: string;
  target: FighterActor;
  damage: number;
  kbX: number;
  kbY: number;
  hitstunFrames: number;
  color: string;
  armorBreak?: boolean;
  onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
  /** De qual especial saiu, guardado quando o efeito nasce. */
  moveId?: 'special1' | 'special2' | 'special3';
  /** Poça no chão, não um golpe. */
  fromGround?: boolean;
}

/** Folga entre a borda da arte (que afina na ponta) e o fim do dano. */
const EDGE = 2;
/** Margem vazia em cada ponta das tiras de feixe, cortada ao desenhar para o raio sair da mão e ir até o fim do dano. */
const BEAM_MARGIN = 0.1;
/** As tiras de efeito têm a arte até 48% da largura para cada lado do centro. */
const ART_HALF = 0.48;

/** Metade do corpo de quem apanha: o rastro do ataque para onde ele encosta. */
const BODY_HALF = 18;
/** Segundos do rastro: golpe leve, terceiro golpe e carregado */
const TRAIL_SEC = [0.15, 0.15, 0.18, 0.22];

interface AttackTrail {
  owner: FighterActor;
  state: FighterActor['state'];
  kind: TrailKind;
  facing: 1 | -1;
  front: number;
  back: number;
  primary: string;
  secondary: string;
  blow: 0 | 1 | 2 | 3;
  /** 0 = acabou de sair, 1 = sumiu */
  age: number;
}

/** Alcance do golpe em área neste instante. O desenho e o dano usam este mesmo número. */
function burstReach(b: BeamVfx): number {
  return b.length * Math.min(1, 0.5 + (b.timer / b.duration) * 2.5);
}

/** Comprimento do feixe neste instante. O desenho e o dano usam este mesmo número. */
function beamReach(b: BeamVfx): number {
  return b.length * Math.min(1, (b.timer / b.duration) * 5.5);
}

/** A cor do cristal diz o que ele dá */
export const CRYSTAL_COLOR: Record<StageCrystal['reward'], string> = { heal: '#FF3B7A', cooldown_reset: '#54FFE8' };

/**
 * Sistema Modular Plug-and-Play de VFX, Projéteis (reto/arco/teleguiado),
 * Zonas de Perigo no Chão (Ground Hazards), Cristais Destrutíveis, Erupções,
 * Decals de Chão, Poeiras, Iluminação Aditiva e Hitsparks!
 */
export class PixelVfxSystem {
  public beams: BeamVfx[] = [];
  public projectiles: PixelProjectile[] = [];
  public hazards: GroundHazardZone[] = [];
  public crystals: StageCrystal[] = [];
  public pools: StagePool[] = [];
  public eruptions: StageEruption[] = [];
  public decals: GroundDecal[] = [];
  public particles: PixelParticle[] = [];
  public hitsparks: PixelHitspark[] = [];
  public dustEffects: PixelDustEffect[] = [];
  /** Onda de choque do escape: só desenho, o empurrão é do motor da luta */
  private rings: Array<{ x: number; y: number; radius: number; color: string; age: number }> = [];
  /** Rastro dos ataques: acompanha quem bate. Só desenho, com as medidas do golpe. */
  /** Sorteio da luta, para o que tem peso no jogo (onde o item cai). O resto daqui é visual */
  public random: Random = Math.random;
  private trails: AttackTrail[] = [];
  public floats: FloatingPixelNumber[] = [];
  public lootDrops: PixelLootDrop[] = [];
  private nextId = 1;
  private lightTime = 0;
  private glowSpriteCache = new Map<string, HTMLCanvasElement>();
  private readonly maxGlowCache = 32;

  private getGlowSprite(color: string): HTMLCanvasElement {
    const cached = this.glowSpriteCache.get(color);
    if (cached) {
      this.glowSpriteCache.delete(color);
      this.glowSpriteCache.set(color, cached);
      return cached;
    }

    const size = 64;
    const half = size / 2;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d')!;
    const grad = gctx.createRadialGradient(half, half, 1, half, half, half);
    grad.addColorStop(0, color);
    grad.addColorStop(0.42, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);

    if (this.glowSpriteCache.size >= this.maxGlowCache) {
      const oldestKey = this.glowSpriteCache.keys().next().value;
      if (oldestKey !== undefined) this.glowSpriteCache.delete(oldestKey);
    }
    this.glowSpriteCache.set(color, c);
    return c;
  }

  /** Tudo o que está sendo desenhado agora, para o painel de desempenho. */
  public get activeCount(): number {
    return (
      this.beams.length +
      this.projectiles.length +
      this.hazards.length +
      this.crystals.length +
      this.eruptions.length +
      this.decals.length +
      this.particles.length +
      this.hitsparks.length +
      this.dustEffects.length +
      this.rings.length +
      this.trails.length +
      this.floats.length +
      this.lootDrops.length
    );
  }

  public clear(): void {
    this.beams = [];
    this.projectiles = [];
    this.hazards = [];
    this.crystals = [];
    this.pools = [];
    this.eruptions = [];
    this.decals = [];
    this.particles = [];
    this.hitsparks = [];
    this.dustEffects = [];
    this.rings = [];
    this.trails = [];
    this.floats = [];
    this.lootDrops = [];
  }

  public spawnDust(x: number, y: number, facing: 1 | -1, kind: 'dash' | 'land'): void {
    this.dustEffects.push({
      x: Math.round(x),
      y: Math.round(y),
      facing,
      kind,
      frame: 0,
      timer: 0,
    });
    if (this.dustEffects.length > 10) this.dustEffects.shift();
  }

  /** Anel que cresce até `radius` (o alcance de verdade) e some. */
  public spawnShockRing(x: number, y: number, radius: number, color: string): void {
    this.rings.push({ x, y, radius, color, age: 0 });
    if (this.rings.length > 4) this.rings.shift();
  }

  /** `reach` e `behind` são o alcance até o centro do alvo; o desenho para na borda do corpo dele. */
  public spawnTrail(
    owner: FighterActor,
    kind: TrailKind,
    reach: number,
    behind: number,
    primary: string,
    secondary: string,
    /** Qual golpe: 1º, 2º e 3º da sequência, ou o carregado (3) */
    blow: 0 | 1 | 2 | 3
  ): void {
    this.trails.push({
      owner,
      state: owner.state,
      kind,
      facing: owner.facing,
      front: reach - BODY_HALF,
      back: Math.max(0, behind - BODY_HALF),
      primary,
      secondary,
      blow,
      age: 0,
    });
    if (this.trails.length > 8) this.trails.shift();
  }

  private pushParticle(pt: PixelParticle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(pt);
  }

  public spawnGroundDecal(
    x: number,
    kind: 'scorch' | 'crack',
    radius: number,
    color: string
  ): void {
    if (this.decals.length >= MAX_DECALS) {
      this.decals.shift();
    }
    const duration = kind === 'crack' ? 5.2 : 4.0;
    this.decals.push({
      x: Math.round(x),
      kind,
      radius: Math.max(10, Math.round(radius)),
      color,
      life: duration,
      maxLife: duration,
    });
  }

  public spawnDirectionalSparks(
    x: number,
    y: number,
    dir: 1 | -1,
    primary: string,
    secondary: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.15;
      const spd = 95 + Math.random() * 190;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(spread) * spd * dir,
        vy: Math.sin(spread) * spd - 45,
        size: i % 3 === 0 ? 3 : 2,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? primary : secondary,
        life: 0.16 + Math.random() * 0.22,
        maxLife: 0.38,
        gravity: 390,
      });
    }
  }

  public spawnHitspark(
    x: number,
    y: number,
    facing: 1 | -1,
    color: string,
    secondaryColor: string,
    heavy: boolean,
    kind?: HitsparkKind,
    /** Tamanho desenhado, para explosões que causam dano em área */
    size?: number
  ): void {
    this.hitsparks.push({
      size,
      x: Math.round(x),
      y: Math.round(y),
      facing,
      color,
      secondaryColor,
      heavy,
      kind: kind ?? (heavy ? 'heavy' : 'light'),
      frame: 0,
      timer: 0,
    });
  }

  public spawnGroundHazard(
    ownerUid: string,
    team: 'p1' | 'p2',
    x: number,
    hazardKind: 'lava_pool' | 'thorns' | 'toxic_mist',
    radius: number,
    duration: number,
    dps: number,
    slowFactor: number,
    color: string,
    secondaryColor: string,
    vfxSrc?: string,
    paletteFilter?: string
  ): void {
    this.hazards.push({
      id: this.nextId++,
      ownerUid,
      team,
      hazardKind,
      x: Math.round(x),
      radius,
      duration,
      maxDuration: duration,
      dps,
      slowFactor,
      color,
      secondaryColor,
      vfxSrc,
      paletteFilter,
      tickTimer: 0.15,
    });
    if (this.hazards.length > 6) this.hazards.shift();
  }

  /** Bênção ONDA CORTANTE: lâmina curta que sai do 3º golpe. */
  public spawnBlessingWave(caster: FighterActor, damage: number, color: string): void {
    this.projectiles.push({
      id: this.nextId++,
      ownerUid: caster.uid,
      team: caster.team,
      kind: 'crescent_wave',
      trajectory: 'straight',
      x: Math.round(caster.x + caster.facing * 40),
      y: Math.round(caster.y - 30),
      vx: caster.facing * 340,
      vy: 0,
      width: 24,
      height: 40,
      damage: Math.round(damage),
      knockbackX: 80,
      knockbackY: -40,
      hitstunFrames: 12,
      primaryColor: color,
      secondaryColor: '#DFF4FF',
      life: 0.5,
      maxLife: 0.5,
      piercing: true,
      reflectable: false,
      hitUids: new Set(),
    });
  }

  public spawnCrystal(x: number, reward: 'heal' | 'cooldown_reset'): void {
    this.crystals.push({
      id: this.nextId++,
      x: Math.round(x),
      y: 0,
      hp: 80,
      maxHp: 80,
      reward,
      color: CRYSTAL_COLOR[reward],
      hitFlash: 0,
    });
    if (this.crystals.length > 4) this.crystals.shift();
  }

  public spawnEruption(x: number, damage = 52): void {
    this.eruptions.push({
      id: this.nextId++,
      x: Math.round(x),
      radius: 26,
      telegraphTimer: 1.05,
      activeTimer: 0.42,
      damage,
      hitUids: new Set(),
    });
  }

  public damageCrystalsAt(
    x: number,
    range: number,
    facing: 1 | -1,
    damage: number,
    onBreak: (crystal: StageCrystal) => void
  ): void {
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      const dx = (c.x - x) * facing;
      if (dx >= -24 && dx <= range + 20) {
        c.hp -= damage;
        c.hitFlash = 4;
        this.spawnBurst(c.x, CRYSTAL_FLOAT_Y, c.color, '#FFFFFF', 6);
        if (c.hp <= 0) {
          this.spawnBurst(c.x, CRYSTAL_FLOAT_Y, c.color, '#FFFFFF', 16);
          onBreak(c);
          this.crystals.splice(i, 1);
        }
      }
    }
  }

  /**
   * Dispara efeito animado de área/erupção/chicotada multi-hit usando ficha VFX V2 real.
   */
  public spawnAnimatedAreaBurst(params: {
    ownerUid: string;
    moveId?: BeamVfx['moveId'];
    team: 'p1' | 'p2';
    x: number;
    y: number;
    facing: 1 | -1;
    radius: number;
    duration: number;
    damage: number;
    knockbackX: number;
    knockbackY: number;
    hitstunFrames: number;
    primaryColor: string;
    secondaryColor: string;
    vfxSrc?: string;
    vfxHeight?: number;
    anchorGround?: boolean;
    multiHitCount?: number;
    armorBreak?: boolean;
    erasesShots?: boolean;
    onHitStatus?: { effect: StatusEffectType; duration: number; power?: number };
    paletteFilter?: string;
    strength?: number;
  }): void {
    const hits = Math.max(1, params.multiHitCount ?? 1);
    this.beams.push({
      id: this.nextId++,
      ownerUid: params.ownerUid,
      moveId: params.moveId,
      team: params.team,
      kind: 'abyssal_slam',
      x: Math.round(params.x),
      y: Math.round(params.y),
      facing: params.facing,
      length: params.radius,
      thickness: Math.max(46, Math.round((params.vfxHeight ?? 96) * 0.55)),
      damage: params.damage,
      knockbackX: params.knockbackX,
      knockbackY: params.knockbackY,
      hitstunFrames: params.hitstunFrames,
      primaryColor: params.primaryColor,
      secondaryColor: params.secondaryColor,
      beamVfxSrc: params.vfxSrc,
      vfxHeight: params.vfxHeight ?? 108,
      anchorGround: params.anchorGround ?? true,
      multiHitCount: hits,
      multiHitsDone: 0,
      multiHitInterval: hits > 1 ? (params.duration * 0.78) / hits : params.duration,
      multiHitTimer: 0,
      armorBreak: params.armorBreak,
      erasesShots: params.erasesShots,
      onHitStatus: params.onHitStatus,
      strength: params.strength,
      timer: 0,
      duration: params.duration,
      hitUids: new Set(),
      paletteFilter: params.paletteFilter,
    });
    this.spawnBurst(params.x, params.y - 12, params.primaryColor, params.secondaryColor, 18);
  }

  public spawnSpecialVfx(
    caster: FighterActor,
    spec: SpecialMoveSpec,
    effectiveDamage: number
  ): void {
    const offX = spec.muzzleOffsetX ?? 22;
    const offY = spec.muzzleOffsetY ?? -30;
    const originX = Math.round(caster.x + caster.facing * offX);
    const originY = Math.round(caster.y + offY);

    // Cores das ondas de poder seguem a PALETA escolhida do lutador
    const primary = tintForPalette(spec.primaryColor, caster.palette);
    const secondary = tintForPalette(spec.secondaryColor, caster.palette);
    const paletteFilter = paletteCanvasFilter(caster.palette) ?? caster.tintFilter;

    const projMod = spec.modules?.find((m) => m.kind === 'projectile');
    const beamMod = spec.modules?.find((m) => m.kind === 'beam');
    const hasCustomExecutor = Boolean(
      spec.modules?.some(
        (m) => m.kind === 'dash_attack' || m.kind === 'ground_eruptions' || m.kind === 'multi_slash'
      )
    );

    // Se o golpe é conduzido exclusivamente por módulos custom (vassoura/erupções/multi_slash) sem projétil nem beam,
    // deixa o executor dedicado de combatEngine.ts gerar exatamente os VFX certos sem duplicar!
    if (hasCustomExecutor && !projMod && !beamMod) {
      return;
    }

    switch (spec.vfxKind) {
      case 'magma_beam':
      case 'plasma_beam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          moveId: spec.id,
          team: caster.team,
          kind: spec.vfxKind,
          x: originX,
          y: originY,
          facing: caster.facing,
          length: beamMod && beamMod.kind === 'beam' ? beamMod.length : 440,
          thickness:
            beamMod && beamMod.kind === 'beam'
              ? beamMod.thickness
              : spec.vfxKind === 'plasma_beam'
                ? 32
                : 24,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: primary,
          secondaryColor: secondary,
          beamVfxSrc:
            (beamMod && beamMod.kind === 'beam' ? beamMod.beamVfxSrc : undefined) ??
            spec.beamVfxSrc,
          armorBreak: spec.armorBreak,
          onHitStatus: beamMod && beamMod.kind === 'beam' ? beamMod.onHitStatus : undefined,
          timer: 0,
          duration: beamMod && beamMod.kind === 'beam' ? beamMod.duration : 0.46,
          hitUids: new Set(),
          paletteFilter,
        });
        this.spawnBurst(originX, originY, primary, secondary, 16);
        break;
      }

      case 'obsidian_nova':
      case 'abyssal_slam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          moveId: spec.id,
          team: caster.team,
          kind: spec.vfxKind,
          x: originX,
          y: originY,
          facing: caster.facing,
          length: spec.vfxKind === 'abyssal_slam' ? 96 : 134,
          thickness: spec.vfxKind === 'abyssal_slam' ? 42 : 52,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: primary,
          secondaryColor: secondary,
          beamVfxSrc: spec.beamVfxSrc,
          vfxHeight: 150,
          anchorGround: spec.vfxKind === 'abyssal_slam',
          armorBreak: spec.armorBreak,
          timer: 0,
          duration: 0.48,
          hitUids: new Set(),
          paletteFilter,
        });
        this.spawnBurst(originX, originY - 8, primary, secondary, 24);
        break;
      }

      case 'eruption_wave':
      case 'crescent_wave': {
        const trajectory =
          projMod && projMod.kind === 'projectile' ? projMod.trajectory : 'straight';
        const speed =
          projMod && projMod.kind === 'projectile'
            ? projMod.speed
            : spec.vfxKind === 'crescent_wave'
              ? 295
              : 265;
        const count = Math.max(1, projMod && projMod.kind === 'projectile' ? projMod.count ?? 1 : 1);
        const bilateral = Boolean(projMod && projMod.kind === 'projectile' && projMod.bilateral);
        const explosiveRadius =
          projMod && projMod.kind === 'projectile' ? projMod.explosiveRadius : undefined;
        const vfxHeight = projMod && projMod.kind === 'projectile' ? projMod.vfxHeight : undefined;
        // A ordem segue o olhar do lutador, para a luta sair igual dos dois lados da tela
        const dirs: Array<1 | -1> = bilateral ? [caster.facing === 1 ? -1 : 1, caster.facing] : [caster.facing];
        const perProjDmg =
          count > 1 ? Math.max(18, Math.round((effectiveDamage / count) * 1.25)) : effectiveDamage;

        for (const dir of dirs) {
          for (let k = 0; k < count; k++) {
            const spreadIdx = k - (count - 1) * 0.5;
            const speedMult = count > 1 ? 0.84 + k * 0.16 : 1;
            const arcVy = trajectory === 'arc' ? -135 - k * 42 : spreadIdx * 24;
            const startX = bilateral
              ? Math.round(caster.x + dir * 24)
              : Math.round(originX + dir * k * 14);
            const startY = Math.round(originY + (trajectory === 'arc' ? -k * 6 : spreadIdx * 10));

            this.projectiles.push({
              id: this.nextId++,
              ownerUid: caster.uid,
              moveId: spec.id,
              team: caster.team,
              kind: spec.vfxKind,
              trajectory,
              x: startX,
              y: startY,
              vx: dir * speed * speedMult,
              vy: arcVy,
              width: spec.vfxKind === 'crescent_wave' ? 28 : 36,
              height: spec.vfxKind === 'crescent_wave' ? 46 : 38,
              damage: perProjDmg,
              knockbackX: spec.knockbackX,
              knockbackY: spec.knockbackY,
              hitstunFrames: spec.hitstunFrames,
              primaryColor: primary,
              secondaryColor: secondary,
              beamVfxSrc:
                (projMod && projMod.kind === 'projectile' ? projMod.beamVfxSrc : undefined) ??
                spec.beamVfxSrc,
              vfxHeight,
              explosiveRadius,
              armorBreak: spec.armorBreak,
              onHitStatus:
                projMod && projMod.kind === 'projectile' ? projMod.onHitStatus : undefined,
              life: spec.vfxKind === 'crescent_wave' ? 0.92 : 1.05,
              maxLife: spec.vfxKind === 'crescent_wave' ? 0.92 : 1.05,
              piercing:
                projMod && projMod.kind === 'projectile' ? Boolean(projMod.piercing) : true,
              reflectable: Boolean(projMod && projMod.kind === 'projectile' && projMod.reflectable),
              hitUids: new Set(),
              paletteFilter,
            });
          }
        }
        this.spawnBurst(originX, originY, primary, secondary, 14);
        break;
      }
    }
  }

  public spawnChargedShockwave(
    caster: FighterActor,
    primaryColor: string,
    secondaryColor: string,
    maxLevel: boolean
  ): void {
    const ox = Math.round(caster.x + caster.facing * 28);
    const oy = Math.round(caster.y - 28);
    this.spawnHitspark(ox, oy, caster.facing, primaryColor, secondaryColor, true);
    this.spawnBurst(ox, oy, primaryColor, maxLevel ? '#FFFFFF' : secondaryColor, maxLevel ? 20 : 12);
  }

  public spawnLootDrop(x: number, kind: LootDropKind): void {
    const value =
      kind === 'health_heart'
        ? 140
        : kind === 'energy_orb'
          ? 35
          : kind === 'rage'
            ? 50
            : kind === 'shield'
              ? 40
              : 300;
    this.lootDrops.push({
      id: this.nextId++,
      kind,
      x: Math.round(x),
      y: -26,
      vx: (this.random() - 0.5) * 75,
      vy: -135 - this.random() * 45,
      value,
      life: 11,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  public spawnBurst(
    x: number,
    y: number,
    primary: string,
    secondary: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 155;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 36,
        size: i % 3 === 0 ? 3 : 2,
        color: i % 2 === 0 ? primary : secondary,
        life: 0.22 + Math.random() * 0.26,
        maxLife: 0.48,
        gravity: 340,
      });
    }
  }

  public spawnDamageNumber(x: number, y: number, text: string, color: string): void {
    // Frases ficam mais tempo e sobem devagar; números continuam rápidos
    const isWord = /[A-Za-zÀ-ú]{3}/.test(text);
    let startY = Math.round(y);
    if (isWord) {
      // Empilha em vez de escrever uma frase por cima da outra
      for (const other of this.floats) {
        if (other.maxLife > 0.7 && Math.abs(other.x - x) < 90 && Math.abs(other.y - startY) < 13) {
          startY = other.y - 13;
        }
      }
    }
    const life = isWord ? 0.95 : 0.68;
    this.floats.push({
      x: Math.round(x),
      y: startY,
      vy: isWord ? -24 : -44,
      text,
      color,
      life,
      maxLife: life,
    });
  }

  public update(
    dt: number,
    arenaHalfWidth: number,
    players: FighterActor[],
    getTargets: (team: 'p1' | 'p2') => FighterActor[],
    onHit: (payload: VfxHitPayload) => void,
    onCollectLoot: (drop: PixelLootDrop, taker: FighterActor) => void,
    onCrystalBreak?: (crystal: StageCrystal, team: 'p1' | 'p2') => void
  ): void {
    this.lightTime += dt;

    // 1. Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.timer += dt;
      if (b.timer >= b.duration) {
        this.beams.splice(i, 1);
        continue;
      }

      if (Math.random() < 0.72) {
        const px =
          b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam'
            ? b.x + (Math.random() - 0.5) * b.length * 1.6
            : b.x + b.facing * (Math.random() * b.length);
        this.pushParticle({
          x: px,
          y: b.y + (Math.random() - 0.5) * b.thickness,
          vx: (Math.random() - 0.5) * 45,
          vy: -(20 + Math.random() * 48),
          size: 2,
          color: Math.random() > 0.4 ? b.primaryColor : b.secondaryColor,
          life: 0.22,
          maxLife: 0.22,
          gravity: 120,
        });
      }

      // Multi-hit ticks (ex: chicotadas múltiplas da Foice Gigante do Ceifador!)
      if (b.erasesShots) {
        for (let k = this.projectiles.length - 1; k >= 0; k--) {
          const p = this.projectiles[k];
          if (p.team === b.team || Math.hypot(p.x - b.x, p.y - b.y) > burstReach(b) + p.width * 0.5) continue;
          this.spawnBurst(p.x, p.y, b.primaryColor, b.secondaryColor, 8);
          this.projectiles.splice(k, 1);
        }
      }

      const totalMultiHits = b.multiHitCount ?? 1;
      if (totalMultiHits > 1 && b.timer >= 0.03 && b.timer <= b.duration * 0.9) {
        b.multiHitTimer = (b.multiHitTimer ?? 0) + dt;
        const interval = b.multiHitInterval ?? b.duration / totalMultiHits;
        const done = b.multiHitsDone ?? 0;
        if (done < totalMultiHits && b.multiHitTimer >= done * interval) {
          b.multiHitsDone = done + 1;
          b.hitUids.clear();
        }
      }

      if (b.timer >= 0.03 && b.timer <= b.duration * 0.9) {
        const targets = getTargets(b.team);
        const isFinalMulti =
          totalMultiHits <= 1 || (b.multiHitsDone ?? 1) >= totalMultiHits;
        for (const t of targets) {
          if (t.state === 'death' || t.invulnFrames > 0 || b.hitUids.has(t.uid)) continue;

          if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
            const dist = Math.hypot(t.x - b.x, t.y - 28 - b.y);
            if (dist <= burstReach(b)) {
              b.hitUids.add(t.uid);
              const dir = Math.sign(t.x - b.x) || b.facing;
              onHit({
                ownerUid: b.ownerUid,
                moveId: b.moveId,
                target: t,
                damage: b.damage,
                kbX: (isFinalMulti ? b.knockbackX : Math.round(b.knockbackX * 0.25)) * dir,
                kbY: isFinalMulti ? b.knockbackY : -32,
                hitstunFrames: isFinalMulti ? b.hitstunFrames : Math.max(8, Math.round(b.hitstunFrames * 0.65)),
                color: b.primaryColor,
                armorBreak: isFinalMulti ? b.armorBreak : false,
                onHitStatus: isFinalMulti ? b.onHitStatus : undefined,
              });
            }
          } else {
            const dx = (t.x - b.x) * b.facing;
            const dy = Math.abs(t.y - 32 - b.y);
            if (dx >= -10 && dx <= beamReach(b) && dy <= b.thickness * 0.85 + 26) {
              b.hitUids.add(t.uid);
              onHit({
                ownerUid: b.ownerUid,
                moveId: b.moveId,
                target: t,
                damage: b.damage,
                kbX: b.knockbackX * b.facing,
                kbY: b.knockbackY,
                hitstunFrames: b.hitstunFrames,
                color: b.primaryColor,
                armorBreak: b.armorBreak,
                onHitStatus: b.onHitStatus,
              });
            }
          }
        }
      }
    }

    // 2. Projectiles (reto, arco parabólico ou teleguiado + detonação explosiva!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const targets = getTargets(p.team);

      let groundDetonate = false;
      if (p.trajectory === 'arc') {
        p.vy += 460 * dt;
        if (p.y > -12 && p.vy > 0) {
          p.y = -12;
          if (p.explosiveRadius && p.explosiveRadius > 0) {
            groundDetonate = true;
          } else {
            p.vy = -p.vy * 0.52;
          }
        }
      } else if (p.trajectory === 'homing') {
        // O mais perto à frente. Com vários alvos, o primeiro da lista podia estar do outro lado da arena
        let nearest: FighterActor | null = null;
        for (const t of targets) {
          const ahead = (t.x - p.x) * Math.sign(p.vx);
          if (t.state === 'death' || p.hitUids.has(t.uid) || ahead < -10) continue;
          if (!nearest || ahead < (nearest.x - p.x) * Math.sign(p.vx)) nearest = t;
        }
        if (nearest) {
          const desiredY = nearest.y - 28;
          const dy = desiredY - p.y;
          p.vy += Math.max(-240, Math.min(240, dy * 4.5)) * dt;
          p.vy = Math.max(-140, Math.min(140, p.vy));
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < 0.65) {
        this.pushParticle({
          x: p.x,
          y: p.y + (Math.random() - 0.5) * p.height * 0.6,
          vx: -p.vx * 0.15,
          vy: (Math.random() - 0.5) * 32,
          size: 2,
          color: Math.random() > 0.5 ? p.primaryColor : p.secondaryColor,
          life: 0.18,
          maxLife: 0.18,
          gravity: 80,
        });
      }

      // Projéteis também quebram cristais destrutíveis da arena
      if (onCrystalBreak) {
        for (let ci = this.crystals.length - 1; ci >= 0; ci--) {
          const c = this.crystals[ci];
          if (Math.abs(c.x - p.x) <= p.width * 0.5 + 16 && Math.abs(-18 - p.y) <= 34) {
            c.hp -= p.damage;
            c.hitFlash = 4;
            if (c.hp <= 0) {
              this.spawnBurst(c.x, -20, c.color, '#FFFFFF', 14);
              onCrystalBreak(c, p.team);
              this.crystals.splice(ci, 1);
            }
          }
        }
      }

      let remove = p.life <= 0 || groundDetonate || Math.abs(p.x) > arenaHalfWidth + 120;
      let hitTriggered = false;
      for (const t of targets) {
        if (t.state === 'death' || t.invulnFrames > 0 || p.hitUids.has(t.uid)) continue;
        if (
          Math.abs(t.x - p.x) <= p.width * 0.5 + 12 &&
          Math.abs(t.y - 32 - p.y) <= p.height * 0.5 + 32
        ) {
          const reflected = Boolean(p.reflectable) && t.parryWindowFrames > 0;
          p.hitUids.add(t.uid);
          hitTriggered = true;
          const dir = p.vx >= 0 ? 1 : -1;
          onHit({
            ownerUid: p.ownerUid,
            moveId: p.moveId,
            target: t,
            damage: p.damage,
            kbX: p.knockbackX * dir,
            kbY: p.knockbackY,
            hitstunFrames: p.hitstunFrames,
            color: p.primaryColor,
            armorBreak: p.armorBreak,
            onHitStatus: p.onHitStatus,
          });
          if (reflected) {
            // PARRY devolve o tiro mais rápido e mais forte
            p.team = t.team;
            p.ownerUid = t.uid;
            p.vx *= -1.3;
            p.damage = Math.round(p.damage * 2);
            p.life = p.maxLife;
            p.hitUids.clear();
            p.reflectable = false;
            break;
          }
          if (!p.piercing) {
            remove = true;
            break;
          }
        }
      }

      // Explosão em área (Fogo Fátuo do Caboclo & Bombinhas Explosivas da Cuca!)
      if (p.explosiveRadius && p.explosiveRadius > 0 && (hitTriggered || groundDetonate)) {
        this.spawnBurst(p.x, p.y, p.primaryColor, p.secondaryColor, 20);
        this.spawnHitspark(p.x, p.y, p.vx >= 0 ? 1 : -1, p.primaryColor, p.secondaryColor, true, 'heavy', Math.round((p.explosiveRadius - EDGE) * 2.3));
        this.spawnGroundDecal(p.x, 'scorch', Math.round(p.explosiveRadius * 0.6), p.primaryColor);
        for (const t of targets) {
          if (t.state === 'death' || t.invulnFrames > 0 || p.hitUids.has(t.uid)) continue;
          const dist = Math.hypot(t.x - p.x, t.y - 26 - p.y);
          if (dist <= p.explosiveRadius) {
            p.hitUids.add(t.uid);
            const dir = Math.sign(t.x - p.x) || Math.sign(p.vx) || 1;
            onHit({
              ownerUid: p.ownerUid,
              moveId: p.moveId,
              target: t,
              damage: Math.max(14, Math.round(p.damage * 0.78)),
              kbX: Math.round(p.knockbackX * 0.85) * dir,
              kbY: Math.min(-65, p.knockbackY),
              hitstunFrames: p.hitstunFrames,
              color: p.primaryColor,
              armorBreak: p.armorBreak,
              onHitStatus: p.onHitStatus,
            });
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }

    // 3. Ground Hazards (Poças de Lava, Espinhos, Névoa Tóxica — DoT + Slow!)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.duration -= dt;
      if (h.duration <= 0) {
        this.hazards.splice(i, 1);
        continue;
      }
      h.tickTimer -= dt;
      if (Math.random() < 0.35) {
        this.pushParticle({
          x: h.x + (Math.random() - 0.5) * h.radius * 1.8,
          y: -2,
          vx: (Math.random() - 0.5) * 16,
          vy: -(28 + Math.random() * 34),
          size: 2,
          color: Math.random() > 0.5 ? h.color : h.secondaryColor,
          life: 0.3,
          maxLife: 0.3,
          gravity: 40,
        });
      }
      if (h.tickTimer <= 0) {
        h.tickTimer = 0.45;
        const targets = getTargets(h.team);
        for (const t of targets) {
          if (t.state === 'death' || Math.abs(t.y) > 12) continue;
          if (Math.abs(t.x - h.x) <= h.radius) {
            onHit({
              ownerUid: h.ownerUid,
              fromGround: true,
              target: t,
              damage: Math.max(8, Math.round(h.dps * 0.45)),
              kbX: 0,
              kbY: 0,
              hitstunFrames: 0,
              color: h.color,
              onHitStatus:
                h.slowFactor < 1
                  ? { effect: 'slow', duration: 0.75, power: h.slowFactor }
                  : { effect: 'burn', duration: 1.2, power: 12 },
            });
          }
        }
      }
    }

    // 4. Erupções Ambientais Telegrafadas (STAGE_HAZARDS)
    for (let i = this.eruptions.length - 1; i >= 0; i--) {
      const er = this.eruptions[i];
      if (er.telegraphTimer > 0) {
        er.telegraphTimer -= dt;
      } else {
        er.activeTimer -= dt;
        if (Math.random() < 0.85) {
          this.pushParticle({
            x: er.x + (Math.random() - 0.5) * er.radius * 1.4,
            y: -Math.random() * 88,
            vx: (Math.random() - 0.5) * 40,
            vy: -120,
            size: 3,
            color: Math.random() > 0.4 ? '#FF4500' : '#FFD166',
            life: 0.25,
            maxLife: 0.25,
            gravity: 220,
          });
        }
        const allFoes = [...getTargets('p1'), ...getTargets('p2')];
        for (const t of allFoes) {
          if (t.state === 'death' || t.invulnFrames > 0 || er.hitUids.has(t.uid)) continue;
          if (Math.abs(t.x - er.x) <= er.radius && Math.abs(t.y) <= 78) {
            er.hitUids.add(t.uid);
            onHit({
              ownerUid: 'stage_hazard',
              target: t,
              damage: er.damage,
              kbX: (t.x >= er.x ? 1 : -1) * 120,
              kbY: -135,
              hitstunFrames: 14,
              color: '#FF4500',
              onHitStatus: { effect: 'burn', duration: 2.2, power: 14 },
            });
          }
        }
        if (er.activeTimer <= 0) {
          this.spawnGroundDecal(er.x, 'scorch', er.radius, '#FF5A1F');
          this.eruptions.splice(i, 1);
        }
      }
    }

    // 5. Crystals hit flash & Ground Decals decay
    for (const c of this.crystals) {
      if (c.hitFlash > 0) c.hitFlash -= 1;
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }

    // 6. Hitsparks Direcionais (4 quadros nítidos a 24 FPS para tiras 4x1)
    for (let i = this.hitsparks.length - 1; i >= 0; i--) {
      const hs = this.hitsparks[i];
      hs.timer += dt;
      hs.frame = Math.floor(hs.timer * 24);
      if (hs.frame >= 4) this.hitsparks.splice(i, 1);
    }

    // 6B. Dust Effects (dust_dash.jpg / dust_land.jpg 4x1 a 18 FPS)
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const tr = this.trails[i];
      tr.age += dt / TRAIL_SEC[tr.blow];
      // Interrompido, o golpe some na hora: não sobra rastro que não corta
      if (tr.age >= 1 || tr.owner.state !== tr.state) this.trails.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].age += dt;
      if (this.rings[i].age >= RING_SEC) this.rings.splice(i, 1);
    }

    for (let i = this.dustEffects.length - 1; i >= 0; i--) {
      const du = this.dustEffects[i];
      du.timer += dt;
      du.frame = Math.floor(du.timer * 18);
      if (du.frame >= 4) this.dustEffects.splice(i, 1);
    }

    // 7. Loot Drops
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      d.bobPhase += dt * 4.8;
      d.x += d.vx * dt;
      if (d.y < 0 || d.vy < 0) {
        d.vy += 520 * dt;
        d.y += d.vy * dt;
        if (d.y >= 0) {
          d.y = 0;
          d.vy = Math.abs(d.vy) > 40 ? -d.vy * 0.42 : 0;
          d.vx *= 0.55;
        }
      } else {
        d.vx *= 0.85;
      }

      d.x = Math.max(-arenaHalfWidth + 20, Math.min(arenaHalfWidth - 20, d.x));

      // Dois em cima do mesmo item: fica com quem está mais perto
      let taker: FighterActor | null = null;
      let nearest = 34;
      for (const p of players) {
        const dist = Math.hypot(p.x - d.x, p.y - d.y);
        if (p.state === 'death' || dist >= nearest) continue;
        taker = p;
        nearest = dist;
      }
      if (taker) {
        onCollectLoot(d, taker);
        const burstCol =
          d.kind === 'health_heart'
            ? '#FF2A5E'
            : d.kind === 'shield'
              ? '#54FFE8'
              : d.kind === 'rage'
                ? '#FF5A1F'
                : '#FFD447';
        this.spawnBurst(d.x, -14, burstCol, '#FFFFFF', 10);
        this.lootDrops.splice(i, 1);
        continue;
      }

      if (d.life <= 0) this.lootDrops.splice(i, 1);
    }

    // 8. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
    }

    // 9. Floating Damage Numbers
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.life -= dt;
      fl.y += fl.vy * dt;
      fl.vy *= 0.92;
      if (fl.life <= 0) this.floats.splice(i, 1);
    }
  }

  public renderPlatforms(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    platforms: StagePlatform[],
    accentColor: string,
    theme?: string
  ): void {
    ctx.imageSmoothingEnabled = false;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);
    for (const pl of platforms) {
      const sx = toScreenX(pl.x - pl.width * 0.5);
      const sy = Math.round(GROUND_Y + pl.y);
      if (pl.fade === 0) continue;
      ctx.save();
      // Vai sumir: treme e pisca cada vez mais claro. Voltando: transparente, ainda não segura ninguém
      const blink = pl.warn ? Math.sin(this.lightTime * 26) : 0;
      ctx.globalAlpha = pl.fade ?? (pl.warn ? 0.72 + 0.28 * blink : 1);
      drawFloatingPlatform(ctx, sx + (pl.warn ? Math.round(blink) : 0), sy, pl.width, accentColor, this.lightTime, theme);
      if (pl.warn) {
        ctx.fillStyle = '#FF4A3D';
        ctx.globalAlpha = 0.6 + 0.4 * blink;
        ctx.fillRect(sx, sy - 2, pl.width, 4);
        ctx.fillStyle = '#FFE3A8';
        ctx.fillRect(sx + 6, sy - 1, pl.width - 12, 1);
      }
      ctx.restore();
    }
  }

  public render(ctx: CanvasRenderingContext2D, cameraX: number): void {
    ctx.imageSmoothingEnabled = false;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);

    // 0A. Ground Hazard Zones (sem barra retangular feia no chão — apenas sprite animado ou névoa/espinhos pixel-art!)
    for (const h of this.hazards) {
      const sx = toScreenX(h.x);
      const fade = Math.min(1, h.duration / 0.55);
      const customHazardFrames = h.vfxSrc ? spriteNormalizer.getBeamVfx(h.vfxSrc) : null;

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      if (customHazardFrames && customHazardFrames.length > 0) {
        const elapsed = h.maxDuration - h.duration;
        const n = customHazardFrames.length;
        let fIdx = 0;
        if (h.duration <= 0.35 && n >= 4) {
          fIdx = n - 1;
        } else if (elapsed < 0.24) {
          fIdx = Math.min(n - 2, Math.floor(elapsed * 12));
        } else {
          const midCount = Math.max(1, n - 2);
          fIdx = 1 + (Math.floor(elapsed * 8) % midCount);
        }
        const frame = customHazardFrames[Math.min(n - 1, Math.max(0, fIdx))];
        const drawH = Math.max(66, Math.round(h.radius * 1.35));
        const drawW = Math.round((h.radius - EDGE) / ART_HALF);
        ctx.globalAlpha = fade;
        if (h.paletteFilter) ctx.filter = h.paletteFilter;
        ctx.drawImage(
          frame,
          Math.round(sx - drawW * 0.5),
          Math.round(GROUND_Y - drawH + 8),
          drawW,
          drawH
        );
      } else {
        // Poça / névoa de energia orgânica (sem blocos)
        drawHazardMist(ctx, sx, h.radius, this.lightTime + h.id, fade, h.color, h.secondaryColor);
      }
      ctx.restore();
    }

    for (const pool of this.pools) drawWaterPool(ctx, toScreenX(pool.x), pool, this.lightTime);

    // 0B. Erupções Telegrafadas & Ativas (sprite 4x1 com chroma-key ou labaredas procedurais)
    const eruptionStrip = spriteNormalizer.getVfxStrip('./sprites/stage/stage_eruption_vfx.jpg');
    for (const er of this.eruptions) {
      const sx = toScreenX(er.x);
      if (er.telegraphTimer > 0) {
        drawEruptionTelegraph(ctx, sx, er.radius, er.telegraphTimer);
      } else if (eruptionStrip && eruptionStrip.length > 0) {
        const elapsed = Math.max(0, 0.42 - er.activeTimer);
        const fIdx = Math.min(eruptionStrip.length - 1, Math.floor(elapsed * 12) % eruptionStrip.length);
        const fr = eruptionStrip[fIdx];
        const drawH = 116;
        const drawW = Math.max(52, Math.round((fr.width / Math.max(1, fr.height)) * drawH));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fr, Math.round(sx - drawW * 0.5), GROUND_Y - drawH + 6, drawW, drawH);
        ctx.restore();
      } else {
        drawFlameColumn(ctx, sx, er.radius, er.activeTimer);
      }
    }

    // 0C. Cristais Flutuantes da Arena (gema facetada ou sprite opcional)
    for (const c of this.crystals) {
      drawFloatingCrystal(ctx, toScreenX(c.x), this.lightTime, c.id, c.color, c.hitFlash, c.reward);
    }

    // 0D. Dust Effects (dust_dash.jpg & dust_land.jpg 4x1 com chroma-key)
    for (const du of this.dustEffects) {
      const strip = spriteNormalizer.getVfxStrip(
        du.kind === 'dash' ? './sprites/vfx/dust_dash.jpg' : './sprites/vfx/dust_land.jpg'
      );
      if (!strip || strip.length === 0) continue;
      const fr = strip[Math.min(strip.length - 1, Math.max(0, du.frame))];
      const sx = toScreenX(du.x);
      const sy = Math.round(GROUND_Y + du.y);
      const drawH = du.kind === 'dash' ? 32 : 28;
      const drawW = Math.max(28, Math.round((fr.width / Math.max(1, fr.height)) * drawH));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(sx, sy);
      ctx.scale(du.facing, 1);
      ctx.drawImage(fr, -Math.round(drawW * 0.5), -drawH + 4, drawW, drawH);
      ctx.restore();
    }

    for (const tr of this.trails) {
      drawAttackTrail(ctx, toScreenX(tr.owner.x), Math.round(GROUND_Y + tr.owner.y), tr.facing, tr.kind, tr.front, tr.back, tr.age, tr.primary, tr.secondary, tr.blow);
    }

    for (const r of this.rings) {
      const p = r.age / RING_SEC;
      // Abre rápido e freia na borda do alcance
      const grow = 1 - (1 - p) ** 3;
      ctx.save();
      ctx.strokeStyle = r.color;
      for (const [scale, width, alpha] of [[1, 3, 0.95], [0.78, 1, 0.4]]) {
        ctx.globalAlpha = alpha * (1 - p) ** 0.7;
        ctx.lineWidth = Math.max(1, width * (1 - p * 0.6));
        ctx.beginPath();
        ctx.ellipse(toScreenX(r.x), Math.round(GROUND_Y + r.y), r.radius * grow * scale, r.radius * grow * scale * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1. Loot Drops (sprites 1x1 / 4x1 com animação flutuante senoidal e fallback pixel-art)
    for (const d of this.lootDrops) {
      if (d.life < 2 && Math.floor(d.life * 10) % 2 === 0) continue;
      const sx = toScreenX(d.x);
      const offsetY = d.y === 0 ? Math.round(Math.sin(d.bobPhase) * 3.5) : 0;
      const sy = Math.round(GROUND_Y + d.y - 12 + offsetY);
      const dropSrc =
        d.kind === 'health_heart'
          ? './sprites/stage/drop_heart.png'
          : d.kind === 'energy_orb'
            ? './sprites/stage/drop_energy.png'
            : d.kind === 'star'
              ? './sprites/stage/drop_star.png'
              : d.kind === 'rage'
                ? './sprites/stage/drop_rage.png'
                : './sprites/stage/drop_shield.png';
      const strip = spriteNormalizer.getVfxStrip(dropSrc);

      if (strip && strip.length > 0) {
        const frameIdx = strip.length > 1 ? Math.floor(d.bobPhase * 2.5) % strip.length : 0;
        const frameCanvas = strip[frameIdx];
        const targetH = d.kind === 'health_heart' ? 18 : 20;
        const targetW = Math.max(12, Math.round((frameCanvas.width / Math.max(1, frameCanvas.height)) * targetH));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(sx - Math.round(targetW * 0.42), GROUND_Y + 1, Math.round(targetW * 0.84), 3);
        ctx.drawImage(frameCanvas, sx - Math.round(targetW / 2), sy - Math.round(targetH / 2), targetW, targetH);
        ctx.restore();
        continue;
      }

      if (d.kind === 'health_heart') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(sx - 6, sy - 5, 12, 10);
        ctx.fillStyle = '#FF2A5E';
        ctx.fillRect(sx - 5, sy - 4, 4, 4);
        ctx.fillRect(sx + 1, sy - 4, 4, 4);
        ctx.fillRect(sx - 5, sy - 1, 10, 4);
        ctx.fillRect(sx - 3, sy + 3, 6, 2);
        ctx.fillRect(sx - 1, sy + 5, 2, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 4, sy - 3, 2, 2);
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(sx - 5, sy - 5, 10, 10);
        ctx.fillStyle = d.kind === 'shield' ? '#38E8FF' : d.kind === 'rage' ? '#FF4500' : '#FF8C00';
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, sy - 3, 2, 2);
      }
    }

    // 2. Beams & Ondas de Choque (ondas de poder curvas, cor da paleta, ZERO blocos)
    for (const b of this.beams) {
      const progress = b.timer / b.duration;
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);

      if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
        const slamFrames = b.beamVfxSrc ? spriteNormalizer.getBeamVfx(b.beamVfxSrc) : null;
        if (slamFrames && slamFrames.length > 0) {
          const fr = slamFrames[Math.min(slamFrames.length - 1, Math.floor(progress * slamFrames.length))];
          const drawH = b.vfxHeight ?? Math.max(76, Math.round(b.thickness * 1.9));
          const drawW = Math.max(64, Math.round((b.length - EDGE) / ART_HALF));
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          if (b.paletteFilter) ctx.filter = b.paletteFilter;
          if (b.anchorGround) {
            ctx.translate(sx, GROUND_Y);
            ctx.scale(b.facing, 1);
            ctx.drawImage(fr, -Math.round(drawW * 0.5), -drawH + 6, drawW, drawH);
          } else {
            ctx.translate(sx, sy);
            ctx.scale(b.facing, 1);
            ctx.drawImage(fr, -Math.round(drawW * 0.5), -Math.round(drawH * 0.5), drawW, drawH);
          }
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha *= b.strength ?? 1;
          drawGroundShockwave(ctx, sx, burstReach(b), b.thickness, progress, b.primaryColor, b.secondaryColor);
          ctx.restore();
        }
      } else {
        const len = Math.round(beamReach(b));
        const beamFrames = b.beamVfxSrc ? spriteNormalizer.getBeamVfx(b.beamVfxSrc) : null;

        if (beamFrames && beamFrames.length > 0) {
          const frame = beamFrames[Math.floor(b.timer * 18) % beamFrames.length];
          const pulseH = Math.max(12, Math.round(b.thickness * (0.85 + 0.25 * Math.sin(b.timer * 40))));
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          if (b.paletteFilter) ctx.filter = b.paletteFilter;
          ctx.translate(sx, sy);
          ctx.scale(b.facing, 1);
          const cut = Math.round(frame.width * BEAM_MARGIN);
          ctx.drawImage(frame, cut, 0, frame.width - cut * 2, frame.height, 0, -Math.round(pulseH * 0.5), len, pulseH);
          ctx.restore();
        } else {
          drawEnergyBeam(ctx, sx, sy, b.facing, len, b.thickness, b.timer, progress, b.primaryColor, b.secondaryColor);
        }
      }
    }

    // 3. Projectiles (sprites V2 2x HD tingidos pela paleta, ou ondas/orbes de energia)
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      const dir: 1 | -1 = p.vx >= 0 ? 1 : -1;
      const elapsed = p.maxLife - p.life;
      const customFrames = p.beamVfxSrc ? spriteNormalizer.getBeamVfx(p.beamVfxSrc) : null;

      if (customFrames && customFrames.length > 0) {
        const frame = customFrames[Math.floor(elapsed * 14) % customFrames.length];
        const drawH = p.vfxHeight ?? Math.max(p.height + 16, 62);
        const drawW = Math.max(32, Math.round((frame.width / Math.max(1, frame.height)) * drawH));
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (p.paletteFilter) ctx.filter = p.paletteFilter;
        ctx.translate(sx, sy);
        ctx.scale(dir, 1);
        ctx.drawImage(frame, -Math.round(drawW * 0.5), -Math.round(drawH * 0.5), drawW, drawH);
        ctx.restore();
      } else if (p.kind === 'crescent_wave') {
        drawCrescentWave(ctx, sx, sy, dir, p.height, elapsed, p.primaryColor, p.secondaryColor);
      } else {
        drawEnergyOrb(ctx, sx, sy, dir, p.width, p.height, elapsed, p.primaryColor, p.secondaryColor);
      }
    }

    // 4. Hitsparks Direcionais (tiras 4x1 com chroma-key e fallback Pixel-Art)
    for (const hs of this.hitsparks) {
      const sx = toScreenX(hs.x);
      const sy = Math.round(GROUND_Y + hs.y);
      const kind = hs.kind ?? (hs.heavy ? 'heavy' : 'light');
      const strip = spriteNormalizer.getVfxStrip(`./sprites/vfx/hitspark_${kind}.png`);

      if (strip && strip.length > 0) {
        const frameIdx = Math.min(strip.length - 1, Math.max(0, hs.frame));
        const frameCanvas = strip[frameIdx];
        const size = hs.size ?? (kind === 'light' ? 44 : 62);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(hs.facing, 1);
        ctx.drawImage(frameCanvas, -Math.round(size / 2), -Math.round(size / 2), size, size);
        ctx.restore();
        continue;
      }

      const scale = hs.heavy ? 1.55 : 1.0;
      const fallbackFrame = Math.min(2, hs.frame);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(hs.facing, 1);

      if (fallbackFrame === 0) {
        const arm = Math.round(14 * scale);
        ctx.fillStyle = '#000000';
        ctx.fillRect(-arm - 1, -3, arm * 2 + 2, 6);
        ctx.fillRect(-3, -arm - 1, 6, arm * 2 + 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-arm, -2, arm * 2, 4);
        ctx.fillRect(-2, -arm, 4, arm * 2);
        ctx.fillStyle = hs.secondaryColor;
        for (let d = -arm; d <= arm; d += 3) {
          ctx.fillRect(d, -Math.round(d * 0.6), 3, 3);
        }
      } else if (fallbackFrame === 1) {
        const r = Math.round(11 * scale);
        ctx.fillStyle = hs.color;
        ctx.fillRect(r - 2, -r, 4, 4);
        ctx.fillRect(r - 2, r - 4, 4, 4);
        ctx.fillRect(-r, -r, 3, 3);
        ctx.fillRect(-r, r - 3, 3, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(r * 0.6), -2, Math.round(r * 0.8), 4);
        ctx.fillRect(-Math.round(r * 0.4), -Math.round(r * 0.4), 4, 4);
      } else {
        const r = Math.round(16 * scale);
        ctx.fillStyle = hs.secondaryColor;
        ctx.fillRect(r, -r + 2, 2, 2);
        ctx.fillRect(r + 2, r - 4, 2, 2);
        ctx.fillRect(r - 4, 0, 3, 2);
        ctx.fillRect(-r + 4, -4, 2, 2);
      }
      ctx.restore();
    }

    // 5. Particles
    for (const pt of this.particles) {
      const sx = toScreenX(pt.x);
      const sy = Math.round(GROUND_Y + pt.y);
      ctx.fillStyle = pt.color;
      ctx.fillRect(sx, sy, pt.size, pt.size);
    }

    // 6. Floating Damage Numbers
    // Mesma letra dos menus (Cinzel), com contorno escuro fino e saída suave
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(8, 4, 16, 0.85)';
    for (const fl of this.floats) {
      const sx = toScreenX(fl.x);
      const sy = Math.round(GROUND_Y + fl.y);
      const isWord = fl.maxLife > 0.7;
      ctx.font = `700 ${isWord ? 10 : 12}px "Cinzel", Georgia, serif`;
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / (fl.maxLife * 0.35)));
      ctx.strokeText(fl.text, sx, sy);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, sx, sy);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  }

  /**
   * Renderiza marcas temporárias no piso (decal_scorch.png / decal_crack.jpg com chroma-key e fade-out).
   */
  public renderDecals(ctx: CanvasRenderingContext2D, cameraX: number): void {
    if (this.decals.length === 0) return;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);
    const crackStrip = spriteNormalizer.getVfxStrip('./sprites/stage/decal_crack.jpg');
    const scorchStrip = spriteNormalizer.getVfxStrip('./sprites/stage/decal_scorch.png');
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const d of this.decals) {
      const sx = toScreenX(d.x);
      if (sx < -64 || sx > LOGICAL_WIDTH + 64) continue;
      const alpha = Math.max(0, Math.min(1, d.life / Math.min(1.4, d.maxLife)));
      const r = d.radius;
      const strip = d.kind === 'scorch' ? scorchStrip : crackStrip;

      if (strip && strip.length > 0) {
        const fr = strip[Math.abs(d.x) % strip.length];
        const drawW = Math.max(36, r * 2);
        const drawH = Math.max(14, Math.round(drawW * 0.34));
        ctx.globalAlpha = alpha * 0.85;
        ctx.drawImage(fr, Math.round(sx - drawW * 0.5), GROUND_Y - Math.round(drawH * 0.35), drawW, drawH);
        continue;
      }

      if (d.kind === 'scorch') {
        ctx.globalAlpha = alpha * 0.58;
        ctx.fillStyle = '#090510';
        ctx.fillRect(sx - r, GROUND_Y + 2, r * 2, 4);
        ctx.fillRect(sx - Math.round(r * 0.72), GROUND_Y + 1, Math.round(r * 1.44), 6);
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = d.color;
        ctx.fillRect(sx - Math.round(r * 0.52), GROUND_Y + 2, Math.round(r * 1.04), 2);
      } else {
        // Rachaduras pixeladas no piso após impactos pesados e slams
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = '#06030D';
        ctx.fillRect(sx - r, GROUND_Y + 2, r * 2, 2);
        ctx.fillRect(sx - Math.round(r * 0.65), GROUND_Y + 4, Math.round(r * 0.45), 2);
        ctx.fillRect(sx + Math.round(r * 0.2), GROUND_Y + 4, Math.round(r * 0.5), 2);
        ctx.fillRect(sx - Math.round(r * 0.35), GROUND_Y + 6, Math.round(r * 0.25), 2);
        ctx.fillRect(sx + Math.round(r * 0.35), GROUND_Y + 6, Math.round(r * 0.25), 2);
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = d.color;
        ctx.fillRect(sx - Math.round(r * 0.4), GROUND_Y + 2, Math.round(r * 0.8), 1);
      }
    }
    ctx.restore();
  }

  /**
   * Camada dedicada de Iluminação Aditiva (`globalCompositeOperation = 'lighter'`)
   * renderizada APÓS personagens e VFX:
   * - Halos pulsantes em projéteis, beams, cristais, erupções e lutadores energizados
   * - Reflexos suaves coloridos projetados no piso da arena logo abaixo da fonte!
   */
  public renderAdditiveLighting(
    ctx: CanvasRenderingContext2D,
    cameraX: number,
    extraLights: AdditiveLightSource[],
    lowFx = false
  ): void {
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);
    const pulse = 0.86 + 0.14 * Math.sin(this.lightTime * 11);

    const drawLightHalo = (
      sx: number,
      sy: number,
      radius: number,
      color: string,
      intensity: number,
      floorReflect: boolean
    ) => {
      if (sx < -radius * 2 || sx > LOGICAL_WIDTH + radius * 2) return;
      const r = Math.max(8, Math.round(radius * pulse));
      const sprite = this.getGlowSprite(color);

      ctx.globalAlpha = Math.min(0.62, intensity);
      ctx.drawImage(sprite, Math.round(sx - r), Math.round(sy - r), r * 2, r * 2);

      if (floorReflect) {
        const distToFloor = Math.max(0, GROUND_Y - sy);
        const floorFade = Math.max(0.14, 1 - distToFloor / 150);
        const rw = Math.max(18, Math.round(r * 1.18 * floorFade));
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = Math.min(0.28, intensity * 0.42 * floorFade);
        ctx.translate(sx, GROUND_Y + 3);
        ctx.scale(1, 0.2);
        ctx.drawImage(sprite, -rw, -rw, rw * 2, rw * 2);
        ctx.restore();
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = 'lighter';

    // 1. Fontes dinâmicas dos lutadores (Lava Knight, Soul Reaper, Neon Crab, Curupira, Musg, Parry, Charge, Overdrive)
    for (const l of extraLights) {
      const sx = toScreenX(l.x);
      const sy = Math.round(GROUND_Y + l.y);
      drawLightHalo(sx, sy, l.radius, l.color, l.intensity, Boolean(l.floorReflect));
    }

    // 2. Projéteis ativos + reflexo colorido no piso
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      drawLightHalo(sx, sy, Math.max(22, p.width), p.primaryColor, 0.38, true);
    }

    // 3. Beams / Explosões de energia (sem alocação de gradientes por frame)
    for (const b of this.beams) {
      const progress = b.timer / Math.max(0.01, b.duration);
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);
      const fade = Math.max(0.15, 1 - progress * 0.65);
      if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
        drawLightHalo(sx, GROUND_Y - 18, Math.round(b.length * 0.72), b.primaryColor, 0.44 * fade, true);
      } else {
        const len = Math.round(beamReach(b));
        // Luz macia ao longo do raio, só onde há raio desenhado
        const glow = Math.round(b.thickness * 1.9);
        for (let d = 0; d <= len; d += glow * 0.7) {
          drawLightHalo(sx + b.facing * d, sy, glow, b.primaryColor, 0.3 * fade, true);
        }
      }
    }

    // 4. Cristais destrutíveis da arena (halo pulsante + brilho no piso)
    if (!lowFx) {
      for (const c of this.crystals) {
        const sx = toScreenX(c.x);
        drawLightHalo(sx, GROUND_Y + CRYSTAL_FLOAT_Y, 26, c.color, 0.3, true);
      }
    }

    // 5. Erupções ativas e Poças de Lava / Hazards
    for (const er of this.eruptions) {
      if (er.telegraphTimer <= 0) {
        drawLightHalo(toScreenX(er.x), GROUND_Y - 36, er.radius * 1.8, '#FF6E0F', 0.42, true);
      }
    }
    if (!lowFx) {
      for (const h of this.hazards) {
        const fade = Math.min(1, h.duration / 0.55);
        drawLightHalo(toScreenX(h.x), GROUND_Y - 4, Math.round(h.radius * 0.85), h.color, 0.24 * fade, true);
      }
      for (const d of this.lootDrops) {
        const sy = Math.round(GROUND_Y + d.y - 10);
        const dropColor = d.kind === 'health_heart' ? '#FF3A6E' : '#FFD447';
        drawLightHalo(toScreenX(d.x), sy, 18, dropColor, 0.28, true);
      }
    }

    // 6. Clarões aditivos breves em impactos, Parry (ciano) e Guard Crush (carmesim)
    for (const hs of this.hitsparks) {
      if (hs.frame > 1) continue;
      const sx = toScreenX(hs.x);
      const sy = Math.round(GROUND_Y + hs.y);
      const kind = hs.kind ?? (hs.heavy ? 'heavy' : 'light');
      const flashColor =
        kind === 'parry' ? '#54FFE8' : kind === 'guard_crush' ? '#FF3A6E' : hs.color;
      const rad = kind === 'parry' || kind === 'guard_crush' ? 32 : hs.heavy ? 24 : 15;
      const intensity = hs.frame === 0 ? 0.48 : 0.26;
      drawLightHalo(sx, sy, rad, flashColor, intensity, kind === 'parry' || kind === 'guard_crush');
    }

    ctx.restore();
  }
}
