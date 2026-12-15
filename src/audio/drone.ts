/**
 * Placeholder ambience generated with Web Audio: a low, slowly breathing drone
 * with distant wind. Used only while the real music file is missing.
 */
export interface Drone {
  stop: (fadeSeconds: number) => void;
}

export function startDrone(volume: number, fadeSeconds: number): Drone | null {
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  const context = new AudioContextClass();
  const now = context.currentTime;
  const master = context.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume * 0.5, now + fadeSeconds);
  master.connect(context.destination);

  // Drone: detuned low fifths through a slowly moving low-pass filter.
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  filter.Q.value = 6;
  const filterLfo = context.createOscillator();
  const filterDepth = context.createGain();
  filterLfo.frequency.value = 0.045;
  filterDepth.gain.value = 180;
  filterLfo.connect(filterDepth).connect(filter.frequency);

  const droneGain = context.createGain();
  droneGain.gain.value = 0.14;
  filter.connect(droneGain).connect(master);

  const oscillators = [
    { frequency: 55, detune: -6, type: 'sawtooth' as OscillatorType },
    { frequency: 55, detune: 7, type: 'sawtooth' as OscillatorType },
    { frequency: 82.41, detune: 3, type: 'triangle' as OscillatorType },
    { frequency: 130.81, detune: -4, type: 'sine' as OscillatorType },
  ].map(({ frequency, detune, type }) => {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    oscillator.connect(filter);
    return oscillator;
  });

  // Wind: looping noise through a band-pass whose level gusts slowly.
  const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
  const samples = noise.getChannelData(0);
  let last = 0;
  for (let index = 0; index < samples.length; index += 1) {
    last = (last + (Math.random() * 2 - 1) * 0.06) * 0.985;
    samples[index] = last;
  }
  const wind = context.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 520;
  windFilter.Q.value = 0.7;
  const windGain = context.createGain();
  windGain.gain.value = 0.5;
  const gust = context.createOscillator();
  const gustDepth = context.createGain();
  gust.frequency.value = 0.08;
  gustDepth.gain.value = 0.35;
  gust.connect(gustDepth).connect(windGain.gain);
  wind.connect(windFilter).connect(windGain).connect(master);

  const sources: AudioScheduledSourceNode[] = [...oscillators, filterLfo, wind, gust];
  sources.forEach((source) => source.start());

  return {
    stop(fade) {
      const end = context.currentTime + fade;
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(master.gain.value, context.currentTime);
      master.gain.linearRampToValueAtTime(0, end);
      window.setTimeout(() => {
        sources.forEach((source) => source.stop());
        void context.close();
      }, fade * 1000 + 100);
    },
  };
}
