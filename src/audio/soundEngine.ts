/**
 * ============================================================================
 * MYLEGEND — MOTOR DE ÁUDIO VISCERAL 2.0 (GAME-AUDIO + SOUND-DESIGN SKILLS)
 * ============================================================================
 * Arquitetura profissional de estúdio:
 * 1. Priority-Based Dynamic Mixing: Master Compressor + SFX Bus (com saturação
 *    suave para alto-falantes mobile) + BGM Bus com Sidechain Bus Ducking!
 * 2. Cadeia de Impacto em 4 Camadas + FM + Round-Robin:
 *    - Transient/Crack (3.2–5.4 kHz, 26ms) para resposta de 50ms
 *    - Character FM (modulação metálica/plasma com corte de lama em 250–380 Hz)
 *    - Sub-Bass Body (52–88 Hz com peso físico limpo)
 *    - Sweetener Pentatônico de Combo (euforia crescente!)
 * 3. Áudio Espacial 2D (StereoPannerNode): golpes/feixes à esquerda ou direita
 *    da arena soam nos canais estéreo correspondentes do tablet.
 * 4. Música Adaptativa Vertical (3 Camadas):
 *    - Nível 0: Base 32-bit (Baixo + Arp + Kick/Hat)
 *    - Nível 1: Combate Aquecido / Combo 5+ (adiciona Snare + drive)
 *    - Nível 2: Chefe / Clímax / HP Crítico (adiciona Lead heróico + hats duplos)
 * 5. Voice Count Management (limite de 14 vozes simultâneas) + Pause limpo + Haptics ON/OFF.
 */

import { saveManager } from '../engine/saveManager';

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

const BGM_BASS_NOTES = [
  110.0, 110.0, 130.81, 110.0, 146.83, 110.0, 130.81, 116.54,
  110.0, 110.0, 164.81, 146.83, 130.81, 116.54, 98.0, 103.83,
];

const BGM_ARP_NOTES = [
  440.0, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25,
  440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25,
];

const BGM_CLIMAX_LEAD = [
  880.0, 0, 1046.5, 987.77, 880.0, 0, 783.99, 880.0,
  1046.5, 0, 1174.66, 1046.5, 987.77, 880.0, 783.99, 659.25,
];

const MAX_ACTIVE_VOICES = 14;

/** Efeitos gravados (Kenney, CC0). Gerados por `scripts/build_sfx.py`. */
const SFX_VARIANTS: Record<string, number> = {
  hit_light: 4,
  hit_heavy: 3,
  hit_finisher: 3,
  swing_light: 3,
  swing_heavy: 3,
  swing_finisher: 1,
  dash: 2,
  block: 3,
  crystal: 2,
  footstep: 5,
  land: 3,
};
const SFX_SINGLES = [
  'charge_tick', 'charge_max', 'charge_release', 'parry', 'guard_crush', 'ko', 'perfect_dodge',
  'super_flash', 'boss_intro', 'boss_phase', 'loot_heal', 'loot_energy', 'loot_item', 'wave_clear',
  'ui_click', 'ui_confirm', 'ui_switch',
];
/** Um som próprio por golpe especial: `sp_<personagem>_<1|2|3>`. */
const SPECIAL_CHARACTERS = [
  'soul_reaper', 'musg', 'curupira', 'cuca', 'neon_crab', 'reaper_boss',
  'crab_drone', 'crab_medium', 'crab_giant',
];
/** Inimigos da Horda repetem o mesmo golpe nos três espaços: um som cada (`sp_<inimigo>`). */
const HORDE_ENEMIES = ['bucha', 'corredor', 'atirador', 'urubu', 'guarda_lamina', 'bruto'];
const EXTERNAL_SFX_KEYS: string[] = [
  ...SFX_SINGLES,
  ...Object.entries(SFX_VARIANTS).flatMap(([base, n]) =>
    Array.from({ length: n }, (_, i) => `${base}_${i + 1}`)
  ),
  ...SPECIAL_CHARACTERS.flatMap((id) => [1, 2, 3].map((tier) => `sp_${id}_${tier}`)),
  ...HORDE_ENEMIES.map((id) => `sp_${id}`),
];

export type VoiceCue = 'intro' | 'win' | 'lose';

export type AnnouncerCue =
  | 'round_1'
  | 'round_2'
  | 'final_round'
  | 'fight'
  | 'ko'
  | 'perfect'
  | 'you_win';

const VOICE_CHARACTERS = ['neon_crab', 'curupira', 'soul_reaper', 'musg'] as const;
const VOICE_CUES: readonly VoiceCue[] = ['intro', 'win', 'lose'];
const ANNOUNCER_CUES: readonly AnnouncerCue[] = [
  'round_1',
  'round_2',
  'final_round',
  'fight',
  'ko',
  'perfect',
  'you_win',
];

interface ActiveExternalBgm {
  key: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

class VisceralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterComp: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private sampleCache = new Map<string, AudioBuffer>();
  private bgmBufferCache = new Map<string, AudioBuffer>();
  private voiceBufferCache = new Map<string, AudioBuffer>();
  private announcerBufferCache = new Map<AnnouncerCue, AudioBuffer>();
  private probedUrls = new Set<string>();
  private pendingAudio = new Map<string, Promise<AudioBuffer | null>>();
  private externalAssetsBootstrapped = false;

  private activeExternalBgm: ActiveExternalBgm | null = null;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeAnnouncerSource: AudioBufferSourceNode | null = null;
  private announcerQueue: AnnouncerCue[] = [];
  private menuBgmWanted = false;

  private sfxMuted: boolean;
  private bgmEnabled: boolean;
  private hapticsEnabled: boolean;
  private bgmVolume: number;
  private sfxVolume: number;

  private paused = false;
  private away = false;
  private adPlaying = false;
  private musicIntensity: 0 | 1 | 2 = 0;
  private bgmBiome: string = 'gothic_castle';

