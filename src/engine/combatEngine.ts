import type {
  AfterimageFrame,
  CombatHudSnapshot,
  FighterEntity,
  FighterId,
  FloatingDamage,
  GameMode,
  InputState,
  MatchResult,
  Particle,
  Projectile,
} from '../types/game';
import {
  FIGHTERS,
  SURVIVAL_CONFIG,
  VERSUS_BALANCE,
  getBalancedPhysics,
} from '../balance/fighters';
import { AlienMedievalRenderer, type ShadowCaster } from '../renderer/alienMedievalRenderer';
import { drawAfterimage, drawFighterSprite, computeFighterTransform } from './fighterRenderer';
import { soundEngine } from '../audio/soundEngine';

const ARENA_HALF_WIDTH = 760;
const GRAVITY = 1760;
const FIXED_DT = 1 / 60;

export interface CombatEngineConfig {
  mode: GameMode;
  playerFighter: FighterId;
  opponentFighter: FighterId;
  onHudUpdate: (snapshot: CombatHudSnapshot) => void;
}

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: CombatEngineConfig;
  private renderer = new AlienMedievalRenderer();

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private hudEmitTimer = 0;
  private paused = false;

  private player: FighterEntity;
  private enemies: FighterEntity[] = [];
  private afterimages: AfterimageFrame[] = [];
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private floatingDamages: FloatingDamage[] = [];
  private nextDamageId = 1;

  private cameraX = 0;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private hitstopTimer = 0;

  private matchTime = 0;
  private comboCounter = 0;
  private comboDecayTimer = 0;

  // Survival wave state
  private wave = 1;
  private kills = 0;
  private enemiesToSpawnInWave = 0;
  private spawnTimer = 0;
  private waveBannerTimer = 2.4;

  private result: MatchResult | null = null;
  private input: InputState = {
    moveX: 0,
    jumpPressed: false,
    dashPressed: false,
    basicPressed: false,
    skill1Pressed: false,
    skill2Pressed: false,
    skill3Pressed: false,
  };

  constructor(canvas: HTMLCanvasElement, config: CombatEngineConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D Canvas context');
    }
    this.ctx = ctx;
    this.config = config;

    this.player = this.createFighter({
      uid: 'player',
      fighterId: config.playerFighter,
      team: 'player',
      x: config.mode === 'versus' ? -230 : 0,
      facing: 1,
    });

    if (config.mode === 'versus') {
      const cpu = this.createFighter({
        uid: 'cpu_rival',
        fighterId: config.opponentFighter,
        team: 'enemy',
        x: 230,
        facing: -1,
      });
      this.enemies.push(cpu);
    } else {
      this.startSurvivalWave(1);
    }

    this.emitHud();
  }

  private createFighter(params: {
    uid: string;
    fighterId: FighterId;
    team: 'player' | 'enemy';
    x: number;
    facing: 1 | -1;
    hpOverride?: number;
    scaleMultiplier?: number;
    isBoss?: boolean;
  }): FighterEntity {
    const physics = getBalancedPhysics(params.fighterId, this.config.mode);
    const maxHp = params.hpOverride ?? physics.baseHp;
    return {
      uid: params.uid,
      fighterId: params.fighterId,
      team: params.team,
      isBoss: params.isBoss,
      scaleMultiplier: params.scaleMultiplier ?? 1,
      x: params.x,
      y: 0,
      vx: 0,
      vy: 0,
      facing: params.facing,
      hp: maxHp,
      maxHp,
      energy: params.team === 'player' ? 40 : 25,
      maxEnergy: 100,
      action: 'idle',
      actionTimer: 0,
      actionDuration: 0,
      actionHitApplied: false,
      comboStep: 0,
      comboResetTimer: 0,
      basicCooldown: 0,
      dashCooldown: 0,
      skillCooldowns: [0, 0, 0],
      invulnTimer: 0,
      hitFlashTimer: 0,
      stunTimer: 0,
      breathPhase: Math.random() * Math.PI * 2,
      afterimageTimer: 0,
      aiThinkTimer: 0.25 + Math.random() * 0.3,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiAggression: 0.65 + Math.random() * 0.35,
    };
  }

  private startSurvivalWave(waveNum: number): void {
    this.wave = waveNum;
    this.enemiesToSpawnInWave =
      SURVIVAL_CONFIG.baseWaveEnemyCount +
      (waveNum - 1) * SURVIVAL_CONFIG.enemiesPerWaveGrowth;
    this.spawnTimer = 0.65;
    this.waveBannerTimer = 2.6;

    if (waveNum > 1) {
      soundEngine.playWaveClear();
      // Heal player slightly between waves
      const heal = Math.round(this.player.maxHp * SURVIVAL_CONFIG.healOnWaveClearRatio);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      this.spawnFloatingText(this.player.x, -160, `+${heal} HP`, '#00EBD2', false);
    }
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;

      if (!this.paused) {
        // Fixed 60 FPS timestep accumulator with clamped deltaTime
        this.accumulator += rawDt;
        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < 4) {
          this.step(FIXED_DT);
          this.accumulator -= FIXED_DT;
          steps++;
        }
      }

      this.render(this.paused ? 0 : rawDt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setMoveX(moveX: number): void {
    this.input.moveX = Math.max(-1, Math.min(1, moveX));
  }

  public triggerAction(
    action: 'jump' | 'dash' | 'basic' | 'skill1' | 'skill2' | 'skill3'
  ): void {
    if (action === 'jump') this.input.jumpPressed = true;
    if (action === 'dash') this.input.dashPressed = true;
    if (action === 'basic') this.input.basicPressed = true;
    if (action === 'skill1') this.input.skill1Pressed = true;
    if (action === 'skill2') this.input.skill2Pressed = true;
    if (action === 'skill3') this.input.skill3Pressed = true;
  }

  private step(dt: number): void {
    if (this.result) {
      this.updateVisualFx(dt * 0.35);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateVisualFx(dt * 0.25);
      return;
    }

    this.matchTime += dt;
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    }
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) this.comboCounter = 0;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Handle Player Input
    this.applyPlayerInput();
    this.clearOneShotInputs();

    // Update Player
    this.updateFighter(this.player, dt);

    // Mode-specific orchestration
    if (this.config.mode === 'survival') {
      this.updateSurvivalWaves(dt);
    }

    // Update Enemies + Reactive AI
    for (const enemy of this.enemies) {
      if (enemy.action !== 'ko') {
        if (this.config.mode === 'versus') {
          this.updateVersusAI(enemy, dt);
        } else {
          this.updateSurvivalEnemyAI(enemy, dt);
        }
      }
      this.updateFighter(enemy, dt);
    }

    // Remove dead survival enemies after KO dissolve
    if (this.config.mode === 'survival') {
      this.enemies = this.enemies.filter((e) => !(e.action === 'ko' && e.actionTimer <= 0));
    }

    // Update projectiles & particles
    this.updateProjectiles(dt);
    this.updateVisualFx(dt);

    // Smooth camera tracking
    let targetCamX = this.player.x;
    if (this.config.mode === 'versus' && this.enemies[0]) {
      targetCamX = (this.player.x + this.enemies[0].x) * 0.5;
    }
    targetCamX = Math.max(-340, Math.min(340, targetCamX));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);

    // Check match victory / defeat conditions
    this.checkMatchOutcome();

    // Throttle HUD state push to React (~20Hz) for crisp performance
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private clearOneShotInputs(): void {
    this.input.jumpPressed = false;
    this.input.dashPressed = false;
    this.input.basicPressed = false;
    this.input.skill1Pressed = false;
    this.input.skill2Pressed = false;
    this.input.skill3Pressed = false;
  }

  private applyPlayerInput(): void {
    const p = this.player;
    if (p.action === 'ko' || p.stunTimer > 0) return;

    const busy =
      p.action === 'basic' ||
      p.action === 'skill1' ||
      p.action === 'skill2' ||
      p.action === 'skill3' ||
      p.action === 'dash';

    // Skills can cancel basic attacks for snappy combo feel
    if (this.input.skill3Pressed && p.action !== 'skill3') {
      if (this.tryCastSkill(p, 2)) return;
    }
    if (this.input.skill2Pressed && p.action !== 'skill2') {
      if (this.tryCastSkill(p, 1)) return;
    }
    if (this.input.skill1Pressed && p.action !== 'skill1') {
      if (this.tryCastSkill(p, 0)) return;
    }

    if (this.input.dashPressed && p.dashCooldown <= 0 && p.action !== 'dash') {
      this.startDash(p, this.input.moveX !== 0 ? (Math.sign(this.input.moveX) as 1 | -1) : p.facing);
      return;
    }

    if (this.input.basicPressed && !busy && p.basicCooldown <= 0) {
      this.startBasicAttack(p);
      return;
    }

    if (!busy) {
      const physics = getBalancedPhysics(p.fighterId, this.config.mode);
      if (Math.abs(this.input.moveX) > 0.14) {
        p.vx = this.input.moveX * physics.moveSpeed;
        p.facing = this.input.moveX > 0 ? 1 : -1;
        if (p.y === 0) p.action = 'run';
      } else {
        p.vx *= 0.72;
        if (Math.abs(p.vx) < 12) p.vx = 0;
        if (p.y === 0) p.action = 'idle';
      }

      if (this.input.jumpPressed && p.y === 0) {
        p.vy = physics.jumpVelocity;
        p.action = 'jump';
        this.spawnDustBurst(p.x, 0, '#9FB2C9', 7);
        soundEngine.playDash();
      }
    }
  }

  private startDash(entity: FighterEntity, dir: 1 | -1): void {
    const physics = getBalancedPhysics(entity.fighterId, this.config.mode);
    const def = FIGHTERS[entity.fighterId];
    entity.facing = dir;
    entity.action = 'dash';
    entity.actionDuration = physics.dashDuration;
    entity.actionTimer = physics.dashDuration;
    entity.dashCooldown = physics.dashCooldown;
    entity.invulnTimer = physics.dashDuration + 0.06;
    entity.vx = dir * physics.dashSpeed;
    this.captureAfterimage(entity);
    this.spawnDustBurst(entity.x, entity.y, def.primaryColor, 10);
    soundEngine.playDash();
  }

  private startBasicAttack(entity: FighterEntity): void {
    const physics = getBalancedPhysics(entity.fighterId, this.config.mode);
    entity.action = 'basic';
    entity.actionDuration = physics.basicDuration;
    entity.actionTimer = physics.basicDuration;
    entity.actionHitApplied = false;
    entity.basicCooldown = physics.basicCooldown;
    entity.comboStep = entity.comboResetTimer > 0 ? (entity.comboStep + 1) % 3 : 0;
    entity.comboResetTimer = physics.comboWindow;
    entity.vx = entity.facing * (entity.fighterId === 'neon_crab' ? 165 : 105);

    soundEngine.playSwing(entity.fighterId === 'lava_knight');
  }

  private tryCastSkill(entity: FighterEntity, skillIdx: 0 | 1 | 2): boolean {
    const def = FIGHTERS[entity.fighterId];
    const skill = def.skills[skillIdx];
    if (entity.skillCooldowns[skillIdx] > 0) return false;
    if (entity.energy < skill.energyCost) return false;

    const cdMult =
      this.config.mode === 'versus'
        ? VERSUS_BALANCE.modifiers[entity.fighterId].cooldownMultiplier
        : 1;

    entity.energy = Math.max(0, entity.energy - skill.energyCost);
    entity.skillCooldowns[skillIdx] = skill.cooldown * cdMult;
    entity.action = skill.id;
    entity.actionDuration = skill.duration;
    entity.actionTimer = skill.duration;
    entity.actionHitApplied = false;

    // Special mobility traits
    if (entity.fighterId === 'neon_crab' && skillIdx === 1) {
      // Phase Blitz dash-through with invulnerability
      entity.vx = entity.facing * 980;
      entity.invulnTimer = skill.duration + 0.05;
    } else if (entity.fighterId === 'neon_crab' && skillIdx === 0) {
      entity.vx = entity.facing * 320;
    } else if (entity.fighterId === 'lava_knight' && skillIdx === 0) {
      entity.vx = entity.facing * 240;
    } else {
      entity.vx *= 0.25;
    }

    soundEngine.playSpecial(
      entity.fighterId === 'lava_knight' ? 'lava' : 'neon',
      (skillIdx + 1) as 1 | 2 | 3
    );

    return true;
  }

  private updateFighter(entity: FighterEntity, dt: number): void {
    const def = FIGHTERS[entity.fighterId];

    // Passive timers
    entity.breathPhase += dt;
    entity.basicCooldown = Math.max(0, entity.basicCooldown - dt);
    entity.dashCooldown = Math.max(0, entity.dashCooldown - dt);
    entity.invulnTimer = Math.max(0, entity.invulnTimer - dt);
    entity.hitFlashTimer = Math.max(0, entity.hitFlashTimer - dt);
    entity.comboResetTimer = Math.max(0, entity.comboResetTimer - dt);
    for (let i = 0; i < 3; i++) {
      entity.skillCooldowns[i] = Math.max(0, entity.skillCooldowns[i] - dt);
    }

    // Passive energy recharge
    if (entity.action !== 'ko') {
      entity.energy = Math.min(
        entity.maxEnergy,
        entity.energy + VERSUS_BALANCE.passiveEnergyPerSec * dt
      );
    }

    // Stun recovery
    if (entity.stunTimer > 0) {
      entity.stunTimer = Math.max(0, entity.stunTimer - dt);
      entity.vx *= 0.86;
      if (entity.stunTimer === 0 && entity.action === 'hurt') {
        entity.action = 'idle';
      }
    }

    // Action execution & midpoint hit triggers
    if (entity.actionTimer > 0) {
      entity.actionTimer = Math.max(0, entity.actionTimer - dt);

      const elapsed = entity.actionDuration - entity.actionTimer;
      const triggerPoint = entity.actionDuration * 0.38;
      if (
        !entity.actionHitApplied &&
        elapsed >= triggerPoint &&
        (entity.action === 'basic' ||
          entity.action === 'skill1' ||
          entity.action === 'skill2' ||
          entity.action === 'skill3')
      ) {
        entity.actionHitApplied = true;
        this.executeAttackEffect(entity, entity.action);
      }

      // Brake during attack follow-through
      if (entity.action !== 'dash' && !(entity.fighterId === 'neon_crab' && entity.action === 'skill2')) {
        entity.vx *= 0.87;
      }

      if (entity.actionTimer === 0 && entity.action !== 'ko') {
        entity.action = entity.y < 0 ? 'jump' : 'idle';
      }
    }

    // Gravity & horizontal movement
    entity.x += entity.vx * dt;
    if (entity.y < 0 || entity.vy < 0) {
      entity.vy += GRAVITY * dt;
      entity.y += entity.vy * dt;
      if (entity.y >= 0) {
        entity.y = 0;
        entity.vy = 0;
        if (entity.action === 'jump') entity.action = 'idle';
        this.spawnDustBurst(entity.x, 0, '#7C8EA6', 5);
      }
    }

    // Clamp inside arena walls
    entity.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, entity.x));

    // Running / Dashing shadow afterimage emitter
    const movingFast =
      entity.action === 'run' ||
      entity.action === 'dash' ||
      (entity.fighterId === 'neon_crab' && entity.action === 'skill2');
    if (movingFast && Math.abs(entity.vx) > 150) {
      entity.afterimageTimer -= dt;
      const interval = entity.action === 'dash' || entity.action === 'skill2' ? 0.028 : 0.068;
      if (entity.afterimageTimer <= 0) {
        entity.afterimageTimer = interval;
        this.captureAfterimage(entity);
      }
    }

    // Ambient elemental trail sparks on idle/run
    if (entity.action !== 'ko' && Math.random() < (entity.fighterId === 'lava_knight' ? 0.2 : 0.16)) {
      this.particles.push({
        x: entity.x + (Math.random() - 0.5) * 44,
        y: entity.y - 30 - Math.random() * 110,
        vx: (Math.random() - 0.5) * 28,
        vy: -(24 + Math.random() * 42),
        size: 1.8 + Math.random() * 2.2,
        alpha: 0.85,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color: def.primaryColor,
        glow: true,
        kind: 'ember',
      });
    }
  }

  private captureAfterimage(entity: FighterEntity): void {
    const def = FIGHTERS[entity.fighterId];
    const tf = computeFighterTransform(entity);
    this.afterimages.push({
      x: entity.x + tf.offsetX,
      y: entity.y,
      facing: entity.facing,
      scaleX: tf.scaleX,
      scaleY: tf.scaleY,
      rotation: tf.rotation,
      alpha: 0.9,
      color: def.afterimageColor,
      fighterId: entity.fighterId,
    });
    if (this.afterimages.length > 48) {
      this.afterimages.shift();
    }
  }

  private executeAttackEffect(
    attacker: FighterEntity,
    kind: 'basic' | 'skill1' | 'skill2' | 'skill3'
  ): void {
    const def = FIGHTERS[attacker.fighterId];
    const physics = getBalancedPhysics(attacker.fighterId, this.config.mode);
    const dmgMod =
      this.config.mode === 'versus'
        ? VERSUS_BALANCE.modifiers[attacker.fighterId].damageMultiplier
        : attacker.team === 'enemy'
          ? 0.52 + this.wave * 0.07
          : 1.0;

    const isLava = attacker.fighterId === 'lava_knight';

    if (kind === 'basic') {
      const comboBonus = 1 + attacker.comboStep * 0.14;
      const dmg = Math.round(physics.basicDamage * comboBonus * (attacker.team === 'enemy' && this.config.mode === 'survival' ? dmgMod : 1));
      const range = physics.basicRange;

      // Visual slash arc
      this.particles.push({
        x: attacker.x + attacker.facing * (range * 0.42),
        y: attacker.y - 84,
        vx: attacker.facing * 40,
        vy: 0,
        size: isLava ? 96 : 74,
        alpha: 0.95,
        life: 0.18,
        maxLife: 0.18,
        color: def.primaryColor,
        glow: true,
        kind: 'slash',
        angle: attacker.comboStep === 1 ? -0.45 : 0.35,
        arcSpread: isLava ? 1.85 : 1.45,
        facing: attacker.facing,
      });

      this.applyMeleeHitbox(attacker, range, dmg, physics.basicKnockback, isLava ? 'lava' : 'neon', false);
      return;
    }

    const skillIndex = kind === 'skill1' ? 0 : kind === 'skill2' ? 1 : 2;
    const skill = def.skills[skillIndex];
    const dmg = Math.round(skill.damage * dmgMod);

    if (isLava) {
      if (kind === 'skill1') {
        // FENDA MAGMÁTICA: heavy directional seismic lava cleave
        this.triggerShake(0.24, 9);
        this.spawnShockwave(attacker.x + attacker.facing * 110, 0, '#FF6E0F', 155);
        this.spawnBurst(attacker.x + attacker.facing * 110, -24, '#FF6E0F', '#FFD166', 24);
        this.applyMeleeHitbox(attacker, skill.range, dmg, 420, 'lava', true);
      } else if (kind === 'skill2') {
        // MARÉ VULCÂNICA: rushing molten wave projectile
        this.triggerShake(0.18, 6);
        this.projectiles.push({
          id: `proj_${Date.now()}_${Math.random()}`,
          ownerUid: attacker.uid,
          team: attacker.team,
          x: attacker.x + attacker.facing * 68,
          y: -48,
          vx: attacker.facing * 640,
          vy: 0,
          radius: 56,
          damage: dmg,
          knockback: 350,
          color: '#FF5E00',
          secondaryColor: '#FFD166',
          life: 0.85,
          maxLife: 0.85,
          piercing: true,
          hitUids: new Set(),
          style: 'magma_wave',
        });
      } else {
        // NOVA OBSIDIANA: 360° volcanic AoE detonation
        this.triggerShake(0.38, 14);
        this.spawnShockwave(attacker.x, -40, '#FF3D00', 250);
        this.spawnShockwave(attacker.x, -40, '#FFB347', 175);
        this.spawnBurst(attacker.x, -64, '#FF5A14', '#FFE082', 42);
        this.applyRadialHitbox(attacker, skill.range, dmg, 520, 'lava');
      }
    } else {
      // NEON CRAB
      if (kind === 'skill1') {
        // RAJADA DE PINÇAS: rapid dual plasma claw slashes
        this.triggerShake(0.14, 5);
        for (let i = 0; i < 2; i++) {
          this.particles.push({
            x: attacker.x + attacker.facing * (76 + i * 28),
            y: attacker.y - 72 - i * 16,
            vx: attacker.facing * 90,
            vy: 0,
            size: 86,
            alpha: 1,
            life: 0.2,
            maxLife: 0.2,
            color: i === 0 ? '#FF2A9D' : '#C84BFF',
            glow: true,
            kind: 'slash',
            angle: i === 0 ? 0.5 : -0.55,
            arcSpread: 1.75,
            facing: attacker.facing,
          });
        }
        this.spawnBurst(attacker.x + attacker.facing * 92, -74, '#FF2A9D', '#FF8CE0', 20);
        this.applyMeleeHitbox(attacker, skill.range, dmg, 260, 'neon', true);
      } else if (kind === 'skill2') {
        // BLITZ DE FASE: piercing speed slash leaving neon pink trails
        this.triggerShake(0.16, 6);
        this.spawnBurst(attacker.x, -70, '#FF2A9D', '#E040FB', 24);
        this.applyRadialHitbox(attacker, 165, dmg, 310, 'neon');
      } else {
        // SINGULARIDADE NEON: triple spreading neon-pink plasma bolts
        this.triggerShake(0.26, 9);
        const speeds = [760, 690, 620];
        const yOffsets = [-94, -64, -36];
        speeds.forEach((spd, idx) => {
          this.projectiles.push({
            id: `proj_${Date.now()}_${idx}_${Math.random()}`,
            ownerUid: attacker.uid,
            team: attacker.team,
            x: attacker.x + attacker.facing * 56,
            y: yOffsets[idx],
            vx: attacker.facing * spd,
            vy: (idx - 1) * 35,
            radius: 34,
            damage: Math.round(dmg * 0.48),
            knockback: 240,
            color: '#FF2A9D',
            secondaryColor: '#00EBD2',
            life: 0.82,
            maxLife: 0.82,
            piercing: false,
            hitUids: new Set(),
            style: 'neon_bolt',
          });
        });
        this.spawnShockwave(attacker.x + attacker.facing * 40, -68, '#FF2A9D', 120);
      }
    }
  }

  private getTargetsFor(attacker: FighterEntity): FighterEntity[] {
    return attacker.team === 'player' ? this.enemies : [this.player];
  }

  private applyMeleeHitbox(
    attacker: FighterEntity,
    range: number,
    damage: number,
    knockback: number,
    style: 'lava' | 'neon',
    heavy: boolean
  ): void {
    const targets = this.getTargetsFor(attacker);
    for (const target of targets) {
      if (target.action === 'ko' || target.invulnTimer > 0) continue;
      const dx = (target.x - attacker.x) * attacker.facing;
      const dy = Math.abs(target.y - attacker.y);
      if (dx >= -32 && dx <= range && dy < 140) {
        this.inflictDamage(attacker, target, damage, knockback * attacker.facing, style, heavy);
      }
    }
  }

  private applyRadialHitbox(
    attacker: FighterEntity,
    radius: number,
    damage: number,
    knockback: number,
    style: 'lava' | 'neon'
  ): void {
    const targets = this.getTargetsFor(attacker);
    for (const target of targets) {
      if (target.action === 'ko' || target.invulnTimer > 0) continue;
      const dx = target.x - attacker.x;
      const dist = Math.hypot(dx, target.y - attacker.y);
      if (dist <= radius) {
        const dir = dx >= 0 ? 1 : -1;
        this.inflictDamage(attacker, target, damage, knockback * dir, style, true);
      }
    }
  }

  private inflictDamage(
    attacker: FighterEntity | null,
    target: FighterEntity,
    damage: number,
    knockbackX: number,
    style: 'lava' | 'neon',
    heavy: boolean
  ): void {
    target.hp = Math.max(0, target.hp - damage);
    target.hitFlashTimer = 0.14;
    target.energy = Math.min(target.maxEnergy, target.energy + VERSUS_BALANCE.energyGainOnHurt);

    if (attacker) {
      attacker.energy = Math.min(
        attacker.maxEnergy,
        attacker.energy + VERSUS_BALANCE.energyGainOnHit
      );
      if (attacker.team === 'player') {
        this.comboCounter += 1;
        this.comboDecayTimer = 2.4;
      }
    }

    const hitColor = style === 'lava' ? '#FF7E29' : '#FF2A9D';
    const hitSecondary = style === 'lava' ? '#FFE082' : '#70FFF0';
    this.spawnBurst(target.x, target.y - 82, hitColor, hitSecondary, heavy ? 22 : 12);
    this.spawnFloatingText(
      target.x + (Math.random() - 0.5) * 28,
      target.y - 145,
      `${damage}`,
      heavy ? hitSecondary : '#FFFFFF',
      heavy
    );

    soundEngine.playHit(style, heavy);
    if (heavy) {
      this.hitstopTimer = 0.042;
      this.triggerShake(0.16, 7);
    }

    if (target.hp <= 0) {
      target.action = 'ko';
      target.actionDuration = 0.75;
      target.actionTimer = 0.75;
      target.vx = knockbackX * 0.85;
      target.vy = -260;
      this.spawnShockwave(target.x, -60, hitColor, 160);
      if (target.team === 'enemy') {
        this.kills += 1;
      }
      if (this.config.mode === 'versus' || target.team === 'player') {
        soundEngine.playKo(target.team === 'enemy');
      }
    } else if (heavy || target.action === 'idle' || target.action === 'run') {
      target.vx = knockbackX;
      target.stunTimer = heavy ? 0.26 : 0.14;
      target.action = 'hurt';
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Trail embers/sparks
      if (Math.random() < 0.75) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y + (Math.random() - 0.5) * 18,
          vx: -p.vx * 0.12 + (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40 - 15,
          size: 2.5 + Math.random() * 3.5,
          alpha: 0.9,
          life: 0.28,
          maxLife: 0.28,
          color: Math.random() > 0.4 ? p.color : p.secondaryColor,
          glow: true,
          kind: 'spark',
        });
      }

      const targets = p.team === 'player' ? this.enemies : [this.player];
      let shouldRemove = p.life <= 0 || Math.abs(p.x) > ARENA_HALF_WIDTH + 120;

      for (const target of targets) {
        if (target.action === 'ko' || target.invulnTimer > 0 || p.hitUids.has(target.uid)) {
          continue;
        }
        const dx = Math.abs(target.x - p.x);
        const dy = Math.abs(target.y - 78 - p.y);
        if (dx < p.radius + 42 && dy < p.radius + 84) {
          p.hitUids.add(target.uid);
          const owner = p.team === 'player' ? this.player : null;
          this.inflictDamage(
            owner,
            target,
            p.damage,
            Math.sign(p.vx) * p.knockback,
            p.style === 'magma_wave' ? 'lava' : 'neon',
            true
          );
          if (!p.piercing) {
            shouldRemove = true;
            break;
          }
        }
      }

      if (shouldRemove) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateSurvivalWaves(dt: number): void {
    const aliveEnemies = this.enemies.filter((e) => e.action !== 'ko').length;

    if (this.enemiesToSpawnInWave > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && aliveEnemies < 5) {
        this.spawnTimer = Math.max(0.7, SURVIVAL_CONFIG.spawnIntervalSec - this.wave * 0.08);
        this.enemiesToSpawnInWave -= 1;

        // Attack from BOTH sides of the arena
        const side: 1 | -1 = this.enemiesToSpawnInWave % 2 === 0 ? 1 : -1;
        const spawnX = side * (ARENA_HALF_WIDTH - 40);
        const isBoss = this.wave % 3 === 0 && this.enemiesToSpawnInWave === 0;
        const enemyFighterId: FighterId = isBoss
          ? this.config.playerFighter === 'lava_knight'
            ? 'neon_crab'
            : 'lava_knight'
          : Math.random() < 0.68
            ? 'neon_crab'
            : 'lava_knight';

        const waveHp = Math.round(
          (SURVIVAL_CONFIG.enemyBaseHp + (this.wave - 1) * SURVIVAL_CONFIG.enemyHpPerWave) *
            (isBoss ? 2.25 : 1)
        );

        const foe = this.createFighter({
          uid: `mob_${this.wave}_${Date.now()}_${Math.random()}`,
          fighterId: enemyFighterId,
          team: 'enemy',
          x: spawnX,
          facing: side === 1 ? -1 : 1,
          hpOverride: waveHp,
          scaleMultiplier: isBoss ? 1.16 : 0.86,
          isBoss,
        });
        this.enemies.push(foe);
        this.spawnShockwave(spawnX, -50, FIGHTERS[enemyFighterId].primaryColor, 95);
      }
    } else if (aliveEnemies === 0) {
      this.startSurvivalWave(this.wave + 1);
    }
  }

  /**
   * Smart reactive AI for 1v1 Versus Duel:
   * Spaces dynamically, dodges telegraphed player specials, retreats when recovering,
   * and executes combos using its fighter's distinct style.
   */
  private updateVersusAI(cpu: FighterEntity, dt: number): void {
    if (cpu.stunTimer > 0) return;
    const busy =
      cpu.action === 'basic' ||
      cpu.action === 'skill1' ||
      cpu.action === 'skill2' ||
      cpu.action === 'skill3' ||
      cpu.action === 'dash';
    if (busy) return;

    const physics = getBalancedPhysics(cpu.fighterId, 'versus');
    const dx = this.player.x - cpu.x;
    const dist = Math.abs(dx);
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    cpu.facing = dir;

    cpu.aiThinkTimer -= dt;
    if (cpu.aiThinkTimer > 0) {
      // Smooth continuous movement between decisions
      const desiredRange = cpu.fighterId === 'lava_knight' ? 148 : 112;
      if (dist > desiredRange + 35) {
        cpu.vx = dir * physics.moveSpeed * 0.92;
        if (cpu.y === 0) cpu.action = 'run';
      } else if (dist < desiredRange - 50 && cpu.aiStrafeDir < 0) {
        cpu.vx = -dir * physics.moveSpeed * 0.72;
        if (cpu.y === 0) cpu.action = 'run';
      } else {
        cpu.vx *= 0.8;
        if (cpu.y === 0) cpu.action = 'idle';
      }
      return;
    }

    cpu.aiThinkTimer = 0.16 + Math.random() * 0.22;

    // Reactive dodge if player is launching a heavy special or projectile is close
    const playerTelegraphing =
      this.player.action === 'skill1' ||
      this.player.action === 'skill2' ||
      this.player.action === 'skill3';
    const incomingProj = this.projectiles.some(
      (p) => p.team === 'player' && Math.abs(p.x - cpu.x) < 190
    );

    if ((playerTelegraphing && dist < 240) || incomingProj) {
      if (cpu.dashCooldown <= 0 && Math.random() < 0.65) {
        const dodgeDir: 1 | -1 = Math.random() < 0.55 ? (-dir as 1 | -1) : dir;
        this.startDash(cpu, dodgeDir);
        return;
      }
      if (cpu.y === 0 && Math.random() < 0.45) {
        cpu.vy = physics.jumpVelocity;
        cpu.action = 'jump';
        return;
      }
    }

    // Special attacks based on distance & energy
    if (dist < 220 && cpu.skillCooldowns[2] <= 0 && cpu.energy >= 48 && Math.random() < 0.52) {
      if (this.tryCastSkill(cpu, 2)) return;
    }
    if (dist > 175 && dist < 440 && cpu.skillCooldowns[1] <= 0 && cpu.energy >= 30 && Math.random() < 0.55) {
      if (this.tryCastSkill(cpu, 1)) return;
    }
    if (dist < 200 && cpu.skillCooldowns[0] <= 0 && cpu.energy >= 22 && Math.random() < 0.58) {
      if (this.tryCastSkill(cpu, 0)) return;
    }

    // Melee strike if within weapon reach
    if (dist <= physics.basicRange * 0.96 && cpu.basicCooldown <= 0) {
      this.startBasicAttack(cpu);
      cpu.aiStrafeDir = Math.random() < 0.4 ? -1 : 1;
      return;
    }

    // Gap-closer dash when far away
    if (dist > 340 && cpu.dashCooldown <= 0 && Math.random() < 0.42) {
      this.startDash(cpu, dir);
      return;
    }

    cpu.aiStrafeDir = Math.random() < 0.35 ? -1 : 1;
  }

  private updateSurvivalEnemyAI(mob: FighterEntity, dt: number): void {
    if (mob.stunTimer > 0) return;
    const busy =
      mob.action === 'basic' ||
      mob.action === 'skill1' ||
      mob.action === 'skill2' ||
      mob.action === 'skill3' ||
      mob.action === 'dash';
    if (busy) return;

    const physics = getBalancedPhysics(mob.fighterId, 'survival');
    const dx = this.player.x - mob.x;
    const dist = Math.abs(dx);
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    mob.facing = dir;

    const speedFactor = mob.isBoss ? 0.88 : 0.62 + Math.min(0.28, this.wave * 0.03);
    if (dist > physics.basicRange * 0.8) {
      mob.vx = dir * physics.moveSpeed * speedFactor;
      if (mob.y === 0) mob.action = 'run';
    } else {
      mob.vx *= 0.72;
      if (mob.y === 0) mob.action = 'idle';
    }

    mob.aiThinkTimer -= dt;
    if (mob.aiThinkTimer <= 0) {
      mob.aiThinkTimer = mob.isBoss ? 0.36 : 0.58 + Math.random() * 0.45;
      if (mob.isBoss && dist < 240 && mob.skillCooldowns[0] <= 0 && mob.energy >= 24) {
        this.tryCastSkill(mob, 0);
        return;
      }
      if (dist <= physics.basicRange * 0.9 && mob.basicCooldown <= 0) {
        this.startBasicAttack(mob);
      }
    }
  }

  private checkMatchOutcome(): void {
    if (this.player.hp <= 0) {
      this.result = {
        victory: false,
        mode: this.config.mode,
        kills: this.kills,
        waveReached: this.wave,
        durationSeconds: Math.round(this.matchTime),
        winnerName:
          this.config.mode === 'versus'
            ? FIGHTERS[this.config.opponentFighter].name
            : `HORDA WAVE ${this.wave}`,
      };
      this.emitHud();
      return;
    }

    if (this.config.mode === 'versus' && this.enemies[0] && this.enemies[0].hp <= 0) {
      this.result = {
        victory: true,
        mode: 'versus',
        kills: 1,
        waveReached: 1,
        durationSeconds: Math.round(this.matchTime),
        winnerName: FIGHTERS[this.config.playerFighter].name,
      };
      this.emitHud();
    }
  }

  private updateVisualFx(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 3.6;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.alpha = p.life / p.maxLife;
    }

    for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
      const d = this.floatingDamages[i];
      d.life -= dt;
      d.y += d.vy * dt;
      d.vy *= 0.94;
      if (d.life <= 0) this.floatingDamages.splice(i, 1);
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    primary: string,
    secondary: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 340;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 2.2 + Math.random() * 4.2,
        alpha: 1,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        color: i % 3 === 0 ? secondary : primary,
        glow: true,
        gravity: 560,
        kind: 'spark',
      });
    }
  }

  private spawnDustBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y - 4,
        vx: (Math.random() - 0.5) * 140,
        vy: -(25 + Math.random() * 65),
        size: 3.5 + Math.random() * 5,
        alpha: 0.65,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48,
        color,
        glow: false,
        kind: 'debris',
      });
    }
  }

  private spawnShockwave(x: number, y: number, color: string, maxRadius: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: maxRadius,
      alpha: 1,
      life: 0.3,
      maxLife: 0.3,
      color,
      glow: true,
      kind: 'ring',
    });
  }

  private spawnFloatingText(
    x: number,
    y: number,
    value: string,
    color: string,
    crit: boolean
  ): void {
    this.floatingDamages.push({
      id: this.nextDamageId++,
      x,
      y,
      vy: crit ? -96 : -68,
      value,
      color,
      life: 0.72,
      maxLife: 0.72,
      crit,
    });
  }

  private triggerShake(duration: number, magnitude: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  private emitHud(): void {
    const pDef = FIGHTERS[this.player.fighterId];
    const cdMult =
      this.config.mode === 'versus'
        ? VERSUS_BALANCE.modifiers[this.player.fighterId].cooldownMultiplier
        : 1;
    const rival = this.config.mode === 'versus' ? this.enemies[0] : undefined;

    this.config.onHudUpdate({
      mode: this.config.mode,
      player: {
        fighterId: this.player.fighterId,
        name: pDef.name,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        energy: Math.round(this.player.energy),
        maxEnergy: this.player.maxEnergy,
        skillCooldowns: [...this.player.skillCooldowns] as [number, number, number],
        skillMaxCooldowns: [
          pDef.skills[0].cooldown * cdMult,
          pDef.skills[1].cooldown * cdMult,
          pDef.skills[2].cooldown * cdMult,
        ],
        comboCount: this.comboCounter,
      },
      opponent: rival
        ? {
            fighterId: rival.fighterId,
            name: FIGHTERS[rival.fighterId].name,
            hp: Math.ceil(rival.hp),
            maxHp: rival.maxHp,
            energy: Math.round(rival.energy),
            maxEnergy: rival.maxEnergy,
          }
        : undefined,
      survival: {
        wave: this.wave,
        kills: this.kills,
        waveBannerTimer: this.waveBannerTimer,
        remainingInWave:
          this.enemiesToSpawnInWave + this.enemies.filter((e) => e.action !== 'ko').length,
      },
      matchTime: this.matchTime,
      result: this.result,
    });
  }

  private render(dt: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Micro screen-shake offset on heavy blows
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * this.shakeMagnitude * 2;
      shakeY = (Math.random() - 0.5) * this.shakeMagnitude * 1.4;
      ctx.translate(shakeX, shakeY);
    }

    const groundY = this.renderer.getGroundY(height);
    const allFighters = [...this.enemies, this.player];

    // Prepare dynamic shadow casters for Layer 4
    const shadows: ShadowCaster[] = allFighters.map((f) => ({
      x: f.x,
      y: f.y,
      radius: 56 * f.scaleMultiplier,
      glowRgb: FIGHTERS[f.fighterId].glowRgb,
    }));

    // Layers 1-4: 3D Alien-Medieval Arena
    this.renderer.renderBackground(ctx, width, height, this.cameraX, dt, shadows);

    const worldToScreenX = (wx: number) => wx - this.cameraX + width * 0.5;

    // Running & Dash Afterimage trails
    for (const frame of this.afterimages) {
      drawAfterimage(ctx, frame, worldToScreenX(frame.x), groundY);
    }

    // Draw enemies behind player, then player on top
    for (const enemy of this.enemies) {
      drawFighterSprite(ctx, enemy, worldToScreenX(enemy.x), groundY);
    }
    drawFighterSprite(ctx, this.player, worldToScreenX(this.player.x), groundY);

    // Render projectiles (Lava Wave & Neon Plasma Bolts)
    this.renderProjectiles(ctx, worldToScreenX, groundY);

    // Render combat particles (slashes, sparks, rings)
    this.renderCombatParticles(ctx, worldToScreenX, groundY);

    // Render floating combat damage numbers
    this.renderFloatingDamages(ctx, worldToScreenX, groundY);

    // Layer 5: Foreground volumetric spores, dust, and rising embers
    this.renderer.renderForegroundParticles(ctx, width, height, dt);

    ctx.restore();
  }

  private renderProjectiles(
    ctx: CanvasRenderingContext2D,
    worldToScreenX: (x: number) => number,
    groundY: number
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.projectiles) {
      const sx = worldToScreenX(p.x);
      const sy = groundY + p.y;

      const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, p.radius * 1.5);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.32, p.secondaryColor);
      grad.addColorStop(0.68, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      if (p.style === 'magma_wave') {
        ctx.ellipse(sx, sy + 16, p.radius * 1.35, p.radius * 0.72, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(sx, sy, p.radius * 1.35, p.radius * 0.55, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  private renderCombatParticles(
    ctx: CanvasRenderingContext2D,
    worldToScreenX: (x: number) => number,
    groundY: number
  ): void {
    for (const p of this.particles) {
      const sx = worldToScreenX(p.x);
      const sy = groundY + p.y;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      if (p.glow) ctx.globalCompositeOperation = 'lighter';

      if (p.kind === 'ring') {
        const progress = 1 - p.life / p.maxLife;
        const r = Math.max(6, p.size * (0.2 + progress * 0.85));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 8 * (1 - progress));
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'slash') {
        const dir = p.facing ?? 1;
        ctx.translate(sx, sy);
        ctx.scale(dir, 1);
        ctx.rotate(p.angle ?? 0);
        const spread = p.arcSpread ?? 1.6;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 10 * p.alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, p.size, -spread * 0.5, spread * 0.5);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5 * p.alpha;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.97, -spread * 0.42, spread * 0.42);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderFloatingDamages(
    ctx: CanvasRenderingContext2D,
    worldToScreenX: (x: number) => number,
    groundY: number
  ): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (const d of this.floatingDamages) {
      const sx = worldToScreenX(d.x);
      const sy = groundY + d.y;
      ctx.globalAlpha = Math.max(0, Math.min(1, d.life / d.maxLife));
      ctx.font = d.crit
        ? '900 26px "Orbitron", sans-serif'
        : '700 18px "Orbitron", sans-serif';
      ctx.fillStyle = 'rgba(6, 5, 16, 0.85)';
      ctx.fillText(d.value, sx + 2, sy + 2);
      ctx.fillStyle = d.color;
      ctx.fillText(d.value, sx, sy);
    }
    ctx.restore();
  }
}
