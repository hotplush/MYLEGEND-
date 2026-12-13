import type {
  AdditiveLightSource,
  BeamVfx,
  FighterActor,
  FloatingPixelNumber,
  GroundDecal,
  GroundHazardZone,
  PixelHitspark,
  PixelLootDrop,
  PixelParticle,
  PixelProjectile,
  SpecialMoveSpec,
  StageCrystal,
  StageEruption,
  StagePlatform,
  StatusEffectType,
} from '../types/game';
import { GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from './spriteNormalizer';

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
}

/**
 * Sistema Modular Plug-and-Play de VFX, Projéteis (reto/arco/teleguiado),
 * Zonas de Perigo no Chão (Ground Hazards), Cristais Destrutíveis, Erupções,
 * Decals de Chão, Iluminação Aditiva e Hitsparks!
 */
export class PixelVfxSystem {
  public beams: BeamVfx[] = [];
  public projectiles: PixelProjectile[] = [];
  public hazards: GroundHazardZone[] = [];
  public crystals: StageCrystal[] = [];
  public eruptions: StageEruption[] = [];
  public decals: GroundDecal[] = [];
  public particles: PixelParticle[] = [];
  public hitsparks: PixelHitspark[] = [];
  public floats: FloatingPixelNumber[] = [];
  public lootDrops: PixelLootDrop[] = [];
  private nextId = 1;
  private lightTime = 0;

  public clear(): void {
    this.beams = [];
    this.projectiles = [];
    this.hazards = [];
    this.crystals = [];
    this.eruptions = [];
    this.decals = [];
    this.particles = [];
    this.hitsparks = [];
    this.floats = [];
    this.lootDrops = [];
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
      id: this.nextId++,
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
    heavy: boolean
  ): void {
    this.hitsparks.push({
      x: Math.round(x),
      y: Math.round(y),
      facing,
      color,
      secondaryColor,
      heavy,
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
    vfxSrc?: string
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
      tickTimer: 0.15,
    });
    if (this.hazards.length > 6) this.hazards.shift();
  }

  public spawnCrystal(x: number, reward: 'heal' | 'cooldown_reset'): void {
    this.crystals.push({
      id: this.nextId++,
      x: Math.round(x),
      y: 0,
      hp: 80,
      maxHp: 80,
      reward,
      color: reward === 'heal' ? '#FF3B7A' : '#54FFE8',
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
        this.spawnBurst(c.x, -18, c.color, '#FFFFFF', 6);
        if (c.hp <= 0) {
          this.spawnBurst(c.x, -20, c.color, '#FFFFFF', 16);
          onBreak(c);
          this.crystals.splice(i, 1);
        }
      }
    }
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

    const projMod = spec.modules?.find((m) => m.kind === 'projectile');
    const beamMod = spec.modules?.find((m) => m.kind === 'beam');

    switch (spec.vfxKind) {
      case 'magma_beam':
      case 'plasma_beam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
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
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          beamVfxSrc:
            (beamMod && beamMod.kind === 'beam' ? beamMod.beamVfxSrc : undefined) ??
            spec.beamVfxSrc,
          armorBreak: spec.armorBreak,
          onHitStatus: beamMod && beamMod.kind === 'beam' ? beamMod.onHitStatus : undefined,
          timer: 0,
          duration: beamMod && beamMod.kind === 'beam' ? beamMod.duration : 0.46,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, originY, spec.primaryColor, spec.secondaryColor, 16);
        break;
      }

