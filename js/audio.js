/**
 * Procedural Web Audio synthesizer for Chronicle Aperture.
 * Generates mechanical brass aperture ticks, chimes, conveyor gear shifts,
 * ink danger pulses, fanfare cadences, and gentle Dorian lute/harp ambient music.
 */

export class AudioEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.masterGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicLevel = 1;
    this.lastTickAt = 0;
    this.lastInkWarnAt = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.42 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? 0.42 : 0,
        this.ctx.currentTime,
        0.02
      );
    }
    if (!this.enabled) {
      this.stopMusic();
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  isEnabled() {
    return this.enabled;
  }

  _tone(freq, duration, type = 'sine', volume = 0.2, delay = 0, endFreq = null) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playRotateTick() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 65) return;
    this.lastTickAt = nowMs;

    // Subtle brass ratchet click
    this._tone(680, 0.04, 'triangle', 0.08, 0, 390);
  }

  playCaptureSuccess(combo = 1, isPerfect = false) {
    if (!this.enabled) return;
    const base = 440 * Math.pow(1.045, Math.min(combo - 1, 8));
    this._tone(base, 0.22, 'triangle', 0.24, 0);
    this._tone(base * 1.5, 0.26, 'sine', 0.2, 0.045);
    if (isPerfect) {
      this._tone(base * 2, 0.32, 'sine', 0.16, 0.09);
    }
  }

  playCaptureFail() {
    if (!this.enabled) return;
    this._tone(165, 0.18, 'sawtooth', 0.2, 0, 95);
    this._tone(155, 0.22, 'triangle', 0.18, 0.04, 88);
  }

  playConveyorReversal() {
    if (!this.enabled) return;
    // Heavy gear clunk followed by harmonic reversal chime
    this._tone(130, 0.14, 'square', 0.2, 0, 82);
    this._tone(330, 0.18, 'triangle', 0.2, 0.06);
    this._tone(495, 0.22, 'triangle', 0.2, 0.13);
    this._tone(660, 0.3, 'sine', 0.18, 0.2);
  }

  playInkWarning() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastInkWarnAt < 2200) return;
    this.lastInkWarnAt = nowMs;
    this._tone(110, 0.28, 'sine', 0.18, 0, 92);
    this._tone(116, 0.28, 'triangle', 0.1, 0.08, 96);
  }

  playLevelComplete() {
    if (!this.enabled) return;
    const notes = [293.66, 369.99, 440.0, 587.33];
    notes.forEach((f, idx) => {
      this._tone(f, 0.42, 'triangle', 0.22, idx * 0.1);
    });
  }

  playGameOver() {
    if (!this.enabled) return;
    const notes = [293.66, 261.63, 220.0, 174.61];
    notes.forEach((f, idx) => {
      this._tone(f, 0.4, 'sawtooth', 0.14, idx * 0.14, f * 0.94);
    });
  }

  playVictory() {
    if (!this.enabled) return;
    const notes = [293.66, 349.23, 440.0, 587.33, 698.46, 880.0];
    notes.forEach((f, idx) => {
      this._tone(f, 0.55, 'triangle', 0.22, idx * 0.09);
      this._tone(f * 0.5, 0.55, 'sine', 0.12, idx * 0.09);
    });
  }

  startMusic(level = 1) {
    this.musicLevel = level;
    if (!this.enabled || typeof window === 'undefined') return;
    this.ensureContext();
    if (this.musicTimer) return;

    // Gentle D-Dorian manuscript ostinato
    const patternL1 = [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63];
    const patternL2 = [293.66, 440.0, 349.23, 523.25, 440.0, 392.0, 329.63, 261.63];

    const stepMs = level === 2 ? 420 : 540;
    this.musicTimer = window.setInterval(() => {
      if (!this.enabled) return;
      const pattern = this.musicLevel === 2 ? patternL2 : patternL1;
      const freq = pattern[this.musicStep % pattern.length];
      this._tone(freq, 0.34, 'sine', 0.055, 0);
      if (this.musicStep % 4 === 0) {
        this._tone(freq * 0.5, 0.5, 'triangle', 0.045, 0);
      }
      this.musicStep += 1;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
