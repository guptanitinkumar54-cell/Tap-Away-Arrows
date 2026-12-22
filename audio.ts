class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = false;
  private vibrationEnabled = true;
  private comboCount = 0;
  private lastRemoveTime = 0;
  private musicTimer: number | null = null;
  private musicStep = 0;

  configure(options: { soundEnabled: boolean; musicEnabled: boolean; vibrationEnabled: boolean }) {
    this.soundEnabled = options.soundEnabled;
    this.vibrationEnabled = options.vibrationEnabled;
    const prevMusic = this.musicEnabled;
    this.musicEnabled = options.musicEnabled;
    if (this.musicEnabled && !prevMusic) {
      this.startAmbientMusic();
    } else if (!this.musicEnabled && prevMusic) {
      this.stopAmbientMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
    if (this.musicEnabled && this.musicTimer === null) {
      this.startAmbientMusic();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    delay = 0
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  public vibrate(pattern: number | number[]) {
    if (!this.vibrationEnabled || typeof navigator === 'undefined') return;
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported vibration API
    }
  }

  public playButtonTap() {
    this.playTone(540, 0.055, 'sine', 0.06, 420);
    this.vibrate(8);
  }

  public playMenuTransition() {
    this.playTone(360, 0.08, 'triangle', 0.045, 520);
  }

  public playArrowRemove() {
    const now = performance.now();
    if (now - this.lastRemoveTime < 1400) {
      this.comboCount = Math.min(8, this.comboCount + 1);
    } else {
      this.comboCount = 0;
    }
    this.lastRemoveTime = now;

    // Gentle ascending pentatonic pop + airy slide whoosh
    const pentatonic = [392, 440, 494, 587, 659, 740, 784, 880, 988];
    const base = pentatonic[this.comboCount];
    this.playTone(base, 0.12, 'sine', 0.09, base * 1.38);
    this.playTone(base * 1.5, 0.09, 'triangle', 0.045, base * 1.85, 0.025);
    this.vibrate(14);
  }

  public playBlocked() {
    this.comboCount = 0;
    this.playTone(170, 0.14, 'sawtooth', 0.075, 108);
    this.playTone(126, 0.16, 'triangle', 0.085, 86, 0.04);
    this.vibrate([30, 35, 30]);
  }

  public playLifeLost() {
    this.playTone(280, 0.18, 'triangle', 0.07, 165, 0.08);
  }

  public playHint() {
    this.playTone(587.33, 0.18, 'sine', 0.08);
    this.playTone(880, 0.24, 'sine', 0.075, undefined, 0.07);
    this.vibrate(18);
  }

  public playEraser() {
    this.playTone(520, 0.11, 'triangle', 0.075, 290);
    this.playTone(760, 0.14, 'sine', 0.06, 1020, 0.05);
    this.vibrate(20);
  }

  public playMilestone() {
    this.playTone(523.25, 0.12, 'sine', 0.065);
    this.playTone(659.25, 0.14, 'sine', 0.065, undefined, 0.07);
  }

  public playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'triangle', 0.095, undefined, idx * 0.085);
      this.playTone(n * 0.5, 0.28, 'sine', 0.04, undefined, idx * 0.085);
    });
    this.vibrate([25, 40, 25, 40, 60]);
  }

  public playLevelFail() {
    this.playTone(349.23, 0.22, 'triangle', 0.08, 310);
    this.playTone(293.66, 0.24, 'triangle', 0.08, 250, 0.16);
    this.playTone(220.0, 0.42, 'sine', 0.09, 180, 0.32);
    this.vibrate([45, 55, 70]);
  }

  private startAmbientMusic() {
    this.stopAmbientMusic();
    if (!this.musicEnabled || typeof window === 'undefined') return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      try {
        const note = scale[(this.musicStep * 2 + (this.musicStep % 3)) % scale.length];
        this.musicStep++;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.016, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.5);
      } catch {
        // Ignore ambient errors
      }
    }, 1150);
  }

  public stopAmbientMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
