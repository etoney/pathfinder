/**
 * Offline guitar/bass sound: recorded notes (see samples.ts) mixed into a WAV file and played with
 * expo-audio. A strum or a whole progression loop is mixed into ONE file, so timing is sample-accurate
 * instead of depending on timers. Browsers play the same mix with Web Audio (webPlayer.ts). Until the recordings have loaded, a Karplus-Strong pluck stands in.
 */
import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { SR, recordedNote } from './samples';
import { WebPlayer } from './webPlayer';

export { SR };

export interface NoteEvent {
  midi: number;
  /** Start time in seconds. */
  t: number;
  vol: number;
  bass?: boolean;
  /** A metronome click instead of a note; 'accent' marks beat 1. */
  click?: 'accent' | 'beat';
}

const pluckCache = new Map<string, Float32Array>();

/**
 * One Karplus-Strong pluck, same algorithm and decay as the prototype's ksBuf. The string can only be a
 * whole number of samples long, which alone would put high notes up to half a semitone off, so the
 * result is read back at the speed that makes it exactly in tune.
 */
export function pluckSamples(midi: number, bass = false): Float32Array {
  const key = midi + (bass ? 'b' : 'g');
  const hit = pluckCache.get(key);
  if (hit) return hit;
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const N = Math.max(2, Math.round(SR / f + 0.5));
  /* The averaging below shortens the string by half a sample. */
  const rate = ((N - 0.5) * f) / SR;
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
  const raw = new Float32Array(Math.ceil(len * rate) + 2);
  let j = 0;
  for (let i = 0; i < raw.length; i++) {
    const nx = (j + 1) % N;
    const v = (r[j] + r[nx]) * 0.5 * k;
    raw[i] = r[j];
    r[j] = v;
    j = nx;
  }
  for (let i = 0; i < len; i++) {
    const x = i * rate;
    const a = Math.floor(x);
    d[i] = raw[a] + (raw[a + 1] - raw[a]) * (x - a);
  }
  const fade = Math.min(1500, len);
  for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
  pluckCache.set(key, d);
  return d;
}

const clickCache = new Map<string, Float32Array>();

function clickSamples(kind: 'accent' | 'beat'): Float32Array {
  const hit = clickCache.get(kind);
  if (hit) return hit;
  const f = kind === 'accent' ? 1760 : 1175;
  const d = new Float32Array(Math.floor(SR * 0.05));
  for (let i = 0; i < d.length; i++) d[i] = Math.sin((2 * Math.PI * f * i) / SR) * Math.exp((-i / SR) * 90);
  clickCache.set(kind, d);
  return d;
}

function eventSamples(e: NoteEvent): Float32Array {
  if (e.click) return clickSamples(e.click);
  return recordedNote(e.midi, !!e.bass) ?? pluckSamples(e.midi, e.bass);
}

/**
 * Mix note events into one buffer. With loopSeconds the buffer is exactly that long and
 * ringing tails wrap around to the start, so it loops without a gap or click.
 */
export function mix(events: NoteEvent[], loopSeconds?: number): Float32Array {
  const end = Math.max(0, ...events.map((e) => e.t * SR + eventSamples(e).length));
  const len = loopSeconds ? Math.max(1, Math.round(loopSeconds * SR)) : Math.ceil(end);
  const out = new Float32Array(len);
  for (const e of events) {
    const p = eventSamples(e);
    const start = Math.round(e.t * SR);
    for (let i = 0; i < p.length; i++) {
      const at = start + i;
      if (loopSeconds) out[at % len] += p[i] * e.vol;
      else if (at < len) out[at] += p[i] * e.vol;
    }
  }
  return out;
}

/** Level for a whole mix. A loud one is turned down as a whole: clipping would add out-of-tune overtones to chords. */
function level(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return (32000 / 32768) * Math.min(1.2, 0.95 / (peak || 1));
}

/** 16-bit mono PCM WAV. */
export function toWav(samples: Float32Array): Uint8Array {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  /* WAV is little-endian, like every phone this runs on; a typed array is much faster than DataView. */
  const pcm = new Int16Array(buf, 44, n);
  const gain = 32768 * level(samples);
  for (let i = 0; i < n; i++) pcm[i] = samples[i] * gain;
  return new Uint8Array(buf);
}

let modeSet = false;
let fileNo = 0;
type Player = AudioPlayer | WebPlayer;
const live = new Set<Player>();

function source(wav: Uint8Array): string {
  /* A small ring of files: a new sound never overwrites one that is still playing. */
  const file = new File(Paths.cache, `pf-sound-${fileNo++ % 24}.wav`);
  file.write(wav);
  return file.uri;
}

