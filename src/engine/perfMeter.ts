/** Guarda uns 7 s de quadros a 144 por segundo: sobra para a janela de 5 s. */
const RING = 1024;
/** Histograma de 1 em 1 ms; tudo acima disto cai na última faixa. */
const MAX_BIN = 250;
/** Acima disto (menos de 20 quadros por segundo) a pessoa sente a travada. */
const SLOW_FRAME_MS = 50;

export interface PerfLive {
  fps: number;
  /** Pior quadro dos últimos 5 s */
  worstMs: number;
  logicMs: number;
  drawMs: number;
  enemies: number;
  effects: number;
}

export interface PerfSummary {
  seconds: number;
  avgFps: number;
  /** 5% dos quadros demoraram isto ou mais */
  p95Ms: number;
  worstMs: number;
  slowFrames: number;
  logicMs: number;
  drawMs: number;
  maxEnemies: number;
  maxEffects: number;
}

/**
 * Mede a fluidez de uma luta. Não cria objeto por quadro nem usa sorteio: medir não muda a luta.
 * `logicMs` e `drawMs` são o trabalho do processador; o que a placa de vídeo demora só aparece no
 * tempo total do quadro.
 */
export class PerfMeter {
  private readonly total = new Float32Array(RING);
  private readonly logic = new Float32Array(RING);
  private readonly draw = new Float32Array(RING);
  private readonly bins = new Uint32Array(MAX_BIN + 1);
  private frames = 0;
  private totalMs = 0;
  private logicSum = 0;
  private drawSum = 0;
  private worst = 0;
  private slow = 0;
  private enemies = 0;
  private effects = 0;
  private maxEnemies = 0;
  private maxEffects = 0;

  public frame(totalMs: number, logicMs: number, drawMs: number, enemies: number, effects: number): void {
    const i = this.frames % RING;
    this.total[i] = totalMs;
    this.logic[i] = logicMs;
    this.draw[i] = drawMs;
    this.frames += 1;
    this.totalMs += totalMs;
    this.logicSum += logicMs;
    this.drawSum += drawMs;
    this.bins[Math.min(MAX_BIN, Math.round(totalMs))] += 1;
    if (totalMs > this.worst) this.worst = totalMs;
    if (totalMs > SLOW_FRAME_MS) this.slow += 1;
    this.enemies = enemies;
    this.effects = effects;
    if (enemies > this.maxEnemies) this.maxEnemies = enemies;
    if (effects > this.maxEffects) this.maxEffects = effects;
  }

  /** O agora: médias do último segundo e o pior quadro dos últimos 5. */
  public live(): PerfLive {
    let count = 0;
    let ms = 0;
    let logic = 0;
    let draw = 0;
    let worst = 0;
    let span = 0;
    for (let back = 1; back <= Math.min(this.frames, RING) && span < 5000; back++) {
      const i = (this.frames - back) % RING;
      span += this.total[i];
      worst = Math.max(worst, this.total[i]);
      if (ms < 1000) {
        count += 1;
        ms += this.total[i];
        logic += this.logic[i];
        draw += this.draw[i];
      }
    }
    return {
      fps: ms > 0 ? (count * 1000) / ms : 0,
      worstMs: worst,
      logicMs: count ? logic / count : 0,
      drawMs: count ? draw / count : 0,
      enemies: this.enemies,
      effects: this.effects,
    };
  }

  /** A luta inteira. */
  public summary(): PerfSummary {
    let p95Ms = 0;
    for (let bin = MAX_BIN, seen = 0; bin >= 0 && this.frames > 0; bin--) {
      seen += this.bins[bin];
      if (seen >= this.frames * 0.05) {
        p95Ms = bin;
        break;
      }
    }
    const n = Math.max(1, this.frames);
    return {
      seconds: this.totalMs / 1000,
      avgFps: this.totalMs > 0 ? (this.frames * 1000) / this.totalMs : 0,
      p95Ms,
      worstMs: this.worst,
      slowFrames: this.slow,
      logicMs: this.logicSum / n,
      drawMs: this.drawSum / n,
      maxEnemies: this.maxEnemies,
      maxEffects: this.maxEffects,
    };
  }
}
