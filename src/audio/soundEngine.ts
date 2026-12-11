/**
 * ============================================================================
 * MYLEGEND — MOTOR DE ÁUDIO VISCERAL MULTICAMADA + HÍBRIDO (.ogg / Web Audio)
 * ============================================================================
 * Sprint 1 — Pacote "Estalo e Euforia":
 * 1. Camada 1 (CRACK): transiente agudo de 25ms (2.4–5.5 kHz) para o "estalo".
 * 2. Camada 2 (BODY): timbre metálico/plasma com micro-variação de pitch (±8%).
 * 3. Camada 3 (SUB-BASS): punch grave (95Hz -> 32Hz) com peso físico nos alto-falantes.
 * 4. Escalada Pentatônica de Combo: cada hit consecutivo sobe um grau musical!
 * 5. Trilha Sonora 32-Bit Procedural (BGM ON/OFF) + Hook para samples .ogg/.wav.
 */

const PENTATONIC_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
  1567.98,// G6
  1760.0, // A6
  2093.0, // C7
];

// Baixo pulsante 32-bit dark-arcade (A minor / Phrygian)
const BGM_BASS_NOTES = [
  110.0, 110.0, 130.81, 110.0, 146.83, 110.0, 130.81, 116.54,
  110.0, 110.0, 164.81, 146.83, 130.81, 116.54, 98.0, 103.83,
];

const BGM_ARP_NOTES = [
  440.0, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25,
  440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25,
];

class VisceralSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private bgmEnabled = true;
  private noiseBuffer: AudioBuffer | null = null;
  private sampleCache = new Map<string, AudioBuffer>();

  // Scheduler leve para BGM 32-bit procedural
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  private ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private randPitch(spread = 0.08): number {
    return 1 - spread + Math.random() * spread * 2;
  }

  /**
   * Permite plugar arquivos .ogg/.wav reais no futuro sem mudar chamadas do motor.
   */
  public async loadSample(key: string, url: string): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      const arr = await resp.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.sampleCache.set(key, decoded);
    } catch {
      // Fallback silencioso para síntese multicamada
    }
  }

  private tryPlaySample(key: string, volume = 0.4, pitchSpread = 0.08): boolean {
    if (this.sfxMuted) return true;
    const ctx = this.ensureContext();
    const buf = this.sampleCache.get(key);
    if (!ctx || !buf) return false;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = this.randPitch(pitchSpread);
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    return true;
  }

  public isMuted(): boolean {
    return this.sfxMuted;
  }

  public toggleMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled) {
      this.stopBattleBgm();
    } else if (this.bgmPlaying) {
      this.startBgmLoop();
    }
    return this.bgmEnabled;
  }

  public vibrate(ms: number | number[]): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignora caso navegador bloqueie vibração
      }
    }
  }

  /**
   * Inicia trilha sonora 32-bit chiptune/synthwave em 136 BPM (16th notes ~110ms)
   */
  public startBattleBgm(): void {
    this.bgmPlaying = true;
    if (!this.bgmEnabled) return;
    this.startBgmLoop();
  }

  public stopBattleBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public endBattleBgm(): void {
    this.bgmPlaying = false;
    this.stopBattleBgm();
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || this.sfxMuted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const step = this.bgmStep % 16;
      this.bgmStep++;

      // 1. Baixo square/saw filtrado (pulso drive 32-bit)
      const bassOsc = ctx.createOscillator();
      const bassFilter = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(BGM_BASS_NOTES[step], now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(step % 4 === 0 ? 520 : 340, now);
      bassGain.gain.setValueAtTime(0.045, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.115);

      // 2. Arpejo chiptune sutil em colcheias
      if (step % 2 === 0) {
        const arpOsc = ctx.createOscillator();
        const arpGain = ctx.createGain();
        arpOsc.type = 'square';
        arpOsc.frequency.setValueAtTime(BGM_ARP_NOTES[step], now);
        arpGain.gain.setValueAtTime(0.018, now);
        arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        arpOsc.connect(arpGain);
        arpGain.connect(ctx.destination);
        arpOsc.start(now);
        arpOsc.stop(now + 0.095);
      }

      // 3. Kick grave nos tempos fortes (0, 4, 8, 12) + Hi-hat nos contratempo
      if (step % 4 === 0) {
        const kOsc = ctx.createOscillator();
        const kGain = ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(118, now);
        kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.085);
        kGain.gain.setValueAtTime(0.07, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        kOsc.connect(kGain);
        kGain.connect(ctx.destination);
        kOsc.start(now);
        kOsc.stop(now + 0.1);
      } else if (step % 2 === 1) {
        const hh = ctx.createBufferSource();
        hh.buffer = this.getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6800, now);
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.018, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        hh.connect(hp);
        hp.connect(hg);
        hg.connect(ctx.destination);
        hh.start(now);
        hh.stop(now + 0.035);
      }
    }, 115);
  }

  public playUiClick(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1320 * this.randPitch(0.03), now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.038);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playUiConfirm(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [587.33, 880, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playModeSwitch(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Whoosh de lâmina/garra no Startup com micro-variação de pitch
   */
  public playSwing(heavy: boolean, isFinisher = false): void {
    if (this.tryPlaySample(isFinisher ? 'swing_finisher' : heavy ? 'swing_heavy' : 'swing_light', 0.36)) {
      return;
    }
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.09);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((heavy ? 720 : 1850) * p, now);
    bp.frequency.exponentialRampToValueAtTime((isFinisher ? 140 : heavy ? 210 : 480) * p, now + (isFinisher ? 0.19 : 0.11));
    bp.Q.value = isFinisher ? 1.5 : 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(isFinisher ? 0.26 : heavy ? 0.2 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.21 : 0.12));

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.22);
  }

  /**
   * IMPACTO VISCERAL EM 3 CAMADAS + ESCALADA PENTATÔNICA DE COMBO!
   * - Camada 1 (CRACK): estalo agudo instantâneo (2.8–5.2 kHz, 26ms)
   * - Camada 2 (BODY): timbre lava/metal ou neon/plasma com pitch aleatório ±8%
   * - Camada 3 (SUB-BASS): grave 95Hz -> 32Hz que dá peso tátil
   * - Camada 4 (COMBO DOPAMINA): ping pentatônico subindo com o comboCount!
   */
  public playHit(
    style: 'lava' | 'neon',
    heavy: boolean,
    comboCount = 1,
    isFinisher = false
  ): void {
    this.vibrate(isFinisher ? 18 : heavy ? 14 : 7);
    if (this.tryPlaySample(isFinisher ? 'hit_finisher' : heavy ? 'hit_heavy' : 'hit_light', 0.45)) {
      return;
    }
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = this.randPitch(0.08);
    const power = isFinisher ? 1.32 : heavy ? 1.15 : 0.85;

    // CAMADA 1: CRACK (Estalo agudo nos primeiros 28ms)
    const crackNoise = ctx.createBufferSource();
    crackNoise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime((style === 'neon' ? 3200 : 2200) * pitch, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.26 * power, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    crackNoise.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(ctx.destination);
    crackNoise.start(now);
    crackNoise.stop(now + 0.036);

    // CAMADA 2: BODY (Carne / Metal / Plasma)
    const bodyOsc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    bodyOsc.type = style === 'lava' ? 'sawtooth' : 'square';
    bodyOsc.frequency.setValueAtTime((style === 'lava' ? 210 : 420) * pitch, now);
    bodyOsc.frequency.exponentialRampToValueAtTime((style === 'lava' ? 58 : 115) * pitch, now + (isFinisher ? 0.16 : 0.1));
    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.setValueAtTime(style === 'lava' ? 920 : 1650, now);
    bodyFilter.Q.value = 1.6;
    bodyGain.gain.setValueAtTime(0.2 * power, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.17 : 0.11));
    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.18);

    // CAMADA 3: SUB-BASS THUMP (Peso físico no peito/alto-falantes)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isFinisher ? 112 : heavy ? 96 : 84, now);
    subOsc.frequency.exponentialRampToValueAtTime(30, now + (isFinisher ? 0.22 : 0.13));
    subGain.gain.setValueAtTime(0.28 * power, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.24 : 0.14));
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.25);

    // CAMADA 4: ESCALADA PENTATÔNICA DE COMBO (Euforia progressiva!)
    if (comboCount >= 2) {
      const idx = Math.min(PENTATONIC_HZ.length - 1, comboCount - 2);
      const pingOsc = ctx.createOscillator();
      const pingGain = ctx.createGain();
      pingOsc.type = 'triangle';
      pingOsc.frequency.setValueAtTime(PENTATONIC_HZ[idx], now + 0.01);
      pingGain.gain.setValueAtTime(Math.min(0.14, 0.055 + comboCount * 0.006), now + 0.01);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      pingOsc.connect(pingGain);
      pingGain.connect(ctx.destination);
      pingOsc.start(now + 0.01);
      pingOsc.stop(now + 0.15);
    }
  }

  public playSpecial(style: 'lava' | 'neon', tier: 1 | 2 | 3, overdrive = false): void {
    this.vibrate(tier === 3 || overdrive ? [16, 20, 28] : 14);
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.05);

    // Sub-bass de carga/disparo
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 * p, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    subG.gain.setValueAtTime(overdrive ? 0.34 : 0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.44);

    // Feixe / energia assinatura
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (style === 'lava') {
      osc.type = 'sawtooth';
      osc2.type = 'square';
      osc.frequency.setValueAtTime((130 + tier * 28) * p, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.36 + tier * 0.07);
      osc2.frequency.setValueAtTime((260 + tier * 42) * p, now);
      osc2.frequency.exponentialRampToValueAtTime(64, now + 0.34);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.42);
    } else {
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime((920 + tier * 180) * p, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.3 + tier * 0.06);
      osc2.frequency.setValueAtTime(1480 * p, now);
      osc2.frequency.exponentialRampToValueAtTime(520, now + 0.26);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, now);
      filter.Q.value = 1.9;
    }

    gain.gain.setValueAtTime(overdrive ? 0.24 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4 + tier * 0.08);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.52);
    osc2.stop(now + 0.52);

    // Estalo elétrico extra no Overdrive!
    if (overdrive) {
      [1046.5, 1318.5, 1567.98].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        const t = now + i * 0.03;
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.15);
      });
    }
  }

  public playDash(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.07);

    // Ruído curto + varredura rápida de ar
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 * p, now);
    bp.frequency.exponentialRampToValueAtTime(420 * p, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.13);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 * p, now);
    osc.frequency.exponentialRampToValueAtTime(760 * p, now + 0.075);
    og.gain.setValueAtTime(0.11, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playLootPickup(kind: 'health_heart' | 'energy_orb'): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = kind === 'health_heart' ? [523.25, 659.25, 1046.5] : [659.25, 880, 1318.51];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const t = now + i * 0.035;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.18);
    });
  }

  public playWaveClear(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  /**
   * Drop cinematográfico de Slow-Motion no K.O. ou morte de Chefe!
   */
  public playKo(victory: boolean): void {
    this.vibrate([25, 30, 45]);
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Impacto Sub-Bass Slow-Mo Drop (120Hz -> 24Hz em 0.55s!)
    const drop = ctx.createOscillator();
    const dropG = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(124, now);
    drop.frequency.exponentialRampToValueAtTime(24, now + 0.52);
    dropG.gain.setValueAtTime(0.36, now);
    dropG.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    drop.connect(dropG);
    dropG.connect(ctx.destination);
    drop.start(now);
    drop.stop(now + 0.6);

    // Fanfarra ou acorde de K.O.
    const seq = victory ? [523.25, 659.25, 783.99, 1046.5] : [293.66, 246.94, 196, 130.81];
    seq.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      const t = now + 0.14 + idx * 0.1;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }
}

export const soundEngine = new VisceralSoundEngine();
