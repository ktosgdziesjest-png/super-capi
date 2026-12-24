class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private noteIndex = 0;

  private readonly melody = [
    523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46,
    523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33,
  ];
  private readonly bass = [
    261.63, 0, 196.0, 0, 293.66, 0, 220.0, 0,
    261.63, 0, 196.0, 0, 246.94, 0, 196.0, 0,
  ];

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    }
    return this.muted;
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  startMusic(theme: 'meadow' | 'desert' | 'volcano' | 'fortress' | 'sky' | 'forest' | 'night' = 'meadow') {
    if (this.muted || !this.musicEnabled) return;
    this.stopMusic();
    const transpose =
      theme === 'desert'
        ? 1.12
        : theme === 'sky'
        ? 1.2
        : theme === 'forest'
        ? 0.96
        : theme === 'volcano'
        ? 0.89
        : theme === 'fortress'
        ? 0.84
        : theme === 'night'
        ? 0.78
        : 1.0;
    const tempoMs =
      theme === 'volcano'
        ? 235
        : theme === 'fortress'
        ? 215
        : theme === 'night'
        ? 230
        : theme === 'sky'
        ? 225
        : 245;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.noteIndex % this.melody.length;
      const freq = this.melody[idx] * transpose;
      const bassFreq = this.bass[idx] * transpose;
      this.playTone(freq, 'triangle', 0.14, 0.032, 0.01);
      if (bassFreq > 0) {
        this.playTone(bassFreq, 'sine', 0.22, 0.03, 0.01);
      }
      this.noteIndex++;
    }, tempoMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private pitchJitter(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    slideEndRatio?: number
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideEndRatio && slideEndRatio > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slideEndRatio), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump(isDouble = false) {
    const base = isDouble ? 420 : 280;
    this.playTone(this.pitchJitter(base), 'triangle', 0.14, 0.09, 1.9);
  }

  playPluck() {
    this.playTone(this.pitchJitter(240), 'sine', 0.11, 0.11, 2.5);
  }

  playThrow() {
    this.playTone(this.pitchJitter(340), 'triangle', 0.12, 0.08, 0.6);
  }

  playPineapple() {
    this.playTone(this.pitchJitter(520), 'square', 0.09, 0.045, 0.45);
    this.playTone(this.pitchJitter(320), 'triangle', 0.12, 0.07, 1.5);
  }

  playCoin() {
    this.playTone(987.77, 'sine', 0.08, 0.075);
    window.setTimeout(() => this.playTone(1318.51, 'sine', 0.16, 0.07), 55);
  }

  playPowerUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, 'triangle', 0.14, 0.085), i * 55);
    });
  }

  playStomp() {
    this.playTone(this.pitchJitter(190), 'triangle', 0.13, 0.12, 0.4);
  }

  playKo() {
    this.playTone(this.pitchJitter(300), 'square', 0.1, 0.06, 0.35);
    window.setTimeout(() => this.playTone(540, 'triangle', 0.14, 0.075, 1.4), 45);
  }

  playHurt() {
    this.playTone(300, 'sawtooth', 0.22, 0.075, 0.42);
  }

  playShieldBreak() {
    this.playTone(620, 'triangle', 0.18, 0.09, 0.3);
  }

  playSplash() {
    this.playTone(this.pitchJitter(210), 'sine', 0.14, 0.07, 1.65);
  }

  playPow() {
    this.playTone(150, 'sawtooth', 0.32, 0.12, 0.25);
  }

  playRevive() {
    this.playTone(440, 'sine', 0.1, 0.08);
    window.setTimeout(() => this.playTone(659.25, 'sine', 0.12, 0.08), 60);
    window.setTimeout(() => this.playTone(880, 'sine', 0.2, 0.09), 120);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 90, 180, 280, 420, 520];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, 'triangle', 0.24, 0.1), times[i]);
    });
  }

  playDefeat() {
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, 'triangle', 0.24, 0.085), i * 150);
    });
  }
}

export const sound = new SoundEngine();
