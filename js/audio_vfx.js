(function () {
  'use strict';

  window.SK = window.SK || {};

  // =========================================================================
  // 1. AUDIO ENGINE (Web Audio API Chiptune BGM + Retro Arcade SFX)
  // =========================================================================
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Procedural chiptune tracks (MIDI note numbers; null = rest)
  const TRACKS = {
    // Cozy Soul Knight living-room / tavern loop (C major / A minor, ~108 BPM, 8th-note steps)
    lobby: {
      stepMs: 278,
      leadWave: 'triangle',
      bassWave: 'sine',
      arpWave: 'triangle',
      leadVol: 0.13,
      bassVol: 0.16,
      arpVol: 0.055,
      lead: [
        72, null, 76, 79, 81, null, 79, 76,
        74, null, 77, 74, 72, null, 71, null,
        69, null, 72, 76, 79, null, 76, 72,
        74, 76, 74, 71, 72, null, null, null,
      ],
      bass: [
        48, null, 55, null, 53, null, 55, null,
        50, null, 55, null, 48, null, 55, null,
        45, null, 52, null, 48, null, 52, null,
        50, null, 55, null, 48, null, 55, null,
      ],
      arp: [
        60, 64, 67, 64, 65, 69, 72, 69,
        62, 65, 69, 65, 60, 64, 67, 64,
        57, 60, 64, 60, 60, 64, 67, 64,
        62, 65, 67, 71, 60, 64, 67, 72,
      ],
      perc: [
        0, 0, 3, 0, 0, 0, 3, 0,
        0, 0, 3, 0, 0, 0, 3, 0,
        0, 0, 3, 0, 0, 0, 3, 0,
        0, 0, 3, 0, 0, 0, 3, 0,
      ],
    },

    // Driving heroic dungeon chiptune loop (D minor / Dorian, ~142 BPM, 16th-note steps)
    dungeon: {
      stepMs: 106,
      leadWave: 'square',
      bassWave: 'triangle',
      arpWave: 'square',
      leadVol: 0.085,
      bassVol: 0.16,
      arpVol: 0.035,
      lead: [
        62, null, 65, null, 69, null, 74, null,
        72, null, 69, 65, 67, null, null, null,
        62, null, 65, null, 69, null, 77, null,
        76, null, 74, 72, 74, null, null, null,
        74, null, 77, null, 81, null, 77, null,
        74, null, 72, 69, 72, null, null, null,
        67, null, 69, null, 72, null, 70, null,
        69, null, 65, 64, 62, null, null, null,
      ],
      bass: [
        38, null, 50, null, 38, null, 50, null,
        46, null, 58, null, 48, null, 60, null,
        38, null, 50, null, 38, null, 50, null,
        45, null, 57, null, 38, null, 50, null,
        46, null, 58, null, 46, null, 58, null,
        48, null, 60, null, 48, null, 60, null,
        43, null, 55, null, 46, null, 58, null,
        45, null, 57, null, 38, null, 50, null,
      ],
      arp: [
        50, 53, 57, 62, 50, 53, 57, 62,
        58, 62, 65, 58, 60, 64, 67, 60,
        50, 53, 57, 62, 50, 53, 57, 62,
        57, 60, 64, 69, 50, 53, 57, 62,
        58, 62, 65, 70, 58, 62, 65, 70,
        60, 64, 67, 72, 60, 64, 67, 72,
        55, 58, 62, 67, 58, 62, 65, 70,
        57, 61, 64, 69, 50, 53, 57, 62,
      ],
      // 1 = kick, 2 = snare, 3 = hi-hat
      perc: [
        1, 0, 3, 0, 2, 0, 3, 0,
        1, 0, 3, 1, 2, 0, 3, 0,
        1, 0, 3, 0, 2, 0, 3, 0,
        1, 0, 3, 1, 2, 3, 2, 3,
      ],
    },

    // Intense fast boss battle loop (E Phrygian / minor, ~168 BPM, 16th-note steps)
    boss: {
      stepMs: 89,
      leadWave: 'sawtooth',
      bassWave: 'square',
      arpWave: 'square',
      leadVol: 0.08,
      bassVol: 0.11,
      arpVol: 0.038,
      lead: [
        64, null, 65, 64, 71, null, 70, null,
        69, null, 67, 65, 64, null, 62, null,
        64, null, 65, 64, 76, null, 74, null,
        72, null, 71, 69, 71, null, null, null,
        76, null, 77, 76, 79, null, 77, null,
        76, null, 74, 72, 71, null, 69, null,
        67, null, 69, 71, 72, null, 71, 69,
        65, null, 64, 62, 64, null, null, null,
      ],
      bass: [
        40, 40, 52, 40, 40, 40, 52, 40,
        41, 41, 53, 41, 43, 43, 55, 43,
        40, 40, 52, 40, 40, 40, 52, 40,
        47, 47, 59, 47, 47, 45, 43, 41,
        40, 40, 52, 40, 43, 43, 55, 43,
        45, 45, 57, 45, 47, 47, 59, 47,
        48, 48, 60, 48, 45, 45, 57, 45,
        41, 41, 53, 41, 40, 40, 52, 40,
      ],
      arp: [
        52, 55, 59, 64, 52, 56, 59, 64,
        53, 57, 60, 65, 55, 59, 62, 67,
        52, 55, 59, 64, 52, 55, 59, 64,
        59, 62, 66, 71, 59, 62, 66, 71,
        52, 55, 59, 64, 55, 59, 62, 67,
        57, 60, 64, 69, 59, 63, 66, 71,
        60, 64, 67, 72, 57, 60, 64, 69,
        53, 57, 60, 65, 52, 55, 59, 64,
      ],
      perc: [
        1, 3, 1, 3, 2, 3, 1, 3,
        1, 1, 3, 1, 2, 3, 2, 3,
      ],
    },
  };

  const AUDIO = {
    ctx: null,
    masterGain: null,
    sfxGain: null,
    bgmGain: null,
    noiseBuffer: null,
    muted: false,
    bgmMuted: false,
    currentTrack: 'none',
    _bgmTimer: null,
    _step: 0,
    _lastPlayTime: Object.create(null),

    init: function () {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return false;
          this.ctx = new AudioCtx();

          // Soft limiter/compressor to prevent clipping during hectic combat
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 18;
          comp.ratio.value = 6;
          comp.attack.value = 0.004;
          comp.release.value = 0.12;

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = 0.85;

          this.sfxGain = this.ctx.createGain();
          this.sfxGain.gain.value = this.muted ? 0 : 0.72;

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = this.bgmMuted ? 0 : 0.55;

          this.sfxGain.connect(this.masterGain);
          this.bgmGain.connect(this.masterGain);
          this.masterGain.connect(comp);
          comp.connect(this.ctx.destination);

          // Pre-build 1.5s white noise buffer
          const sampleRate = this.ctx.sampleRate;
          const length = Math.floor(sampleRate * 1.5);
          const buffer = this.ctx.createBuffer(1, length, sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
          }
          this.noiseBuffer = buffer;
        }

        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }

        // If a track was requested before first user gesture, kick it off now
        if (this.currentTrack !== 'none' && !this.bgmMuted && !this._bgmTimer) {
          this._startBgmLoop();
        }
        return true;
      } catch (_e) {
        return false;
      }
    },

    toggleMute: function () {
      this.muted = !this.muted;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.015);
      }
      return this.muted;
    },

    toggleBgm: function () {
      this.bgmMuted = !this.bgmMuted;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(this.bgmMuted ? 0 : 0.55, this.ctx.currentTime, 0.02);
      }
      if (this.bgmMuted) {
        this._stopBgmLoop();
      } else if (this.currentTrack !== 'none') {
        if (!this.ctx) this.init();
        this._startBgmLoop();
      }
      return this.bgmMuted;
    },

    setTrack: function (trackName) {
      const next = (trackName && TRACKS[trackName]) ? trackName : 'none';
      if (next === this.currentTrack && (next === 'none' || this._bgmTimer)) {
        return;
      }
      this._stopBgmLoop();
      this.currentTrack = next;
      this._step = 0;

      if (next !== 'none' && !this.bgmMuted && this.ctx) {
        this._startBgmLoop();
      }
    },

    _stopBgmLoop: function () {
      if (this._bgmTimer !== null) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    },

    _startBgmLoop: function () {
      this._stopBgmLoop();
      const track = TRACKS[this.currentTrack];
      if (!track || this.bgmMuted || !this.ctx) return;

      const self = this;
      const tick = function () {
        if (self.bgmMuted || !self.ctx || self.ctx.state !== 'running') return;
        const tr = TRACKS[self.currentTrack];
        if (!tr) return;

        const now = self.ctx.currentTime;
        const s = self._step;
        const stepSec = tr.stepMs / 1000;

        // Lead
        const leadNote = tr.lead[s % tr.lead.length];
        if (leadNote !== null && leadNote !== undefined) {
          self._playBgmTone(midiToFreq(leadNote), tr.leadWave, tr.leadVol, now, stepSec * 1.45, 0.008);
        }

        // Bass
        const bassNote = tr.bass[s % tr.bass.length];
        if (bassNote !== null && bassNote !== undefined) {
          self._playBgmTone(midiToFreq(bassNote), tr.bassWave, tr.bassVol, now, stepSec * 1.15, 0.006);
        }

        // Arpeggio shimmer
        const arpNote = tr.arp[s % tr.arp.length];
        if (arpNote !== null && arpNote !== undefined) {
          self._playBgmTone(midiToFreq(arpNote), tr.arpWave, tr.arpVol, now, stepSec * 0.72, 0.004);
        }

        // Percussion
        if (tr.perc && tr.perc.length) {
          const hit = tr.perc[s % tr.perc.length];
          if (hit === 1) {
            self._playBgmKick(now);
          } else if (hit === 2) {
            self._playBgmSnare(now);
          } else if (hit === 3) {
            self._playBgmHat(now, self.currentTrack === 'lobby' ? 0.015 : 0.028);
          }
        }

        self._step = (s + 1) % 64;
      };

      tick();
      this._bgmTimer = setInterval(tick, track.stepMs);
    },

    _playBgmTone: function (freq, wave, vol, startTime, dur, attack) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, startTime);

      const atk = attack || 0.006;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(dur, atk + 0.02));

      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    },

    _playBgmKick: function (t) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.075);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 0.095);
    },

    _playBgmSnare: function (t) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, t);
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      src.start(t, Math.random() * 0.5, 0.085);
    },

    _playBgmHat: function (t, vol) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6500, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      src.start(t, Math.random() * 0.5, 0.04);
    },

    // Helper: pitched oscillator envelope routed to sfxGain
    _osc: function (type, fStart, fEnd, dur, vol, delay, dest) {
      const ctx = this.ctx;
      const t = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, fStart), t);
      if (fEnd !== null && fEnd !== undefined && fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.006, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(dest || this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.015);
      return osc;
    },

    // Helper: filtered noise burst routed to sfxGain
    _noise: function (dur, vol, filterType, freqStart, freqEnd, q, delay) {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + (delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(Math.max(40, freqStart || 1200), t);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
      }
      if (q) filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.005, dur * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      const offset = Math.random() * Math.max(0.1, this.noiseBuffer.duration - dur - 0.05);
      src.start(t, offset, dur + 0.02);
    },

    play: function (type) {
      if (this.muted) return;
      if (!this.ctx && !this.init()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }

      // Anti-spam throttle & global voice rate limiter to prevent Web Audio node storms
      const nowMs = performance.now();
      const throttleMs =
        (type === 'hit' || type === 'crit' || type === 'shield_block') ? 45 :
        (type === 'explosion' || type === 'lightning' || type === 'freeze') ? 55 :
        (type === 'gatling' || type === 'coin' || type === 'energy') ? 38 : 22;
      const prev = this._lastPlayTime[type] || 0;
      if (nowMs - prev < throttleMs) return;
      if (!this._windowStart || nowMs - this._windowStart > 60) {
        this._windowStart = nowMs;
        this._windowCount = 0;
      }
      if (this._windowCount >= 5) return;
      this._windowCount++;
      this._lastPlayTime[type] = nowMs;

      const jitter = 0.95 + Math.random() * 0.10;

      try {
        switch (type) {
          case 'shoot':
            this._osc('square', 680 * jitter, 170 * jitter, 0.075, 0.20);
            this._osc('triangle', 320 * jitter, 90, 0.065, 0.18);
            this._noise(0.045, 0.16, 'highpass', 1800, 900, 0.8);
            break;

          case 'shotgun':
            this._osc('triangle', 175 * jitter, 42, 0.16, 0.34);
            this._osc('sawtooth', 260 * jitter, 65, 0.11, 0.16);
            this._noise(0.17, 0.36, 'lowpass', 2400, 320, 0.9);
            this._noise(0.05, 0.20, 'highpass', 3200, 1600, 1.0);
            break;

          case 'gatling':
            this._osc('square', 520 * jitter, 145 * jitter, 0.042, 0.15);
            this._noise(0.035, 0.15, 'bandpass', 2200 * jitter, 900, 1.4);
            break;

          case 'laser':
            this._osc('sawtooth', 1480 * jitter, 310, 0.19, 0.16);
            this._osc('sine', 1960 * jitter, 480, 0.18, 0.15);
            this._noise(0.12, 0.09, 'highpass', 4200, 1800, 1.2);
            break;

          case 'melee':
            this._noise(0.11, 0.24, 'bandpass', 2100 * jitter, 420, 1.6);
            this._osc('triangle', 260 * jitter, 95, 0.085, 0.14);
            break;

          case 'saber':
            this._osc('sawtooth', 220 * jitter, 480 * jitter, 0.06, 0.16);
            this._osc('sawtooth', 480 * jitter, 150, 0.14, 0.16, 0.05);
            this._osc('square', 920 * jitter, 340, 0.11, 0.07, 0.02);
            this._noise(0.12, 0.14, 'bandpass', 3000, 1200, 2.0);
            break;

          case 'bow':
            this._osc('triangle', 360 * jitter, 140, 0.09, 0.22);
            this._osc('sine', 780 * jitter, 240, 0.06, 0.10);
            this._noise(0.08, 0.14, 'bandpass', 3400, 1400, 2.2, 0.015);
            break;

          case 'hit':
            this._osc('triangle', 230 * jitter, 72, 0.055, 0.22);
            this._noise(0.04, 0.18, 'bandpass', 1500, 500, 1.1);
            break;

          case 'crit':
            this._osc('triangle', 260 * jitter, 80, 0.07, 0.24);
            this._osc('square', 880 * jitter, 1320 * jitter, 0.085, 0.17);
            this._osc('triangle', 1760 * jitter, 2200, 0.11, 0.14, 0.035);
            this._noise(0.05, 0.16, 'highpass', 2800, 1800, 1.0);
            break;

          case 'hurt':
            this._osc('sawtooth', 240, 82, 0.17, 0.26);
            this._osc('square', 150, 58, 0.16, 0.20, 0.02);
            this._noise(0.10, 0.18, 'lowpass', 900, 240, 1.0);
            break;

          case 'shield_break':
            this._osc('sawtooth', 720, 110, 0.26, 0.22);
            this._osc('square', 1120, 260, 0.18, 0.14, 0.02);
            this._noise(0.24, 0.26, 'highpass', 3600, 1100, 1.2);
            this._osc('triangle', 1650, 900, 0.07, 0.12, 0.05);
            this._osc('triangle', 1320, 620, 0.08, 0.10, 0.11);
            break;

          case 'shield_regen':
            this._osc('sine', 440, 660, 0.12, 0.14, 0);
            this._osc('triangle', 660, 880, 0.15, 0.13, 0.07);
            this._osc('sine', 880, 1175, 0.18, 0.11, 0.14);
            break;

          case 'coin':
            this._osc('square', 988 * jitter, 988 * jitter, 0.055, 0.13, 0);
            this._osc('square', 1319 * jitter, 1319 * jitter, 0.12, 0.13, 0.048);
            this._osc('triangle', 2637, 2637, 0.09, 0.06, 0.048);
            break;

          case 'energy':
            this._osc('sine', 540 * jitter, 920 * jitter, 0.09, 0.15, 0);
            this._osc('triangle', 810 * jitter, 1380 * jitter, 0.10, 0.11, 0.04);
            break;

          case 'skill':
            this._osc('square', 330, 660, 0.12, 0.16, 0);
            this._osc('triangle', 495, 990, 0.16, 0.16, 0.05);
            this._osc('sine', 660, 1320, 0.22, 0.14, 0.10);
            this._noise(0.18, 0.15, 'bandpass', 900, 3400, 1.4);
            break;

          case 'explosion':
            this._osc('sine', 120, 26, 0.42, 0.42);
            this._osc('sawtooth', 95, 28, 0.30, 0.20);
            this._noise(0.46, 0.42, 'lowpass', 1400, 120, 0.8);
            this._noise(0.14, 0.22, 'bandpass', 1800, 500, 1.1);
            break;

          case 'freeze':
            this._osc('triangle', 1568, 2093, 0.12, 0.14, 0);
            this._osc('sine', 2349, 1760, 0.16, 0.12, 0.04);
            this._osc('triangle', 2794, 3136, 0.15, 0.10, 0.08);
            this._noise(0.16, 0.15, 'highpass', 5200, 2800, 1.4);
            break;

          case 'chest':
            this._osc('square', 523.25, 523.25, 0.08, 0.14, 0);
            this._osc('square', 659.25, 659.25, 0.08, 0.14, 0.07);
            this._osc('square', 783.99, 783.99, 0.09, 0.15, 0.14);
            this._osc('square', 1046.5, 1046.5, 0.28, 0.16, 0.22);
            this._osc('triangle', 523.25, 1046.5, 0.28, 0.12, 0.22);
            break;

          case 'portal': {
            const ctx = this.ctx;
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(240, t);
            osc.frequency.exponentialRampToValueAtTime(920, t + 0.45);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(14, t);
            lfoGain.gain.setValueAtTime(36, t);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.20, t + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(t);
            lfo.start(t);
            osc.stop(t + 0.50);
            lfo.stop(t + 0.50);
            this._osc('triangle', 480, 1440, 0.42, 0.10, 0.04);
            break;
          }

          case 'gate_slam':
            this._osc('sine', 130, 32, 0.26, 0.36);
            this._osc('square', 195, 78, 0.18, 0.18);
            this._osc('triangle', 540, 490, 0.16, 0.12, 0.01);
            this._osc('triangle', 770, 710, 0.14, 0.09, 0.015);
            this._noise(0.18, 0.28, 'lowpass', 1600, 260, 1.0);
            break;

          case 'boss_roar': {
            const ctx = this.ctx;
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(155, t);
            osc.frequency.exponentialRampToValueAtTime(52, t + 0.62);
            lfo.type = 'triangle';
            lfo.frequency.setValueAtTime(24, t);
            lfoGain.gain.setValueAtTime(18, t);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.26, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(t);
            lfo.start(t);
            osc.stop(t + 0.68);
            lfo.stop(t + 0.68);
            this._noise(0.58, 0.30, 'bandpass', 650, 180, 1.3);
            break;
          }

          case 'buy':
            this._osc('triangle', 1046.5, 1046.5, 0.06, 0.15, 0);
            this._osc('square', 1567.98, 1567.98, 0.14, 0.13, 0.05);
            this._osc('sine', 2093, 2093, 0.20, 0.11, 0.09);
            break;

          case 'lightning':
            this._noise(0.18, 0.28, 'bandpass', 2200, 520, 2.2);
            this._osc('sawtooth', 980, 140, 0.12, 0.14, 0);
            this._osc('square', 1640, 320, 0.07, 0.10, 0.03);
            break;

          case 'railgun':
            this._osc('sine', 280, 920, 0.08, 0.14, 0);
            this._osc('sawtooth', 640, 55, 0.34, 0.22, 0.06);
            this._noise(0.28, 0.28, 'lowpass', 2400, 200, 1.4, 0.06);
            break;

          case 'hammer':
            this._osc('triangle', 140, 38, 0.26, 0.30, 0);
            this._noise(0.20, 0.32, 'lowpass', 520, 90, 1.2, 0);
            break;

          case 'sniper':
            this._osc('sawtooth', 420, 75, 0.18, 0.24, 0);
            this._noise(0.22, 0.34, 'bandpass', 1800, 260, 0.9, 0);
            this._osc('sine', 160, 48, 0.22, 0.18, 0.02);
            break;

          case 'plasma':
            this._osc('sine', 620, 140, 0.16, 0.18, 0);
            this._osc('triangle', 1120, 260, 0.14, 0.14, 0.01);
            break;

          case 'boomerang':
            this._osc('triangle', 320, 520, 0.09, 0.11, 0);
            this._osc('triangle', 520, 280, 0.09, 0.09, 0.07);
            break;

          case 'magic':
            this._osc('sine', 740, 1180, 0.12, 0.13, 0);
            this._osc('triangle', 1046, 1568, 0.14, 0.10, 0.03);
            break;

          case 'throw':
            this._noise(0.08, 0.16, 'bandpass', 1600, 700, 1.4, 0);
            this._osc('triangle', 480, 220, 0.07, 0.09, 0);
            break;

          case 'pistol':
            this._osc('square', 340, 95, 0.08, 0.16, 0);
            this._noise(0.07, 0.22, 'bandpass', 1600, 420, 1.1, 0);
            break;

          case 'rifle':
            this._osc('sawtooth', 260, 72, 0.09, 0.17, 0);
            this._noise(0.08, 0.24, 'bandpass', 1400, 320, 1.0, 0);
            break;

          case 'smg':
            this._osc('square', 420, 140, 0.055, 0.13, 0);
            this._noise(0.045, 0.16, 'highpass', 1500, 900, 0.8, 0);
            break;

          case 'slash':
            this._noise(0.11, 0.20, 'bandpass', 2400, 680, 1.5, 0);
            this._osc('triangle', 620, 190, 0.09, 0.11, 0);
            break;

          case 'lightsaber':
            this._osc('sawtooth', 160, 280, 0.16, 0.14, 0);
            this._osc('sine', 320, 520, 0.14, 0.10, 0.01);
            break;

          case 'slam':
            this._osc('sine', 150, 36, 0.28, 0.34, 0);
            this._noise(0.22, 0.32, 'lowpass', 600, 85, 1.2, 0);
            break;

          case 'bubble':
            this._osc('sine', 280, 680, 0.09, 0.13, 0);
            this._osc('triangle', 420, 820, 0.07, 0.08, 0.03);
            break;

          case 'rocket':
            this._noise(0.22, 0.26, 'bandpass', 900, 220, 0.9, 0);
            this._osc('sawtooth', 190, 62, 0.24, 0.18, 0);
            break;

          case 'sniper_charge':
            this._osc('sine', 520, 1480, 0.28, 0.10, 0);
            this._osc('triangle', 1040, 2100, 0.22, 0.06, 0.05);
            break;

          case 'boss_burrow':
            this._osc('sawtooth', 110, 32, 0.38, 0.28, 0);
            this._noise(0.36, 0.32, 'lowpass', 480, 75, 1.3, 0);
            break;

          case 'boss_shield':
            this._osc('sine', 880, 1320, 0.22, 0.16, 0);
            this._osc('triangle', 1320, 1760, 0.26, 0.12, 0.04);
            break;

          case 'shield_block':
            this._osc('square', 680, 980, 0.07, 0.14, 0);
            this._noise(0.05, 0.14, 'highpass', 2400, 1800, 1.0, 0);
            break;

          case 'summon':
            this._osc('triangle', 392, 587.3, 0.12, 0.13, 0);
            this._osc('sine', 587.3, 880, 0.16, 0.12, 0.07);
            break;

          case 'meteor':
            this._osc('sawtooth', 620, 110, 0.26, 0.18, 0);
            this._noise(0.26, 0.28, 'lowpass', 1200, 140, 1.1, 0.08);
            break;

          case 'ice_shatter':
            this._noise(0.14, 0.22, 'highpass', 3200, 1400, 1.8, 0);
            this._osc('triangle', 1480, 720, 0.12, 0.13, 0);
            break;

          case 'dash':
            this._noise(0.10, 0.18, 'bandpass', 1800, 520, 1.2, 0);
            this._osc('triangle', 320, 640, 0.08, 0.10, 0);
            break;

          default:
            this._osc('triangle', 440, 220, 0.06, 0.12);
            break;
        }
      } catch (_e) {
        // Ignore transient Web Audio errors
      }
    },
  };

  // =========================================================================
  // 2. VFX / JUICE SYSTEM (Particles, Bouncing Shells, Slashes, Lasers, etc.)
  // =========================================================================
  const CAPS = {
    particles: 220,
    shells: 45,
    floatTexts: 36,
    slashes: 20,
    lasers: 16,
    shockwaves: 18,
    afterimages: 20,
    lightnings: 18,
    decals: 28,
  };

  const HERO_PALETTE_FALLBACK = {
    knight:    { color: '#3b82f6', accent: '#facc15', cape: '#ef4444' },
    rogue:     { color: '#6366f1', accent: '#38bdf8', cape: '#e2e8f0' },
    wizard:    { color: '#8b5cf6', accent: '#38bdf8', cape: '#1e1b4b' },
    assassin:  { color: '#dc2626', accent: '#f8fafc', cape: '#991b1b' },
    paladin:   { color: '#f59e0b', accent: '#fef08a', cape: '#1d4ed8' },
    alchemist: { color: '#10b981', accent: '#a3e635', cape: '#064e3b' },
    elf:       { color: '#22c55e', accent: '#fde047', cape: '#15803d' },
    engineer:  { color: '#f97316', accent: '#38bdf8', cape: '#7c2d12' },
    vampire:   { color: '#be123c', accent: '#f43f5e', cape: '#18181b' },
    priest:    { color: '#fde047', accent: '#ffffff', cape: '#f59e0b' },
  };

  function getHeroPalette(heroId) {
    const heroes = window.SK && (window.SK.HEROES || (window.SK.DATA && window.SK.DATA.HEROES));
    if (Array.isArray(heroes)) {
      for (let i = 0; i < heroes.length; i++) {
        if (heroes[i] && heroes[i].id === heroId) {
          return {
            color: heroes[i].color || '#38bdf8',
            accent: heroes[i].accent || '#ffffff',
            cape: heroes[i].cape || heroes[i].color || '#6366f1',
          };
        }
      }
    }
    return HERO_PALETTE_FALLBACK[heroId] || { color: '#38bdf8', accent: '#e0f2fe', cape: '#6366f1' };
  }

  function pushCapped(arr, item, max) {
    if (arr.length >= max) {
      arr[0] = arr[arr.length - 1];
      arr[arr.length - 1] = item;
      return;
    }
    arr.push(item);
  }

  const VFX = {
    particles: [],
    shells: [],
    floatTexts: [],
    slashes: [],
    lasers: [],
    shockwaves: [],
    afterimages: [],
    lightnings: [],
    decals: [],

    clear: function () {
      this.particles.length = 0;
      this.shells.length = 0;
      this.floatTexts.length = 0;
      this.slashes.length = 0;
      this.lasers.length = 0;
      this.shockwaves.length = 0;
      this.afterimages.length = 0;
      this.lightnings.length = 0;
      this.decals.length = 0;
    },

    addLightning: function (x1, y1, x2, y2, color, width) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) return;
      const segs = Math.max(4, Math.min(12, Math.floor(dist / 22)));
      const nx = -dy / dist;
      const ny = dx / dist;
      const pts = [{ x: x1, y: y1 }];
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const jit = (Math.random() - 0.5) * Math.min(28, dist * 0.22);
        pts.push({ x: x1 + dx * t + nx * jit, y: y1 + dy * t + ny * jit });
      }
      pts.push({ x: x2, y: y2 });

      // Optional branching fork
      const branches = [];
      if (segs >= 5) {
        const bi = Math.floor(segs * (0.35 + Math.random() * 0.3));
        const bp = pts[bi];
        const bAng = Math.atan2(dy, dx) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6);
        const bLen = Math.min(48, dist * 0.35);
        const midX = bp.x + Math.cos(bAng) * bLen * 0.5 + (Math.random() - 0.5) * 10;
        const midY = bp.y + Math.sin(bAng) * bLen * 0.5 + (Math.random() - 0.5) * 10;
        branches.push([bp, { x: midX, y: midY }, { x: bp.x + Math.cos(bAng) * bLen, y: bp.y + Math.sin(bAng) * bLen }]);
      }

      pushCapped(this.lightnings, {
        pts: pts,
        branches: branches,
        color: color || '#67e8f9',
        width: width || 3.2,
        life: 0.22,
        maxLife: 0.22,
      }, CAPS.lightnings);
    },

    addDecal: function (x, y, kind, radius) {
      pushCapped(this.decals, {
        x: x,
        y: y,
        kind: kind || 'scorch',
        radius: radius || 18,
        rot: Math.random() * Math.PI * 2,
        life: 9.0,
        maxLife: 9.0,
      }, CAPS.decals);
    },

    spawnParticles: function (x, y, color, count, speed) {
      const n = Math.max(1, Math.min(count || 8, 48));
      const spd = speed !== undefined ? speed : 120;
      const col = color || '#ffffff';

      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const mag = spd * (0.35 + Math.random() * 0.85);
        const life = 0.18 + Math.random() * 0.28;
        pushCapped(this.particles, {
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag,
          size: 2.2 + Math.random() * 3.0,
          color: col,
          life: life,
          maxLife: life,
          drag: 3.5 + Math.random() * 2.5,
          gravity: 40 + Math.random() * 60,
        }, CAPS.particles);
      }
    },

    // Brass bullet casings that eject sideways, spin, and bounce on the floor
    spawnShell: function (x, y, angle) {
      const baseAngle = (angle !== undefined ? angle : 0);
      // Eject roughly perpendicular/behind the firing vector
      const side = Math.cos(baseAngle) >= 0 ? -1 : 1;
      const ejectAngle = baseAngle + side * (Math.PI * 0.55 + (Math.random() - 0.5) * 0.45);
      const speed = 55 + Math.random() * 60;

      pushCapped(this.shells, {
        x: x,
        y: y,
        z: 7 + Math.random() * 4,
        vx: Math.cos(ejectAngle) * speed,
        vy: Math.sin(ejectAngle) * speed * 0.7,
        vz: 75 + Math.random() * 55,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 12),
        life: 1.6 + Math.random() * 0.7,
        maxLife: 2.3,
        bounces: 0,
      }, CAPS.shells);
    },

    addFloatText: function (x, y, text, color, big) {
      const isBig = !!big;
      const life = isBig ? 0.95 : 0.72;
      pushCapped(this.floatTexts, {
        x: x + (Math.random() - 0.5) * 12,
        y: y - 8,
        vx: (Math.random() - 0.5) * 26,
        vy: isBig ? -68 : -48,
        text: String(text),
        color: color || '#ffffff',
        big: isBig,
        life: life,
        maxLife: life,
      }, CAPS.floatTexts);
    },

    addSlash: function (x, y, angle, range, arc, color) {
      const life = 0.16;
      pushCapped(this.slashes, {
        x: x,
        y: y,
        angle: angle || 0,
        range: range || 36,
        arc: arc || Math.PI * 0.78,
        color: color || '#ffffff',
        life: life,
        maxLife: life,
      }, CAPS.slashes);
    },

    addLaser: function (x1, y1, x2, y2, color, width) {
      const life = 0.18;
      pushCapped(this.lasers, {
        x1: x1,
        y1: y1,
        x2: x2,
        y2: y2,
        color: color || '#38bdf8',
        width: width || 6,
        life: life,
        maxLife: life,
      }, CAPS.lasers);
    },

    addShockwave: function (x, y, maxR, color) {
      const life = 0.28;
      pushCapped(this.shockwaves, {
        x: x,
        y: y,
        maxR: maxR || 64,
        color: color || '#ffffff',
        life: life,
        maxLife: life,
      }, CAPS.shockwaves);
    },

    addAfterimage: function (x, y, heroId, facing) {
      const pal = getHeroPalette(heroId);
      // Normalize facing to 1 (right) or -1 (left)
      let dir = 1;
      if (typeof facing === 'boolean') {
        dir = facing ? 1 : -1;
      } else if (typeof facing === 'number') {
        dir = facing < 0 ? -1 : 1;
      }
      const life = 0.24;
      pushCapped(this.afterimages, {
        x: x,
        y: y,
        heroId: heroId || 'rogue',
        facing: dir,
        color: pal.color,
        accent: pal.accent,
        cape: pal.cape,
        life: life,
        maxLife: life,
      }, CAPS.afterimages);
    },

    update: function (dt) {
      const step = Math.min(Math.max(dt || 0, 0), 0.1);
      if (step <= 0) return;

      // 1. Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= step;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        const damp = Math.max(0, 1 - p.drag * step);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
      }

      // 2. Bouncing brass shells
      for (let i = this.shells.length - 1; i >= 0; i--) {
        const s = this.shells[i];
        s.life -= step;
        if (s.life <= 0) {
          this.shells.splice(i, 1);
          continue;
        }
        if (s.z > 0 || s.vz > 0) {
          s.x += s.vx * step;
          s.y += s.vy * step;
          s.vz -= 420 * step;
          s.z += s.vz * step;
          s.rot += s.vrot * step;

          if (s.z <= 0) {
            s.z = 0;
            if (Math.abs(s.vz) > 24 && s.bounces < 3) {
              s.vz = -s.vz * 0.45;
              s.vx *= 0.62;
              s.vy *= 0.62;
              s.vrot *= 0.55;
              s.bounces++;
            } else {
              s.vz = 0;
              s.vx *= 0.3;
              s.vy *= 0.3;
              s.vrot = 0;
            }
          }
        } else {
          // Ground friction slide
          const slide = Math.max(0, 1 - 10 * step);
          s.vx *= slide;
          s.vy *= slide;
          s.x += s.vx * step;
          s.y += s.vy * step;
        }
      }

      // 3. Floating combat text
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.life -= step;
        if (f.life <= 0) {
          this.floatTexts.splice(i, 1);
          continue;
        }
        f.x += f.vx * step;
        f.y += f.vy * step;
        f.vy *= Math.max(0, 1 - 3.2 * step);
        f.vx *= Math.max(0, 1 - 4.0 * step);
      }

      // 4. Slashes
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        const sl = this.slashes[i];
        sl.life -= step;
        if (sl.life <= 0) this.slashes.splice(i, 1);
      }

      // 5. Lasers
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.life -= step;
        if (l.life <= 0) this.lasers.splice(i, 1);
      }

      // 6. Shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= step;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      // 7. Afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life -= step;
        if (a.life <= 0) this.afterimages.splice(i, 1);
      }

      // 8. Jagged chain lightning arcs
      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        const ln = this.lightnings[i];
        ln.life -= step;
        if (ln.life <= 0) this.lightnings.splice(i, 1);
      }

      // 9. Fading ground decals
      for (let i = this.decals.length - 1; i >= 0; i--) {
        const dc = this.decals[i];
        dc.life -= step;
        if (dc.life <= 0) this.decals.splice(i, 1);
      }
    },

    render: function (ctx) {
      if (!ctx) return;

      // 0. Fading elemental / scorch ground decals
      if (this.decals.length > 0) {
        ctx.save();
        for (let i = 0; i < this.decals.length; i++) {
          const dc = this.decals[i];
          const fade = Math.min(1, dc.life / 2.2);
          ctx.save();
          ctx.translate(dc.x, dc.y);
          ctx.rotate(dc.rot);
          if (dc.kind === 'ice') {
            ctx.globalAlpha = fade * 0.42;
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath();
            ctx.ellipse(0, 0, dc.radius, dc.radius * 0.68, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          } else if (dc.kind === 'poison') {
            ctx.globalAlpha = fade * 0.36;
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(0, 0, dc.radius * 1.05, dc.radius * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // scorch (two concentric fills — zero per-frame gradient allocation)
            ctx.globalAlpha = fade * 0.36;
            ctx.fillStyle = '#1e140f';
            ctx.beginPath();
            ctx.arc(0, 0, dc.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = fade * 0.58;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 0, dc.radius * 0.58, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // 1. Floor brass bullet casings
      if (this.shells.length > 0) {
        ctx.save();
        for (let i = 0; i < this.shells.length; i++) {
          const s = this.shells[i];
          const alpha = Math.min(1, s.life / 0.45);
          ctx.globalAlpha = alpha;

          // Subtle ground shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 2, 3.2, 1.4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Rotating brass casing lifted by z
          ctx.save();
          ctx.translate(s.x, s.y - s.z);
          ctx.rotate(s.rot);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-2.5, -1.2, 5, 2.4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-1.8, -0.8, 3.0, 1.0);
          ctx.restore();
        }
        ctx.restore();
      }

      // 2. Expanding shockwaves
      if (this.shockwaves.length > 0) {
        ctx.save();
        for (let i = 0; i < this.shockwaves.length; i++) {
          const sw = this.shockwaves[i];
          const t = 1 - (sw.life / sw.maxLife);
          const ease = 1 - Math.pow(1 - t, 3);
          const r = Math.max(2, sw.maxR * ease);
          const alpha = Math.max(0, 1 - t);

          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = Math.max(1.5, (1 - t) * 7);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp inner white highlight ring
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1, (1 - t) * 2.5);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, Math.max(1, r * 0.88), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Hero dash / roll afterimages
      if (this.afterimages.length > 0) {
        ctx.save();
        for (let i = 0; i < this.afterimages.length; i++) {
          const a = this.afterimages[i];
          const ratio = a.life / a.maxLife;
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.scale(a.facing, 1);
          ctx.globalAlpha = ratio * 0.52;

          // Flowing cape silhouette
          ctx.fillStyle = a.cape;
          ctx.beginPath();
          ctx.moveTo(-4, -6);
          ctx.lineTo(-13, 6);
          ctx.lineTo(-5, 9);
          ctx.closePath();
          ctx.fill();

          // Chibi pixel-hero body
          ctx.fillStyle = a.color;
          ctx.fillRect(-7, -9, 14, 15);

          // Head / helmet / hood highlight
          ctx.fillStyle = a.accent;
          ctx.fillRect(-6, -15, 12, 8);

          // Glowing eye visor
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = ratio * 0.78;
          ctx.fillRect(1, -12, 4, 2);

          ctx.restore();
        }
        ctx.restore();
      }

      // 4. Pixel sparks / debris particles
      if (this.particles.length > 0) {
        ctx.save();
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const ratio = Math.max(0, p.life / p.maxLife);
          const sz = p.size * (0.45 + 0.55 * ratio);
          ctx.globalAlpha = Math.min(1, ratio * 1.25);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        }
        ctx.restore();
      }

      // 5. Melee / Saber crescent slashes
      if (this.slashes.length > 0) {
        ctx.save();
        for (let i = 0; i < this.slashes.length; i++) {
          const sl = this.slashes[i];
          const t = 1 - (sl.life / sl.maxLife);
          const alpha = Math.max(0, 1 - t);
          const halfArc = sl.arc * 0.5;
          const startA = sl.angle - halfArc;
          const endA = sl.angle + halfArc;
          const outerR = sl.range * (0.92 + 0.14 * t);
          const innerR = Math.max(4, outerR * (0.52 + 0.34 * t));

          ctx.save();
          ctx.translate(sl.x, sl.y);

          // Outer colored crescent sweep
          ctx.globalAlpha = alpha * 0.72;
          ctx.fillStyle = sl.color;
          ctx.beginPath();
          ctx.arc(0, 0, outerR, startA, endA, false);
          ctx.arc(0, 0, innerR, endA, startA, true);
          ctx.closePath();
          ctx.fill();

          // Bright white cutting edge
          ctx.globalAlpha = alpha * 0.95;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, outerR - 1, startA + halfArc * 0.12, endA - halfArc * 0.08, false);
          ctx.stroke();

          ctx.restore();
        }
        ctx.restore();
      }

      // 6. Energy lasers (volumetric additive glow)
      if (this.lasers.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let i = 0; i < this.lasers.length; i++) {
          const l = this.lasers[i];
          const ratio = Math.max(0, l.life / l.maxLife);
          const w = l.width * (0.35 + 0.65 * ratio);

          // Wide outer bloom halo
          ctx.globalAlpha = ratio * 0.28;
          ctx.strokeStyle = l.color;
          ctx.lineWidth = w * 3.1;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();

          // Mid colored beam
          ctx.globalAlpha = ratio * 0.85;
          ctx.strokeStyle = l.color;
          ctx.lineWidth = w * 1.25;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();

          // White-hot inner core
          ctx.globalAlpha = ratio;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.5, w * 0.48);
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();

          // Muzzle & impact flare dots
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(l.x1, l.y1, w * 0.72, 0, Math.PI * 2);
          ctx.arc(l.x2, l.y2, w * 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6b. Jagged branching chain lightning
      if (this.lightnings.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < this.lightnings.length; i++) {
          const ln = this.lightnings[i];
          const ratio = Math.max(0, ln.life / ln.maxLife);
          const drawPoly = (pts, color, lw, alpha) => {
            if (!pts || pts.length < 2) return;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = color;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
            ctx.stroke();
          };
          drawPoly(ln.pts, ln.color, ln.width * 2.8, ratio * 0.35);
          drawPoly(ln.pts, ln.color, ln.width * 1.25, ratio * 0.9);
          drawPoly(ln.pts, '#ffffff', Math.max(1.2, ln.width * 0.48), ratio);
          if (ln.branches) {
            for (let b = 0; b < ln.branches.length; b++) {
              drawPoly(ln.branches[b], ln.color, ln.width * 1.2, ratio * 0.65);
              drawPoly(ln.branches[b], '#ffffff', Math.max(1, ln.width * 0.35), ratio * 0.85);
            }
          }
        }
        ctx.restore();
      }

      // 7. Floating damage & pickup texts
      if (this.floatTexts.length > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        for (let i = 0; i < this.floatTexts.length; i++) {
          const f = this.floatTexts[i];
          const t = 1 - (f.life / f.maxLife);
          const alpha = t < 0.65 ? 1 : Math.max(0, (1 - t) / 0.35);

          // Snappy pop-in scale for critical hits / big numbers
          let scale = 1;
          if (t < 0.14) {
            const p = t / 0.14;
            scale = f.big ? (0.7 + 0.65 * p) : (0.85 + 0.28 * p);
          } else if (t < 0.28) {
            const p = (t - 0.14) / 0.14;
            scale = f.big ? (1.35 - 0.35 * p) : (1.13 - 0.13 * p);
          }

          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.scale(scale, scale);
          ctx.globalAlpha = alpha;
          ctx.font = f.big
            ? '900 18px "Trebuchet MS", "Arial Black", sans-serif'
            : '800 13px "Trebuchet MS", Arial, sans-serif';
          ctx.lineWidth = f.big ? 4 : 3;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeText(f.text, 0, 0);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, 0, 0);
          ctx.restore();
        }
        ctx.restore();
      }
    },
  };

  window.SK.AUDIO = AUDIO;
  window.SK.VFX = VFX;
})();
