// The sound of paper, made from noise.
export class Sound {
  constructor() { this.last = 0; }

  /** Browsers only allow sound after a touch. */
  start() {
    if (this.audio) { this.audio.resume(); return; }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    this.audio = new Audio();
    this.noise = this.audio.createBuffer(1, this.audio.sampleRate, this.audio.sampleRate);
    const data = this.noise.getChannelData(0);
    // Uneven crackle rather than a smooth hiss.
    for (let i = 0, level = 1; i < data.length; i++) {
      if (i % 90 === 0) level = Math.random() ** 3;
      data[i] = (Math.random() * 2 - 1) * level;
    }
  }

  burst(volume, seconds, pitch) {
    const { audio } = this;
    if (!audio || audio.state !== "running") return;
    const now = audio.currentTime, source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = pitch * (0.8 + Math.random() * 0.5);
    filter.Q.value = 0.6;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(now, Math.random() * 0.5, seconds);
  }

  rip(many) {
    const now = performance.now();
    if (now - this.last < 28) return;
    this.last = now;
    this.burst(Math.min(0.9, 0.25 + many * 0.06), 0.07 + Math.min(many, 10) * 0.008, 2600);
    if (many > 3) navigator.vibrate?.(8);
  }

  layer() { this.burst(0.8, 0.35, 1400); }

  tada() {
    const { audio } = this;
    if (!audio || audio.state !== "running") return;
    [523, 659, 784, 1047].forEach((pitch, i) => {
      const tone = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * 0.09;
      tone.type = "triangle"; tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.18, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
      tone.connect(gain).connect(audio.destination);
      tone.start(at); tone.stop(at + 0.75);
    });
  }
}
