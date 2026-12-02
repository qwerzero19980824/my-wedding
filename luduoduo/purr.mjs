// A quiet synthetic purr. The audio clock starts only after explicit opt-in.
export class Purr {
  async enable() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      if (!this.context) this.create(new Audio());
      await this.context.resume();
      return this.context.state === 'running';
    } catch {
      return false;
    }
  }

  create(context) {
    this.context = context;
    const frames = context.sampleRate * 4;
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let noise = 0;
    for (let i = 0; i < frames; i++) {
      const time = i / context.sampleRate;
      noise = noise * .965 + (Math.random() * 2 - 1) * .035;
      const pulse = .5 + .5 * Math.sin(time * 2 * Math.PI * 25);
      const breath = .65 + .35 * Math.sin(time * 2 * Math.PI * .75);
      const rumble = Math.sin(time * 2 * Math.PI * 50) * .26 + noise;
      const seam = Math.min(1, i / 240, (frames - i - 1) / 240);
      samples[i] = rumble * (.32 + .68 * pulse) * breath * seam;
    }
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(context.destination);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.gain);
    source.start();
  }

  level(value) {
    if (!this.context || this.context.state === 'closed') return;
    this.gain.gain.setTargetAtTime(value * .25, this.context.currentTime, .08);
  }

  close() {
    this.level(0);
    this.context?.close().catch(() => {});
  }
}
