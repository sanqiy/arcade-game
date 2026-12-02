// Neon Courier — every sound is synthesised with WebAudio: no audio
// files, no network. One Sfx object owns a single AudioContext, created
// on the first player gesture (browsers block audio before that), and a
// 16-step bass loop that ticks along while a run is in progress.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicStep = 0;
    this.musicClock = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One oscillator blip with an exponential decay envelope.
  tone(freq, dur, type = 'square', vol = 0.1, slideTo = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Filtered noise burst (hits, dashes).
  noise(dur, vol = 0.15, cutoff = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  start() {
    [262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.12, 'square', 0.09, 0, i * 0.07));
  }

  pickup() {
    this.tone(660, 0.09, 'square', 0.1, 990);
    this.tone(1320, 0.07, 'sine', 0.06, 0, 0.05);
  }

  deliver(combo = 1) {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.11, 0, i * 0.06));
    if (combo >= 3) this.tone(1319, 0.2, 'sine', 0.08, 0, 0.26);
  }

  hit() {
    this.noise(0.25, 0.22, 900);
    this.tone(110, 0.3, 'sawtooth', 0.14, 55);
  }

  dash() {
    this.noise(0.14, 0.1, 3200);
  }

  star() {
    this.tone(1568, 0.1, 'sine', 0.09);
    this.tone(2093, 0.16, 'sine', 0.08, 0, 0.08);
  }

  wrench() {
    [392, 494, 587].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.09, 0, i * 0.06));
  }

  tick() {
    this.tone(880, 0.05, 'square', 0.05);
  }

  late() {
    this.tone(311, 0.18, 'square', 0.09, 233);
  }

  gameover() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.11, 0, i * 0.16));
  }

  // Bass loop: called every frame while playing; steps a 16-step pattern.
  music(dt, playing) {
    if (!this.ctx || this.muted || !playing) {
      this.musicClock = 0;
      return;
    }
    this.musicClock += dt;
    const stepLen = 0.21;
    const pattern = [55, 0, 55, 0, 65.41, 0, 55, 0, 49, 0, 49, 0, 58.27, 0, 73.42, 0];
    while (this.musicClock >= stepLen) {
      this.musicClock -= stepLen;
      const f = pattern[this.musicStep % pattern.length];
      if (f) this.tone(f, 0.2, 'triangle', 0.055);
      this.musicStep++;
    }
  }
}