  private activeVoices = 0;
  private roundRobinIdx = 0;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  constructor() {
    const prefs = saveManager.getSave().preferences;
    this.sfxMuted = prefs.sfxMuted;
    this.bgmEnabled = prefs.bgmEnabled;
    this.hapticsEnabled = prefs.hapticsEnabled;
    this.bgmVolume = prefs.bgmVolume;
    this.sfxVolume = prefs.sfxVolume;

    // Jogo fora da tela (outra aba, outro app): a música para e volta sozinha
    // ou sem foco (toque fora do jogo na página do portal, exigência do Y8)
    const setAway = (away: boolean) => {
      this.away = away;
      this.syncContextState();
    };
    document.addEventListener('visibilitychange', () => setAway(document.hidden));
    window.addEventListener('blur', () => setAway(true));
    window.addEventListener('focus', () => setAway(document.hidden));
    // Um toque no jogo sempre devolve o som, mesmo se o navegador não avisar o foco
    window.addEventListener('pointerdown', () => this.away && setAway(false), true);
  }

  private syncContextState(): void {
    if (!this.ctx) return;
    if (this.away || this.adPlaying) void this.ctx.suspend().catch(() => {});
    else if (!this.paused) void this.ctx.resume().catch(() => {});
  }

  /** O jogo fica mudo enquanto um anúncio do portal está na tela. */
  public setAdPlaying(playing: boolean): void {
    if (this.adPlaying === playing) return;
    this.adPlaying = playing;
    this.syncContextState();
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Master bus com DynamicsCompressorNode (cola o mix e evita distorção em speakers mobile)
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;
        comp.connect(ctx.destination);
        this.masterComp = comp;

        // Saturação leve no SFX bus para harmônicos audíveis em tablets/celulares
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.makeSoftClipCurve(0.32);
        shaper.oversample = 'none';

        const sfxBus = ctx.createGain();
        sfxBus.gain.value = this.sfxMuted ? 0 : this.sfxVolume;
        sfxBus.connect(shaper);
        shaper.connect(comp);
        this.sfxBus = sfxBus;

        const bgmBus = ctx.createGain();
        bgmBus.gain.value = this.bgmEnabled ? this.bgmVolume : 0;
        bgmBus.connect(comp);
        this.bgmBus = bgmBus;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.paused && !this.away && !this.adPlaying && !document.hidden) {
      void this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.externalAssetsBootstrapped) {
      this.externalAssetsBootstrapped = true;
      void this.preloadHybridAudioAssets();
    }
    return this.ctx;
  }

  private makeSoftClipCurve(amount: number) {
    const samples = 256;
    const curve = new Float32Array(samples);
    const k = amount * 12;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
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

  private randPitch(spread = 0.07): number {
    this.roundRobinIdx = (this.roundRobinIdx + 1) % 5;
    const rrOffsets = [-0.04, 0.02, -0.015, 0.045, 0.0];
    const base = 1 + rrOffsets[this.roundRobinIdx];
    return base + (Math.random() - 0.5) * spread * 1.4;
  }

  private createPanNode(ctx: AudioContext, pan: number): AudioNode {
    const dest = this.sfxBus ?? this.masterComp ?? ctx.destination;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(dest);
      return panner;
    }
    return dest;
  }

  /**
   * Controle rigoroso de vozes simultâneas (evita picos de CPU/distorção em hordas intensas)
   */
  private claimVoice(durationSec: number, highPriority = false): boolean {
    if (!highPriority && this.activeVoices >= MAX_ACTIVE_VOICES) return false;
    this.activeVoices += 1;
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      }, Math.ceil(durationSec * 1000) + 40);
    }
    return true;
  }

  /**
   * Sidechain Bus Ducking: atenua suavemente a BGM (procedural OU .mp3/.ogg) durante golpes pesados e K.O.
   */
  public duckBgm(targetLevel = 0.28, holdSec = 0.12, releaseSec = 0.34): void {
    const ctx = this.ctx;
    const bus = this.bgmBus;
    if (!ctx || !bus || !this.bgmEnabled) return;
    const baseVol = Math.max(0.001, this.bgmVolume);
    const duckVol = Math.min(baseVol, baseVol * Math.max(0.08, targetLevel));
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(duckVol, now + 0.018);
    bus.gain.setValueAtTime(duckVol, now + 0.018 + holdSec);
    bus.gain.linearRampToValueAtTime(baseVol, now + 0.018 + holdSec + releaseSec);
  }

  /**
   * Carregamento híbrido seguro de AudioBuffer (.ogg / .mp3) com proteção contra HTML fallback do SPA
   */
  private async fetchAndDecodeAudio(url: string): Promise<AudioBuffer | null> {
    if (this.probedUrls.has(url)) return null;
    this.probedUrls.add(url);
    const ctx = this.ctx;
    if (!ctx || typeof fetch !== 'function') return null;

    try {
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const ct = (resp.headers.get('content-type') ?? '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json') || ct.includes('text/plain')) {
        return null;
      }
      const arr = await resp.arrayBuffer();
      if (arr.byteLength < 128) return null;
      return await ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  public async loadSample(key: string, url: string): Promise<void> {
    this.ensureContext();
    const decoded = await this.fetchAndDecodeAudio(url);
    if (decoded) {
      this.sampleCache.set(key, decoded);
    }
  }

  private getAudioKeyAliases(folder: 'bgm' | 'sfx', key: string): string[] {
    if (folder === 'bgm') {
      if (key === 'menu') return ['menu', 'musica_menu', 'title'];
      if (key === 'gothic_castle') return ['gothic_castle', 'castelo', 'castle'];
      if (key === 'gothic_jungle') return ['gothic_jungle', 'selva', 'jungle'];
      if (key === 'gothic_oasis') return ['gothic_oasis', 'oasis', 'deserto'];
    }
    return [key];
  }

  /** Dois pedidos ao mesmo tempo dividem o mesmo carregamento */
  private loadHybridKey(folder: 'bgm' | 'sfx', key: string): Promise<AudioBuffer | null> {
    const id = `${folder}/${key}`;
    let pending = this.pendingAudio.get(id);
    if (!pending) {
      pending = this.fetchHybridKey(folder, key).finally(() => this.pendingAudio.delete(id));
      this.pendingAudio.set(id, pending);
    }
    return pending;
  }

  private async fetchHybridKey(
    folder: 'bgm' | 'sfx',
    key: string
  ): Promise<AudioBuffer | null> {
    const cache = folder === 'bgm' ? this.bgmBufferCache : this.sampleCache;
    const existing = cache.get(key);
    if (existing) return existing;

    const names = this.getAudioKeyAliases(folder, key);
    for (const name of names) {
      // Efeitos são .ogg (sem o silêncio inicial do MP3); trilhas continuam .mp3
      for (const ext of folder === 'sfx' ? (['ogg', 'mp3'] as const) : (['mp3', 'ogg'] as const)) {
        const url = `./audio/${folder}/${name}.${ext}`;
        const decoded = await this.fetchAndDecodeAudio(url);
        if (decoded) {
          cache.set(key, decoded);
          return decoded;
        }
      }
    }
    return null;
  }

  private async loadVoiceClip(charId: string, cue: VoiceCue): Promise<AudioBuffer | null> {
    const cacheKey = `${charId}_${cue}`;
    const existing = this.voiceBufferCache.get(cacheKey);
    if (existing) return existing;

    const url = `./audio/voice/${charId}_${cue}.mp3`;
    const decoded = await this.fetchAndDecodeAudio(url);
    if (decoded) {
      this.voiceBufferCache.set(cacheKey, decoded);
      return decoded;
    }
    return null;
  }

  private playDecodedVoiceBuffer(buf: AudioBuffer): void {
    const ctx = this.ctx;
    const dest = this.sfxBus ?? ctx?.destination;
    if (!ctx || !dest || this.sfxMuted) return;

    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        // Ignora fonte já encerrada
      }
      this.activeVoiceSource = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = 0.96;
    src.connect(gain);
    gain.connect(dest);
    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
      }
    };
    this.duckBgm(0.45, Math.min(2.6, buf.duration + 0.12), 0.35);
    src.start(ctx.currentTime);
    this.activeVoiceSource = src;
  }

  public playCharacterVoice(charId: string, cue: VoiceCue): void {
    if (this.sfxMuted) return;
    if (!(VOICE_CHARACTERS as readonly string[]).includes(charId)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const cacheKey = `${charId}_${cue}`;
    const cached = this.voiceBufferCache.get(cacheKey);
    if (cached) {
      this.playDecodedVoiceBuffer(cached);
      return;
    }
    void this.loadVoiceClip(charId, cue).then((buf) => {
      if (buf && !this.sfxMuted) {
        this.playDecodedVoiceBuffer(buf);
      }
    });
  }

  private async loadAnnouncerClip(cue: AnnouncerCue): Promise<AudioBuffer | null> {
    const existing = this.announcerBufferCache.get(cue);
    if (existing) return existing;

    const url = `./audio/announcer/${cue}.mp3`;
    const decoded = await this.fetchAndDecodeAudio(url);
    if (decoded) {
      this.announcerBufferCache.set(cue, decoded);
      return decoded;
    }
    return null;
  }

  private playNextQueuedAnnouncer(): void {
    if (this.sfxMuted || this.announcerQueue.length === 0) {
      this.announcerQueue = [];
      return;
    }
    const ctx = this.ensureContext();
    const dest = this.sfxBus ?? ctx?.destination;
    if (!ctx || !dest) return;

    const cue = this.announcerQueue.shift()!;
    const startWithBuffer = (buf: AudioBuffer) => {
      if (this.sfxMuted) {
        this.announcerQueue = [];
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.value = 1.0;
      src.connect(gain);
      gain.connect(dest);
      src.onended = () => {
        if (this.activeAnnouncerSource === src) {
          this.activeAnnouncerSource = null;
          this.playNextQueuedAnnouncer();
        }
      };
      this.duckBgm(0.42, Math.min(1.6, buf.duration + 0.08), 0.25);
      src.start(ctx.currentTime);
      this.activeAnnouncerSource = src;
    };

    const cached = this.announcerBufferCache.get(cue);
    if (cached) {
      startWithBuffer(cached);
      return;
    }
    void this.loadAnnouncerClip(cue).then((buf) => {
      if (buf && !this.activeAnnouncerSource && !this.sfxMuted) {
        startWithBuffer(buf);
      } else if (!this.activeAnnouncerSource) {
        this.playNextQueuedAnnouncer();
      }
    });
  }

  public stopAnnouncer(): void {
    this.announcerQueue = [];
    if (this.activeAnnouncerSource) {
      try {
        this.activeAnnouncerSource.onended = null;
        this.activeAnnouncerSource.stop();
      } catch {
        // Ignora fonte já encerrada
      }
      this.activeAnnouncerSource = null;
    }
  }

  public playAnnouncer(cue: AnnouncerCue): void {
    this.playAnnouncerSequence([cue]);
  }

  public playAnnouncerSequence(cues: AnnouncerCue[]): void {
    if (this.sfxMuted || cues.length === 0) return;
    if (!this.ensureContext()) return;
    this.stopAnnouncer();
    this.announcerQueue = [...cues];
    this.playNextQueuedAnnouncer();
  }

  private async preloadHybridAudioAssets(): Promise<void> {
    // Pré-carrega em segundo plano sem bloquear o frame inicial nem o sintetizador zero-latência
    // Música: só a faixa em uso (cada uma ocupa dezenas de MB depois de aberta)
    if (this.bgmPlaying) this.requestBgm(this.resolveBgmTrackKey(this.bgmBiome));
    else if (this.menuBgmWanted) this.requestBgm('menu');

    const sfxPromises = EXTERNAL_SFX_KEYS.map((key) => this.loadHybridKey('sfx', key));
    const voicePromises = VOICE_CHARACTERS.flatMap((charId) =>
      VOICE_CUES.map((cue) => this.loadVoiceClip(charId, cue))
    );
    const announcerPromises = ANNOUNCER_CUES.map((cue) => this.loadAnnouncerClip(cue));
    await Promise.allSettled([
      ...sfxPromises,
      ...voicePromises,
      ...announcerPromises,
    ]);
  }

  /** Carrega a faixa e entra com ela, se ainda for a desejada quando terminar. */
  private requestBgm(track: string): void {
    void this.loadHybridKey('bgm', track).then((buf) => {
      if (!buf || this.paused || !this.bgmEnabled) return;
      const wanted = this.bgmPlaying
        ? this.resolveBgmTrackKey(this.bgmBiome)
        : this.menuBgmWanted
          ? 'menu'
          : null;
      if (wanted !== track) return;
      if (!this.crossfadeToExternalBgm(track, 0.55)) return;
      for (const key of this.bgmBufferCache.keys()) {
        if (key !== track && key !== 'menu') this.bgmBufferCache.delete(key);
      }
    });
  }

  private resolveBgmTrackKey(biome: string): string {
    if (
      biome === 'gothic_castle' ||
      biome === 'gothic_jungle' ||
      biome === 'gothic_oasis' ||
      biome === 'crimson_citadel' ||
      biome === 'crystal_cavern' ||
      biome === 'enchanted_igapo' ||
      biome === 'sunset_abyss'
    ) {
      return biome;
    }
    return 'gothic_castle';
  }

  private crossfadeToExternalBgm(trackKey: string, fadeSec = 0.5): boolean {
    const ctx = this.ctx;
    const bus = this.bgmBus;
    const buffer = this.bgmBufferCache.get(trackKey);
    if (!ctx || !bus || !buffer || !this.bgmEnabled || this.paused) return false;

    if (this.activeExternalBgm?.key === trackKey) return true;

    const now = ctx.currentTime;
    // Fade-out suave da faixa anterior (crossfade sem cliques)
    if (this.activeExternalBgm) {
      const old = this.activeExternalBgm;
      this.activeExternalBgm = null;
      try {
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setValueAtTime(old.gain.gain.value, now);
        old.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        old.source.stop(now + fadeSec + 0.05);
      } catch {
        // Ignora fonte já encerrada
      }
    }

    // Silencia o sequenciador procedural quando há faixa externa real tocando
    this.stopProceduralBgmInterval();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + fadeSec);

    source.connect(trackGain);
    trackGain.connect(bus);
    source.start(now);

    this.activeExternalBgm = { key: trackKey, source, gain: trackGain };
    return true;
  }

  private stopExternalBgm(fadeSec = 0.2): void {
    const ctx = this.ctx;
    const current = this.activeExternalBgm;
    if (!current) return;
    this.activeExternalBgm = null;
    try {
      if (ctx) {
        const now = ctx.currentTime;
        current.gain.gain.cancelScheduledValues(now);
        current.gain.gain.setValueAtTime(current.gain.gain.value, now);
        current.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        current.source.stop(now + fadeSec + 0.04);
      } else {
        current.source.stop();
      }
    } catch {
      // Ignora fonte já parada
    }
  }

  private tryPlaySample(
    key: string,
    volume = 0.4,
    pitchSpread = 0.08,
    pan = 0,
    rate = 1
  ): boolean {
    if (this.sfxMuted) return true;
    const ctx = this.ensureContext();
    const buf = this.sampleCache.get(key);
    if (!ctx || !buf) return false;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = this.randPitch(pitchSpread) * rate;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.createPanNode(ctx, pan));
    src.start(ctx.currentTime);
    return true;
  }

  private lastVariant = new Map<string, number>();
  private lastPlayedAt = new Map<string, number>();

  /** Toca uma variação de `base`. Retorna false se o arquivo ainda não carregou (cai no sintetizador). */
  private playVariant(base: string, volume: number, pitchSpread = 0.08, pan = 0, rate = 1): boolean {
    if (this.sfxMuted) return true;
    const count = SFX_VARIANTS[base] ?? 1;
    let pick = Math.floor(Math.random() * count);
    if (count > 1 && pick === this.lastVariant.get(base)) pick = (pick + 1) % count;
    const key = SFX_VARIANTS[base] ? `${base}_${pick + 1}` : base;
    if (!this.sampleCache.has(key)) return false;
    // Golpe que acerta vários inimigos de uma vez toca um som só.
    const now = this.ctx?.currentTime ?? 0;
    if (now - (this.lastPlayedAt.get(base) ?? -1) < 0.045) return true;
    this.lastPlayedAt.set(base, now);
    this.lastVariant.set(base, pick);
    return this.tryPlaySample(key, volume, pitchSpread, pan, rate);
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmVolume(vol: number): number {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmBus && this.ctx && this.bgmEnabled) {
      this.bgmBus.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
    }
    saveManager.updatePreferences({ bgmVolume: this.bgmVolume });
    return this.bgmVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(vol: number): number {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxBus && this.ctx && !this.sfxMuted) {
      this.sfxBus.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    saveManager.updatePreferences({ sfxVolume: this.sfxVolume });
    return this.sfxVolume;
  }

  public isMuted(): boolean {
    return this.sfxMuted;
  }

  public toggleMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolume, this.ctx.currentTime);
    }
    saveManager.updatePreferences({ sfxMuted: this.sfxMuted });
    return this.sfxMuted;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmBus && this.ctx) {
      this.bgmBus.gain.setValueAtTime(this.bgmEnabled ? this.bgmVolume : 0, this.ctx.currentTime);
    }
    saveManager.updatePreferences({ bgmEnabled: this.bgmEnabled });
    if (!this.bgmEnabled) {
      this.stopBattleBgm();
    } else if (this.bgmPlaying && !this.paused) {
      this.startBgmLoop();
    } else if (this.menuBgmWanted && !this.paused) {
      this.requestBgm('menu');
    }
    return this.bgmEnabled;
  }

  public isHapticsEnabled(): boolean {
    return this.hapticsEnabled;
  }

  public toggleHaptics(): boolean {
    this.hapticsEnabled = !this.hapticsEnabled;
    saveManager.updatePreferences({ hapticsEnabled: this.hapticsEnabled });
    if (this.hapticsEnabled) this.vibrate(10);
    return this.hapticsEnabled;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopBattleBgm();
    } else if (this.bgmPlaying && this.bgmEnabled) {
      this.ensureContext();
      this.startBgmLoop();
    }
  }

  public setMusicIntensity(level: 0 | 1 | 2): void {
    this.musicIntensity = level;
  }

  public vibrate(ms: number | number[]): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignora caso navegador bloqueie vibração
      }
    }
  }

  public startMenuBgm(): void {
    this.menuBgmWanted = true;
    if (!this.bgmEnabled || this.paused || this.bgmPlaying) return;
    this.ensureContext();
    if (this.bgmBufferCache.has('menu')) {
      this.crossfadeToExternalBgm('menu', 0.6);
    } else {
      this.requestBgm('menu');
    }
  }

  public stopMenuBgm(): void {
    this.menuBgmWanted = false;
    if (this.activeExternalBgm?.key === 'menu') {
      this.stopExternalBgm(0.35);
    }
  }

  /**
   * Toca a trilha MP3 de vitória (`./audio/bgm/victory.mp3`) com crossfade suave
   */
  public playVictoryBgm(): void {
    this.bgmPlaying = false;
    this.menuBgmWanted = false;
    this.stopProceduralBgmInterval();
    if (!this.bgmEnabled || this.paused) return;
    this.ensureContext();
    if (this.bgmBufferCache.has('victory')) {
      this.crossfadeToExternalBgm('victory', 0.45);
    } else {
      void this.loadHybridKey('bgm', 'victory').then((buf) => {
        if (buf && this.bgmEnabled && !this.paused && !this.bgmPlaying) {
          this.crossfadeToExternalBgm('victory', 0.45);
        }
      });
    }
  }

  public startBattleBgm(): void {
    this.menuBgmWanted = false;
    this.bgmPlaying = true;
    this.musicIntensity = 0;
    if (!this.bgmEnabled || this.paused) return;
    this.ensureContext();
    this.startBgmLoop();
  }

  private stopProceduralBgmInterval(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public stopBattleBgm(): void {
    this.stopProceduralBgmInterval();
    this.stopExternalBgm(0.22);
  }

  public setBiomeTheme(theme: string): void {
    this.bgmBiome = theme;
    if (this.bgmPlaying && this.bgmEnabled && !this.paused) {
      const targetKey = this.resolveBgmTrackKey(theme);
      if (this.bgmBufferCache.has(targetKey)) {
        this.crossfadeToExternalBgm(targetKey, 0.65);
      } else {
        this.requestBgm(targetKey);
      }
    }
  }

  public endBattleBgm(): void {
    this.bgmPlaying = false;
    this.musicIntensity = 0;
    this.stopBattleBgm();
  }

  /**
   * Trilha Sonora Híbrida: usa AudioBuffer externo (.ogg/.mp3) com crossfade quando presente
   * ou cai imediatamente no sequenciador 32-bit adaptativo vertical (zero-latência!)
   */
  private startBgmLoop(): void {
    const targetTrack = this.resolveBgmTrackKey(this.bgmBiome);
    if (this.bgmBufferCache.has(targetTrack) && this.crossfadeToExternalBgm(targetTrack, 0.55)) {
      return;
    }
    this.requestBgm(targetTrack);
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || this.sfxMuted || this.paused || this.activeExternalBgm) return;
      const ctx = this.ctx;
      const dest = this.bgmBus ?? ctx?.destination;
      if (!ctx || !dest || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const step = this.bgmStep % 16;
      const tier = this.musicIntensity;
      this.bgmStep++;

      const biomeMult =
        this.bgmBiome === 'gothic_jungle'
          ? 0.891 // F#m tribal mais grave
          : this.bgmBiome === 'gothic_oasis'
            ? 1.122 // Bm exótico
            : this.bgmBiome === 'sunset_abyss'
              ? 0.944 // G#m sombrio
              : 1.0;

      // Camada Base 1: Baixo saw filtrado (pulso drive 32-bit)
      const bassOsc = ctx.createOscillator();
      const bassFilter = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bassOsc.type = this.bgmBiome === 'gothic_jungle' ? 'triangle' : 'sawtooth';
      const bassOct = tier >= 1 && step % 4 === 2 ? 2 : 1;
      bassOsc.frequency.setValueAtTime(BGM_BASS_NOTES[step] * biomeMult * bassOct, now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(
        step % 4 === 0 ? 580 + tier * 140 : 340 + tier * 90,
        now
      );
      bassGain.gain.setValueAtTime(0.052, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(dest);
      bassOsc.start(now);
      bassOsc.stop(now + 0.115);

      // Camada Base 2: Arpejo chiptune
      if (step % 2 === 0 || tier === 2) {
        const arpOsc = ctx.createOscillator();
        const arpGain = ctx.createGain();
        arpOsc.type = 'square';
        arpOsc.frequency.setValueAtTime(BGM_ARP_NOTES[step] * biomeMult, now);
        arpGain.gain.setValueAtTime(tier === 2 ? 0.02 : 0.016, now);
        arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        arpOsc.connect(arpGain);
        arpGain.connect(dest);
        arpOsc.start(now);
        arpOsc.stop(now + 0.09);
      }

      // Camada Base 3: Kick + Hi-Hat
      if (step % 4 === 0) {
        const kOsc = ctx.createOscillator();
        const kGain = ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(122, now);
        kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.085);
        kGain.gain.setValueAtTime(0.08, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        kOsc.connect(kGain);
        kGain.connect(dest);
        kOsc.start(now);
        kOsc.stop(now + 0.1);
      } else if (step % 2 === 1 || tier === 2) {
        const hh = ctx.createBufferSource();
        hh.buffer = this.getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(7200, now);
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(step % 2 === 1 ? 0.02 : 0.011, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        hh.connect(hp);
        hp.connect(hg);
        hg.connect(dest);
        hh.start(now);
        hh.stop(now + 0.034);
      }

      // Camada Vertical Tier 1+: Snare seca nos tempos 4 e 12 (combate aquecido!)
      if (tier >= 1 && (step === 4 || step === 12)) {
        const sn = ctx.createBufferSource();
        sn.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2100, now);
        bp.Q.value = 1.2;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.048, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        sn.connect(bp);
        bp.connect(sg);
        sg.connect(dest);
        sn.start(now);
        sn.stop(now + 0.08);
      }

      // Camada Vertical Tier 2: Lead heróico agudo para Chefes e Clímax!
      if (tier === 2 && BGM_CLIMAX_LEAD[step] > 0) {
        const lead = ctx.createOscillator();
        const lg = ctx.createGain();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(BGM_CLIMAX_LEAD[step], now);
        lg.gain.setValueAtTime(0.032, now);
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
        lead.connect(lg);
        lg.connect(dest);
        lead.start(now);
        lead.stop(now + 0.11);
      }
    }, 115);
  }

  private playFilteredUiTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const dest = this.sfxBus ?? ctx.destination;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + durationSec);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(550, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.008);
  }

  public playUiClick(): void {
    if (this.sfxMuted) return;
    if (this.playVariant('ui_click', 0.35, 0.03)) return;
    this.playFilteredUiTone(440 * this.randPitch(0.03), 260, 0.03, 0.055);
  }

  public playUiConfirm(): void {
    this.vibrate(10);
    if (this.sfxMuted) return;
    if (this.playVariant('ui_confirm', 0.4, 0.02)) return;
    this.playFilteredUiTone(360, 390, 0.038, 0.055, 0);
    this.playFilteredUiTone(480, 520, 0.045, 0.06, 0.032);
  }

  public playModeSwitch(): void {
    if (this.sfxMuted) return;
    if (this.playVariant('ui_switch', 0.35, 0.03)) return;
    this.playFilteredUiTone(300 * this.randPitch(0.02), 440, 0.034, 0.055);
  }

  /** `pitch`: tom do golpe de cada lutador (menor que 1 é mais grave) */
  public playSwing(heavy: boolean, isFinisher = false, pan = 0, pitch = 1): void {
    const swing = isFinisher ? 'swing_finisher' : heavy ? 'swing_heavy' : 'swing_light';
    if (this.playVariant(swing, isFinisher ? 0.34 : 0.26, 0.1, pan, pitch)) return;
    if (this.sfxMuted || !this.claimVoice(0.22)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.09) * pitch;
    const out = this.createPanNode(ctx, pan);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((heavy ? 760 : 1920) * p, now);
    bp.frequency.exponentialRampToValueAtTime(
      (isFinisher ? 150 : heavy ? 220 : 510) * p,
      now + (isFinisher ? 0.18 : 0.11)
    );
    bp.Q.value = isFinisher ? 1.5 : 2.3;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(isFinisher ? 0.25 : heavy ? 0.19 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.2 : 0.12));

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.21);
  }

  /**
   * IMPACTO VISCERAL 2.0 (FM + 3 Camadas Esculpidas em Frequência + Ducking + Estéreo)
   */
  public playHit(
    style: 'lava' | 'neon',
    heavy: boolean,
    comboCount = 1,
    isFinisher = false,
    pan = 0
  ): void {
    this.vibrate(isFinisher ? 20 : heavy ? 13 : 7);
    if (heavy || isFinisher) {
      this.duckBgm(isFinisher ? 0.24 : 0.42, 0.08, 0.24);
    }
    const hitKey = isFinisher ? 'hit_finisher' : heavy ? 'hit_heavy' : 'hit_light';
    if (this.playVariant(hitKey, isFinisher ? 0.7 : heavy ? 0.6 : 0.5, 0.1, pan)) return;
    if (this.sfxMuted || !this.claimVoice(0.26, heavy || isFinisher)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = this.randPitch(0.08);
    const power = isFinisher ? 1.32 : heavy ? 1.14 : 0.86;
    const out = this.createPanNode(ctx, pan);

    // 1. TRANSIENT / CRACK (3.2–5.2 kHz, 28ms -> resposta tátil de 50ms)
    const crackNoise = ctx.createBufferSource();
    crackNoise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime((style === 'neon' ? 3500 : 2600) * pitch, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.28 * power, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    crackNoise.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(out);
    crackNoise.start(now);
    crackNoise.stop(now + 0.034);

    // 2. CHARACTER FM (Modulador FM -> Portadora metálica/plasma + corte de lama 280 Hz!)
    const modOsc = ctx.createOscillator();
    const modGain = ctx.createGain();
    const carrier = ctx.createOscillator();
    const mudCut = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();

    carrier.type = style === 'lava' ? 'sawtooth' : 'triangle';
    const baseFreq = (style === 'lava' ? 230 : 460) * pitch;
    carrier.frequency.setValueAtTime(baseFreq, now);
    carrier.frequency.exponentialRampToValueAtTime(
      (style === 'lava' ? 68 : 135) * pitch,
      now + (isFinisher ? 0.16 : 0.1)
    );

    modOsc.type = 'sine';
    modOsc.frequency.setValueAtTime(baseFreq * (style === 'lava' ? 1.414 : 2.75), now);
    modGain.gain.setValueAtTime((style === 'lava' ? 180 : 320) * power, now);
    modGain.gain.exponentialRampToValueAtTime(1, now + 0.09);

    mudCut.type = 'peaking';
    mudCut.frequency.value = 300;
    mudCut.Q.value = 1.4;
    mudCut.gain.value = -7;

    bodyGain.gain.setValueAtTime(0.2 * power, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.17 : 0.11));

    modOsc.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(mudCut);
    mudCut.connect(bodyGain);
    bodyGain.connect(out);
    modOsc.start(now);
    carrier.start(now);
    modOsc.stop(now + 0.18);
    carrier.stop(now + 0.18);

    // 3. SUB-BASS BODY (mono abaixo de 150 Hz para máximo punch sem cancelamento de fase!)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isFinisher ? 108 : heavy ? 92 : 80, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + (isFinisher ? 0.22 : 0.13));
    subGain.gain.setValueAtTime(0.29 * power, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.24 : 0.14));
    subOsc.connect(subGain);
    subGain.connect(this.sfxBus ?? ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.25);

    // 4. SWEETENER PENTATÔNICO DE COMBO (Dopamina progressiva!)
    if (comboCount >= 2) {
      const idx = Math.min(PENTATONIC_HZ.length - 1, comboCount - 2);
      const pingOsc = ctx.createOscillator();
      const pingGain = ctx.createGain();
      pingOsc.type = 'triangle';
      pingOsc.frequency.setValueAtTime(PENTATONIC_HZ[idx], now + 0.01);
      pingGain.gain.setValueAtTime(Math.min(0.14, 0.055 + comboCount * 0.006), now + 0.01);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      pingOsc.connect(pingGain);
      pingGain.connect(out);
      pingOsc.start(now + 0.01);
      pingOsc.stop(now + 0.15);
    }
  }

  public playSpecial(
    style: 'lava' | 'neon',
    tier: 1 | 2 | 3,
    overdrive = false,
    pan = 0,
    characterId?: string
  ): void {
    this.vibrate(tier === 3 || overdrive ? [16, 20, 28] : 14);
    this.duckBgm(tier === 3 || overdrive ? 0.2 : 0.45, 0.18, 0.36);

    if (this.sfxMuted) return;
    const volume = overdrive ? 0.85 : tier === 3 ? 0.75 : 0.65;
    if (characterId) {
      const own = `sp_${characterId}_${tier}`;
      const key = this.sampleCache.has(own) ? own : `sp_${characterId}`;
      if (this.tryPlaySample(key, volume, 0.02, pan)) return;
    }

    if (this.sfxMuted || !this.claimVoice(0.55, true)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.05);
    const out = this.createPanNode(ctx, pan);

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 * p, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    subG.gain.setValueAtTime(overdrive ? 0.34 : 0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(subG);
    subG.connect(this.sfxBus ?? ctx.destination);
    sub.start(now);
    sub.stop(now + 0.44);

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
    gain.connect(out);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.52);
    osc2.stop(now + 0.52);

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
        g.connect(out);
        o.start(t);
        o.stop(t + 0.15);
      });
    }
  }

  /**
   * Stinger cinematográfico de Super-Flash (Ultimate / Overdrive — Skill game-cinematic-storyboard)
   */
  public playSuperFlash(): void {
    this.vibrate([12, 18, 32]);
    this.duckBgm(0.14, 0.28, 0.38);
    if (this.playVariant('super_flash', 0.7, 0)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;

    const sweep = ctx.createOscillator();
    const sg = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(220, now);
    sweep.frequency.exponentialRampToValueAtTime(1760, now + 0.18);
    sg.gain.setValueAtTime(0.16, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    sweep.connect(sg);
    sg.connect(dest);
    sweep.start(now);
    sweep.stop(now + 0.28);

    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, now + 0.06);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.36);
    bg.gain.setValueAtTime(0.32, now + 0.06);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boom.connect(bg);
    bg.connect(dest);
    boom.start(now + 0.06);
    boom.stop(now + 0.4);
  }

  /**
   * Stinger de entrada de Chefe (alarme grave + trompa sintética)
   */
  public playBossIntro(): void {
    this.vibrate([22, 35, 35]);
    this.duckBgm(0.22, 0.45, 0.5);
    if (this.playVariant('boss_intro', 0.75, 0)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;

    [110, 103.83].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.22;
      osc.frequency.setValueAtTime(freq, t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(780, t);
      f.frequency.exponentialRampToValueAtTime(220, t + 0.38);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(f);
      f.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  /**
   * Esquiva Perfeita (Just-Evade — Skill core-game-mechanics-designer!)
   */
  public playPerfectDodge(pan = 0): void {
    this.vibrate(14);
    this.duckBgm(0.35, 0.1, 0.22);
    if (this.playVariant('perfect_dodge', 0.55, 0.03, pan)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    [880, 1318.51, 1760].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.028;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playDash(pan = 0): void {
    if (this.playVariant('dash', 0.4, 0.09, pan)) return;
    if (this.sfxMuted || !this.claimVoice(0.14)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = this.randPitch(0.07);
    const out = this.createPanNode(ctx, pan);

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
    g.connect(out);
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
    og.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playLootPickup(kind: 'health_heart' | 'energy_orb' | 'star' | 'rage' | 'shield'): void {
    this.vibrate(8);
    const loot = kind === 'health_heart' ? 'loot_heal' : kind === 'energy_orb' ? 'loot_energy' : 'loot_item';
    if (this.playVariant(loot, 0.5, 0.03)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;
    const notes =
      kind === 'health_heart'
        ? [523.25, 659.25, 1046.5]
        : kind === 'star' || kind === 'rage'
          ? [587.33, 880, 1174.66]
          : [659.25, 880, 1318.51];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const t = now + i * 0.035;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.18);
    });
  }

  public playWaveClear(): void {
    this.duckBgm(0.32, 0.22, 0.35);
    if (this.playVariant('wave_clear', 0.55, 0)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  /**
   * Camada cirúrgica de impacto tátil: Sub-Bass mono limpo (55–90 Hz) + Transiente nítido (3.4–4.8 kHz)
   * Calibrado para o DynamicsCompressorNode e alto-falantes de tablet sem distorção.
   */
  private playSubSnapLayer(
    ctx: AudioContext,
    now: number,
    subStartHz: number,
    subEndHz: number,
    subGainPeak: number,
    subDur: number,
    snapFreq: number,
    snapGainPeak: number,
    pan: number
  ): void {
    const monoDest = this.sfxBus ?? ctx.destination;
    const panOut = this.createPanNode(ctx, pan);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(Math.min(95, Math.max(55, subStartHz)), now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(48, Math.min(82, subEndHz)), now + subDur);
    sg.gain.setValueAtTime(subGainPeak, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + subDur + 0.02);
    sub.connect(sg);
    sg.connect(monoDest);
    sub.start(now);
    sub.stop(now + subDur + 0.03);

    const crack = ctx.createBufferSource();
    crack.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(snapFreq, now);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(snapGainPeak, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(panOut);
    crack.start(now);
    crack.stop(now + 0.032);
  }

  public playKo(victory: boolean): void {
    this.vibrate([25, 30, 45]);
    this.duckBgm(0.12, 0.5, 0.65);
    if (this.tryPlaySample('ko', 0.56, 0.02, 0)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;

    // Impacto Sub-Bass 88Hz -> 55Hz + Estalo seco de K.O.
    this.playSubSnapLayer(ctx, now, 88, 55, 0.34, 0.42, 3400, 0.28, 0);

    const drop = ctx.createOscillator();
    const dropG = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(118, now + 0.02);
    drop.frequency.exponentialRampToValueAtTime(52, now + 0.52);
    dropG.gain.setValueAtTime(0.24, now + 0.02);
    dropG.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    drop.connect(dropG);
    dropG.connect(dest);
    drop.start(now + 0.02);
    drop.stop(now + 0.6);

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
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  /**
   * Pulso crescente de carga ao segurar ATK + sino dourado em 100% (Carga Máxima)
   */
  public playChargePulse(ratio: number, maxReached = false, pan = 0): void {
    if (maxReached) this.vibrate([12, 16, 18]);
    if (maxReached) {
      if (this.playVariant('charge_max', 0.5, 0, pan)) return;
    } else if (this.sampleCache.has('charge_tick')) {
      // O tom sobe junto com a carga
      this.tryPlaySample('charge_tick', 0.18 + ratio * 0.14, 0.01, pan, 1 + Math.min(1, ratio) * 0.8);
      return;
    }
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    if (maxReached) {
      [783.99, 1174.66, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.024;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.18);
      });
      return;
    }

    if (!this.claimVoice(0.09)) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const freq = 220 + Math.min(1, ratio) * 440;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.075);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Disparo pesado do Golpe Carregado (Socão / Quebra-Guarda) + Sub-Bass 55-90Hz + Estalo
   */
  public playChargedRelease(maxLevel: boolean, pan = 0): void {
    this.vibrate(maxLevel ? [18, 16, 30] : 16);
    this.duckBgm(maxLevel ? 0.22 : 0.38, 0.12, 0.3);
    if (this.tryPlaySample('charge_release', maxLevel ? 0.56 : 0.44, 0.05, pan)) return;
    if (this.sfxMuted || !this.claimVoice(0.32, true)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    this.playSubSnapLayer(
      ctx,
      now,
      maxLevel ? 90 : 82,
      maxLevel ? 55 : 58,
      maxLevel ? 0.34 : 0.25,
      maxLevel ? 0.28 : 0.22,
      maxLevel ? 3800 : 3200,
      maxLevel ? 0.28 : 0.2,
      pan
    );

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(maxLevel ? 1400 : 980, now);
    bp.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(maxLevel ? 0.26 : 0.19, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    src.start(now);
    src.stop(now + 0.25);
  }

  /**
   * Defesa Comum (Block): impacto metálico abafado
   */
  public playBlock(pan = 0): void {
    this.vibrate(10);
    if (this.playVariant('block', 0.5, 0.08, pan)) return;
    if (this.sfxMuted || !this.claimVoice(0.14)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320 * this.randPitch(0.05), now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    flt.type = 'lowpass';
    flt.frequency.value = 950;
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(flt);
    flt.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * PARRY PERFEITO! Sino FM metálico agudo + Sub-Bass 86->58Hz + Transiente 4.4kHz + ducking
   */
  public playParry(pan = 0): void {
    this.vibrate([14, 18, 26]);
    this.duckBgm(0.18, 0.2, 0.34);
    if (this.tryPlaySample('parry', 0.52, 0.04, pan)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    this.playSubSnapLayer(ctx, now, 86, 58, 0.25, 0.16, 4400, 0.26, pan);

    [1174.66, 1760.0, 2349.32].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.015;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /**
   * GUARD CRUSH! Quebra de Guarda com estilhaço cristalino + Sub-Bass 88->55Hz + Transiente seco
   */
  public playGuardCrush(pan = 0): void {
    this.vibrate([22, 18, 36]);
    this.duckBgm(0.16, 0.22, 0.38);
    if (this.tryPlaySample('guard_crush', 0.55, 0.04, pan)) return;
    if (this.sfxMuted || !this.claimVoice(0.36, true)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    this.playSubSnapLayer(ctx, now, 88, 55, 0.34, 0.28, 3700, 0.3, pan);

    // Estilhaço descendente de escudo/cristal quebrando
    [1760.0, 1396.91, 987.77, 659.25].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.022;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.16);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.2);
    });
  }

  public playCrystalBreak(pan = 0): void {
    this.vibrate(12);
    if (this.playVariant('crystal', 0.5, 0.06, pan)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);
    [1318.5, 1567.98, 2093.0, 2637.02].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const t = now + i * 0.025;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.2);
    });
  }

  public playBossPhase(): void {
    this.vibrate([20, 24, 34]);
    this.duckBgm(0.16, 0.35, 0.45);
    if (this.playVariant('boss_phase', 0.75, 0)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxBus ?? ctx.destination;
    [130.81, 155.56, 196.0].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      const t = now + idx * 0.08;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.35);
    });
  }

  /**
   * Foley 32-bit de passos leves/pesados e pouso com impacto no solo
   */
  public playFootstep(heavy = false, pan = 0): void {
    if (this.playVariant('footstep', heavy ? 0.3 : 0.16, 0.1, pan)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.claimVoice(0.05)) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const base = heavy ? 78 : 115 + (this.roundRobinIdx % 3) * 12;
    this.roundRobinIdx += 1;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.042);
    g.gain.setValueAtTime(heavy ? 0.065 : 0.032, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  public playLand(heavy = false, pan = 0): void {
    if (this.playVariant('land', heavy ? 0.45 : 0.28, 0.1, pan)) return;
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.claimVoice(0.09)) return;
    const now = ctx.currentTime;
    const out = this.createPanNode(ctx, pan);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 95 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.085);
    g.gain.setValueAtTime(heavy ? 0.12 : 0.068, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.095);
  }
}

export const soundEngine = new VisceralSoundEngine();
