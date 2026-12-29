/* Procedural Web Audio horology soundscape — zero external assets */
(function () {
  class HorologyAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicEnabled = true;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicMaster = null;
      this.lastTickAt = 0;
      this.tickParity = 0;
      this.lastDragClickAt = 0;
      this.lastHitAt = 0;
      this.noiseBuffer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.musicMaster = this.ctx.createGain();
        this.musicMaster.gain.value = this.musicEnabled && !this.muted ? 0.55 : 0.0;
        this.musicMaster.connect(this.ctx.destination);
        this._buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicEnabled && !this.muted && !this.musicTimer) {
        this.startMusic();
      }
    }

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (this.musicMaster && this.ctx) {
        this.musicMaster.gain.setTargetAtTime(
          this.musicEnabled && !this.muted ? 0.55 : 0.0,
          this.ctx.currentTime,
          0.12
        );
      }
      if (this.musicEnabled && !this.muted && this.ctx && !this.musicTimer) {
        this.startMusic();
      }
      return !this.musicEnabled;
    }

    startMusic() {
      if (this.musicTimer || !this.ctx) return;
      // Gentle antique D-minor clockwork music-box waltz (pure Web Audio, ~86 BPM)
      const melody = [
        293.66, 440.0, 523.25, 440.0, 587.33, 523.25,
        349.23, 440.0, 523.25, 440.0, 392.0, 349.23,
        261.63, 392.0, 440.0, 523.25, 440.0, 392.0,
        220.0, 329.63, 440.0, 392.0, 349.23, 329.63,
      ];
      const bass = [146.83, 174.61, 130.81, 110.0];
      const stepMs = 350;

      const scheduleStep = () => {
        if (!this.ctx || this.ctx.state !== 'running' || !this.musicEnabled || this.muted) return;
        const now = this.ctx.currentTime;
        const i = this.musicStep % melody.length;
        const freq = melody[i];

        // Delicate music-box celesta tine
        const osc = this.ctx.createOscillator();
        const over = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        over.frequency.setValueAtTime(freq * 2, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(i % 6 === 0 ? 0.042 : 0.028, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
        osc.connect(gain);
        over.connect(gain);
        gain.connect(this.musicMaster);
        osc.start(now);
        over.start(now);
        osc.stop(now + 0.68);
        over.stop(now + 0.42);

        // Warm resonant bass pulse on downbeat of each 6-step bar
        if (i % 6 === 0) {
          const bf = bass[Math.floor(i / 6) % bass.length];
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bf, now);
          bGain.gain.setValueAtTime(0.0001, now);
          bGain.gain.linearRampToValueAtTime(0.048, now + 0.05);
          bGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
          bOsc.connect(bGain);
          bGain.connect(this.musicMaster);
          bOsc.start(now);
          bOsc.stop(now + 1.9);
        }

        this.musicStep++;
      };

      scheduleStep();
      this.musicTimer = setInterval(scheduleStep, stepMs);
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      this.noiseBuffer = buf;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.musicMaster && this.ctx) {
        this.musicMaster.gain.setTargetAtTime(
          this.musicEnabled && !this.muted ? 0.55 : 0.0,
          this.ctx.currentTime,
          0.08
        );
      }
      return this.muted;
    }

    /* Subtle mechanical pocket-watch tick-tock */
    playTick() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastTickAt < 0.28) return;
      this.lastTickAt = now;
      this.tickParity ^= 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = this.tickParity ? 2450 : 2080;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.018);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    }

    /* Delicate ratchet click while dragging pantograph nodes */
    playRatchet(speed = 1) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastDragClickAt < 0.055) return;
      this.lastDragClickAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const f = 1200 + Math.min(800, speed * 12);
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.012);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 3.5;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.0015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    }

    /* Brass wall or gear collision ping */
    playBrassHit(intensity = 0.5) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastHitAt < 0.035) return;
      this.lastHitAt = now;
      const vol = Math.min(0.14, Math.max(0.015, intensity * 0.11));

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      const base = 460 + Math.random() * 90 + intensity * 180;
      osc1.frequency.setValueAtTime(base, now);
      osc1.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.12);
      osc2.frequency.setValueAtTime(base * 2.41, now);
      osc2.frequency.exponentialRampToValueAtTime(base * 2.28, now + 0.08);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.14);
      osc2.stop(now + 0.1);
    }

    /* Crystalline ruby pallet stone strike */
    playRubyStrike(intensity = 0.6) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const vol = Math.min(0.13, Math.max(0.025, intensity * 0.11));

      const osc = this.ctx.createOscillator();
      const oscHi = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      oscHi.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(1380, now + 0.18);
      oscHi.frequency.setValueAtTime(2960 * 1.12, now);
      oscHi.frequency.exponentialRampToValueAtTime(2900, now + 0.12);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      oscHi.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      oscHi.start(now);
      osc.stop(now + 0.23);
      oscHi.stop(now + 0.15);
    }

    /* Coiled hairspring twang */
    playSpring() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.32);

      lfo.frequency.value = 34;
      lfoGain.gain.value = 18;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.38);
      lfo.stop(now + 0.38);
    }

    /* Detent switch mechanical clack & brass gate slide */
    playDetentUnlock() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(1100, now);
        filt.frequency.exponentialRampToValueAtTime(420, now + 0.08);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.09, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(filt);
        filt.connect(ng);
        ng.connect(this.ctx.destination);
        src.start(now);
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.setValueAtTime(930, now + 0.05);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    /* Balance pin collectible chime */
    playPin(index = 0) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const notes = [784, 987.77, 1174.66, 1567.98];
      const f = notes[index % notes.length];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    /* Release / escapement impulse tick */
    playRelease() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    /* Water surge / lever submersion splash using filtered noise */
    playSplash(intensity = 0.7) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (!this.noiseBuffer) this._buildNoiseBuffer();
      if (!this.noiseBuffer) return;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(680, now);
      filt.frequency.exponentialRampToValueAtTime(1950, now + 0.08);
      filt.Q.value = 1.4;

      const gain = this.ctx.createGain();
      const vol = Math.min(0.14, Math.max(0.03, intensity * 0.12));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    }

    /* Subtle brass warning chime for imminent water surge or low clock timer */
    playWarningBeep(urgent = false) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(urgent ? 980 : 740, now);
      osc.frequency.exponentialRampToValueAtTime(urgent ? 880 : 680, now + 0.09);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(urgent ? 0.065 : 0.045, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    /* Deep descending clock-tower toll on flood or time expiry */
    playFail() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      [392.0, 311.13, 261.63].forEach((freq, i) => {
        const t = now + i * 0.19;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t + 0.55);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.085, t + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.62);
      });
    }

    /* Pocket-watch Westminster-inspired victory chime */
    playVictory() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const chord = [659.25, 587.33, 523.25, 392.0, 523.25, 659.25, 783.99];
      chord.forEach((freq, i) => {
        const t = now + i * 0.095;
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        overtone.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        overtone.frequency.setValueAtTime(freq * 2, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(i === chord.length - 1 ? 0.11 : 0.07, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + 0.88);
        overtone.stop(t + 0.6);
      });
    }
  }

  window.HorologyAudio = HorologyAudio;
})();
