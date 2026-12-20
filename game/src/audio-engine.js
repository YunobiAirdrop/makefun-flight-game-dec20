// audio-engine.js — every sound is a WebAudio oscillator or filtered noise. No files, no network.
// Engine hum tracks RPM, wind tracks airspeed, radio squelch frames the named voices' text.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
    this.propOsc = null;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(ctx.destination);

    // Radial engine: two detuned saws through a lowpass, pitch from RPM.
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 640; filter.Q.value = 2.2;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = "sawtooth"; this.engineOsc.frequency.value = 74;
    this.propOsc = ctx.createOscillator(); this.propOsc.type = "square"; this.propOsc.frequency.value = 148;
    const propGain = ctx.createGain(); propGain.gain.value = 0.35;
    this.engineOsc.connect(filter); this.propOsc.connect(propGain); propGain.connect(filter);
    filter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); this.propOsc.start();
    this.engineFilter = filter;

    // Wind: looping noise buffer through a bandpass, loudness from airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.03 * white) / 1.03; data[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 520; band.Q.value = 0.55;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    noise.connect(band); band.connect(this.windGain); this.windGain.connect(this.master);
    noise.start();
  }

  updateEngine(rpm, speedKnots, onWater) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const baseHz = 34 + rpm * 0.031;
    this.engineOsc.frequency.setTargetAtTime(baseHz, t, 0.08);
    this.propOsc.frequency.setTargetAtTime(baseHz * 2.02, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(420 + rpm * 0.24, t, 0.1);
    this.engineGain.gain.setTargetAtTime(rpm > 80 ? 0.11 + rpm / 2600 * 0.10 : 0, t, 0.12);
    const wind = Math.max(0, (speedKnots - 34) / 130) * 0.16 + (onWater && speedKnots > 8 ? 0.035 : 0);
    this.windGain.gain.setTargetAtTime(wind, t, 0.18);
  }

  blip(freq, seconds, type = "sine", volume = 0.16, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + seconds);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }

  ringChime(centreBonus) {
    this.blip(880, 0.34, "sine", 0.18);
    setTimeout(() => this.blip(1318, 0.42, "sine", 0.16), 90);
    if (centreBonus) setTimeout(() => this.blip(1760, 0.55, "triangle", 0.18), 190);
  }

  radioSquelch() { this.blip(1900, 0.07, "square", 0.045, 1200); }
  lowFuelBeep() { this.blip(1175, 0.16, "sine", 0.09); setTimeout(() => this.blip(1175, 0.16, "sine", 0.09), 220); }
  buoyBell() { this.blip(1568, 0.5, "triangle", 0.07); }
  stallHorn() { this.blip(392, 0.22, "square", 0.07); }
  splashHard() { this.blip(140, 0.5, "triangle", 0.28, 52); }
  touchdownSoft() { this.blip(220, 0.3, "sine", 0.14, 130); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.5, "triangle", 0.17), i * 135));
  }
  crashThud() { this.blip(96, 0.9, "sawtooth", 0.3, 34); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }
}
