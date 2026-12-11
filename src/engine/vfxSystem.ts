import type {
  BeamVfx,
  FighterActor,
  FloatingPixelNumber,
  PixelParticle,
  PixelProjectile,
  SpecialMoveSpec,
} from '../types/game';
import { GROUND_Y, LOGICAL_WIDTH } from '../renderer/pixelArenaRenderer';

/**
 * Sistema Desacoplado de Raios (`BeamVFX`), Projéteis e Partículas em Pixel Art no Canvas.
 * Quando um especial atinge o `triggerFrame`, o efeito é instanciado aqui — sem nunca ser
 * cortado pelas bordas da sprite sheet do personagem!
 */
export class PixelVfxSystem {
  public beams: BeamVfx[] = [];
  public projectiles: PixelProjectile[] = [];
  public particles: PixelParticle[] = [];
  public floats: FloatingPixelNumber[] = [];
  private nextId = 1;

  public clear(): void {
    this.beams = [];
    this.projectiles = [];
    this.particles = [];
    this.floats = [];
  }

  public spawnSpecialVfx(
    caster: FighterActor,
    spec: SpecialMoveSpec,
    effectiveDamage: number
  ): void {
    const originX = Math.round(caster.x + caster.facing * 24);
    const chestY = Math.round(caster.y - 34);

    switch (spec.vfxKind) {
      case 'magma_beam':
      case 'plasma_beam': {
        // Feixe longo atravessando toda a arena (desacoplado da ficha do personagem)
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: spec.vfxKind,
          x: originX,
          y: chestY,
          facing: caster.facing,
          length: 440,
          thickness: spec.vfxKind === 'magma_beam' ? 24 : 20,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          timer: 0,
          duration: 0.42,
          hitTickTimer: 0,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, chestY, spec.primaryColor, spec.secondaryColor, 14);
        break;
      }

      case 'obsidian_nova': {
        // Onda radial 360° de erupção vulcânica no solo
        this.beams.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'obsidian_nova',
          x: Math.round(caster.x),
          y: Math.round(caster.y - 16),
          facing: caster.facing,
          length: 130, // raio
          thickness: 52,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          timer: 0,
          duration: 0.36,
          hitTickTimer: 0,
          hitUids: new Set(),
        });
        this.spawnBurst(Math.round(caster.x), Math.round(caster.y - 24), spec.primaryColor, spec.secondaryColor, 24);
        break;
      }

      case 'eruption_wave': {
        // Onda rasteira de magma percorrendo a arena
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

      case 'phase_slash': {
        // Onda cortante de plasma acompanha o Blitz de Fase
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: caster.uid,
          team: caster.team,
          kind: 'phase_wave',
          x: originX,
          y: chestY,
          vx: caster.facing * 310,
          vy: 0,
          width: 30,
          height: 44,
          damage: effectiveDamage,
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          hitstunFrames: spec.hitstunFrames,
          primaryColor: spec.primaryColor,
          secondaryColor: spec.secondaryColor,
          life: 0.32,
          maxLife: 0.32,
          piercing: true,
          hitUids: new Set(),
        });
        this.spawnBurst(originX, chestY, spec.primaryColor, spec.secondaryColor, 14);
        break;
      }

      case 'neon_barrage': {
        // Rajada tripla de projéteis plasma em leque
        [-24, 0, 24].forEach((vy, i) => {
          this.projectiles.push({
            id: this.nextId++,
            ownerUid: caster.uid,
            team: caster.team,
            kind: 'neon_bolt',
            x: originX,
            y: chestY - 6 + i * 8,
            vx: caster.facing * (285 - i * 18),
            vy,
            width: 22,
            height: 8,
            damage: Math.round(effectiveDamage * 0.48),
            knockbackX: spec.knockbackX * 0.75,
            knockbackY: spec.knockbackY * 0.75,
            hitstunFrames: Math.max(8, Math.round(spec.hitstunFrames * 0.7)),
            primaryColor: spec.primaryColor,
            secondaryColor: spec.secondaryColor,
            life: 0.88,
            maxLife: 0.88,
            piercing: false,
            hitUids: new Set(),
          });
        });
        this.spawnBurst(originX, chestY, spec.primaryColor, spec.secondaryColor, 10);
        break;
      }
    }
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
    getTargets: (team: 'p1' | 'p2') => FighterActor[],
    onHit: (
      ownerUid: string,
      target: FighterActor,
      damage: number,
      kbX: number,
      kbY: number,
      hitstunFrames: number,
      color: string
    ) => void
  ): void {
    // Atualiza BeamVFX (feixes longos e novas 360°)
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.timer += dt;
      if (b.timer >= b.duration) {
        this.beams.splice(i, 1);
        continue;
      }

      // Emite faíscas pixeladas ao longo do feixe
      if (Math.random() < 0.75) {
        const px =
          b.kind === 'obsidian_nova'
            ? b.x + (Math.random() - 0.5) * b.length * 1.6
            : b.x + b.facing * (Math.random() * b.length);
        this.particles.push({
          x: px,
          y: b.y + (Math.random() - 0.5) * b.thickness,
          vx: (Math.random() - 0.5) * 40,
          vy: -(20 + Math.random() * 45),
          size: 2,
          color: Math.random() > 0.4 ? b.primaryColor : b.secondaryColor,
          life: 0.22,
          maxLife: 0.22,
          gravity: 120,
        });
      }

      // Hitbox ativa durante o miolo da duração do feixe
      if (b.timer >= 0.03 && b.timer <= b.duration * 0.85) {
        const targets = getTargets(b.team);
        for (const t of targets) {
          if (t.state === 'death' || t.invulnFrames > 0 || b.hitUids.has(t.uid)) continue;

          if (b.kind === 'obsidian_nova') {
            const dist = Math.hypot(t.x - b.x, t.y - 32 - b.y);
            if (dist <= b.length) {
              b.hitUids.add(t.uid);
              const dir = t.x >= b.x ? 1 : -1;
              onHit(b.ownerUid, t, b.damage, b.knockbackX * dir, b.knockbackY, b.hitstunFrames, b.primaryColor);
            }
          } else {
            const dx = (t.x - b.x) * b.facing;
            const dy = Math.abs(t.y - 34 - b.y);
            if (dx >= -10 && dx <= b.length && dy <= b.thickness * 0.9 + 26) {
              b.hitUids.add(t.uid);
              onHit(b.ownerUid, t, b.damage, b.knockbackX * b.facing, b.knockbackY, b.hitstunFrames, b.primaryColor);
            }
          }
        }
      }
    }

    // Atualiza Projéteis
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < 0.65) {
        this.particles.push({
          x: p.x,
          y: p.y + (Math.random() - 0.5) * p.height * 0.5,
          vx: -p.vx * 0.15,
          vy: (Math.random() - 0.5) * 28,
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
        const dx = Math.abs(t.x - p.x);
        const dy = Math.abs(t.y - 34 - p.y);
        if (dx <= p.width * 0.5 + 18 && dy <= p.height * 0.5 + 32) {
          p.hitUids.add(t.uid);
          const dir = p.vx >= 0 ? 1 : -1;
          onHit(p.ownerUid, t, p.damage, p.knockbackX * dir, p.knockbackY, p.hitstunFrames, p.primaryColor);
          if (!p.piercing) {
            remove = true;
            break;
          }
        }
      }

      if (remove) {
        this.projectiles.splice(i, 1);
      }
    }

    // Atualiza Partículas pixeladas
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

    // Atualiza Números de Dano flutuantes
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

    // 1. Renderiza BeamVFX em Pixel Art 32-bit
    for (const b of this.beams) {
      const progress = b.timer / b.duration;
      const sx = toScreenX(b.x);
      const sy = Math.round(GROUND_Y + b.y);

      if (b.kind === 'obsidian_nova') {
        const curR = Math.round(b.length * (0.25 + progress * 0.85));
        const ringH = Math.max(8, Math.round(b.thickness * (1 - progress * 0.65)));
        // Coluna central de magma + anéis pixelados
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(sx - curR, sy - Math.round(ringH * 0.5), curR * 2, ringH);
        ctx.fillStyle = b.secondaryColor;
        ctx.fillRect(sx - Math.round(curR * 0.72), sy - Math.round(ringH * 0.3), Math.round(curR * 1.44), Math.max(4, Math.round(ringH * 0.6)));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - Math.round(curR * 0.35), sy - 3, Math.round(curR * 0.7), 6);
        // Pilares verticais pixel-art nas extremidades
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(sx - curR, GROUND_Y - ringH - 12, 6, ringH + 12);
        ctx.fillRect(sx + curR - 6, GROUND_Y - ringH - 12, 6, ringH + 12);
      } else {
        // Feixe horizontal longo (magma_beam / plasma_beam) sem cortes!
        const pulse = Math.sin(progress * Math.PI);
        const hOuter = Math.max(4, Math.round(b.thickness * pulse));
        const hMid = Math.max(2, Math.round(hOuter * 0.62));
        const hCore = Math.max(2, Math.round(hOuter * 0.28));
        const len = Math.round(b.length * Math.min(1, progress * 5));
        const bx = b.facing === 1 ? sx : sx - len;

        // Borda escura arcade 1px para contraste nítido
        ctx.fillStyle = '#000000';
        ctx.fillRect(bx, sy - Math.round(hOuter * 0.5) - 1, len, hOuter + 2);
        // Camada externa
        ctx.fillStyle = b.primaryColor;
        ctx.fillRect(bx, sy - Math.round(hOuter * 0.5), len, hOuter);
        // Camada intermediária
        ctx.fillStyle = b.secondaryColor;
        ctx.fillRect(bx, sy - Math.round(hMid * 0.5), len, hMid);
        // Núcleo branco incandescente
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, sy - Math.round(hCore * 0.5), len, hCore);

        // Boca de disparo pixelada na origem
        const muzzleR = Math.round(hOuter * 0.7);
        ctx.fillStyle = b.secondaryColor;
        ctx.fillRect(sx - Math.round(muzzleR * 0.5), sy - Math.round(muzzleR * 0.5), muzzleR, muzzleR);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }
    }

    // 2. Renderiza Projéteis em Pixel Art
    for (const p of this.projectiles) {
      const sx = toScreenX(p.x);
      const sy = Math.round(GROUND_Y + p.y);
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

    // 3. Renderiza Partículas inteiras
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(toScreenX(pt.x), Math.round(GROUND_Y + pt.y), pt.size, pt.size);
    }

    // 4. Renderiza Números de Dano bitmap pixelados com sombra dura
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
