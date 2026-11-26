import { GAME_CONFIG } from '@/config/gameConfig';

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled: boolean = GAME_CONFIG.audioEnabled;
  private masterVolume: number = 0.55;
  private lastShakeSoundTime: number = 0;

  // Flight sound loop state
  private flightNoiseSource: AudioBufferSourceNode | null = null;
  private flightNoiseGain: GainNode | null = null;
  private flightRumbleOsc: OscillatorNode | null = null;
  private flightRumbleGain: GainNode | null = null;
  private flightInterval: ReturnType<typeof setInterval> | null = null;
  private flightStep: number = 0;
  private flightNextTime: number = 0;

  constructor() {
    // AudioContext will be initialized on user interaction
  }

  public unlock() {
    const ctx = this.initContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        console.log('[AudioManager] AudioContext resumed successfully, state:', ctx.state);
      }).catch((e) => {
        console.warn('[AudioManager] AudioContext resume failed:', e);
      });
    }
  }

  private initContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.enabled ? this.masterVolume : 0, this.ctx.currentTime);
        const compressor = this.ctx.createDynamicsCompressor();
        this.masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
        console.log('[AudioManager] AudioContext created, state:', this.ctx.state);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(enabled ? this.masterVolume : 0, this.ctx.currentTime);
    }
    if (!enabled) {
      this.stopFlightLoop();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  private env(gainNode: GainNode, t: number, a: number, d: number, peak: number) {
    try {
      const now = this.ctx?.currentTime || 0;
      const t0 = Math.max(t, now);
      gainNode.gain.cancelScheduledValues(t0);
      gainNode.gain.setValueAtTime(0.0001, t0);
      gainNode.gain.linearRampToValueAtTime(Math.max(0.0001, peak), t0 + a);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    } catch {
      // AudioParam ramp safety fallback
    }
  }

  private noteToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playTone(
    freq: number,
    t: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol: number = 0.15
  ): OscillatorNode | null {
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return null;

    try {
      const now = ctx.currentTime;
      const t0 = Math.max(t, now);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      this.env(g, t0, 0.005, duration, vol);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
      return osc;
    } catch {
      return null;
    }
  }

  private playNoise(
    t: number,
    duration: number,
    vol: number = 0.1,
    freq: number = 2400,
    bandpass: boolean = true
  ) {
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    try {
      const now = ctx.currentTime;
      const t0 = Math.max(t, now);
      const bufferSize = Math.floor(ctx.sampleRate * Math.max(0.05, duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = bandpass ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(freq, t0);
      if (bandpass) filter.Q.value = 2.0;

      const g = ctx.createGain();
      this.env(g, t0, 0.002, duration, vol);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);

      noise.start(t0);
      noise.stop(t0 + duration + 0.05);
    } catch {
      // Audio fallback
    }
  }

  private playKick(t: number, vol: number = 0.45) {
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    try {
      const now = ctx.currentTime;
      const t0 = Math.max(t, now);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(160, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.15);
      this.env(g, t0, 0.002, 0.25, vol);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    } catch {
      // Audio fallback
    }
  }

  /**
   * Button click / UI select
   */
  public playButtonClick() {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;
    this.playTone(580, ctx.currentTime, 0.08, 'sine', 0.15);
  }

  /**
   * Countdown beeps for 3, 2, 1
   */
  public playCountdownBeep(count: number) {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;
    const freq = count === 1 ? 660 : count === 2 ? 550 : 440;
    this.playTone(freq, ctx.currentTime, 0.15, 'square', 0.2);
  }

  /**
   * GO! celebratory sound
   */
  public playCountdownGo() {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, now + idx * 0.05, 0.3, 'triangle', 0.25);
    });
  }

  /**
   * Physical shake feedback with pitch rising with bottle energy
   */
  public playShakeFeedback(energyPercent: number = 0) {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const nowMs = Date.now();
    if (nowMs - this.lastShakeSoundTime < 75) return;
    this.lastShakeSoundTime = nowMs;

    const t = ctx.currentTime;
    const baseFreq = 260 + (energyPercent / 100) * 380;
    this.playTone(baseFreq, t, 0.06, 'sine', 0.12);
    this.playNoise(t, 0.07, 0.16, 2400 + energyPercent * 25, true);
  }

  /**
   * Jetpack launch blast with rocket engine roar
   */
  public playJetpackLaunch() {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    this.playKick(t, 0.7);
    this.playNoise(t, 1.6, 0.35, 400, true);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 1.4);
    this.env(g, t, 0.05, 1.5, 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.7);
  }

  /**
   * Continuous energetic jetpack flight loop with pop rhythm, chords, and rocket roar
   */
  public startFlightLoop() {
    if (!this.enabled) {
      return;
    }
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.stopFlightLoop();

    // 1. Continuous rocket thruster roar (looping pink/white noise + low rumble)
    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2) * 0.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);
      filter.Q.value = 1.2;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, ctx.currentTime);
      noiseGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.3);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noise.start();
      this.flightNoiseSource = noise;
      this.flightNoiseGain = noiseGain;

      // Low frequency thruster rumble
      const rumble = ctx.createOscillator();
      const rumbleGain = ctx.createGain();
      rumble.type = 'triangle';
      rumble.frequency.setValueAtTime(95, ctx.currentTime);
      rumbleGain.gain.setValueAtTime(0.01, ctx.currentTime);
      rumbleGain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.3);
      rumble.connect(rumbleGain);
      rumbleGain.connect(this.masterGain);
      rumble.start();
      this.flightRumbleOsc = rumble;
      this.flightRumbleGain = rumbleGain;
    } catch {
      // fallback
    }

    // 2. Flight Pop Music Loop (124 BPM rhythm from original Coke It Up)
    const BASS = [36, 36, 43, 36, 41, 41, 43, 43];
    const bpm = 124;
    const spb = 60 / bpm / 2; // 16th note interval
    this.flightStep = 0;
    this.flightNextTime = ctx.currentTime + 0.05;

    const sched = () => {
      if (!this.ctx || !this.enabled) return;
      const tNow = this.ctx.currentTime;
      if (this.flightNextTime < tNow) {
        this.flightNextTime = tNow + 0.02;
      }
      while (this.flightNextTime < tNow + 0.15) {
        const s = this.flightStep % 16;
        const t = this.flightNextTime;

        if (s % 4 === 0) {
          this.playKick(t, 0.35);
        }
        if (s % 2 === 0) {
          this.playNoise(t, 0.05, 0.04, 3000, true);
        }
        if (s % 8 === 0) {
          [60, 64, 67, 72].forEach((m, idx) => {
            this.playTone(this.noteToFreq(m + 12), t + idx * 0.04, 0.45, 'triangle', 0.06);
          });
        }
        if (s % 2 === 0) {
          const bassNote = BASS[Math.floor(s / 2) % 8] + 12;
          this.playTone(this.noteToFreq(bassNote), t, 0.22, 'triangle', 0.12);
        }

        this.flightStep++;
        this.flightNextTime += spb;
      }
    };

    sched();
    this.flightInterval = setInterval(sched, 40);
  }

  public stopFlightLoop() {
    if (this.flightInterval) {
      clearInterval(this.flightInterval);
      this.flightInterval = null;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.flightNoiseGain && this.flightNoiseSource) {
        try {
          this.flightNoiseGain.gain.linearRampToValueAtTime(0.001, now + 0.2);
          this.flightNoiseSource.stop(now + 0.25);
        } catch {}
      }
      if (this.flightRumbleGain && this.flightRumbleOsc) {
        try {
          this.flightRumbleGain.gain.linearRampToValueAtTime(0.001, now + 0.2);
          this.flightRumbleOsc.stop(now + 0.25);
        } catch {}
      }
    }
    this.flightNoiseSource = null;
    this.flightNoiseGain = null;
    this.flightRumbleOsc = null;
    this.flightRumbleGain = null;
  }

  /**
   * Planet checkpoint chime (ding)
   */
  public playCheckpoint(isFinal: boolean = false) {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notes = isFinal ? [72, 76, 79, 84, 88] : [79, 84, 88];
    notes.forEach((m, i) => {
      this.playTone(this.noteToFreq(m), t + i * 0.07, 0.35, 'triangle', 0.14);
      this.playTone(this.noteToFreq(m + 12), t + i * 0.07, 0.2, 'sine', 0.05);
    });
  }

  /**
   * Result celebratory fanfare
   */
  public playResultFanfare() {
    if (!this.enabled) return;
    const ctx = this.initContext();
    if (!ctx) return;

    this.stopFlightLoop();
    const t = ctx.currentTime;

    const sequence: Array<[number, number]> = [
      [60, 0],
      [64, 0.12],
      [67, 0.24],
      [72, 0.36],
      [67, 0.58],
      [72, 0.72],
    ];

    sequence.forEach(([midi, offset]) => {
      this.playTone(this.noteToFreq(midi), t + offset, 0.4, 'square', 0.08);
      this.playTone(this.noteToFreq(midi - 12), t + offset, 0.4, 'triangle', 0.10);
    });
  }
}

export const audioManager = new AudioManager();
