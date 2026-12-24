// 8-bit 音效与 BGM：全部用 WebAudio 实时合成，不依赖任何外部音频资源
const MUTE_KEY = 'contra_strike_muted';

type Ctx = AudioContext & { _noise?: AudioBuffer };

// 每一关的 BGM：bass 走根音，lead 走琶音，scale 为半音偏移
const STAGE_MUSIC = [
  {
    bpm: 138,
    bass: [0, 0, 7, 0, 5, 5, -2, 5],
    lead: [12, 15, 19, 15, 12, 19, 15, 12, 10, 14, 17, 14, 10, 17, 14, 10],
  },
  {
    bpm: 148,
    bass: [0, 0, 3, 0, -2, -2, 3, -2],
    lead: [12, 14, 17, 19, 17, 14, 12, 10, 8, 12, 15, 17, 15, 12, 10, 8],
  },
  {
    bpm: 156,
    bass: [0, 5, 3, 5, -1, 5, 3, 5],
    lead: [12, 18, 15, 20, 17, 22, 19, 24, 17, 20, 15, 18, 12, 17, 14, 19],
  },
];

class AudioBus {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private stage = 0;
  private musicOn = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  get isMuted() {
    return this.muted;
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      // 存储不可用时忽略
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.75, this.ctx.currentTime, 0.02);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // 浏览器要求用户手势后才能出声，开始游戏时调用
  unlock() {
    this.ensure();
  }

  private ensure(): Ctx | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor() as Ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.75;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      music.gain.value = 0.26;
      music.connect(master);
      this.ctx = ctx;
      this.master = master;
      this.musicGain = music;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private noise(ctx: Ctx) {
    if (!ctx._noise) {
      const len = Math.floor(ctx.sampleRate * 0.6);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      ctx._noise = buf;
    }
    return ctx._noise;
  }

  private tone(opts: {
    freq: number;
    to?: number;
    dur: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
    dest?: AudioNode;
  }) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? 'square';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + opts.dur);
    const peak = opts.gain ?? 0.18;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    osc.connect(g);
    g.connect(opts.dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.02);
  }

  private burst(opts: { dur: number; gain?: number; freq?: number; q?: number; delay?: number }) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.freq ?? 1800, t0);
    filter.frequency.exponentialRampToValueAtTime(180, t0 + opts.dur);
    filter.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.gain ?? 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + opts.dur + 0.02);
  }

  // ---------- 音效 ----------
  shoot() {
    this.tone({ freq: 900, to: 260, dur: 0.07, type: 'square', gain: 0.1 });
    this.burst({ dur: 0.05, gain: 0.06, freq: 3200 });
  }

  jump() {
    this.tone({ freq: 320, to: 720, dur: 0.16, type: 'square', gain: 0.12 });
  }

  land() {
    this.burst({ dur: 0.08, gain: 0.08, freq: 900 });
  }

  enemyDown() {
    this.burst({ dur: 0.22, gain: 0.22, freq: 2200 });
    this.tone({ freq: 420, to: 120, dur: 0.18, type: 'triangle', gain: 0.12 });
  }

  bossHit() {
    this.tone({ freq: 180, to: 90, dur: 0.1, type: 'sawtooth', gain: 0.12 });
  }

  playerHit() {
    this.tone({ freq: 300, to: 70, dur: 0.3, type: 'sawtooth', gain: 0.2 });
    this.burst({ dur: 0.3, gain: 0.2, freq: 1400 });
  }

  fall() {
    this.tone({ freq: 520, to: 60, dur: 0.5, type: 'triangle', gain: 0.18 });
  }

  explode() {
    this.burst({ dur: 0.6, gain: 0.34, freq: 1600 });
    this.tone({ freq: 140, to: 40, dur: 0.5, type: 'square', gain: 0.16 });
  }

  bossWarn() {
    this.tone({ freq: 520, to: 780, dur: 0.3, type: 'square', gain: 0.14 });
    this.tone({ freq: 780, to: 520, dur: 0.3, type: 'square', gain: 0.14, delay: 0.32 });
  }

  win() {
    [0, 4, 7, 12, 16].forEach((n, i) => {
      this.tone({ freq: 330 * Math.pow(2, n / 12), dur: 0.28, type: 'square', gain: 0.16, delay: i * 0.14 });
    });
  }

  lose() {
    [0, -3, -7, -12].forEach((n, i) => {
      this.tone({ freq: 330 * Math.pow(2, n / 12), dur: 0.42, type: 'triangle', gain: 0.18, delay: i * 0.2 });
    });
  }

  // ---------- BGM ----------
  startMusic(stage: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stage = stage % STAGE_MUSIC.length;
    if (this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextStepTime = ctx.currentTime + 0.15;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 90);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.musicOn || !this.musicGain) return;
    const cfg = STAGE_MUSIC[this.stage];
    const stepDur = 60 / cfg.bpm / 2;
    while (this.nextStepTime < ctx.currentTime + 0.35) {
      const t = this.nextStepTime;
      const s = this.step;
      const bassNote = cfg.bass[s % cfg.bass.length];
      const leadNote = cfg.lead[s % cfg.lead.length];
      this.musicNote(t, 110 * Math.pow(2, bassNote / 12), stepDur * 0.9, 'triangle', 0.5);
      if (s % 2 === 0 || s % 8 === 7) {
        this.musicNote(t, 220 * Math.pow(2, leadNote / 12), stepDur * 0.55, 'square', 0.22);
      }
      if (s % 4 === 0) this.hat(t);
      this.step = (s + 1) % 64;
      this.nextStepTime += stepDur;
    }
  }

  private musicNote(t: number, freq: number, dur: number, type: OscillatorType, gain: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private hat(t: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.07);
  }
}

export const sfx = new AudioBus();
