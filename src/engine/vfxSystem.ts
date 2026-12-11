import type {
  BeamVfx,
  FighterActor,
  FloatingPixelNumber,
  PixelHitspark,
  PixelLootDrop,
  PixelParticle,
  PixelProjectile,
  SpecialMoveSpec,
} from '../types/game';
import { GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from './spriteNormalizer';

/**
 * Sistema Desacoplado de Raios (`BeamVFX` com mini-ficha 3-linhas real!), Projéteis,
 * Hitsparks Direcionais Pixel-Art (3 quadros nítidos), Partículas e Drops de Loot.
 */
export class PixelVfxSystem {
  public beams: BeamVfx[] = [];
  public projectiles: PixelProjectile[] = [];
  public particles: PixelParticle[] = [];
  public hitsparks: PixelHitspark[] = [];
  public floats: FloatingPixelNumber[] = [];
  public lootDrops: PixelLootDrop[] = [];
  private nextId = 1;

  public clear(): void {
    this.beams = [];
    this.projectiles = [];
    this.particles = [];
    this.hitsparks = [];
    this.floats = [];
    this.lootDrops = [];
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

  public spawnSpecialVfx(
    caster: FighterActor,
    spec: SpecialMoveSpec,
    effectiveDamage: number
  ): void {
    const offX = spec.muzzleOffsetX ?? 22;
    const offY = spec.muzzleOffsetY ?? -30;
    const originX = Math.round(caster.x + caster.facing * offX);
    const originY = Math.round(caster.y + offY);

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
          length: 440,
          thickness: spec.vfxKind === 'plasma_beam' ? 32 : 24,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          beamVfxSrc: spec.beamVfxSrc,
          timer: 0,
          duration: 0.46,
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
          timer: 0,
          duration: 0.34,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, originY - 8, spec.primaryColor, spec.secondaryColor, 24);
        break;
      }

      case 'eruption_wave': {
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'eruption_wave',
          x: originX,
          y: originY,
          vx: caster.facing * 265,
          vy: 0,
          width: 34,
          height: 36,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          beamVfxSrc: spec.beamVfxSrc,
          life: 0.95,
          maxLife: 0.95,
          piercing: true,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, originY, spec.primaryColor, spec.secondaryColor, 12);
        break;
      }

      case 'crescent_wave': {
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'crescent_wave',
          x: originX,
          y: originY,
          vx: caster.facing * 295,
          vy: 0,
          width: 24,
          height: 44,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          beamVfxSrc: spec.beamVfxSrc,
          life: 0.78,
          maxLife: 0.78,
          piercing: true,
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
      this.particles.push({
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
    onHit: (
      ownerUid: string,
      target: FighterActor,
      damage: number,
      kbX: number,
      kbY: number,
      hitstunFrames: number,
      color: string
    ) => void,
    onCollectLoot: (drop: PixelLootDrop) => void
  ): void {
    // 1. Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.timer += dt;
      if (b.timer >= b.duration) {
        this.beams.splice(i, 1);
        continue;
      }

      if (Math.random() < 0.78) {
        const px =
          b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam'
            ? b.x + (Math.random() - 0.5) * b.length * 1.6
            : b.x + b.facing * (Math.random() * b.length);
        this.particles.push({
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
              onHit(b.ownerUid, t, b.damage, b.knockbackX * dir, b.knockbackY, b.hitstunFrames, b.primaryColor);
            }
          } else {
            const dx = (t.x - b.x) * b.facing;
            const dy = Math.abs(t.y - 32 - b.y);
            if (dx >= -10 && dx <= b.length && dy <= b.thickness * 0.85 + 26) {
              b.hitUids.add(t.uid);
              onHit(b.ownerUid, t, b.damage, b.knockbackX * b.facing, b.knockbackY, b.hitstunFrames, b.primaryColor);
            }
          }
        }
      }
    }

    // 2. Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < 0.7) {
        this.particles.push({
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

      let remove = p.life <= 0 || Math.abs(p.x) > arenaHalfWidth + 120;
      const targets = getTargets(p.team);
      for (const t of targets) {
        if (t.state === 'death' || t.invulnFrames > 0 || p.hitUids.has(t.uid)) continue;
        if (Math.abs(t.x - p.x) <= p.width * 0.5 + 18 && Math.abs(t.y - 32 - p.y) <= p.height * 0.5 + 32) {
          p.hitUids.add(t.uid);
          const dir = p.vx >= 0 ? 1 : -1;
          onHit(p.ownerUid, t, p.damage, p.knockbackX * dir, p.knockbackY, p.hitstunFrames, p.primaryColor);
          if (!p.piercing) {
            remove = true;
            break;
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }

    // 3. Hitsparks Direcionais (3 quadros nítidos a 22 FPS = ~135ms)
    for (let i = this.hitsparks.length - 1; i >= 0; i--) {
      const hs = this.hitsparks[i];
      hs.timer += dt;
      hs.frame = Math.floor(hs.timer * 22);
      if (hs.frame >= 3) this.hitsparks.splice(i, 1);
    }

    // 4. Loot Drops
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      d.bobPhase += dt * 5;
      d.x += d.vx * dt;
      if (d.y < 0 || d.vy < 0) {
        d.vy += 580 * dt;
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

    // 5. Particles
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

    // 6. Floating Damage Numbers
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.life -= dt;
      fl.y += fl.vy * dt;
      fl.vy *= 0.92;
      if (fl.life <= 0) this.floats.splice(i, 1);
    }
  }

  public render(ctx: CanvasRenderingContext2D, cameraX: number): void {
    ctx.imageSmoothingEnabled = false;
    const toScreenX = (wx: number) => Math.round(wx - cameraX + LOGICAL_WIDTH * 0.5);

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

    // 2. Beams
    for (const b of this.beams) {
      const progress = b.timer / b.duration;
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);

      if (b.kind === 'obsidian_nova' || b.kind === 'abyssal_slam') {
        const curR = Math.round(b.length * (0.28 + progress * 0.8));
        const ringH = Math.max(8, Math.round(b.thickness * (1 - progress * 0.65)));
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(sx - curR, sy - Math.round(ringH * 0.5), curR * 2, ringH);
        ctx.fillStyle = b.secondaryColor;
        ctx.fillRect(
          sx - Math.round(curR * 0.72),
          sy - Math.round(ringH * 0.3),
          Math.round(curR * 1.44),
          Math.max(4, Math.round(ringH * 0.6))
        );
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - Math.round(curR * 0.35), sy - 2, Math.round(curR * 0.7), 4);
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(sx - curR, GROUND_Y - ringH - 10, 6, ringH + 10);
        ctx.fillRect(sx + curR - 6, GROUND_Y - ringH - 10, 6, ringH + 10);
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
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-4, -5, 10, 10);
          ctx.restore();
        } else {
          const pulse = Math.sin(progress * Math.PI);
          const hOuter = Math.max(4, Math.round(b.thickness * pulse));
          const hMid = Math.max(2, Math.round(hOuter * 0.62));
          const hCore = Math.max(2, Math.round(hOuter * 0.28));
          const bx = b.facing === 1 ? sx : sx - len;
          ctx.fillStyle = '#000000';
          ctx.fillRect(bx, sy - Math.round(hOuter * 0.5) - 1, len, hOuter + 2);
          ctx.fillStyle = b.primaryColor;
          ctx.fillRect(bx, sy - Math.round(hOuter * 0.5), len, hOuter);
          ctx.fillStyle = b.secondaryColor;
          ctx.fillRect(bx, sy - Math.round(hMid * 0.5), len, hMid);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx, sy - Math.round(hCore * 0.5), len, hCore);
        }
      }
    }

    // 3. Projectiles (suporta mini-fichas reais do Google Flow via beamVfxSrc!)
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      const dir = p.vx >= 0 ? 1 : -1;
      const customFrames = p.beamVfxSrc ? spriteNormalizer.getBeamVfx(p.beamVfxSrc) : null;

      if (customFrames && customFrames.length > 0) {
        const elapsed = p.maxLife - p.life;
        const frame = customFrames[Math.floor(elapsed * 16) % customFrames.length];
        const drawW = Math.max(p.width + 14, 40);
        const drawH = Math.max(p.height + 10, 40);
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

    // 4. Hitsparks Direcionais Pixel-Art (Cruz & Estrela de Estalo no Ponto do Impacto!)
    for (const hs of this.hitsparks) {
      const sx = toScreenX(hs.x);
      const sy = Math.round(GROUND_Y + hs.y);
      const scale = hs.heavy ? 1.55 : 1.0;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(hs.facing, 1);

      if (hs.frame === 0) {
        // Quadro 0: Estalo branco puro + risco diagonal direcional (máximo contraste!)
        const arm = Math.round(14 * scale);
        ctx.fillStyle = '#000000';
        ctx.fillRect(-arm - 1, -3, arm * 2 + 2, 6);
        ctx.fillRect(-3, -arm - 1, 6, arm * 2 + 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-arm, -2, arm * 2, 4);
        ctx.fillRect(-2, -arm, 4, arm * 2);
        // Risco de corte diagonal na direção do golpe
        ctx.fillStyle = hs.secondaryColor;
        for (let d = -arm; d <= arm; d += 3) {
          ctx.fillRect(d, Math.round(-d * 0.7), 3, 3);
        }
      } else if (hs.frame === 1) {
        // Quadro 1: Estrela expandida na cor assinatura + anel quadrado oco
        const r = Math.round(16 * scale);
        ctx.fillStyle = hs.color;
        ctx.fillRect(-r, -2, r * 2, 4);
        ctx.fillRect(-2, -r, 4, r * 2);
        // Anel de choque oco
        const ring = Math.round(9 * scale);
        ctx.fillStyle = hs.secondaryColor;
        ctx.fillRect(-ring, -ring, ring * 2, 2);
        ctx.fillRect(-ring, ring - 2, ring * 2, 2);
        ctx.fillRect(-ring, -ring, 2, ring * 2);
        ctx.fillRect(ring - 2, -ring, 2, ring * 2);
      } else {
        // Quadro 2: Estilhaços externos dissipando
        const d = Math.round(15 * scale);
        ctx.fillStyle = hs.color;
        ctx.fillRect(-d, -d + 2, 3, 3);
        ctx.fillRect(d - 3, -d, 3, 3);
        ctx.fillRect(-d + 2, d - 3, 3, 3);
        ctx.fillRect(d - 2, d - 2, 3, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(d + 2, -2, 4, 2);
      }
      ctx.restore();
    }

    // 5. Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(toScreenX(pt.x), Math.round(GROUND_Y + pt.y), pt.size, pt.size);
    }

    // 6. Floating Numbers
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    for (const fl of this.floats) {
      const sx = toScreenX(fl.x);
      const sy = Math.round(GROUND_Y + fl.y);
      ctx.fillStyle = '#000000';
      ctx.fillText(fl.text, sx + 1, sy + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, sx, sy);
    }
  }
}
