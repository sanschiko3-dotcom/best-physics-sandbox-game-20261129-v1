export class Audio {
  constructor() {
    this.muted = false;
  }
  context() {
    this.ctx ??= new AudioContext();
    return this.ctx;
  }
  tone(f = 150, duration = .12, type = 'triangle', volume = .07) {
    if (this.muted) return;
    const ctx = this.context();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(f, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, f * .4), ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }
  thunk() {
    this.tone(90, .18, 'sine');
  }
  creak(strain) {
    this.tone(140 + strain * 700, .08, 'sawtooth', .015);
  }
  snap() {
    this.tone(650, .08, 'square');
  }
  clank() {
    this.tone(420, .16, 'triangle');
  }
  chime() {
    this.tone(880, .3, 'sine');
  }
  success() {
    [440, 554, 659, 880].forEach((frequency, index) => {
      setTimeout(() => this.tone(frequency, .3, 'sine'), index * 120);
    }
    );
  }
  wind(amount) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (!this.windGain) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0;
      i < data.length;
      i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      this.windGain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = 300;
      source.connect(filter).connect(this.windGain).connect(ctx.destination);
      source.start();
    }
    this.windGain.gain.setTargetAtTime(this.muted ? 0 : Math.min(.15, amount * .15), ctx.currentTime, .2);
  }
}
