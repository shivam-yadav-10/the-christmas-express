/** A quiet, short filtered-noise rumble for the puzzle storms. */
export class ThunderSound {
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;

  async start(): Promise<void> {
    if (this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    try {
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
      this.noise = buffer;
      await context.resume();
    } catch (error) {
      await this.stop();
      throw error;
    }
  }

  cue(): void {
    const context = this.context;
    if (!context || context.state !== 'running' || !this.noise) return;
    const start = context.currentTime + 0.05;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise;
    filter.type = 'lowpass';
    filter.frequency.value = 230;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(start);
    source.stop(start + 1);
  }

  async stop(): Promise<void> {
    const context = this.context;
    this.context = null;
    this.noise = null;
    if (context && context.state !== 'closed') await context.close();
  }
}
