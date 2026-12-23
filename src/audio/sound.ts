/**
 * Offline guitar/bass sound: Karplus-Strong plucks (ported from the prototype) rendered to a WAV file
 * and played with expo-audio. A strum or a whole progression loop is mixed into ONE file, so timing
 * is sample-accurate instead of depending on timers.
 */
import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

export const SR = 22050;

export interface NoteEvent {
  midi: number;
  /** Start time in seconds. */
  t: number;
  vol: number;
  bass?: boolean;
}

const pluckCache = new Map<string, Float32Array>();

/** One Karplus-Strong pluck, same algorithm and decay as the prototype's ksBuf. */
export function pluckSamples(midi: number, bass = false): Float32Array {
  const key = midi + (bass ? 'b' : 'g');
  const hit = pluckCache.get(key);
  if (hit) return hit;
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const N = Math.max(2, Math.round(SR / f));
  const len = Math.floor(SR * (bass ? 2.0 : 1.7));
  const d = new Float32Array(len);
  const r = new Float32Array(N);
  let last = 0;
  for (let i = 0; i < N; i++) {
    let x = Math.random() * 2 - 1;
    if (bass) { last = last * 0.7 + x * 0.3; x = last * 2; }
    r[i] = x;
  }
  const k = bass ? 0.997 : 0.996;
  let j = 0;
  for (let i = 0; i < len; i++) {
    const nx = (j + 1) % N;
    const v = (r[j] + r[nx]) * 0.5 * k;
    d[i] = r[j];
    r[j] = v;
    j = nx;
  }
  const fade = Math.min(1500, len);
  for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
  pluckCache.set(key, d);
  return d;
}

/**
 * Mix note events into one buffer. With loopSeconds the buffer is exactly that long and
 * ringing tails wrap around to the start, so it loops without a gap or click.
 */
export function mix(events: NoteEvent[], loopSeconds?: number): Float32Array {
  const end = Math.max(0, ...events.map((e) => e.t * SR + pluckSamples(e.midi, e.bass).length));
  const len = loopSeconds ? Math.max(1, Math.round(loopSeconds * SR)) : Math.ceil(end);
  const out = new Float32Array(len);
  for (const e of events) {
    const p = pluckSamples(e.midi, e.bass);
    const start = Math.round(e.t * SR);
    for (let i = 0; i < p.length; i++) {
      const at = start + i;
      if (loopSeconds) out[at % len] += p[i] * e.vol;
      else if (at < len) out[at] += p[i] * e.vol;
    }
  }
  return out;
}

/** 16-bit mono PCM WAV. Soft-clips so dense chords never crackle. */
export function toWav(samples: Float32Array): Uint8Array {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const x = Math.tanh(samples[i] * 1.2);
    v.setInt16(44 + i * 2, Math.round(x * 32000), true);
  }
  return new Uint8Array(buf);
}

let modeSet = false;
let fileNo = 0;
const live = new Set<AudioPlayer>();

function source(wav: Uint8Array): string {
  if (Platform.OS === 'web') {
    return URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' }));
  }
  /* A small ring of files: a new sound never overwrites one that is still playing. */
  const file = new File(Paths.cache, `pf-sound-${fileNo++ % 24}.wav`);
  file.write(wav);
  return file.uri;
}

function start(samples: Float32Array, loop = false): AudioPlayer | null {
  try {
    if (!modeSet) {
      modeSet = true;
      /* Play even with the ring/silent switch on, like a tuner or metronome app. */
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    const player = createAudioPlayer({ uri: source(toWav(samples)) });
    player.loop = loop;
    player.play();
    live.add(player);
    if (!loop) {
      const ms = (samples.length / SR) * 1000 + 400;
      setTimeout(() => release(player), ms);
    }
    return player;
  } catch {
    return null;
  }
}

function release(player: AudioPlayer) {
  if (!live.has(player)) return;
  live.delete(player);
  try { player.pause(); player.remove(); } catch { /* already gone */ }
}

/** One note (neck taps). */
export function playNote(midi: number, bass = false) {
  start(mix([{ midi, t: 0, vol: 0.5, bass }]));
}

/** A chord, strummed low to high (guitar) or picked one by one (bass). */
export function playChord(midis: number[], bass = false) {
  const sorted = midis.slice().sort((a, b) => a - b);
  start(mix(sorted.map((midi, i) => ({ midi, t: bass ? i * 0.22 : i * 0.035, vol: bass ? 0.5 : 0.3, bass }))));
}

/** A scale run up one octave. */
export function playRun(midis: number[], bass = false) {
  start(mix(midis.map((midi, i) => ({ midi, t: i * 0.24, vol: 0.5, bass }))));
}

/** A looping progression. Returns a handle with stop() and the current bar from the play head. */
export interface Loop {
  stop: () => void;
  bar: () => number;
}

/** Seconds per bar and the beats where the bass picks, for a time signature (tempo = quarter notes per minute). */
export function barTiming(bpm: number, timeSig = '4/4') {
  const [num, den] = timeSig.split('/').map(Number);
  const beat = (60 / bpm) * (4 / (den || 4));
  const n = num || 4;
  /* compound meters (6/8, 9/8, 12/8) group in threes; others accent beat 1 and the middle */
  const accents = den === 8 && n % 3 === 0 ? Array.from({ length: n / 3 }, (_, i) => i * 3) : [0, ...(n >= 4 ? [Math.floor(n / 2)] : [])];
  return { barLen: beat * n, beat, accents };
}

export function playLoop(bars: number[][], bpm: number, bass = false, timeSig = '4/4'): Loop | null {
  if (!bars.length) return null;
  const { barLen, beat, accents } = barTiming(bpm, timeSig);
  const events: NoteEvent[] = [];
  bars.forEach((midis, b) => {
    const t0 = b * barLen;
    const sorted = midis.slice().sort((a, c) => a - c);
    sorted.forEach((midi, i) => events.push({ midi, t: t0 + i * 0.025, vol: bass ? 0.14 : 0.28, bass }));
    if (bass && sorted.length) {
      /* Bass: also pick the lowest note on the strong beats, so the groove is audible. */
      accents.forEach((a) => events.push({ midi: sorted[0], t: t0 + a * beat, vol: 0.5, bass: true }));
    }
  });
  const total = barLen * bars.length;
  const player = start(mix(events, total), true);
  if (!player) return null;
  return {
    stop: () => release(player),
    bar: () => {
      const t = player.currentTime || 0;
      return Math.floor((t % total) / barLen) % bars.length;
    },
  };
}

export function stopAll() {
  [...live].forEach(release);
}
