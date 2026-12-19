/* ============================================================================
   GALACTIC 2048 — Procedural Offline 8-Bit Web Audio Synthesizer
   ============================================================================ */
(function (global) {
  "use strict";

  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  // Escalating frequencies mapped to power-of-2 explosion values (2..2048)
  const POWER_FREQS = {
    2: 330.0,    // E4
    4: 370.0,    // F#4
    8: 415.3,    // G#4
    16: 440.0,   // A4
    32: 493.88,  // B4
    64: 554.37,  // C#5
    128: 622.25, // D#5
    256: 659.25, // E5
    512: 740.0,  // F#5
    1024: 880.0, // A5
    2048: 1046.5 // C6
  };

  // Catchy 16-step retro arcade chiptune loop (A minor / space synth)
  const BASS_PATTERN = [
    110, 110, 220, 110, 130.81, 130.81, 196, 130.81,
    146.83, 146.83, 220, 146.83, 164.81, 146.83, 130.81, 98
  ];

  const ARP_PATTERN = [
    440, 0, 523.25, 659.25, 0, 523.25, 440, 392,
    587.33, 0, 659.25, 783.99, 659.25, 0, 523.25, 493.88
  ];

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.sfxEnabled = true;
      this.bgmEnabled = true;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmPlaying = false;
    }

    unlock() {
      if (!AudioCtx) return;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          this._buildNoiseBuffer();
        } catch (e) {
          this.ctx = null;
          return;
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    _ready() {
      if (!this.ctx) this.unlock();
      return !!(this.ctx && this.ctx.state !== "closed");
    }

    _tone(type, freqStart, freqEnd, duration, volume, delay) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.015);
    }

    _noise(duration, filterFreq, volume, delay) {
      if (!this._ready() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterFreq || 1200, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playLaser(isSpread) {
      if (!this.sfxEnabled) return;
      this._tone("square", isSpread ? 1120 : 940, 240, 0.085, 0.075);
      if (isSpread) {
        this._tone("triangle", 1380, 340, 0.075, 0.055, 0.01);
      }
    }

    playEnemyHit() {
      if (!this.sfxEnabled) return;
      this._tone("square", 340, 170, 0.055, 0.065);
    }

    playExplosion(value, isBoss) {
      if (!this.sfxEnabled) return;
      // Retro arcade crunch
      this._noise(isBoss ? 0.42 : 0.18, isBoss ? 900 : 1400, isBoss ? 0.18 : 0.11);
      this._tone("sawtooth", isBoss ? 140 : 200, 42, isBoss ? 0.34 : 0.14, isBoss ? 0.12 : 0.08);

      // Escalating power-of-2 arcade chime
      const baseFreq = POWER_FREQS[value] || 523.25;
      if (value >= 2048) {
        this._tone("square", 1046.5, 1046.5, 0.09, 0.09, 0.02);
        this._tone("square", 1318.5, 1318.5, 0.09, 0.09, 0.08);
        this._tone("triangle", 1567.98, 2093.0, 0.22, 0.11, 0.14);
      } else if (value >= 512) {
        this._tone("square", baseFreq, baseFreq * 1.25, 0.11, 0.085, 0.02);
        this._tone("triangle", baseFreq * 1.5, baseFreq * 1.5, 0.13, 0.075, 0.07);
      } else {
        this._tone("square", baseFreq, baseFreq * 1.18, 0.10, 0.075, 0.02);
      }
    }

    playNova2048() {
      if (!this.sfxEnabled) return;
      // Triumphant 8-bit 2048 NOVA fanfare!
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      for (let i = 0; i < notes.length; i++) {
        this._tone("square", notes[i], notes[i], 0.14, 0.09, i * 0.055);
        this._tone("triangle", notes[i] * 0.5, notes[i] * 0.5, 0.16, 0.08, i * 0.055);
      }
      this._noise(0.45, 2200, 0.14, 0.02);
    }

    playPowerup() {
      if (!this.sfxEnabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        this._tone("square", notes[i], notes[i], 0.08, 0.08, i * 0.05);
      }
    }

    playShieldAbsorb() {
      if (!this.sfxEnabled) return;
      this._tone("triangle", 820, 260, 0.18, 0.11);
      this._tone("square", 620, 920, 0.12, 0.07, 0.04);
    }

    playPlayerHit() {
      if (!this.sfxEnabled) return;
      this._noise(0.36, 950, 0.2);
      this._tone("sawtooth", 280, 55, 0.34, 0.14);
      this._tone("square", 190, 48, 0.32, 0.1, 0.04);
    }

    playWaveClear() {
      if (!this.sfxEnabled) return;
      const notes = [392.0, 523.25, 659.25, 783.99, 659.25, 1046.5];
      const times = [0, 0.08, 0.16, 0.24, 0.34, 0.43];
      for (let i = 0; i < notes.length; i++) {
        this._tone("square", notes[i], notes[i], 0.12, 0.08, times[i]);
      }
    }

    playGameOver() {
      if (!this.sfxEnabled) return;
      const notes = [440, 392, 349.23, 329.63, 261.63];
      for (let i = 0; i < notes.length; i++) {
        this._tone("sawtooth", notes[i], notes[i] * 0.96, 0.22, 0.085, i * 0.14);
      }
    }

    startBGM() {
      this.bgmPlaying = true;
      if (this.bgmTimer) return;
      const self = this;
      this.bgmTimer = setInterval(function () {
        if (!self.bgmPlaying || !self.bgmEnabled || !self.sfxEnabled) return;
        if (!self.ctx || self.ctx.state !== "running") return;

        const idx = self.bgmStep % 16;
        const bass = BASS_PATTERN[idx];
        const arp = ARP_PATTERN[idx];

        if (bass > 0) {
          self._tone("triangle", bass, bass * 0.99, 0.13, 0.055);
        }
        if (arp > 0) {
          self._tone("square", arp, arp, 0.075, 0.022);
        }
        self.bgmStep = (self.bgmStep + 1) % 16;
      }, 145);
    }

    stopBGM() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    toggleSfx() {
      this.sfxEnabled = !this.sfxEnabled;
      return this.sfxEnabled;
    }

    toggleBgm() {
      this.bgmEnabled = !this.bgmEnabled;
      return this.bgmEnabled;
    }
  }

  global.GalacticAudio = new RetroAudio();
})(window);