/** Makes a player that is ready to play but not started. */
function prepare(samples: Float32Array, loop = false): Player | null {
  try {
    if (Platform.OS === 'web') {
      const web = new WebPlayer(samples, SR, level(samples));
      web.loop = loop;
      live.add(web);
      return web;
    }
    if (!modeSet) {
      modeSet = true;
      /* Play even with the ring/silent switch on, like a tuner or metronome app. */
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    const player = createAudioPlayer({ uri: source(toWav(samples)) });
    player.loop = loop;
    live.add(player);
    return player;
  } catch {
    return null;
  }
}

function start(samples: Float32Array): Player | null {
  const player = prepare(samples);
  if (!player) return null;
  player.play();
  setTimeout(() => release(player), (samples.length / SR) * 1000 + 400);
  return player;
}

function release(player: Player) {
  if (!live.has(player)) return;
  live.delete(player);
  try { player.pause(); player.remove(); } catch { /* already gone */ }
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

/** A looping progression. Returns a handle with stop() and the chord under the play head. */
export interface Loop {
  stop: () => void;
  /** Index of the chord playing now, or -1 during the count-in. */
  index: () => number;
}

/** One chord of a progression: its notes and how many bars it lasts (0.5, 1, 2 or 4). */
export interface LoopChord {
  midis: number[];
  bars: number;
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

/** Every note and click of one pass through the progression, plus where each chord starts (seconds). */
export function loopEvents(chords: LoopChord[], bpm: number, bass = false, timeSig = '4/4', click = false) {
  const { barLen, beat, accents } = barTiming(bpm, timeSig);
  const events: NoteEvent[] = [];
  const starts: number[] = [];
  let at = 0;
  for (const { midis, bars } of chords) {
    starts.push(at);
    const sorted = midis.slice().sort((a, c) => a - c);
    /* A chord longer than a bar is struck again on every bar, so it never dies away. */
    for (let left = bars, t0 = at; left > 0; left -= 1, t0 += barLen) {
      const len = Math.min(1, left) * barLen;
      sorted.forEach((midi, i) => events.push({ midi, t: t0 + i * 0.025, vol: bass ? 0.14 : 0.28, bass }));
      if (bass && sorted.length) {
        /* Bass: also pick the lowest note on the strong beats, so the groove is audible. */
        accents.filter((a) => a * beat < len - 1e-6).forEach((a) => events.push({ midi: sorted[0], t: t0 + a * beat, vol: 0.5, bass: true }));
      }
    }
    at += bars * barLen;
  }
  if (click) events.push(...clicks(at, beat, barLen));
  return { events, starts, total: at };
}

function clicks(seconds: number, beat: number, barLen: number): NoteEvent[] {
  const perBar = Math.round(barLen / beat);
  const out: NoteEvent[] = [];
  for (let i = 0; i * beat < seconds - 1e-6; i++) out.push({ midi: 0, t: i * beat, vol: 0.35, click: i % perBar === 0 ? 'accent' : 'beat' });
  return out;
}

export function playLoop(chords: LoopChord[], bpm: number, opts: { bass?: boolean; timeSig?: string; click?: boolean; countIn?: boolean } = {}): Loop | null {
  if (!chords.length) return null;
  const { bass = false, timeSig = '4/4', click = false, countIn = false } = opts;
  const { events, starts, total } = loopEvents(chords, bpm, bass, timeSig, click);
  const player = prepare(mix(events, total), true);
  if (!player) return null;

  /* Count-in: one bar of clicks in its own file, then the loop (already loaded) starts right behind it. */
  let counting: Player | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (countIn) {
    const { barLen, beat } = barTiming(bpm, timeSig);
    counting = prepare(mix(clicks(barLen, beat, barLen), barLen + 0.5));
  }
  if (counting && player instanceof WebPlayer) {
    /* Both on the same audio clock, so the loop can be booked to start exactly on the beat. */
    counting.play();
    player.play(barTiming(bpm, timeSig).barLen);
  } else if (counting) {
    const lead = counting;
    const { barLen } = barTiming(bpm, timeSig);
    const began = Date.now();
    lead.play();
    const wait = () => {
      /* Follow the audio clock; fall back to the wall clock if the player never reports progress. */
      const left = lead.currentTime > 0 ? barLen - lead.currentTime : barLen + 0.4 - (Date.now() - began) / 1000;
      if (left <= 0.004) {
        counting = null;
        player.play();
        release(lead);
      } else timer = setTimeout(wait, Math.min(left * 1000, 30));
    };
    wait();
  } else player.play();

  return {
    stop: () => {
      clearTimeout(timer);
      if (counting) release(counting);
      release(player);
    },
    index: () => {
      if (player instanceof WebPlayer ? player.currentTime < 0 : counting) return -1;
      const t = (player.currentTime || 0) % total;
      let i = starts.length - 1;
      while (i > 0 && starts[i] > t) i--;
      return i;
    },
  };
}

export function stopAll() {
  [...live].forEach(release);
}