      case 'obsidian_nova':
      case 'abyssal_slam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: spec.vfxKind,
          x: originX,
          y: originY,
          facing: caster.facing,
          length: spec.vfxKind === 'abyssal_slam' ? 112 : 134,
          thickness: spec.vfxKind === 'abyssal_slam' ? 42 : 52,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          armorBreak: spec.armorBreak,
          timer: 0,
          duration: 0.34,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, originY - 8, spec.primaryColor, spec.secondaryColor, 24);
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
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: spec.vfxKind,
          trajectory,
          x: originX,
          y: originY,
          vx: caster.facing * speed,
          vy: trajectory === 'arc' ? -155 : 0,
          width: spec.vfxKind === 'crescent_wave' ? 24 : 34,
          height: spec.vfxKind === 'crescent_wave' ? 44 : 36,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          beamVfxSrc:
            (projMod && projMod.kind === 'projectile' ? projMod.beamVfxSrc : undefined) ??
            spec.beamVfxSrc,
          armorBreak: spec.armorBreak,
          onHitStatus:
            projMod && projMod.kind === 'projectile' ? projMod.onHitStatus : undefined,
          life: spec.vfxKind === 'crescent_wave' ? 0.85 : 1.0,
          maxLife: spec.vfxKind === 'crescent_wave' ? 0.85 : 1.0,
          piercing:
            projMod && projMod.kind === 'projectile' ? Boolean(projMod.piercing) : true,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, originY, spec.primaryColor, spec.secondaryColor, 14);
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

  public spawnLootDrop(x: number, kind: 'health_heart' | 'energy_orb'): void {
    this.lootDrops.push({
      id: this.nextId++,
      kind,
      x: Math.round(x),
      y: -26,
      vx: (Math.random() - 0.5) * 75,
      vy: -135 - Math.random() * 45,
      value: kind === 'health_heart' ? 140 : 35,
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
    this.floats.push({
      x: Math.round(x),
      y: Math.round(y),
      vy: -44,
      text,
      color,
      life: 0.68,
      maxLife: 0.68,
    });
  }

  public update(
    dt: number,
    arenaHalfWidth: number,
    player: FighterActor,
    getTargets: (team: 'p1' | 'p2') => FighterActor[],
    onHit: (payload: VfxHitPayload) => void,
    onCollectLoot: (drop: PixelLootDrop) => void,
    onCrystalBreak?: (crystal: StageCrystal) => void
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

      if (b.timer >= 0.03 && b.timer <= b.duration * 0.85) {
        const targets = getTargets(b.team);
        for (const t of targets) {
          if (t.state === 'death' || t.invulnFrames > 0 || b.hitUids.has(t.uid)) continue;

          if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
            const dist = Math.hypot(t.x - b.x, t.y - 28 - b.y);
            if (dist <= b.length) {
              b.hitUids.add(t.uid);
              const dir = t.x >= b.x ? 1 : -1;
              onHit({
                ownerUid: b.ownerUid,
                target: t,
                damage: b.damage,
                kbX: b.knockbackX * dir,
                kbY: b.knockbackY,
                hitstunFrames: b.hitstunFrames,
                color: b.primaryColor,
                armorBreak: b.armorBreak,
                onHitStatus: b.onHitStatus,
              });
            }
          } else {
            const dx = (t.x - b.x) * b.facing;
            const dy = Math.abs(t.y - 32 - b.y);
            if (dx >= -10 && dx <= b.length && dy <= b.thickness * 0.85 + 26) {
              b.hitUids.add(t.uid);
              onHit({
                ownerUid: b.ownerUid,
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

    // 2. Projectiles (reto, arco parabólico ou teleguiado!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const targets = getTargets(p.team);

      if (p.trajectory === 'arc') {
        p.vy += 460 * dt;
        if (p.y > -12 && p.vy > 0) {
          p.y = -12;
          p.vy = -p.vy * 0.52;
        }
      } else if (p.trajectory === 'homing') {
        const nearest = targets.find((t) => t.state !== 'death' && !p.hitUids.has(t.uid));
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
              onCrystalBreak(c);
              this.crystals.splice(ci, 1);
            }
          }
        }
      }

      let remove = p.life <= 0 || Math.abs(p.x) > arenaHalfWidth + 120;
      for (const t of targets) {
        if (t.state === 'death' || t.invulnFrames > 0 || p.hitUids.has(t.uid)) continue;
        if (
          Math.abs(t.x - p.x) <= p.width * 0.5 + 18 &&
          Math.abs(t.y - 32 - p.y) <= p.height * 0.5 + 32
        ) {
          p.hitUids.add(t.uid);
          const dir = p.vx >= 0 ? 1 : -1;
          onHit({
            ownerUid: p.ownerUid,
            target: t,
            damage: p.damage,
            kbX: p.knockbackX * dir,
            kbY: p.knockbackY,
            hitstunFrames: p.hitstunFrames,
            color: p.primaryColor,
            armorBreak: p.armorBreak,
            onHitStatus: p.onHitStatus,
          });
          if (!p.piercing) {
            remove = true;
            break;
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

    // 6. Hitsparks Direcionais (3 quadros nítidos a 22 FPS)
    for (let i = this.hitsparks.length - 1; i >= 0; i--) {
      const hs = this.hitsparks[i];
      hs.timer += dt;
      hs.frame = Math.floor(hs.timer * 22);
      if (hs.frame >= 3) this.hitsparks.splice(i, 1);
    }

    // 7. Loot Drops
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      d.bobPhase += dt * 6;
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

      if (player.state !== 'death' && Math.hypot(player.x - d.x, player.y - d.y) < 32) {
        onCollectLoot(d);
        this.spawnBurst(
          d.x,
          -14,
          d.kind === 'health_heart' ? '#FF2A5E' : '#FFAE00',
          '#FFFFFF',
          10
        );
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
    accentColor: string
  ): void {
    ctx.imageSmoothingEnabled = false;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);
    for (const pl of platforms) {
      const sx = toScreenX(pl.x - pl.width * 0.5);
      const sy = Math.round(GROUND_Y + pl.y);
      ctx.fillStyle = '#070512';
      ctx.fillRect(sx - 1, sy - 1, pl.width + 2, 10);
      ctx.fillStyle = '#2A1D42';
      ctx.fillRect(sx, sy, pl.width, 8);
      ctx.fillStyle = accentColor;
      ctx.fillRect(sx, sy, pl.width, 2);
      ctx.fillStyle = '#140C24';
      for (let bx = 8; bx < pl.width - 8; bx += 16) {
        ctx.fillRect(sx + bx, sy + 3, 2, 4);
      }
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
        const drawW = Math.round((frame.width / Math.max(1, frame.height)) * drawH);
        ctx.globalAlpha = fade;
        ctx.drawImage(
          frame,
          Math.round(sx - drawW * 0.5),
          Math.round(GROUND_Y - drawH + 8),
          drawW,
          drawH
        );
      } else {
        // Espinhos / névoa tóxica pixel-art orgânica (sem barra horizontal)
        ctx.globalAlpha = 0.82 * fade;
        const count = 7;
        for (let i = 0; i < count; i++) {
          const ox = Math.round(sx - h.radius * 0.78 + (i / (count - 1)) * h.radius * 1.56);
          const bob = Math.round(Math.sin(h.duration * 10 + i * 1.7) * 3);
          const spikeH = 9 + (i % 3) * 4 + bob;
          ctx.fillStyle = '#090512';
          ctx.fillRect(ox - 3, GROUND_Y - spikeH - 1, 6, spikeH + 2);
          ctx.fillStyle = i % 2 === 0 ? h.color : h.secondaryColor;
          ctx.fillRect(ox - 2, GROUND_Y - spikeH, 4, spikeH);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(ox - 1, GROUND_Y - spikeH + 1, 2, 2);
        }
      }
      ctx.restore();
    }

    // 0B. Erupções Telegrafadas & Ativas (Chamas pixeladas escalonadas, sem bloco reto!)
    for (const er of this.eruptions) {
      const sx = toScreenX(er.x);
      if (er.telegraphTimer > 0) {
        const blink = Math.floor(er.telegraphTimer * 14) % 2 === 0;
        ctx.fillStyle = blink ? '#FF3864' : '#FFD166';
        for (let px = -er.radius + 4; px <= er.radius - 4; px += 8) {
          ctx.fillRect(sx + px - 2, GROUND_Y - 2, 4, 3);
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, GROUND_Y - 14, 4, 8);
        ctx.fillRect(sx - 2, GROUND_Y - 4, 4, 2);
      } else {
        const layers = [
          { w: er.radius * 1.5, h: 46, col: '#9B1B00' },
          { w: er.radius * 1.15, h: 78, col: '#FF4500' },
          { w: er.radius * 0.7, h: 102, col: '#FFD166' },
          { w: 8, h: 112, col: '#FFFFFF' },
        ];
        layers.forEach((ly, idx) => {
          const jitter = Math.round(Math.sin(er.activeTimer * 40 + idx) * 2);
          const rw = Math.max(4, Math.round(ly.w));
          ctx.fillStyle = ly.col;
          ctx.fillRect(sx - Math.round(rw * 0.5) + jitter, GROUND_Y - ly.h, rw, ly.h);
        });
      }
    }

    // 0C. Cristais Destrutíveis da Arena (sem barra flutuante; pisca branco no impacto)
    for (const c of this.crystals) {
      const sx = toScreenX(c.x);
      const sy = GROUND_Y;
      const col = c.hitFlash > 0 ? '#FFFFFF' : c.color;
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx - 9, sy - 26, 18, 26);
      ctx.fillStyle = col;
      ctx.fillRect(sx - 7, sy - 22, 14, 22);
      ctx.fillRect(sx - 5, sy - 28, 10, 6);
      ctx.fillRect(sx - 2, sy - 32, 4, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx - 4, sy - 24, 3, 10);
    }

    // 1. Loot Drops
    for (const d of this.lootDrops) {
      if (d.life < 2 && Math.floor(d.life * 10) % 2 === 0) continue;
      const sx = toScreenX(d.x);
      const bob = d.y === 0 ? Math.round(Math.sin(d.bobPhase) * 2) : 0;
      const sy = Math.round(GROUND_Y + d.y - 10 + bob);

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
        ctx.fillStyle = '#FF8C00';
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, sy - 3, 2, 2);
      }
    }

    // 2. Beams & Ondas de Choque Pixel-Art (tapered crescents / stepped shockwaves, ZERO blocos retangulares!)
    for (const b of this.beams) {
      const progress = b.timer / b.duration;
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);

      if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
        const curR = Math.round(b.length * (0.28 + progress * 0.8));
        const fade = Math.max(0, 1 - progress * 0.78);
        ctx.save();
        ctx.globalAlpha = fade;
        // Ondas de choque pixeladas em leque / pilares escalonados (sem barra horizontal dura!)
        const pillars = 7;
        for (let p = 0; p < pillars; p++) {
          const t = p / (pillars - 1) - 0.5;
          const px = Math.round(sx + t * curR * 1.85);
          const arch = 1 - Math.abs(t) * 1.3;
          const ph = Math.max(8, Math.round((b.thickness + 18) * arch * (1 - progress * 0.45)));
          ctx.fillStyle = '#090512';
          ctx.fillRect(px - 4, GROUND_Y - ph - 2, 8, ph + 2);
          ctx.fillStyle = b.primaryColor;
          ctx.fillRect(px - 3, GROUND_Y - ph, 6, ph);
          ctx.fillStyle = b.secondaryColor;
          ctx.fillRect(px - 2, GROUND_Y - Math.round(ph * 0.72), 4, Math.round(ph * 0.55));
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 1, GROUND_Y - ph + 2, 2, 4);
        }
        ctx.restore();
      } else {
        const len = Math.round(b.length * Math.min(1, progress * 5.5));
        const beamFrames = b.beamVfxSrc ? spriteNormalizer.getBeamVfx(b.beamVfxSrc) : null;

        if (beamFrames && beamFrames.length > 0) {
          const frame = beamFrames[Math.floor(b.timer * 18) % beamFrames.length];
          const pulseH = Math.max(12, Math.round(b.thickness * (0.85 + 0.25 * Math.sin(b.timer * 40))));
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(sx, sy);
          ctx.scale(b.facing, 1);
          ctx.drawImage(frame, 0, -Math.round(pulseH * 0.5), len, pulseH);
          ctx.restore();
        } else {
          // Feixe pixelado orgânico com ponta chanfrada + segmentos de energia pulsantes
          const pulse = Math.sin(progress * Math.PI);
          const hOuter = Math.max(4, Math.round(b.thickness * pulse));
          const hMid = Math.max(2, Math.round(hOuter * 0.58));
          const hCore = Math.max(2, Math.round(hOuter * 0.26));
          const stepW = 14;
          for (let dx = 0; dx < len; dx += stepW) {
            const taper = dx > len - 32 ? 0.55 : dx < 18 ? 0.75 : 1;
            const waveY = Math.round(Math.sin(dx * 0.14 - b.timer * 32) * 2);
            const px = b.facing === 1 ? sx + dx : sx - dx - stepW;
            const oh = Math.max(2, Math.round(hOuter * taper));
            const mh = Math.max(2, Math.round(hMid * taper));
            const ch = Math.max(1, Math.round(hCore * taper));
            ctx.fillStyle = b.primaryColor;
            ctx.fillRect(px, sy + waveY - Math.round(oh * 0.5), stepW - 1, oh);
            ctx.fillStyle = b.secondaryColor;
            ctx.fillRect(px, sy + waveY - Math.round(mh * 0.5), stepW - 1, mh);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(px, sy + waveY - Math.round(ch * 0.5), stepW - 1, ch);
          }
        }
      }
    }

    // 3. Projectiles (suporta mini-fichas reais do Google Flow via beamVfxSrc preservando proporção!)
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      const dir = p.vx >= 0 ? 1 : -1;
      const customFrames = p.beamVfxSrc ? spriteNormalizer.getBeamVfx(p.beamVfxSrc) : null;

      if (customFrames && customFrames.length > 0) {
        const elapsed = p.maxLife - p.life;
        const frame = customFrames[Math.floor(elapsed * 16) % customFrames.length];
        const drawH = Math.max(p.height + 12, 54);
        const drawW = Math.max(28, Math.round((frame.width / Math.max(1, frame.height)) * drawH));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(sx, sy);
        ctx.scale(dir, 1);
        ctx.drawImage(frame, -Math.round(drawW * 0.5), -Math.round(drawH * 0.5), drawW, drawH);
        ctx.restore();
      } else if (p.kind === 'crescent_wave') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(dir, 1);
        ctx.fillStyle = '#000000';
        ctx.fillRect(-4, -22, 14, 44);
        ctx.fillStyle = p.primaryColor;
        ctx.fillRect(-2, -20, 10, 40);
        ctx.fillRect(-8, -14, 8, 6);
        ctx.fillRect(-8, 8, 8, 6);
        ctx.fillStyle = p.secondaryColor;
        ctx.fillRect(1, -16, 6, 32);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(4, -12, 3, 24);
        ctx.restore();
      } else {
        const hw = Math.round(p.width * 0.5);
        const hh = Math.round(p.height * 0.5);
        ctx.fillStyle = '#000000';
        ctx.fillRect(sx - hw - 1, sy - hh - 1, p.width + 2, p.height + 2);
        ctx.fillStyle = p.primaryColor;
        ctx.fillRect(sx - hw, sy - hh, p.width, p.height);
        ctx.fillStyle = p.secondaryColor;
        ctx.fillRect(
          sx - Math.round(hw * 0.65),
          sy - Math.round(hh * 0.65),
          Math.round(p.width * 0.65),
          Math.round(p.height * 0.65)
        );
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 3, sy - 2, 6, 4);
      }
    }

    // 4. Hitsparks Direcionais Pixel-Art
    for (const hs of this.hitsparks) {
      const sx = toScreenX(hs.x);
      const sy = Math.round(GROUND_Y + hs.y);
      const scale = hs.heavy ? 1.55 : 1.0;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(hs.facing, 1);

      if (hs.frame === 0) {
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
      } else if (hs.frame === 1) {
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
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const fl of this.floats) {
      const sx = toScreenX(fl.x);
      const sy = Math.round(GROUND_Y + fl.y);
      ctx.fillStyle = '#000000';
      ctx.fillText(fl.text, sx + 1, sy + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, sx, sy);
    }
    ctx.textAlign = 'start';
  }

  /**
   * Renderiza marcas temporárias no piso (scorch queimado / rachaduras de impacto pesado) com fade-out.
   */
  public renderDecals(ctx: CanvasRenderingContext2D, cameraX: number): void {
    if (this.decals.length === 0) return;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const d of this.decals) {
      const sx = toScreenX(d.x);
      if (sx < -64 || sx > LOGICAL_WIDTH + 64) continue;
      const alpha = Math.max(0, Math.min(1, d.life / Math.min(1.4, d.maxLife)));
      const r = d.radius;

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
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
      grad.addColorStop(0, color);
      grad.addColorStop(0.45, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.globalAlpha = Math.min(0.62, intensity);
      ctx.fillStyle = grad;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

      if (floorReflect) {
        const distToFloor = Math.max(0, GROUND_Y - sy);
        const floorFade = Math.max(0.18, 1 - distToFloor / 145);
        const rw = Math.max(14, Math.round(r * 1.15 * floorFade));
        ctx.globalAlpha = Math.min(0.42, intensity * 0.65 * floorFade);
        ctx.fillStyle = color;
        ctx.fillRect(sx - Math.round(rw * 0.5), GROUND_Y + 2, rw, 2);
        ctx.globalAlpha = Math.min(0.24, intensity * 0.36 * floorFade);
        ctx.fillRect(sx - Math.round(rw * 0.72), GROUND_Y + 4, Math.round(rw * 1.44), 3);
      }
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'lighter';

    // 1. Fontes dinâmicas dos lutadores (Lava Knight, Soul Reaper, Parry, Charge, Overdrive)
    for (const l of extraLights) {
      const sx = toScreenX(l.x);
      const sy = Math.round(GROUND_Y + l.y);
      drawLightHalo(sx, sy, l.radius, l.color, l.intensity, l.floorReflect);
    }

    // 2. Projéteis ativos + reflexo colorido no piso
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      drawLightHalo(sx, sy, Math.max(22, p.width), p.primaryColor, 0.38, true);
    }

    // 3. Beams / Explosões de energia
    for (const b of this.beams) {
      const progress = b.timer / Math.max(0.01, b.duration);
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);
      const fade = Math.max(0.15, 1 - progress * 0.65);
      if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
        drawLightHalo(sx, GROUND_Y - 18, Math.round(b.length * 0.72), b.primaryColor, 0.44 * fade, true);
      } else {
        const len = Math.round(b.length * Math.min(1, progress * 5.5));
        const xStart = b.facing === 1 ? sx : sx - len;
        ctx.globalAlpha = 0.24 * fade;
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(xStart, sy - Math.round(b.thickness * 0.75), len, Math.round(b.thickness * 1.5));
        // Reflexo contínuo no piso sob o raio
        ctx.globalAlpha = 0.2 * fade;
        ctx.fillRect(xStart, GROUND_Y + 2, len, 4);
      }
    }

    // 4. Cristais destrutíveis da arena (halo pulsante + brilho no piso)
    if (!lowFx) {
      for (const c of this.crystals) {
        const sx = toScreenX(c.x);
        drawLightHalo(sx, GROUND_Y - 16, 22, c.color, 0.28, true);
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
    }

    ctx.restore();
  }
}
