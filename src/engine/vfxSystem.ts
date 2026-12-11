import type {
  BeamVfx,
  FighterActor,
  FloatingPixelNumber,
  PixelLootDrop,
  PixelParticle,
  PixelProjectile,
  SpecialMoveSpec,
} from '../types/game';
import { GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from './spriteNormalizer';

/**
 * Sistema Desacoplado de Raios (`BeamVFX` com mini-ficha 3-linhas real!), Projéteis,
 * Partículas e Drops de Recompensa (`PixelLootDrop`) em Pixel Art 640x360.
 */
export class PixelVfxSystem {
  public beams: BeamVfx[] = [];
  public projectiles: PixelProjectile[] = [];
  public particles: PixelParticle[] = [];
  public floats: FloatingPixelNumber[] = [];
  public lootDrops: PixelLootDrop[] = [];
  private nextId = 1;

  public clear(): void {
    this.beams = [];
    this.projectiles = [];
    this.particles = [];
    this.floats = [];
    this.lootDrops = [];
  }

  public spawnSpecialVfx(
    caster: FighterActor,
    spec: SpecialMoveSpec,
    effectiveDamage: number
  ): void {
    const originX = Math.round(caster.x + caster.facing * 22);
    const chestY = Math.round(caster.y - 30);

    switch (spec.vfxKind) {
      case 'magma_beam':
      case 'plasma_beam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: spec.vfxKind,
          x: originX,
          y: chestY,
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
        this.spawnBurst(originX, chestY, spec.primaryColor, spec.secondaryColor, 16);
        break;
      }

      case 'obsidian_nova':
      case 'abyssal_slam': {
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: spec.vfxKind,
          x: Math.round(caster.x + (spec.vfxKind === 'abyssal_slam' ? caster.facing * 28 : 0)),
          y: Math.round(caster.y - 12),
          facing: caster.facing,
          length: spec.vfxKind === 'abyssal_slam' ? 110 : 132,
          thickness: spec.vfxKind === 'abyssal_slam' ? 40 : 52,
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
        this.spawnBurst(Math.round(caster.x), Math.round(caster.y - 20), spec.primaryColor, spec.secondaryColor, 22);
        break;
      }

      case 'eruption_wave': {
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'eruption_wave',
          x: originX,
          y: -18,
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
          life: 0.95,
          maxLife: 0.95,
          piercing: true,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, -12, spec.primaryColor, spec.secondaryColor, 12);
        break;
      }

      case 'crescent_wave': {
        // Meia-lua cortante de plasma rosa (combina com crab_special1.jpg!)
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'crescent_wave',
          x: originX,
          y: chestY,
          vx: caster.facing * 290,
          vy: 0,
          width: 24,
          height: 44,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          life: 0.78,
          maxLife: 0.78,
          piercing: true,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, chestY, spec.primaryColor, spec.secondaryColor, 14);
        break;
      }
    }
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
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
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
      vy: -42,
      text,
      color,
      life: 0.65,
      maxLife: 0.65,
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

    // 3. Loot Drops (Core Loop Reward: Heart Crystal & Energy Orb)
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

      // Coleta automática ao se aproximar (P1)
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

    // 4. Particles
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

    // 5. Floating Damage Numbers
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

    // 1. Loot Drops pixel-art (Heart Ruby & Golden Energy Orb)
    for (const d of this.lootDrops) {
      if (d.life < 2 && Math.floor(d.life * 10) % 2 === 0) continue;
      const sx = toScreenX(d.x);
      const bob = d.y === 0 ? Math.round(Math.sin(d.bobPhase) * 2) : 0;
      const sy = Math.round(GROUND_Y + d.y - 10 + bob);

      if (d.kind === 'health_heart') {
        // Coração pixel-art rubi (combinando com a HUD!)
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
        // Orbe Solar Dourado de Energia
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

    // 2. BeamVFX (incluindo o sprite real animado de 3 linhas `crab_beam_vfx.jpg`!)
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
        // Pilares de choque laterais
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(sx - curR, GROUND_Y - ringH - 10, 6, ringH + 10);
        ctx.fillRect(sx + curR - 6, GROUND_Y - ringH - 10, 6, ringH + 10);
      } else {
        const len = Math.round(b.length * Math.min(1, progress * 5.5));
        const beamFrames = b.beamVfxSrc ? spriteNormalizer.getBeamVfx(b.beamVfxSrc) : null;

        if (beamFrames && beamFrames.length > 0) {
          // Renderiza o raio real `crab_beam_vfx.jpg` (3 frames animados a 18 FPS!)
          const frame = beamFrames[Math.floor(b.timer * 18) % beamFrames.length];
          const pulseH = Math.max(12, Math.round(b.thickness * (0.85 + 0.25 * Math.sin(b.timer * 40))));
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(sx, sy);
          ctx.scale(b.facing, 1);
          // Repete/estica suavemente o sprite do feixe sem jamais cortar na borda da ficha do personagem!
          ctx.drawImage(frame, 0, -Math.round(pulseH * 0.5), len, pulseH);
          // Flash branco na boca do personagem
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

    // 3. Projectiles
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
      const dir = p.vx >= 0 ? 1 : -1;

      if (p.kind === 'crescent_wave') {
        // Meia-lua cortante pixel-art fiel ao `crab_special1.jpg`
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
        ctx.fillRect(sx - Math.round(hw * 0.65), sy - Math.round(hh * 0.65), Math.round(p.width * 0.65), Math.round(p.height * 0.65));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 3, sy - 2, 6, 4);
      }
    }

    // 4. Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(toScreenX(pt.x), Math.round(GROUND_Y + pt.y), pt.size, pt.size);
    }

    // 5. Floating Damage / Loot Numbers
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
