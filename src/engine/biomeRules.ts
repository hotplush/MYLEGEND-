import type { StageCrystal, StageHazardConfig, StagePlatform } from '../types/game';
import type { StageRule } from '../data/stageRules';
import type { Random } from './dice';
import { CRYSTAL_COLOR, type PixelVfxSystem } from './vfxSystem';

/** Faz a regra de um bioma acontecer (`src/data/stageRules.ts`). Uma por cenário; recomeça a cada onda. */
export class BiomeRules {
  /** Onde dá para pisar agora */
  public platforms: StagePlatform[];
  /** Todas, com o aviso e a transparência de quem está sumindo ou voltando */
  public readonly drawn: StagePlatform[];
  private sinking = -1;
  private sinkTimer = 0;
  private poolTimer = 2;
  private jetTimer: number;
  /** Jatos que ainda faltam na sequência atual */
  private jetsLeft = 0;
  private swapTimer: number;
  private readonly regrowing: Array<Pick<StageCrystal, 'x' | 'reward'> & { in: number }> = [];

  constructor(
    public readonly rule: StageRule,
    stage: StageHazardConfig,
    private readonly vfx: PixelVfxSystem,
    private readonly random: Random
  ) {
    this.drawn = stage.platforms.map((p) => ({ ...p }));
    this.platforms = this.drawn;
    this.jetTimer = rule.jets?.every ?? 0;
    this.swapTimer = rule.crystals?.swap ?? 0;
    this.sinkTimer = rule.sinking?.up ?? 0;
  }

  /** `heroes` = posição de quem luta, para o perigo nascer perto de alguém. */
  public step(dt: number, heroes: ReadonlyArray<{ x: number }>, arenaHalf: number): void {
    const { crystals, pools, sinking, jets } = this.rule;
    const aim = () => heroes[Math.floor(this.random() * heroes.length)]?.x ?? 0;

    if (crystals) this.stepCrystals(dt, crystals.swap);
    if (pools) this.stepPools(dt, pools, aim);
    if (sinking) this.stepPlatforms(dt, sinking);
    if (jets) this.stepJets(dt, jets, aim, arenaHalf);
  }

  public crystalBroken({ x, reward }: StageCrystal): void {
    const wait = this.rule.crystals?.regrow;
    if (wait) this.regrowing.push({ x, reward, in: wait });
  }

  private stepCrystals(dt: number, swap?: number): void {
    for (let i = this.regrowing.length - 1; i >= 0; i--) {
      const c = this.regrowing[i];
      c.in -= dt;
      if (c.in > 0) continue;
      this.regrowing.splice(i, 1);
      this.vfx.spawnCrystal(c.x, c.reward);
      this.vfx.spawnBurst(c.x, -34, CRYSTAL_COLOR[c.reward], '#FFFFFF', 10);
    }
    if (!swap) return;
    this.swapTimer -= dt;
    if (this.swapTimer > 0) return;
    this.swapTimer += swap;
    for (const c of this.vfx.crystals) {
      c.reward = c.reward === 'heal' ? 'cooldown_reset' : 'heal';
      c.color = CRYSTAL_COLOR[c.reward];
      c.hitFlash = 5;
    }
  }

  private stepPools(dt: number, cfg: NonNullable<StageRule['pools']>, aim: () => number): void {
    for (let i = this.vfx.pools.length - 1; i >= 0; i--) {
      const pool = this.vfx.pools[i];
      if (pool.warn > 0) pool.warn -= dt;
      else pool.life -= dt;
      if (pool.life <= 0) this.vfx.pools.splice(i, 1);
    }
    if (this.vfx.pools.length > 0) return;
    this.poolTimer -= dt;
    if (this.poolTimer > 0) return;
    this.poolTimer = cfg.off;
    this.vfx.pools.push({ x: Math.round(aim()), radius: cfg.radius, warn: cfg.warn, warnMax: cfg.warn, life: cfg.on, maxLife: cfg.on, slow: cfg.slow });
  }

  private stepPlatforms(dt: number, cfg: NonNullable<StageRule['sinking']>): void {
    this.sinkTimer -= dt;
    const now = this.drawn[this.sinking];
    if (now?.fade !== undefined && !now.warn) {
      // Reaparece aos poucos, mas só segura quando está inteira
      now.fade = this.sinkTimer < 0.5 ? 0.45 * (1 - Math.max(0, this.sinkTimer) / 0.5) : 0;
    }
    if (this.sinkTimer > 0) return;
    if (now?.warn) {
      now.warn = false;
      now.fade = 0;
      this.sinkTimer = cfg.down;
      this.platforms = this.drawn.filter((p) => p !== now);
      this.vfx.spawnBurst(now.x, now.y, '#FF5A4E', '#FFD166', 12);
    } else if (now?.fade !== undefined) {
      now.fade = undefined;
      this.sinkTimer = cfg.up;
      this.platforms = this.drawn;
    } else {
      this.sinking = (this.sinking + 1) % this.drawn.length;
      this.drawn[this.sinking].warn = true;
      this.sinkTimer = cfg.warn;
    }
  }

  private stepJets(dt: number, cfg: NonNullable<StageRule['jets']>, aim: () => number, arenaHalf: number): void {
    this.jetTimer -= dt;
    if (this.jetTimer > 0) return;
    const inside = (x: number) => Math.abs(x) <= arenaHalf - 10;
    if (cfg.sides) {
      const x = aim();
      // Encostado na parede, o lado de fora não existe: puxar o fogo para dentro acertaria quem está certo
      for (const side of [-cfg.sides, cfg.sides]) if (inside(x + side)) this.vfx.spawnEruption(x + side, cfg.damage);
      this.jetTimer = cfg.every;
      return;
    }
    if (this.jetsLeft === 0) this.jetsLeft = cfg.count ?? 1;
    this.vfx.spawnEruption(aim(), cfg.damage);
    this.jetsLeft -= 1;
    this.jetTimer = this.jetsLeft > 0 ? (cfg.gap ?? 0.5) : cfg.every;
  }
}
