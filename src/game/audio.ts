class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    delay = 0,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  select() {
    this.playTone(520, 620, 0.07, 'triangle', 0.06);
  }

  orderSet() {
    this.playTone(360, 480, 0.08, 'sine', 0.07);
  }

  move() {
    this.playTone(210, 140, 0.09, 'triangle', 0.07);
  }

  guard() {
    this.playTone(440, 554, 0.14, 'sine', 0.06);
  }

  clash() {
    this.playTone(170, 62, 0.18, 'sawtooth', 0.09);
  }

  hit() {
    this.playTone(290, 95, 0.14, 'square', 0.065);
  }

  capture() {
    this.playTone(523, 523, 0.12, 'triangle', 0.07, 0);
    this.playTone(659, 659, 0.14, 'triangle', 0.07, 0.09);
    this.playTone(784, 784, 0.24, 'triangle', 0.08, 0.18);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, n, 0.28, 'triangle', 0.08, i * 0.11));
  }

  defeat() {
    const notes = [330, 294, 247, 196];
    notes.forEach((n, i) => this.playTone(n, n, 0.26, 'sine', 0.08, i * 0.12));
  }
}

export const sound = new SoundEngine();
