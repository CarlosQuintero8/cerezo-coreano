export class AmbientAudio {
  constructor() {
    this.enabled = false;
    this.context = null;
    this.birdTimer = null;
    this.breeze = 0.35;
  }

  create() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('Audio no compatible');
    this.context = new AudioContext();
    const ctx = this.context;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    const length = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.018 * white) / 1.018;
        data[i] = last * 3.1;
      }
    }

    this.wind = ctx.createBufferSource();
    this.wind.buffer = buffer;
    this.wind.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 720;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.24;
    this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.wind.start();

    // A very soft, high layer suggests leaves moving above the path.
    const leaves = ctx.createBufferSource();
    leaves.buffer = buffer;
    leaves.loop = true;
    leaves.playbackRate.value = 1.7;
    const leavesFilter = ctx.createBiquadFilter();
    leavesFilter.type = 'bandpass';
    leavesFilter.frequency.value = 1550;
    leavesFilter.Q.value = 0.45;
    const leavesGain = ctx.createGain();
    leavesGain.gain.value = 0.055;
    leaves.connect(leavesFilter).connect(leavesGain).connect(this.master);
    leaves.start();

    this.birdTimer = window.setInterval(() => {
      if (this.enabled && Math.random() > 0.28) this.chirp();
    }, 4200);
  }

  chirp() {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    const start = ctx.currentTime + 0.05;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.master);
    const notes = 2 + Math.floor(Math.random() * 3);
    const base = 1900 + Math.random() * 1100;

    for (let i = 0; i < notes; i++) {
      const at = start + i * 0.13;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.2), at);
      oscillator.frequency.exponentialRampToValueAtTime(base * 1.35, at + 0.055);
      oscillator.frequency.exponentialRampToValueAtTime(base * 0.92, at + 0.11);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.022, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
      oscillator.connect(gain).connect(pan);
      oscillator.start(at);
      oscillator.stop(at + 0.14);
    }
  }

  async toggle() {
    if (!this.context) this.create();
    await this.context.resume();
    this.enabled = !this.enabled;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.65 : 0, now + 0.65);
    if (this.enabled) window.setTimeout(() => this.chirp(), 650);
    return this.enabled;
  }

  setBreeze(value) {
    this.breeze = value;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.windFilter.frequency.setTargetAtTime(400 + value * 1100, now, 0.4);
    this.windGain.gain.setTargetAtTime(0.10 + value * 0.38, now, 0.4);
  }
}
