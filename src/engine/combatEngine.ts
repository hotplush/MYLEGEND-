import type {
  AnimationState,
  ArenaTheme,
  CharacterId,
  CombatSnapshot,
  ComboRank,
  DifficultyLevel,
  FightOpponentType,
  FighterActor,
  GameMode,
  HordeUpgradeId,
  PaletteId,
  PixelAfterimage,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { getPaletteSpec } from '../data/expansionPacks';
import { spriteNormalizer } from './spriteNormalizer';
import {
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
  type PixelShadowSpec,
} from '../renderer/pixelArenaRenderer';
import { PixelVfxSystem } from './vfxSystem';
import { HORDE_UPGRADES, STAGES, StageManager } from '../modes/stageManager';
import { FIGHT_BALANCE_RULES, FightBalancer } from '../modes/fightBalancer';
import { soundEngine } from '../audio/soundEngine';

export const FIXED_STEP_MS = 1000 / 60;
const FIXED_DT = 1 / 60;
const MAX_DELTA_MS = 100;
const GRAVITY = 820;
const ARENA_HALF_WIDTH = 440;
const WALK_TO_RUN_THRESHOLD = 0.22;

/**
 * Sprint 1 — Game Feel Timings:
 * - Input Buffer (120ms): memoriza toques antecipados para resposta amanteigada no touch/teclado.
 * - Coyote Time (90ms): tolerância de pulo para máxima responsividade.
 */
const INPUT_BUFFER_SEC = 0.12;
const COYOTE_TIME_SEC = 0.09;
const CHARGE_START_SEC = 0.22;
const CHARGE_RELEASE_MIN_SEC = 0.34;
const CHARGE_MAX_SEC = 0.85;

const DIFFICULTY_TUNING: Record<
  DifficultyLevel,
  { enemyHpMult: number; enemyDmgMult: number; aiThinkScale: number }
> = {
  normal: { enemyHpMult: 0.9, enemyDmgMult: 0.85, aiThinkScale: 1.15 },
  hard: { enemyHpMult: 1.15, enemyDmgMult: 1.05, aiThinkScale: 0.92 },
  insane: { enemyHpMult: 1.4, enemyDmgMult: 1.28, aiThinkScale: 0.72 },
};

interface BufferedInput {
  moveX: number;
  jump: number;
  attack: number;
  attackHeld: boolean;
  attackReleasePending: boolean;
  dash: number;
  special1: number;
  special2: number;
  special3: number;
}

function createBufferedInput(): BufferedInput {
  return {
    moveX: 0,
    jump: 0,
    attack: 0,
    attackHeld: false,
    attackReleasePending: false,
    dash: 0,
    special1: 0,
    special2: 0,
    special3: 0,
  };
}

export interface PixelCombatConfig {
  mode: GameMode;
  opponentType: FightOpponentType;
  difficulty: DifficultyLevel;
  fightTheme: ArenaTheme;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  onSnapshot: (snap: CombatSnapshot) => void;
}

function computeComboRank(combo: number): ComboRank {
  if (combo >= 18) return 'SS';
  if (combo >= 12) return 'S';
  if (combo >= 8) return 'A';
  if (combo >= 5) return 'B';
  if (combo >= 2) return 'C';
  return 'D';
}

export class PixelCombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: PixelCombatConfig;

  private arena = new PixelArenaRenderer();
  private vfx = new PixelVfxSystem();
  private stageManager = new StageManager();

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulatorMs = 0;
  private hudEmitAccum = 0;

  private p1: FighterActor;
  private enemies: FighterActor[] = [];
  private afterimages: PixelAfterimage[] = [];

  // Input Buffer de 120ms para P1 e P2 + Coyote Time
  private p1Input: BufferedInput = createBufferedInput();
  private p2Input: BufferedInput = createBufferedInput();
  private p1CoyoteTimer = 0;
  private p2CoyoteTimer = 0;

  // Câmera, Hitstop escalonado, Screen Shake, Zoom Punch, Cinema e Slow-Mo de K.O.
  private cameraX = 0;
  private cameraY = 0;
  private hitstopFrames = 0;
  private shakeFrames = 0;
  private shakeIntensity = 0;
  private zoomPunch = 0;
  private slowMoTimer = 0;
  private koFlashFrames = 0;
  private superFlashFrames = 0;
  private superFlashColor = '#FF2A9D';
  private superFlashLabel = '';
  private superFlashX = 0;
  private bossIntroTimer = 0;
  private bossIntroTitle = '';
  private activeOverdriveCast = new Set<string>();

  // Controle de Pause, Acessibilidade e Modo Economia Mobile
  private paused = false;
  private screenShakeEnabled = true;
  private lowFxMode = false;
  private lowHpPulseAccum = 0;

  private matchSeconds = 0;
  private p1Combo = 0;
  private p1MaxCombo = 0;
  private p1ComboTimer = 0;
  private p1Score = 0;
  private p2Combo = 0;
  private p2ComboTimer = 0;

  // Progressão de Bênçãos do Modo Horda
  private p1DamageBonus = 1.0;
  private p1SpeedBonus = 1.0;
  private p1CooldownBonus = 1.0;

  private outcome: CombatSnapshot['outcome'] = null;
  private enemyUidCounter = 1;

  constructor(canvas: HTMLCanvasElement, config: PixelCombatConfig) {
    this.canvas = canvas;
    this.canvas.width = LOGICAL_WIDTH;
    this.canvas.height = LOGICAL_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Falha ao inicializar contexto 2D 640x360');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
    this.config = config;

    this.p1 = this.createActor(
      'p1',
      config.p1Id,
      'p1',
      config.mode === 'fight' ? -115 : 0,
      1,
      false,
      config.p1Palette
    );

    if (config.mode === 'fight') {
      const resolvedP2Pal: PaletteId =
        config.p2Id === config.p1Id && config.p2Palette === config.p1Palette
          ? config.p1Palette === 'original'
            ? 'eclipse'
            : 'original'
          : config.p2Palette;
      this.enemies.push(
        this.createActor('p2', config.p2Id, 'p2', 115, -1, false, resolvedP2Pal)
      );
    } else {
      this.stageManager.loadStage(0, 0);
    }

    void spriteNormalizer.preloadAll();
    this.emitSnapshot();
  }

  private createActor(
    uid: string,
    characterId: CharacterId,
    team: 'p1' | 'p2',
    x: number,
    facing: 1 | -1,
    isBoss: boolean,
    palette: PaletteId = 'original'
  ): FighterActor {
    let maxHp = FightBalancer.getNormalizedHp(this.config.mode, characterId, isBoss);
    if (this.config.mode === 'horde' && team === 'p2') {
      maxHp = Math.round(maxHp * DIFFICULTY_TUNING[this.config.difficulty].enemyHpMult);
    }
    return {
      uid,
      characterId,
      palette,
      team,
      isBoss,
      x,
      y: 0,
      vx: 0,
      vy: 0,
      facing,
      hp: maxHp,
      maxHp,
      trailHp: maxHp,
      energy: team === 'p1' ? 35 : 20,
      maxEnergy: 100,
      state: 'idle',
      frameIndex: 0,
      frameTimer: 0,
      stateTriggerFired: false,
      moveHoldTime: 0,
      comboStep: 0,
      comboResetTimer: 0,
      hitstunChainCount: 0,
      hitstunChainResetTimer: 0,
      attackCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      specialCooldowns: [0, 0, 0],
      hitstunFrames: 0,
      hitFlashFrames: 0,
      invulnFrames: 0,
      superArmorFrames: 0,
      chargeTime: 0,
      chargeReleaseLevel: 0,
      chargePulseTimer: 0,
      chargeMaxNotified: false,
      afterimageCounter: 0,
      deathHoldTimer: 0.75,
      aiDecisionTimer: 0.2,
      aiPreferredDist: CHARACTERS_DB[characterId].attackRange * 0.85,
      aiStrafeDir: 1,
    };
  }

  public applyHordeUpgrade(choice: HordeUpgradeId): void {
    if (!this.stageManager.pendingStageUpgrade) return;
    if (choice === 'power_surge') {
      this.p1DamageBonus += 0.25;
      this.vfx.spawnDamageNumber(this.p1.x, -74, 'DMG +25%!', '#FF4E78');
    } else if (choice === 'swift_flow') {
      this.p1SpeedBonus += 0.15;
      this.p1CooldownBonus *= 0.8;
      this.vfx.spawnDamageNumber(this.p1.x, -74, 'FLUXO UP!', '#FFBE33');
    } else {
      this.p1.maxHp += 220;
      this.p1.hp = this.p1.maxHp;
      this.p1.trailHp = this.p1.maxHp;
      this.vfx.spawnDamageNumber(this.p1.x, -74, 'MAX HP!', '#54FFE8');
    }
    this.p1.energy = this.p1.maxEnergy;
    soundEngine.playWaveClear();
    this.stageManager.advanceAfterUpgrade();
    this.emitSnapshot();
  }

  public start(): void {
    if (this.rafId !== null) return;
    soundEngine.startBattleBgm();
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const deltaMs = Math.min(MAX_DELTA_MS, Math.max(0, now - this.lastTimestamp));
      this.lastTimestamp = now;
      this.accumulatorMs += deltaMs;

      while (this.accumulatorMs >= FIXED_STEP_MS) {
        this.fixedUpdate(FIXED_DT);
        this.accumulatorMs -= FIXED_STEP_MS;
      }

      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    soundEngine.setPaused(false);
    soundEngine.endBattleBgm();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    soundEngine.setPaused(paused);
    if (!paused) {
      this.lastTimestamp = performance.now();
      this.accumulatorMs = 0;
    }
  }

  public setScreenShakeEnabled(enabled: boolean): void {
    this.screenShakeEnabled = enabled;
    if (!enabled) {
      this.shakeFrames = 0;
      this.shakeIntensity = 0;
    }
  }

  public setLowFxMode(enabled: boolean): void {
    this.lowFxMode = enabled;
  }

  private getSpatialPan(worldX: number): number {
    return Math.max(-0.85, Math.min(0.85, (worldX - this.cameraX) / 280));
  }

  public setMoveX(player: 'p1' | 'p2', moveX: number): void {
    const target = player === 'p1' ? this.p1Input : this.p2Input;
    target.moveX = Math.max(-1, Math.min(1, moveX));
  }

  /**
   * Segurar o botão ATK carrega o Golpe Pesado (Socão / Quebra-Guarda) sem adicionar atraso no toque curto!
   */
  public setAttackHold(player: 'p1' | 'p2', held: boolean): void {
    const target = player === 'p1' ? this.p1Input : this.p2Input;
    if (held) {
      if (!target.attackHeld && !this.paused) {
        target.attack = INPUT_BUFFER_SEC;
      }
      target.attackHeld = true;
    } else {
      if (target.attackHeld) {
        target.attackReleasePending = true;
      }
      target.attackHeld = false;
    }
  }

  /**
   * Registra a ação no Input Buffer de 120ms (dispara no 1º frame legal disponível!)
   */
  public triggerAction(
    player: 'p1' | 'p2',
    action: 'jump' | 'attack' | 'dash' | 'special1' | 'special2' | 'special3'
  ): void {
    if (this.paused) return;
    const target = player === 'p1' ? this.p1Input : this.p2Input;
    target[action] = INPUT_BUFFER_SEC;
  }

  private decayBuffer(buf: BufferedInput, dt: number): void {
    buf.jump = Math.max(0, buf.jump - dt);
    buf.attack = Math.max(0, buf.attack - dt);
    buf.dash = Math.max(0, buf.dash - dt);
    buf.special1 = Math.max(0, buf.special1 - dt);
    buf.special2 = Math.max(0, buf.special2 - dt);
    buf.special3 = Math.max(0, buf.special3 - dt);
  }

  private setActorState(actor: FighterActor, next: AnimationState, forceReset = false): void {
    if (actor.state === next && !forceReset) return;
    actor.state = next;
    actor.frameIndex = 0;
    actor.frameTimer = 0;
    actor.stateTriggerFired = false;
  }

  private fixedUpdate(rawDt: number): void {
    // Pause instantâneo (congelamento absoluto sem drift de timers — Skill game-ui-ux-designer)
    if (this.paused) return;

    // Decaimento suave do Zoom Punch, Super-Flash, Boss Intro e flash de K.O.
    if (this.zoomPunch > 0) this.zoomPunch = Math.max(0, this.zoomPunch - rawDt * 0.24);
    if (this.koFlashFrames > 0) this.koFlashFrames -= 1;
    if (this.superFlashFrames > 0) this.superFlashFrames -= 1;
    if (this.bossIntroTimer > 0) this.bossIntroTimer = Math.max(0, this.bossIntroTimer - rawDt);

    // Pausa limpa no Rest Beat de Escolha de Upgrade
    if (this.stageManager.pendingStageUpgrade) {
      this.updateActorAnimationOnly(this.p1, rawDt);
      return;
    }

    // Slow-Motion cinematográfico (0.28x) ao dar K.O., Esquiva Perfeita ou derrotar Chefe!
    let dt = rawDt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.28;
    }

    // Parallax vertical sutil acompanhando saltos (Skill parallax-depth-specialist)
    const targetCamY = Math.max(-22, Math.min(0, this.p1.y * 0.22));
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, rawDt * 8);

    // Intensidade adaptativa vertical da BGM (0 = base, 1 = combate/combo, 2 = chefe/clímax)
    const hasBossAlive = this.enemies.some((e) => e.isBoss && e.state !== 'death');
    const p1Critical = this.p1.hp > 0 && this.p1.hp <= this.p1.maxHp * 0.28;
    soundEngine.setMusicIntensity(
      hasBossAlive || p1Critical || this.p1Combo >= 10
        ? 2
        : this.p1Combo >= 4 || this.config.mode === 'fight'
          ? 1
          : 0
    );

    // Linguagem corporal de sobrevivência quando HP crítico (Skill acting-alfie-allen)
    if (p1Critical && !this.lowFxMode && this.p1.state !== 'death') {
      this.lowHpPulseAccum += rawDt;
      if (this.lowHpPulseAccum >= 0.42) {
        this.lowHpPulseAccum = 0;
        this.vfx.spawnBurst(
          Math.round(this.p1.x),
          Math.round(this.p1.y - 38),
          '#FF3864',
          '#FFD166',
          2
        );
      }
    }

    if (this.outcome) {
      this.updateActorAnimationOnly(this.p1, dt);
      for (const e of this.enemies) this.updateActorAnimationOnly(e, dt);
      this.decayAfterimages(dt);
      this.vfx.update(
        dt,
        ARENA_HALF_WIDTH,
        this.p1,
        () => [],
        () => {},
        () => {}
      );
      return;
    }

    // Hitstop escalonado exato a 60 FPS (2f leve / 4f pesado / 6f ult-KO)
    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      if (this.shakeFrames > 0) this.shakeFrames -= 1;
      // Continua decrementando buffers lentamente para não perder comandos do jogador durante hitstop
      this.decayBuffer(this.p1Input, rawDt * 0.25);
      this.decayBuffer(this.p2Input, rawDt * 0.25);
      return;
    }

    this.matchSeconds += dt;
    if (this.shakeFrames > 0) this.shakeFrames -= 1;
    if (this.p1ComboTimer > 0) {
      this.p1ComboTimer -= dt;
      if (this.p1ComboTimer <= 0) this.p1Combo = 0;
    }
    if (this.p2ComboTimer > 0) {
      this.p2ComboTimer -= dt;
      if (this.p2ComboTimer <= 0) this.p2Combo = 0;
    }

    // Coyote Time tracking
    this.p1CoyoteTimer = this.p1.y === 0 ? COYOTE_TIME_SEC : Math.max(0, this.p1CoyoteTimer - dt);
    if (this.enemies[0]) {
      this.p2CoyoteTimer =
        this.enemies[0].y === 0 ? COYOTE_TIME_SEC : Math.max(0, this.p2CoyoteTimer - dt);
    }

    this.applyPlayerControls(this.p1, this.p1Input, this.p1CoyoteTimer > 0, dt);
    this.decayBuffer(this.p1Input, rawDt);

    if (this.config.mode === 'horde') {
      this.updateHordeSpawns(dt);
    } else if (this.enemies[0]) {
      if (this.config.opponentType === 'p2') {
        this.applyPlayerControls(this.enemies[0], this.p2Input, this.p2CoyoteTimer > 0, dt);
        this.decayBuffer(this.p2Input, rawDt);
      } else {
        this.updateReactiveFightAI(this.enemies[0], dt);
      }
    }

    if (this.config.mode === 'horde') {
      for (const mob of this.enemies) {
        if (mob.state !== 'death') this.updateHordeEnemyAI(mob, dt);
      }
    }

    this.updateActor(this.p1, dt);
    for (const enemy of this.enemies) {
      this.updateActor(enemy, dt);
    }

    if (this.config.mode === 'horde') {
      this.enemies = this.enemies.filter((e) => !(e.state === 'death' && e.deathHoldTimer <= 0));
    }

    this.vfx.update(
      dt,
      ARENA_HALF_WIDTH,
      this.p1,
      (team) => (team === 'p1' ? this.enemies : [this.p1]),
      (ownerUid, target, damage, kbX, kbY, hitstunFrames, color) => {
        const attacker = this.findActorByUid(ownerUid);
        const moveClass =
          attacker &&
          (attacker.state === 'special1' ||
            attacker.state === 'special2' ||
            attacker.state === 'special3')
            ? attacker.state
            : 'special1';
        this.applyDamageImpact(
          attacker,
          target,
          damage,
          kbX,
          kbY,
          hitstunFrames,
          moveClass,
          color,
          false
        );
      },
      (drop) => {
        if (drop.kind === 'health_heart') {
          this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + drop.value);
          this.p1.trailHp = Math.max(this.p1.trailHp, this.p1.hp);
          this.vfx.spawnDamageNumber(this.p1.x, -66, `+${drop.value} HP`, '#FF4E78');
        } else {
          this.p1.energy = Math.min(this.p1.maxEnergy, this.p1.energy + drop.value);
          this.vfx.spawnDamageNumber(this.p1.x, -66, `+${drop.value} EN`, '#FFD166');
        }
        this.p1Score += 150;
        soundEngine.playLootPickup(drop.kind);
      }
    );

    this.decayAfterimages(dt);

    const targetCamX =
      this.config.mode === 'fight' && this.enemies[0]
        ? (this.p1.x + this.enemies[0].x) * 0.5
        : this.p1.x;
    const clampedCam = Math.max(
      -(ARENA_HALF_WIDTH - LOGICAL_WIDTH * 0.48),
      Math.min(ARENA_HALF_WIDTH - LOGICAL_WIDTH * 0.48, targetCamX)
    );
    this.cameraX += (clampedCam - this.cameraX) * Math.min(1, dt * 7.5);

    this.checkOutcome();

    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitSnapshot();
    }
  }

  private findActorByUid(uid: string): FighterActor | null {
    if (this.p1.uid === uid) return this.p1;
    return this.enemies.find((e) => e.uid === uid) ?? null;
  }

  private applyPlayerControls(
    actor: FighterActor,
    buf: BufferedInput,
    canCoyoteJump: boolean,
    dt: number
  ): void {
    if (actor.state === 'death' || actor.hitstunFrames > 0) return;
    const spec = CHARACTERS_DB[actor.characterId];
    const spdMult = actor.team === 'p1' ? this.p1SpeedBonus : 1.0;

    // 1. DASH cancela ataque/recuperação com prioridade máxima (League of Stickman feel!)
    if (buf.dash > 0 && actor.dashCooldown <= 0 && actor.state !== 'dash') {
      buf.dash = 0;
      const dir: 1 | -1 = buf.moveX !== 0 ? (buf.moveX > 0 ? 1 : -1) : actor.facing;
      this.startDash(actor, dir);
      return;
    }

    // 2. PULO cancela Dash (movimentação fluida aérea!) + Coyote Time
    if (buf.jump > 0 && canCoyoteJump && (actor.state === 'dash' || !actor.state.startsWith('special'))) {
      buf.jump = 0;
      actor.vy = spec.jumpVelocity;
      this.setActorState(actor, 'jump', true);
      soundEngine.playDash();
      return;
    }

    // 3. Especiais 1/2/3 cancelam ataque básico
    const canSpecial = actor.state !== 'dash' && !actor.state.startsWith('special');
    if (canSpecial) {
      if (buf.special3 > 0 && this.tryStartSpecial(actor, 2)) {
        buf.special3 = 0;
        return;
      }
      if (buf.special2 > 0 && this.tryStartSpecial(actor, 1)) {
        buf.special2 = 0;
        return;
      }
      if (buf.special1 > 0 && this.tryStartSpecial(actor, 0)) {
        buf.special1 = 0;
        return;
      }
    }

    const busy =
      actor.state === 'attack' ||
      actor.state === 'dash' ||
      actor.state.startsWith('special');

    // 4A. SOLTAR GOLPE CARREGADO (Socão / Quebra-Guarda com Super-Armadura!)
    if (buf.attackReleasePending) {
      buf.attackReleasePending = false;
      const heldTime = actor.chargeTime;
      actor.chargeTime = 0;
      actor.chargePulseTimer = 0;
      actor.chargeMaxNotified = false;
      if (heldTime >= CHARGE_RELEASE_MIN_SEC && actor.state !== 'dash' && !actor.state.startsWith('special')) {
        this.startChargedAttack(actor, heldTime >= CHARGE_MAX_SEC);
        return;
      }
    }

    // 4B. ACUMULAR CARGA enquanto segura o botão ATK (sem atrasar o toque rápido!)
    if (buf.attackHeld && actor.state !== 'dash' && !actor.state.startsWith('special')) {
      actor.chargeTime = Math.min(CHARGE_MAX_SEC, actor.chargeTime + dt);
      if (actor.chargeTime >= CHARGE_START_SEC) {
        const ratio = Math.min(
          1,
          (actor.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
        );
        actor.chargePulseTimer += dt;
        if (actor.chargeTime >= CHARGE_MAX_SEC && !actor.chargeMaxNotified) {
          actor.chargeMaxNotified = true;
          soundEngine.playChargePulse(1, true, this.getSpatialPan(actor.x));
          this.vfx.spawnBurst(
            Math.round(actor.x),
            Math.round(actor.y - 34),
            '#FFD966',
            '#54FFE8',
            this.lowFxMode ? 5 : 10
          );
          this.vfx.spawnDamageNumber(actor.x, actor.y - 72, 'CARGA MÁX!', '#FFD966');
        } else if (actor.chargePulseTimer >= 0.17 && actor.chargeTime < CHARGE_MAX_SEC) {
          actor.chargePulseTimer = 0;
          soundEngine.playChargePulse(ratio, false, this.getSpatialPan(actor.x));
          if (!this.lowFxMode) {
            this.vfx.spawnBurst(
              Math.round(actor.x),
              Math.round(actor.y - 28),
              '#FFAE00',
              '#FFFFFF',
              2
            );
          }
        }
      }
    } else if (!buf.attackHeld) {
      actor.chargeTime = 0;
      actor.chargePulseTimer = 0;
      actor.chargeMaxNotified = false;
    }

    // 4C. Ataque Básico encadeável (incluindo Ataque Aéreo e janela de cancelamento no quadro 2+)
    if (
      buf.attack > 0 &&
      actor.attackCooldown <= 0 &&
      (!busy || (actor.state === 'attack' && actor.frameIndex >= 2))
    ) {
      buf.attack = 0;
      this.startBasicAttack(actor);
      return;
    }

    if (busy) return;

    const isCharging = actor.chargeTime >= CHARGE_START_SEC;

    // 5. Locomoção Walk -> Run (caminhada tática lenta durante carga pesada!)
    if (Math.abs(buf.moveX) > 0.15) {
      const dir: 1 | -1 = buf.moveX > 0 ? 1 : -1;
      actor.facing = dir;
      actor.moveHoldTime += dt;
      const isRunning = !isCharging && actor.moveHoldTime >= WALK_TO_RUN_THRESHOLD;
      const baseSpd = isCharging
        ? spec.walkSpeed * 0.42
        : isRunning
          ? spec.runSpeed
          : spec.walkSpeed;
      actor.vx = dir * baseSpd * spdMult;
      if (actor.y === 0) {
        this.setActorState(actor, isRunning ? 'run' : 'walk');
      }
    } else {
      actor.moveHoldTime = 0;
      actor.vx *= actor.y < 0 ? 0.88 : 0.65;
      if (Math.abs(actor.vx) < 8) actor.vx = 0;
      if (actor.y === 0) this.setActorState(actor, 'idle');
    }
  }

  private startDash(actor: FighterActor, dir: 1 | -1): void {
    const spec = CHARACTERS_DB[actor.characterId];
    const cdMult = actor.team === 'p1' ? this.p1CooldownBonus : 1.0;
    actor.chargeTime = 0;
    actor.chargeMaxNotified = false;
    actor.facing = dir;
    actor.vx = dir * spec.dashSpeed;
    actor.dashTimer = spec.dashDuration;
    actor.dashCooldown = spec.dashCooldown * cdMult;
    actor.invulnFrames = Math.round(spec.dashDuration * 60) + 4;
    this.setActorState(actor, 'dash', true);
    this.pushAfterimage(actor);

    const pan = this.getSpatialPan(actor.x);
    // ESQUIVA PERFEITA (Just-Evade — Skill core-game-mechanics-designer: risco voluntário recompensado!)
    const foes = actor.team === 'p1' ? this.enemies : [this.p1];
    const meleeThreat = foes.some(
      (f) =>
        f.state !== 'death' &&
        (f.state === 'attack' || f.state.startsWith('special')) &&
        Math.abs(f.x - actor.x) <= 118
    );
    const projThreat = this.vfx.projectiles.some(
      (p) => p.team !== actor.team && Math.abs(p.x - actor.x) <= 88
    );

    if (meleeThreat || projThreat) {
      actor.energy = Math.min(actor.maxEnergy, actor.energy + 22);
      actor.invulnFrames += 8;
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.14);
      this.vfx.spawnBurst(Math.round(actor.x), Math.round(actor.y - 32), '#54FFE8', '#FFFFFF', 10);
      this.vfx.spawnDamageNumber(actor.x, actor.y - 72, 'ESQUIVA PERFEITA!', '#54FFE8');
      soundEngine.playPerfectDodge(pan);
    } else {
      soundEngine.playDash(pan);
    }
  }

  private startBasicAttack(actor: FighterActor): void {
    const spec = CHARACTERS_DB[actor.characterId];
    actor.chargeReleaseLevel = 0;
    actor.comboStep = actor.comboResetTimer > 0 ? (actor.comboStep + 1) % 3 : 0;
    const isFinisher = actor.comboStep === 2;
    actor.comboResetTimer = 0.62;
    actor.attackCooldown =
      (actor.characterId === 'neon_crab' ? 0.19 : 0.27) + (isFinisher ? 0.08 : 0);
    // Finisher (3º golpe "PÁ!") tem avanço frontal maior
    actor.vx = actor.facing * (isFinisher ? 92 : 52);
    this.setActorState(actor, 'attack', true);
    soundEngine.playSwing(
      spec.sizeTier !== 'minion' && actor.characterId === 'lava_knight',
      isFinisher,
      this.getSpatialPan(actor.x)
    );
  }

  /**
   * GOLPE CARREGADO (Socão / Quebra-Guarda) ao segurar e soltar o botão ATK!
   */
  private startChargedAttack(actor: FighterActor, maxLevel: boolean): void {
    const spec = CHARACTERS_DB[actor.characterId];
    actor.chargeReleaseLevel = maxLevel ? 2 : 1;
    actor.comboStep = 2;
    actor.comboResetTimer = 0.72;
    actor.attackCooldown = maxLevel ? 0.38 : 0.3;
    actor.superArmorFrames = maxLevel ? 18 : 10;
    actor.vx = actor.facing * (maxLevel ? 168 : 122);
    this.setActorState(actor, 'attack', true);
    this.pushAfterimage(actor);
    if (maxLevel) {
      this.zoomPunch = Math.max(this.zoomPunch, 0.036);
      this.vfx.spawnDamageNumber(actor.x, actor.y - 74, 'SOCÃO MÁXIMO!', '#FFD966');
    } else {
      this.vfx.spawnDamageNumber(actor.x, actor.y - 70, 'GOLPE PESADO!', '#FFAE00');
    }
    this.vfx.spawnChargedShockwave(actor, spec.primaryColor, '#FFD966', maxLevel);
    soundEngine.playChargedRelease(maxLevel, this.getSpatialPan(actor.x));
  }

  private tryStartSpecial(actor: FighterActor, idx: 0 | 1 | 2): boolean {
    if (actor.specialCooldowns[idx] > 0) return false;
    const spec = CHARACTERS_DB[actor.characterId];
    const move = spec.specials[idx];
    const cdMult = actor.team === 'p1' ? this.p1CooldownBonus : 1.0;

    const isOverdrive = actor.energy >= actor.maxEnergy;
    actor.specialCooldowns[idx] = move.cooldown * cdMult * (isOverdrive ? 0.78 : 1.0);
    if (isOverdrive) {
      actor.energy = 0;
      this.activeOverdriveCast.add(actor.uid);
      this.zoomPunch = Math.max(this.zoomPunch, 0.045);
      this.vfx.spawnDamageNumber(actor.x, actor.y - 72, 'OVERDRIVE!', '#FFE047');
    } else {
      this.activeOverdriveCast.delete(actor.uid);
    }

    // SUPER-FLASH CINEMATOGRÁFICO em Ultimate (idx === 2) ou Overdrive (Skill game-cinematic-storyboard)
    if (idx === 2 || isOverdrive) {
      this.zoomPunch = Math.max(this.zoomPunch, 0.042);
      if (!this.lowFxMode) {
        this.superFlashFrames = 20;
        this.superFlashColor = isOverdrive ? '#FFE047' : move.primaryColor;
        this.superFlashLabel = isOverdrive ? `OVERDRIVE · ${move.name}` : move.name;
        this.superFlashX = actor.x;
        this.hitstopFrames = Math.max(this.hitstopFrames, 7);
        soundEngine.playSuperFlash();
      }
    }

    if (move.invulnerable) {
      actor.invulnFrames = 16;
    }
    if (move.lungeSpeed) {
      actor.vx = actor.facing * move.lungeSpeed;
    } else {
      actor.vx *= 0.2;
    }

    this.setActorState(actor, move.id, true);
    soundEngine.playSpecial(
      actor.characterId === 'lava_knight' || actor.characterId === 'obsidian_titan'
        ? 'lava'
        : 'neon',
      (idx + 1) as 1 | 2 | 3,
      isOverdrive,
      this.getSpatialPan(actor.x)
    );
    return true;
  }

  private updateActorAnimationOnly(actor: FighterActor, dt: number): void {
    const sprites = spriteNormalizer.getCharacter(actor.characterId);
    if (!sprites) return;
    const sheet = sprites.sheets[actor.state];
    if (!sheet || sheet.frames.length === 0) return;

    actor.frameTimer += dt;
    const frameStep = 1 / Math.max(1, sheet.fps);
    while (actor.frameTimer >= frameStep) {
      actor.frameTimer -= frameStep;
      if (actor.frameIndex + 1 < sheet.frames.length) {
        actor.frameIndex += 1;
      } else if (sheet.loop) {
        actor.frameIndex = 0;
      }
    }
  }

  private updateActor(actor: FighterActor, dt: number): void {
    if (actor.trailHp > actor.hp) {
      actor.trailHp = Math.max(actor.hp, actor.trailHp - actor.maxHp * 0.45 * dt);
    } else {
      actor.trailHp = actor.hp;
    }

    if (actor.state !== 'death') {
      actor.energy = Math.min(actor.maxEnergy, actor.energy + 4.5 * dt);
    }

    actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
    actor.dashCooldown = Math.max(0, actor.dashCooldown - dt);
    actor.comboResetTimer = Math.max(0, actor.comboResetTimer - dt);
    if (actor.hitstunChainResetTimer > 0) {
      actor.hitstunChainResetTimer -= dt;
      if (actor.hitstunChainResetTimer <= 0) actor.hitstunChainCount = 0;
    }
    for (let i = 0; i < 3; i++) {
      actor.specialCooldowns[i] = Math.max(0, actor.specialCooldowns[i] - dt);
    }

    if (actor.hitFlashFrames > 0) actor.hitFlashFrames -= 1;
    if (actor.invulnFrames > 0) actor.invulnFrames -= 1;
    if (actor.superArmorFrames > 0) actor.superArmorFrames -= 1;

    if (actor.hitstunFrames > 0) {
      actor.hitstunFrames -= 1;
      actor.vx *= 0.85;
      if (actor.hitstunFrames === 0 && actor.state === 'hit') {
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    }

    if (actor.state === 'dash') {
      actor.dashTimer -= dt;
      actor.afterimageCounter += 1;
      if (actor.afterimageCounter % 2 === 0) this.pushAfterimage(actor);
      if (actor.dashTimer <= 0) {
        actor.vx *= 0.35;
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    } else if (actor.state === 'run') {
      actor.afterimageCounter += 1;
      if (actor.afterimageCounter % 6 === 0) this.pushAfterimage(actor);
    } else if (actor.state === 'attack' || actor.state.startsWith('special')) {
      actor.vx *= 0.88;
    }

    const sprites = spriteNormalizer.getCharacter(actor.characterId);
    const sheet = sprites?.sheets[actor.state];
    const totalFrames = sheet?.frames.length ?? 4;
    const fps = sheet?.fps ?? CHARACTERS_DB[actor.characterId].sheets[actor.state].fps;
    const loop = sheet?.loop ?? CHARACTERS_DB[actor.characterId].sheets[actor.state].loop;
    const triggerFrame =
      sheet?.triggerFrame ??
      CHARACTERS_DB[actor.characterId].sheets[actor.state].triggerFrame ??
      2;

    actor.frameTimer += dt;
    const stepSec = 1 / Math.max(1, fps);
    while (actor.frameTimer >= stepSec) {
      actor.frameTimer -= stepSec;
      if (actor.frameIndex + 1 < totalFrames) {
        actor.frameIndex += 1;
      } else if (loop) {
        actor.frameIndex = 0;
      } else if (actor.state === 'death') {
        actor.deathHoldTimer -= stepSec;
      } else if (actor.state !== 'jump' && actor.state !== 'hit') {
        this.setActorState(actor, actor.y < 0 ? 'jump' : 'idle');
      }
    }

    if (!actor.stateTriggerFired && actor.frameIndex >= triggerFrame) {
      if (actor.state === 'attack') {
        actor.stateTriggerFired = true;
        this.executeMeleeAttack(actor);
      } else if (
        actor.state === 'special1' ||
        actor.state === 'special2' ||
        actor.state === 'special3'
      ) {
        actor.stateTriggerFired = true;
        const idx = actor.state === 'special1' ? 0 : actor.state === 'special2' ? 1 : 2;
        const move = CHARACTERS_DB[actor.characterId].specials[idx];
        const isOd = this.activeOverdriveCast.has(actor.uid);
        this.activeOverdriveCast.delete(actor.uid);
        const dmgMult =
          actor.team === 'p1'
            ? this.p1DamageBonus * (isOd ? 1.28 : 1.0)
            : DIFFICULTY_TUNING[this.config.difficulty].enemyDmgMult;
        this.vfx.spawnSpecialVfx(actor, move, Math.round(move.damage * dmgMult));
        this.triggerScreenShake(idx === 2 ? 10 : 6, idx === 2 ? 4 : 2);
      }
    }

    actor.x += actor.vx * dt;
    if (actor.y < 0 || actor.vy < 0) {
      actor.vy += GRAVITY * dt;
      actor.y += actor.vy * dt;
      if (actor.y >= 0) {
        actor.y = 0;
        actor.vy = 0;
        if (actor.state === 'jump') this.setActorState(actor, 'idle');
      }
    }
    actor.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, actor.x));
  }

  private executeMeleeAttack(attacker: FighterActor): void {
    const spec = CHARACTERS_DB[attacker.characterId];
    const targets = attacker.team === 'p1' ? this.enemies : [this.p1];
    const chargeLvl = attacker.chargeReleaseLevel;
    attacker.chargeReleaseLevel = 0;

    // Ritmo de combo básico tá-tá-PÁ! OU Golpe Carregado (Socão Nível 1 / Máximo!)
    const isFinisher = chargeLvl > 0 || attacker.comboStep === 2;
    const comboMult =
      chargeLvl === 2
        ? 2.55
        : chargeLvl === 1
          ? 1.78
          : isFinisher
            ? 1.45
            : attacker.comboStep === 1
              ? 1.14
              : 1.0;
    const dmgBonus =
      attacker.team === 'p1'
        ? this.p1DamageBonus
        : this.config.mode === 'horde'
          ? DIFFICULTY_TUNING[this.config.difficulty].enemyDmgMult
          : 1.0;
    const rawDamage = Math.round(spec.attackDamage * comboMult * dmgBonus);
    const reach =
      spec.attackRange +
      (chargeLvl === 2 ? 26 : chargeLvl === 1 ? 16 : isFinisher ? 10 : 0);

    for (const target of targets) {
      if (target.state === 'death' || target.invulnFrames > 0) continue;
      const dx = (target.x - attacker.x) * attacker.facing;
      const dy = Math.abs(target.y - attacker.y);
      if (dx >= -16 && dx <= reach && dy <= 58) {
        this.applyDamageImpact(
          attacker,
          target,
          rawDamage,
          spec.attackKnockback *
            (chargeLvl === 2 ? 1.85 : chargeLvl === 1 ? 1.5 : isFinisher ? 1.45 : 1.0) *
            attacker.facing,
          chargeLvl === 2 ? -148 : chargeLvl === 1 ? -112 : isFinisher ? -96 : -36,
          chargeLvl === 2 ? 22 : chargeLvl === 1 ? 17 : isFinisher ? 16 : 11,
          chargeLvl === 2 ? 'special2' : 'attack',
          chargeLvl > 0 ? '#FFD966' : spec.primaryColor,
          isFinisher
        );
      }
    }
  }

  private applyDamageImpact(
    attacker: FighterActor | null,
    target: FighterActor,
    rawDamage: number,
    rawKbX: number,
    rawKbY: number,
    rawHitstunFrames: number,
    moveClass: 'attack' | 'special1' | 'special2' | 'special3',
    accentColor: string,
    isFinisher: boolean
  ): void {
    if (target.state === 'death' || target.invulnFrames > 0) return;

    const attackerId: CharacterId = attacker ? attacker.characterId : 'lava_knight';
    const resolved = FightBalancer.resolveImpact({
      mode: this.config.mode,
      attackerId,
      target,
      rawDamage,
      rawKnockbackX: rawKbX,
      rawKnockbackY: rawKbY,
      rawHitstunFrames,
      moveClass,
    });

    target.hp = Math.max(0, target.hp - resolved.damage);
    target.hitFlashFrames = 2; // Flash branco sólido de 2 frames
    target.hitstunChainCount += 1;
    target.hitstunChainResetTimer = 1.15;
    target.energy = Math.min(target.maxEnergy, target.energy + 8);

    if (resolved.triggeredBurstEscape) {
      target.invulnFrames = FIGHT_BALANCE_RULES.burstEscapeInvulnFrames;
      target.hitstunChainCount = 0;
      this.vfx.spawnDamageNumber(target.x, target.y - 68, 'BREAK!', '#00FFE5');
    }

    let currentCombo = 1;
    if (attacker) {
      attacker.energy = Math.min(
        attacker.maxEnergy,
        attacker.energy + (moveClass === 'attack' ? (isFinisher ? 18 : 13) : 14)
      );
      if (attacker.team === 'p1') {
        this.p1Combo += 1;
        this.p1MaxCombo = Math.max(this.p1MaxCombo, this.p1Combo);
        this.p1ComboTimer = 2.3;
        this.p1Score += resolved.damage * (1 + Math.floor(this.p1Combo / 4));
        currentCombo = this.p1Combo;
      } else {
        this.p2Combo += 1;
        this.p2ComboTimer = 2.0;
        currentCombo = this.p2Combo;
      }
    }

    // Hitstop escalonado por peso do golpe (2f leve / 4f finisher & sp1-2 / 6f ult!)
    const isHeavy = isFinisher || moveClass !== 'attack';
    const isUltimate = moveClass === 'special3';
    this.hitstopFrames = isUltimate ? 6 : isHeavy ? 4 : 2;
    this.triggerScreenShake(
      isUltimate ? 8 : isHeavy ? 5 : 3,
      isUltimate ? 5 : isHeavy ? 3 : 1
    );

    // Hitspark Direcional Pixel-Art no exato ponto do impacto!
    const contactX = attacker ? Math.round((attacker.x + target.x) * 0.5) : target.x;
    const contactY = Math.round(target.y - 30);
    const dir: 1 | -1 = attacker ? attacker.facing : 1;
    this.vfx.spawnHitspark(
      contactX,
      contactY,
      dir,
      accentColor,
      CHARACTERS_DB[attackerId].secondaryColor,
      isHeavy
    );

    this.vfx.spawnBurst(
      Math.round(target.x),
      contactY,
      accentColor,
      '#FFFFFF',
      this.lowFxMode ? 5 : isUltimate ? 18 : isHeavy ? 13 : 7
    );
    this.vfx.spawnDamageNumber(
      target.x,
      target.y - 56,
      isFinisher ? `${resolved.damage}!` : `${resolved.damage}`,
      isFinisher ? '#FFD966' : moveClass === 'attack' ? '#FFFFFF' : '#FFE082'
    );

    soundEngine.playHit(
      attackerId === 'lava_knight' || attackerId === 'obsidian_titan' ? 'lava' : 'neon',
      isHeavy,
      currentCombo,
      isFinisher || isUltimate,
      this.getSpatialPan(target.x)
    );

    if (target.hp <= 0) {
      target.chargeTime = 0;
      target.chargeMaxNotified = false;
      this.setActorState(target, 'death', true);
      target.vx = resolved.knockbackX * 0.78;
      target.vy = -135;
      target.deathHoldTimer = 0.72;

      const isDramaticKo =
        this.config.mode === 'fight' || target.isBoss || target.team === 'p1';
      if (isDramaticKo) {
        // Slow-Motion dramático + Zoom Punch + Flash branco de impacto no K.O./Chefe!
        this.slowMoTimer = 0.44;
        this.hitstopFrames = 6;
        this.zoomPunch = 0.055;
        this.koFlashFrames = 2;
        this.triggerScreenShake(10, 5);
        soundEngine.playKo(target.team === 'p2');
      }

      if (this.config.mode === 'horde' && target.team === 'p2') {
        this.stageManager.kills += 1;
        this.p1Score += target.isBoss ? 2500 : 350;
        const roll = Math.random();
        if (target.isBoss) {
          this.vfx.spawnLootDrop(target.x - 14, 'health_heart');
          this.vfx.spawnLootDrop(target.x + 14, 'energy_orb');
        } else if (this.p1.hp < this.p1.maxHp * 0.85 && roll < 0.34) {
          this.vfx.spawnLootDrop(target.x, 'health_heart');
        } else if (roll < 0.72) {
          this.vfx.spawnLootDrop(target.x, 'energy_orb');
        }
      }
    } else if (target.superArmorFrames > 0) {
      // Super-Armadura do Golpe Carregado: absorve o impacto sem interromper o socão!
      this.vfx.spawnDamageNumber(target.x, target.y - 72, 'ARMADURA!', '#FFD966');
    } else {
      target.chargeTime = 0;
      target.chargeMaxNotified = false;
      target.vx = resolved.knockbackX;
      if (resolved.knockbackY < 0 && target.y === 0) {
        target.vy = resolved.knockbackY;
      }
      target.hitstunFrames = resolved.hitstunFrames;
      this.setActorState(target, 'hit', true);
    }
  }

  private triggerScreenShake(frames: number, intensityPx: number): void {
    if (!this.screenShakeEnabled) return;
    this.shakeFrames = Math.max(this.shakeFrames, frames);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensityPx);
  }

  private pushAfterimage(actor: FighterActor): void {
    const spec = CHARACTERS_DB[actor.characterId];
    const palSpec = getPaletteSpec(actor.palette);
    this.afterimages.push({
      characterId: actor.characterId,
      palette: actor.palette,
      state: actor.state,
      frameIndex: actor.frameIndex,
      x: Math.round(actor.x),
      y: Math.round(actor.y),
      facing: actor.facing,
      alpha: 0.72,
      color: palSpec.afterimageOverride ?? spec.afterimageColor,
    });
    if (this.afterimages.length > (this.lowFxMode ? 12 : 26)) this.afterimages.shift();
  }

  private decayAfterimages(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 4.2;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }
  }

  private updateHordeSpawns(dt: number): void {
    const alive = this.enemies.filter((e) => e.state !== 'death').length;
    const nextSpawn = this.stageManager.tickSpawn(dt, alive);
    if (nextSpawn) {
      const spawnX = nextSpawn.side === 'right' ? ARENA_HALF_WIDTH - 24 : -(ARENA_HALF_WIDTH - 24);
      const facing: 1 | -1 = nextSpawn.side === 'right' ? -1 : 1;
      const mob = this.createActor(
        `mob_${this.enemyUidCounter++}`,
        nextSpawn.characterId,
        'p2',
        spawnX,
        facing,
        nextSpawn.isBoss
      );
      this.enemies.push(mob);
      this.vfx.spawnBurst(
        spawnX,
        -28,
        CHARACTERS_DB[nextSpawn.characterId].primaryColor,
        '#FFFFFF',
        this.lowFxMode ? 5 : 10
      );
      // BOSS INTRO CINEMATOGRÁFICA sem quebrar continuidade espacial (Skill game-cinematic-storyboard)
      if (nextSpawn.isBoss) {
        this.bossIntroTimer = 1.45;
        this.bossIntroTitle = `⚠ CHEFE · ${CHARACTERS_DB[nextSpawn.characterId].name}`;
        this.triggerScreenShake(8, 3);
        soundEngine.playBossIntro();
      }
    }

    const prog = this.stageManager.checkWaveProgression(alive);
    if (prog.advanced) {
      if (prog.healRatio > 0 && this.p1.hp > 0) {
        const heal = Math.round(this.p1.maxHp * prog.healRatio);
        this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + heal);
        this.vfx.spawnDamageNumber(this.p1.x, -66, `+${heal}`, '#FF4E78');
      }
      soundEngine.playWaveClear();
      this.emitSnapshot();
    }
  }

  private updateHordeEnemyAI(mob: FighterActor, dt: number): void {
    if (mob.hitstunFrames > 0) return;
    const busy = mob.state === 'attack' || mob.state === 'dash' || mob.state.startsWith('special');
    if (busy) return;

    const spec = CHARACTERS_DB[mob.characterId];
    const diff = DIFFICULTY_TUNING[this.config.difficulty];
    const dx = this.p1.x - mob.x;
    const dist = Math.abs(dx);
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    mob.facing = dir;

    if (dist > spec.attackRange * 0.85) {
      const speed = mob.isBoss ? spec.runSpeed * 0.82 : spec.walkSpeed * 1.15;
      mob.vx = dir * speed;
      if (mob.y === 0) this.setActorState(mob, mob.isBoss ? 'run' : 'walk');
    } else {
      mob.vx *= 0.7;
      if (mob.y === 0) this.setActorState(mob, 'idle');
    }

    mob.aiDecisionTimer -= dt;
    if (mob.aiDecisionTimer <= 0) {
      mob.aiDecisionTimer = (mob.isBoss ? 0.42 : 0.65 + Math.random() * 0.45) * diff.aiThinkScale;
      if (mob.isBoss && dist < 240 && mob.specialCooldowns[1] <= 0 && Math.random() < 0.45) {
        if (this.tryStartSpecial(mob, 1)) return;
      }
      if (mob.isBoss && dist < 130 && mob.specialCooldowns[2] <= 0 && Math.random() < 0.35) {
        if (this.tryStartSpecial(mob, 2)) return;
      }
      if (dist <= spec.attackRange && mob.attackCooldown <= 0) {
        this.startBasicAttack(mob);
      }
    }
  }

  private updateReactiveFightAI(cpu: FighterActor, dt: number): void {
    if (cpu.hitstunFrames > 0 || cpu.state === 'death') return;
    const busy = cpu.state === 'attack' || cpu.state === 'dash' || cpu.state.startsWith('special');
    if (busy) return;

    const spec = CHARACTERS_DB[cpu.characterId];
    const diff = DIFFICULTY_TUNING[this.config.difficulty];
    const dx = this.p1.x - cpu.x;
    const dist = Math.abs(dx);
    const dir: 1 | -1 = dx >= 0 ? 1 : -1;
    cpu.facing = dir;

    cpu.aiDecisionTimer -= dt;
    if (cpu.aiDecisionTimer > 0) {
      if (dist > cpu.aiPreferredDist + 24) {
        cpu.vx = dir * spec.runSpeed * 0.88;
        if (cpu.y === 0) this.setActorState(cpu, 'run');
      } else if (dist < cpu.aiPreferredDist - 24 && cpu.aiStrafeDir < 0) {
        cpu.vx = -dir * spec.walkSpeed;
        if (cpu.y === 0) this.setActorState(cpu, 'walk');
      } else {
        cpu.vx *= 0.75;
        if (cpu.y === 0) this.setActorState(cpu, 'idle');
      }
      return;
    }

    cpu.aiDecisionTimer = (0.18 + Math.random() * 0.2) * diff.aiThinkScale;

    const threatClose =
      this.vfx.projectiles.some((p) => p.team === 'p1' && Math.abs(p.x - cpu.x) < 110) ||
      (this.p1.state.startsWith('special') && dist < 180);

    if (threatClose && cpu.dashCooldown <= 0 && Math.random() < 0.62) {
      this.startDash(cpu, Math.random() < 0.55 ? (-dir as 1 | -1) : dir);
      return;
    }

    if (dist < 190 && cpu.specialCooldowns[2] <= 0 && Math.random() < 0.44) {
      if (this.tryStartSpecial(cpu, 2)) return;
    }
    if (dist > 60 && dist < 290 && cpu.specialCooldowns[1] <= 0 && Math.random() < 0.52) {
      if (this.tryStartSpecial(cpu, 1)) return;
    }
    if (dist < 175 && cpu.specialCooldowns[0] <= 0 && Math.random() < 0.52) {
      if (this.tryStartSpecial(cpu, 0)) return;
    }
    if (dist <= spec.attackRange && cpu.attackCooldown <= 0) {
      this.startBasicAttack(cpu);
      cpu.aiStrafeDir = Math.random() < 0.4 ? -1 : 1;
      return;
    }
    if (dist > 220 && cpu.dashCooldown <= 0 && Math.random() < 0.35) {
      this.startDash(cpu, dir);
      return;
    }

    cpu.aiStrafeDir = Math.random() < 0.35 ? -1 : 1;
  }

  private checkOutcome(): void {
    // Aguarda o final do Slow-Mo dramático antes de exibir o modal de K.O.
    if (this.slowMoTimer > 0.05) return;

    const finalRank = computeComboRank(this.p1MaxCombo);
    if (this.p1.hp <= 0) {
      this.outcome = {
        victory: false,
        headline: this.config.mode === 'fight' ? 'DERROTA · K.O.' : 'GAME OVER',
        detail:
          this.config.mode === 'fight'
            ? `VENCEDOR: ${CHARACTERS_DB[this.config.p2Id].name}`
            : `FASE ${this.stageManager.stageIndex + 1} · ONDA ${this.stageManager.waveIndex + 1} · ${this.stageManager.kills} ABATES`,
        rank: finalRank,
        score: this.p1Score,
      };
      this.emitSnapshot();
      return;
    }

    if (this.config.mode === 'fight' && this.enemies[0] && this.enemies[0].hp <= 0) {
      this.outcome = {
        victory: true,
        headline: 'VITÓRIA · K.O.!',
        detail: `CAMPEÃO: ${CHARACTERS_DB[this.config.p1Id].name} (${Math.round(this.matchSeconds)}s)`,
        rank: finalRank,
        score: this.p1Score + 2000,
      };
      this.emitSnapshot();
      return;
    }

    if (this.config.mode === 'horde' && this.stageManager.allStagesCleared) {
      this.outcome = {
        victory: true,
        headline: 'HORDAS ANIQUILADAS!',
        detail: `TODAS AS ${STAGES.length} FASES VENCIDAS · ${this.stageManager.kills} ABATES`,
        rank: finalRank,
        score: this.p1Score + 5000,
      };
      this.emitSnapshot();
    }
  }

  private emitSnapshot(): void {
    const p1Spec = CHARACTERS_DB[this.p1.characterId];
    const p2Actor = this.config.mode === 'fight' ? this.enemies[0] : undefined;
    const stage = this.stageManager.currentStage;
    const alive = this.enemies.filter((e) => e.state !== 'death').length;

    this.config.onSnapshot({
      mode: this.config.mode,
      opponentType: this.config.opponentType,
      difficulty: this.config.difficulty,
      p1: {
        characterId: this.p1.characterId,
        name: p1Spec.name,
        hp: Math.ceil(this.p1.hp),
        trailHp: Math.ceil(this.p1.trailHp),
        maxHp: this.p1.maxHp,
        energy: Math.round(this.p1.energy),
        maxEnergy: this.p1.maxEnergy,
        overdriveReady: this.p1.energy >= this.p1.maxEnergy,
        chargeRatio:
          this.p1.chargeTime >= CHARGE_START_SEC
            ? Math.min(
                1,
                (this.p1.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
              )
            : 0,
        dashCd: this.p1.dashCooldown,
        dashMaxCd: p1Spec.dashCooldown * this.p1CooldownBonus,
        specialCds: [...this.p1.specialCooldowns] as [number, number, number],
        specialMaxCds: [
          p1Spec.specials[0].cooldown * this.p1CooldownBonus,
          p1Spec.specials[1].cooldown * this.p1CooldownBonus,
          p1Spec.specials[2].cooldown * this.p1CooldownBonus,
        ],
        comboCount: this.p1Combo,
        comboRank: computeComboRank(this.p1Combo),
        score: this.p1Score,
      },
      p2: p2Actor
        ? {
            characterId: p2Actor.characterId,
            name: CHARACTERS_DB[p2Actor.characterId].name,
            hp: Math.ceil(p2Actor.hp),
            trailHp: Math.ceil(p2Actor.trailHp),
            maxHp: p2Actor.maxHp,
            energy: Math.round(p2Actor.energy),
            maxEnergy: p2Actor.maxEnergy,
            comboCount: this.p2Combo,
          }
        : undefined,
      horde: {
        stageIndex: this.stageManager.stageIndex,
        stageName: stage.name,
        totalStages: STAGES.length,
        waveIndex: this.stageManager.waveIndex,
        totalWaves: stage.waves.length,
        kills: this.stageManager.kills,
        remainingEnemies: alive + this.stageManager.remainingInQueue,
        bannerText: this.stageManager.bannerText,
        bannerTimer: this.stageManager.bannerTimer,
        pendingUpgrade: this.stageManager.pendingStageUpgrade,
        upgradeChoices: HORDE_UPGRADES,
      },
      matchSeconds: this.matchSeconds,
      outcome: this.outcome,
    });
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    // Micro Zoom Punch cinematográfico em Ultimates / Overdrive / K.O.
    if (this.zoomPunch > 0.002) {
      const z = 1 + this.zoomPunch;
      ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
      ctx.scale(z, z);
      ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.5);
    }

    if (this.shakeFrames > 0) {
      const sx = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);
      const sy = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);
      ctx.translate(sx, sy);
    }

    const camInt = Math.round(this.cameraX);
    const camYInt = Math.round(this.cameraY);
    const theme: ArenaTheme =
      this.config.mode === 'horde'
        ? this.stageManager.currentStage.arenaTheme
        : this.config.fightTheme;

    const allActors = [...this.enemies, this.p1];
    const shadows: PixelShadowSpec[] = allActors.map((a) => ({
      x: Math.round(a.x),
      y: Math.round(a.y),
      width:
        CHARACTERS_DB[a.characterId].sizeTier === 'boss'
          ? 44
          : CHARACTERS_DB[a.characterId].sizeTier === 'minion'
            ? 24
            : 34,
      accentColor: CHARACTERS_DB[a.characterId].primaryColor,
    }));

    const renderDt = this.paused ? 0 : this.slowMoTimer > 0 ? FIXED_DT * 0.28 : FIXED_DT;
    this.arena.renderBackground(ctx, camInt, renderDt, theme, shadows, camYInt);

    // Super-Flash: escurece o fundo mantendo o lutador aceso (Skill game-cinematic-storyboard)
    if (this.superFlashFrames > 0) {
      ctx.fillStyle = 'rgba(7, 3, 18, 0.56)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      const focusX = Math.round(this.superFlashX - camInt + LOGICAL_WIDTH * 0.5);
      const focusY = Math.round(GROUND_Y - 38);
      const ringR = Math.round(18 + (20 - this.superFlashFrames) * 5);
      ctx.strokeStyle = this.superFlashColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(focusX - ringR, focusY - ringR, ringR * 2, ringR * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeRect(
        focusX - Math.round(ringR * 0.6),
        focusY - Math.round(ringR * 0.6),
        Math.round(ringR * 1.2),
        Math.round(ringR * 1.2)
      );
    }

    for (const af of this.afterimages) {
      this.drawPixelAfterimage(ctx, af, camInt);
    }

    for (const enemy of this.enemies) {
      this.drawNormalizedActor(ctx, enemy, camInt);
    }
    this.drawNormalizedActor(ctx, this.p1, camInt);

    this.vfx.render(ctx, camInt);
    this.arena.renderForegroundParallax(ctx, camInt, renderDt, camYInt, this.lowFxMode);

    // Barras cinematográficas pixeladas em Super-Flash ou Boss Intro (continuidade espacial 100%)
    if (this.superFlashFrames > 0 || this.bossIntroTimer > 0) {
      const barH = this.superFlashFrames > 0 ? 22 : Math.round(Math.min(18, this.bossIntroTimer * 28));
      ctx.fillStyle = '#07040F';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, barH);
      ctx.fillRect(0, LOGICAL_HEIGHT - barH, LOGICAL_WIDTH, barH);
      ctx.fillStyle = this.superFlashFrames > 0 ? this.superFlashColor : '#FF3864';
      ctx.fillRect(0, barH, LOGICAL_WIDTH, 2);
      ctx.fillRect(0, LOGICAL_HEIGHT - barH - 2, LOGICAL_WIDTH, 2);

      const label = this.superFlashFrames > 0 ? this.superFlashLabel : this.bossIntroTitle;
      if (label) {
        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(label, LOGICAL_WIDTH * 0.5 + 2, 15);
        ctx.fillStyle = this.superFlashFrames > 0 ? '#FFF2B2' : '#FF70C2';
        ctx.fillText(label, LOGICAL_WIDTH * 0.5, 13);
        ctx.textAlign = 'start';
      }
    }

    // Flash dramático de 2 frames no instante do K.O. / Morte de Chefe
    if (this.koFlashFrames > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();
  }

  private drawPixelAfterimage(
    ctx: CanvasRenderingContext2D,
    af: PixelAfterimage,
    camInt: number
  ): void {
    const char = spriteNormalizer.getCharacter(af.characterId);
    if (!char) return;
    const sheet = char.sheets[af.state];
    const frame = sheet.frames[af.frameIndex % sheet.frames.length];
    const tinted = spriteNormalizer.getTintedAfterimage(
      af.characterId,
      af.state,
      af.frameIndex,
      af.color
    );
    if (!frame || !tinted) return;

    const sx = Math.round(af.x - camInt + LOGICAL_WIDTH * 0.5);
    const sy = Math.round(GROUND_Y + af.y);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = Math.max(0, Math.min(0.6, af.alpha));
    ctx.translate(sx, sy);
    ctx.scale(af.facing, 1);
    ctx.drawImage(tinted, -frame.anchorOffsetX, -frame.anchorOffsetY);
    ctx.restore();
  }

  private drawNormalizedActor(
    ctx: CanvasRenderingContext2D,
    actor: FighterActor,
    camInt: number
  ): void {
    const char = spriteNormalizer.getCharacter(actor.characterId);
    if (!char) return;
    const sheet = char.sheets[actor.state];
    const frame = sheet.frames[actor.frameIndex % sheet.frames.length];
    if (!frame) return;

    const sx = Math.round(actor.x - camInt + LOGICAL_WIDTH * 0.5);
    const sy = Math.round(GROUND_Y + actor.y);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(sx, sy);
    ctx.scale(actor.facing, 1);

    if (actor.invulnFrames > 0 && actor.invulnFrames % 4 < 2 && actor.hitFlashFrames === 0) {
      ctx.globalAlpha = 0.55;
    }

    const palFrame =
      spriteNormalizer.getPalettedFrame(
        actor.characterId,
        actor.state,
        actor.frameIndex,
        actor.palette
      ) ?? frame.canvas;
    const imgToDraw = actor.hitFlashFrames > 0 ? frame.whiteFlashCanvas : palFrame;
    ctx.drawImage(imgToDraw, -frame.anchorOffsetX, -frame.anchorOffsetY);
    ctx.restore();

    // Barra e aura diegética de Golpe Carregado (Socão) em 32-bit pixel art!
    if (actor.chargeTime >= CHARGE_START_SEC && actor.state !== 'death') {
      const cRatio = Math.min(
        1,
        (actor.chargeTime - CHARGE_START_SEC) / (CHARGE_MAX_SEC - CHARGE_START_SEC)
      );
      const isMax = cRatio >= 1;
      const bw = 34;
      const bh = 4;
      const bx = Math.round(sx - bw * 0.5);
      const by = Math.round(sy - frame.anchorOffsetY - 10);

      // Moldura de aura pixelada pulsante em volta do lutador
      const pulse = Math.round(Math.sin(this.matchSeconds * 28) * 2);
      ctx.strokeStyle = isMax ? '#54FFE8' : '#FFD966';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        sx - 18 - pulse,
        sy - Math.round(frame.anchorOffsetY * 0.9) - pulse,
        36 + pulse * 2,
        Math.round(frame.anchorOffsetY * 0.9) + pulse
      );

      // Medidor diegético acima da cabeça
      ctx.fillStyle = '#000000';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#1E1233';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = isMax ? '#54FFE8' : cRatio > 0.55 ? '#FFD966' : '#FF8C00';
      ctx.fillRect(bx, by, Math.round(bw * cRatio), bh);
    }

    if (this.config.mode === 'horde' && actor.team === 'p2' && actor.hp > 0) {
      const bw = actor.isBoss ? 50 : 28;
      const bh = actor.isBoss ? 5 : 4;
      const bx = Math.round(sx - bw * 0.5);
      const by = Math.round(sy - frame.anchorOffsetY - 8);
      const ratio = Math.max(0, Math.min(1, actor.hp / actor.maxHp));

      ctx.fillStyle = '#000000';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#2B1420';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = actor.isBoss ? '#FF2A9D' : '#FF4E78';
      ctx.fillRect(bx, by, Math.round(bw * ratio), bh);
    }
  }
}
