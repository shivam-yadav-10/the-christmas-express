import { useCallback, useEffect, useRef } from 'react';
import { CHIME_FREQUENCIES } from '../game/luggageArchive';

function pianoRoom(context: AudioContext) {
  const input = context.createGain();
  const room = context.createConvolver();
  const wet = context.createGain();
  const impulse = context.createBuffer(2, Math.ceil(context.sampleRate * 1.3), context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = impulse.getChannelData(channel);
    let seed = 1225 + channel;
    for (let index = Math.floor(context.sampleRate * 0.025); index < samples.length; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[index] = (seed / 2147483648 - 1) * Math.exp(-index / context.sampleRate * 5);
    }
  }
  room.buffer = impulse;
  wet.gain.value = 0.16;
  input.connect(context.destination);
  input.connect(room);
  room.connect(wet);
  wet.connect(context.destination);
  return { input, wet, nodes: [input, room, wet] };
}

/** Original soft piano synthesis with overlapping string decays; audio and highlights share a clock. */
export function useArchiveAudio(enabled: boolean, onError: (message: string) => void) {
  const context = useRef<AudioContext | null>(null);
  const active = useRef(new Set<OscillatorNode>());
  const generation = useRef(0);
  const mounted = useRef(true);
  const timers = useRef(new Set<number>());
  const room = useRef<ReturnType<typeof pianoRoom> | null>(null);

  const stop = useCallback(() => {
    generation.current += 1;
    for (const oscillator of active.current) oscillator.stop();
    active.current.clear();
    if (room.current) room.current.wet.gain.value = 0;
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current.clear();
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
      room.current?.nodes.forEach((node) => node.disconnect());
      room.current = null;
      const current = context.current;
      context.current = null;
      if (current && current.state !== 'closed') void current.close().catch((error: unknown) => console.warn('Archive audio could not close:', error));
    };
  }, [stop]);

  useEffect(() => { if (!enabled) stop(); }, [enabled, stop]);

  const play = useCallback(async (notes: readonly number[], onNote?: (note: number | null) => void, onFinish?: () => void) => {
    if (!enabled || !notes.length) return false;
    const request = ++generation.current;
    try {
      const current = context.current ?? new AudioContext();
      context.current = current;
      if (current.state !== 'running') await current.resume();
      if (!mounted.current || request !== generation.current) return false;
      if (current.state !== 'running') throw new Error('Audio remains suspended');
      const output = room.current ?? pianoRoom(current);
      room.current = output;
      output.wet.gain.value = 0.16;
      if (notes.length > 1) {
        for (const oscillator of active.current) oscillator.stop();
        active.current.clear();
        for (const timer of timers.current) window.clearTimeout(timer);
        timers.current.clear();
      }
      function schedule(action: () => void, delay: number) {
        const timer = window.setTimeout(() => { timers.current.delete(timer); if (mounted.current) action(); }, delay);
        timers.current.add(timer);
      }
      notes.forEach((note, index) => {
        const frequency = CHIME_FREQUENCIES[note];
        if (!frequency) throw new Error('Invalid chime position');
        const delay = 40 + index * 620;
        const start = current.currentTime + delay / 1000;
        if (onNote) { schedule(() => onNote(note), delay); schedule(() => onNote(null), delay + 450); }
        for (const [harmonic, volume] of [[1, 0.12], [2, 0.055], [3, 0.025], [4, 0.012], [5, 0.006], [6, 0.003]]) {
          const oscillator = current.createOscillator();
          const gain = current.createGain();
          oscillator.frequency.value = frequency * harmonic * Math.sqrt(1 + 0.00008 * harmonic * harmonic);
          const decay = 2.2 / Math.sqrt(harmonic);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
          gain.gain.exponentialRampToValueAtTime(volume * 0.32, start + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
          oscillator.connect(gain).connect(output.input);
          active.current.add(oscillator);
          oscillator.onended = () => { active.current.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
          oscillator.start(start);
          oscillator.stop(start + decay + 0.02);
        }
      });
      if (onFinish) schedule(onFinish, 40 + (notes.length - 1) * 620 + 500);
      return true;
    } catch (error) {
      stop();
      console.warn('Archive piano could not play:', error);
      if (mounted.current) onError('Audio could not start. Check your browser audio output and try again.');
      return false;
    }
  }, [enabled, onError, stop]);

  return { play, stop };
}
