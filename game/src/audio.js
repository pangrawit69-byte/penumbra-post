// Every sound in Penumbra Post is synthesized with WebAudio: crickets and a
// soft night pad, footsteps that differ on gravel and grass, the pebble
// clink, seal chimes, and a suspicion sting that rises with the meter.
// No audio files, nothing loaded.

export class GameAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.stingOscillator = null;
    this.stingGain = null;
  }

  // Browsers require a user gesture before audio; call on first input.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
    this.startAmbience();
    this.startSting();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.5, this.context.currentTime, 0.05,
      );
    }
    return this.muted;
  }

  tone({ freq, endFreq, type = 'sine', seconds = 0.2, gain = 0.15, delay = 0 }) {
    if (!this.context) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  noiseBurst({ seconds = 0.12, gain = 0.12, filterFreq = 1200, delay = 0 }) {
    if (!this.context) return;
    const start = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const amp = this.context.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(amp).connect(this.master);
    source.start(start);
  }

  startAmbience() {
    // Two detuned low oscillators through a slow filter: a night pad.
    const padGain = this.context.createGain();
    padGain.gain.value = 0.035;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    for (const freq of [110, 164.8, 220.5]) {
      const osc = this.context.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
    }
    filter.connect(padGain).connect(this.master);
    this.scheduleCricket();
  }

  scheduleCricket() {
    if (!this.context) return;
    const chirp = () => {
      if (!this.context) return;
      const base = 4200 + Math.random() * 600;
      for (let i = 0; i < 3; i++) {
        this.tone({
          freq: base, type: 'sine', seconds: 0.05, gain: 0.012, delay: i * 0.09,
        });
      }
      this.cricketTimer = setTimeout(chirp, 1400 + Math.random() * 3200);
    };
    this.cricketTimer = setTimeout(chirp, 900);
  }

  // A quiet string note whose pitch and volume track peak suspicion, so the
  // player hears danger before the meter fills.
  startSting() {
    this.stingOscillator = this.context.createOscillator();
    this.stingOscillator.type = 'sawtooth';
    this.stingOscillator.frequency.value = 196;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    this.stingGain = this.context.createGain();
    this.stingGain.gain.value = 0;
    this.stingOscillator.connect(filter).connect(this.stingGain).connect(this.master);
    this.stingOscillator.start();
  }

  setSuspicion(level) {
    if (!this.context || !this.stingGain) return;
    const now = this.context.currentTime;
    const audible = level > 0.06 ? 0.008 + level * 0.05 : 0;
    this.stingGain.gain.setTargetAtTime(audible, now, 0.12);
    this.stingOscillator.frequency.setTargetAtTime(196 + level * 392, now, 0.12);
  }

  footstep(surface, loud) {
    if (surface === 'gravel') {
      this.noiseBurst({
        seconds: 0.09, gain: loud ? 0.07 : 0.02, filterFreq: 2600,
      });
    } else {
      this.noiseBurst({
        seconds: 0.11, gain: loud ? 0.045 : 0.014, filterFreq: 700,
      });
    }
  }

  rustle() {
    this.noiseBurst({ seconds: 0.16, gain: 0.05, filterFreq: 3400 });
  }

  pebbleThrow() {
    this.tone({ freq: 900, endFreq: 1500, type: 'sine', seconds: 0.16, gain: 0.03 });
  }

  pebbleClink() {
    this.tone({ freq: 2350, type: 'triangle', seconds: 0.14, gain: 0.11 });
    this.tone({ freq: 3520, type: 'sine', seconds: 0.1, gain: 0.06, delay: 0.03 });
    this.noiseBurst({ seconds: 0.05, gain: 0.05, filterFreq: 4200 });
  }

  sealChime(index) {
    const scale = [659.3, 783.99, 987.77];
    const base = scale[Math.min(index, scale.length - 1)];
    this.tone({ freq: base, type: 'sine', seconds: 0.5, gain: 0.14 });
    this.tone({ freq: base * 2, type: 'sine', seconds: 0.34, gain: 0.05, delay: 0.05 });
  }

  gateOpen() {
    for (const [i, freq] of [392, 523.25, 659.3, 783.99].entries()) {
      this.tone({ freq, type: 'triangle', seconds: 0.7, gain: 0.1, delay: i * 0.11 });
    }
  }

  wary() {
    this.tone({ freq: 587.3, endFreq: 659.3, type: 'triangle', seconds: 0.16, gain: 0.06 });
  }

  alarm() {
    this.tone({ freq: 880, endFreq: 1174.7, type: 'square', seconds: 0.28, gain: 0.07 });
    this.tone({ freq: 1174.7, type: 'square', seconds: 0.34, gain: 0.06, delay: 0.16 });
  }

  caught() {
    this.tone({ freq: 220, endFreq: 82.4, type: 'sawtooth', seconds: 0.8, gain: 0.12 });
    this.noiseBurst({ seconds: 0.3, gain: 0.08, filterFreq: 500 });
  }

  levelClear() {
    for (const [i, freq] of [523.25, 659.3, 783.99, 1046.5].entries()) {
      this.tone({ freq, type: 'triangle', seconds: 0.6, gain: 0.1, delay: i * 0.13 });
    }
  }
}
