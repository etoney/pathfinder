/**
 * Recorded guitar and bass notes. Each file in assets/sounds is one mono 16-bit WAV with a note every
 * STEP semitones, one per slot (made by tool/sounds/render.py). Notes in between are the nearest
 * recording played a semitone faster or slower.
 */
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { saveError } from '../state/crashLog';

export const SR = 32000;
export const SLOT = Math.round(SR * 2.4);
const STEP = 3;
const HEADER = 44;

interface SampleSet {
  first: number;
  /** Brings the recording to the level the mixer expects. */
  gain: number;
  pcm: Int16Array | null;
}

const sets: Record<'guitar' | 'bass', SampleSet> = {
  guitar: { first: 27, gain: 3.7, pcm: null },
  bass: { first: 23, gain: 1.4, pcm: null },
};

const cache = new Map<string, Float32Array>();

/** Hands the bytes of a WAV file to the mixer. */
export function setRecording(name: 'guitar' | 'bass', wav: Uint8Array) {
  const body = wav.slice(HEADER);
  sets[name].pcm = new Int16Array(body.buffer, 0, Math.floor(body.length / 2));
  cache.clear();
}

async function read(module: number): Promise<Uint8Array> {
  const asset = Asset.fromModule(module);
  if (Platform.OS === 'web') {
    const res = await fetch(asset.uri);
    if (!res.ok) throw new Error(`Sound file: HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  }
  await asset.downloadAsync();
  return new File(asset.localUri ?? asset.uri).bytes();
}

const requested = new Set<'guitar' | 'bass'>();

/** Loads both instruments, or in a browser, where they are downloaded, only the one in use. Failing is safe: the synthesized pluck keeps playing, and Settings shows the error. */
export async function loadRecordings(inUse: 'guitar' | 'bass'): Promise<void> {
  const files = { guitar: require('../../assets/sounds/guitar.wav'), bass: require('../../assets/sounds/bass.wav') };
  const names = (Platform.OS === 'web' ? [inUse] : ['guitar', 'bass'] as const).filter((n) => !requested.has(n));
  names.forEach((n) => requested.add(n));
  await Promise.all(names.map(async (n) => setRecording(n, await read(files[n])))).catch((e) => {
    /* Let the next change of instrument try again. */
    names.forEach((n) => requested.delete(n));
    saveError(e, false);
  });
}

/** The recorded note at this pitch, or null when the recordings are not loaded or don't reach that far. */
export function recordedNote(midi: number, bass: boolean): Float32Array | null {
  const set = sets[bass ? 'bass' : 'guitar'];
  if (!set.pcm) return null;
  const key = midi + (bass ? 'b' : 'g');
  const hit = cache.get(key);
  if (hit) return hit;
  const slot = Math.round((midi - set.first) / STEP);
  if (slot < 0 || (slot + 1) * SLOT > set.pcm.length) return null;
  const rate = Math.pow(2, (midi - set.first - slot * STEP) / 12);
  const from = slot * SLOT;
  const out = new Float32Array(Math.floor((SLOT - 2) / rate));
  const k = set.gain / 32768;
  for (let i = 0; i < out.length; i++) {
    const x = i * rate;
    const j = Math.floor(x);
    const a = set.pcm[from + j];
    out[i] = (a + (set.pcm[from + j + 1] - a) * (x - j)) * k;
  }
  cache.set(key, out);
  return out;
}
